/**
 * 웹 실습(JavaScript·HTML·CSS)을 이 컴퓨터의 Chrome이나 Chromium에서 실행한다(콘텐츠 검사용).
 * 사이트와 같은 실행기(src/lib/jsRunner.ts), 같은 격리 파일(public), 같은 응답 헤더(next.config.ts)를 쓰므로 결과도 같다.
 * 브라우저에 연 페이지가 할 일을 하나씩 받아 가고 결과를 돌려주므로 브라우저 자동화 도구는 필요 없다.
 */
import { spawn, spawnSync, type ChildProcess } from "child_process";
import { build } from "esbuild";
import fs from "fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "http";
import type { AddressInfo } from "net";
import path from "path";
import nextConfig from "../../next.config";
import type { PageSource } from "../../src/lib/jsJob";
import type { JsGradeResult } from "../../src/lib/jsRunner";

const ROOT = path.resolve(__dirname, "../..");
const CANDIDATES = [
  "/opt/pw-browsers/chromium",
  "google-chrome",
  "google-chrome-stable",
  "chromium",
  "chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];

/** 브라우저를 여는 학습자의 기기 */
interface Device {
  args: string[];
  zone: string;
}
const USUAL_DEVICE: Device = { args: ["--lang=ko-KR", "--accept-lang=ko-KR"], zone: "Asia/Seoul" };
/** 배율 125%, 어두운 테마, 동작 줄이기, 큰 기본 글자, 영어, 뉴욕 시간대. 이런 기기에서도 채점 결과는 같아야 한다. */
export const OTHER_DEVICE: Device = {
  args: ["--lang=en-US", "--accept-lang=en-US", "--force-device-scale-factor=1.25", "--force-prefers-reduced-motion", "--blink-settings=preferredColorScheme=0,defaultFontSize=20"],
  zone: "America/New_York",
};

/** 한 번 실행한 결과 */
export interface WebRun {
  stdout: string;
  errors: string[];
  /** 브라우저가 말없이 건너뛴 HTML·CSS 실수 */
  problems: string[];
}

type Task =
  | { kind: "run"; code: string }
  | { kind: "open"; page: PageSource }
  | { kind: "grade"; code: string; tests: string }
  | { kind: "gradePage"; page: PageSource; tests: string; source: string };

/** 브라우저에서 도는 쪽 */
const CLIENT = `
import { gradeJs, gradePage, openPage, pageProblems, runJs } from "./src/lib/jsRunner";
async function perform(task) {
  if (task.kind === "grade") return gradeJs(task.code, task.tests);
  if (task.kind === "gradePage") return gradePage(task.page, task.tests, task.source);
  const lines = [], errors = [];
  // 받는 글은 줄바꿈까지 들어 있다.
  const onStream = (name, text) => lines.push(text);
  if (task.kind === "run") {
    const res = await runJs(task.code, { onStream });
    if (!res.ok) errors.push(res.error);
    return { stdout: lines.join(""), errors, problems: [] };
  }
  const host = document.getElementById("host");
  const page = openPage(host, task.page, { onStream, onError: (text) => errors.push(text) });
  page.frame.style.cssText = "width:800px;height:600px;border:0";
  await page.opened;
  await new Promise((r) => setTimeout(r, 30));
  page.close();
  return { stdout: lines.join(""), errors, problems: pageProblems(task.page) };
}
(async () => {
  for (;;) {
    const { id, task } = await (await fetch("/next")).json();
    let result;
    try { result = { value: await perform(task) }; } catch (e) { result = { error: String(e && e.stack || e) }; }
    await fetch("/done", { method: "POST", body: JSON.stringify({ id, ...result }) });
  }
})();
`;

export class WebLabs {
  private server?: Server;
  private browser?: ChildProcess;
  private starting?: Promise<void>;
  private ids = 0;
  private queue: { id: number; task: Task }[] = [];
  private idle: ServerResponse | null = null;
  private waiting = new Map<number, { resolve: (value: never) => void; reject: (error: Error) => void }>();

  constructor(
    private readonly dir: string,
    private readonly device: Device = USUAL_DEVICE,
  ) {}

  /** 콘솔 코드를 실행한다. */
  run = (code: string) => this.ask<WebRun>({ kind: "run", code });
  /** 화면을 열어 처음 실행이 끝날 때까지의 출력과 오류를 모은다. */
  open = (page: PageSource) => this.ask<WebRun>({ kind: "open", page });
  grade = (code: string, tests: string) => this.ask<JsGradeResult>({ kind: "grade", code, tests });
  gradePage = (page: PageSource, tests: string, source: string) => this.ask<JsGradeResult>({ kind: "gradePage", page, tests, source });

  async close() {
    const { browser, server } = this;
    if (browser?.exitCode === null) {
      const exited = new Promise((resolve) => browser.once("exit", resolve));
      browser.kill();
      await exited;
    }
    server?.close();
    server?.closeAllConnections();
  }

  private async ask<T>(task: Task): Promise<T> {
    await (this.starting ??= this.start());
    return new Promise<T>((resolve, reject) => {
      const id = ++this.ids;
      this.waiting.set(id, { resolve, reject });
      this.queue.push({ id, task });
      this.hand();
    });
  }

  private hand() {
    if (!this.idle || this.queue.length === 0) return;
    this.idle.setHeader("Content-Type", "application/json");
    this.idle.end(JSON.stringify(this.queue.shift()));
    this.idle = null;
  }

  private async start() {
    const candidates = process.env.CHROME ? [process.env.CHROME] : CANDIDATES;
    const chrome = candidates.find((c) => spawnSync(c, ["--version"]).status === 0);
    if (!chrome) throw new Error("웹 실습을 검사하려면 Chrome이나 Chromium이 필요합니다. CHROME으로 실행 파일을 지정할 수 있습니다.");
    const bundle = await build({ stdin: { contents: CLIENT, resolveDir: ROOT, loader: "ts" }, bundle: true, write: false, format: "iife", tsconfig: path.join(ROOT, "tsconfig.json"), logLevel: "error" });
    const rules = (await nextConfig.headers?.()) ?? [];
    this.server = createServer((req, res) => {
      const { pathname } = new URL(req.url ?? "/", "http://localhost");
      for (const rule of rules) if (rule.source === "/:path*" || rule.source === pathname) for (const h of rule.headers) res.setHeader(h.key, h.value);
      this.respond(pathname, req, res, bundle.outputFiles[0].text);
    });
    await new Promise<void>((resolve) => this.server!.listen(0, "127.0.0.1", resolve));
    const { port } = this.server.address() as AddressInfo;
    this.browser = spawn(
      chrome,
      [
        "--headless=new",
        ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []),
        `--user-data-dir=${path.join(this.dir, "chrome")}`,
        "--no-first-run",
        "--no-proxy-server",
        "--disable-background-networking",
        "--disable-component-update",
        "--disable-sync",
        "--window-size=1280,900",
        ...this.device.args,
        `http://127.0.0.1:${port}/`,
      ],
      { stdio: "ignore", env: { ...process.env, TZ: this.device.zone } },
    );
    this.browser.once("exit", () => {
      for (const { reject } of this.waiting.values()) reject(new Error("검사용 브라우저가 멈췄습니다."));
    });
  }

  private respond(pathname: string, req: IncomingMessage, res: ServerResponse, bundle: string) {
    const send = (type: string, body: string | Buffer) => {
      res.setHeader("Content-Type", `${type}; charset=utf-8`);
      res.end(body);
    };
    if (pathname === "/") return send("text/html", '<!doctype html><title>실습 검사</title><div id="host"></div><script src="/client.js"></script>');
    if (pathname === "/client.js") return send("text/javascript", bundle);
    if (pathname === "/next") {
      this.idle = res;
      return this.hand();
    }
    if (pathname === "/done") {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        const { id, value, error } = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        const caller = this.waiting.get(id);
        this.waiting.delete(id);
        if (error) caller?.reject(new Error(error));
        else caller?.resolve(value as never);
        res.end();
      });
      return;
    }
    const file = path.join(ROOT, "public", pathname);
    if (["/js-worker.js", "/web-sandbox.html"].includes(pathname)) return send(pathname.endsWith(".js") ? "text/javascript" : "text/html", fs.readFileSync(file));
    res.statusCode = 404;
    res.end();
  }
}
