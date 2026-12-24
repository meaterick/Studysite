/**
 * 브라우저의 C 실행 환경(public/c-worker.js)을 Node에서 그대로 띄운다(콘텐츠 검사용).
 * 같은 워커와 같은 버전의 컴파일러를 쓰므로, 학습자에게 보일 출력과 채점 결과, 안내 문구를 그대로 확인할 수 있다.
 * 컴파일러(약 100MB)는 처음 한 번 npm에서 node_modules/.cache 아래로 내려받는다.
 */
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { Worker as Thread } from "worker_threads";
import { forceStopC, gradeC, runC, type CRunOptions } from "../../src/lib/cRunner";
import { splitCFiles, type CFile } from "../../src/lib/cHarness";
import type { LabTestResult } from "../../src/lib/labHarness";

const ROOT = path.resolve(__dirname, "../..");
const SOURCE = fs.readFileSync(path.join(ROOT, "public/c-worker.js"), "utf8");

function compiler(): string {
  const version = SOURCE.match(/CLANG_VERSION = "([^"]+)"/)?.[1];
  if (!version) throw new Error("public/c-worker.js에서 컴파일러 버전을 찾지 못했습니다.");
  const dir = path.join(ROOT, "node_modules/.cache/c-compiler", version);
  const bundle = path.join(dir, "node_modules/@yowasp/clang/gen/bundle.js");
  if (!fs.existsSync(bundle)) {
    console.log("브라우저용 C 컴파일러를 내려받습니다(처음 한 번, 약 100MB).");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "package.json"), '{ "private": true }\n');
    execFileSync("npm", ["install", "--prefix", dir, "--no-save", "--ignore-scripts", "--no-audit", "--no-fund", `@yowasp/clang@${version}`], { stdio: "inherit" });
  }
  return pathToFileURL(bundle).href;
}

/** 워커 스레드 안에서 브라우저 워커의 전역(self)을 흉내 내고 c-worker.js를 실행한다. */
const BOOT = `
const { parentPort, workerData } = require("worker_threads");
const self = { postMessage: (message) => parentPort.postMessage(message), onmessage: null };
parentPort.on("message", (data) => self.onmessage({ data }));
new Function("self", "loadBundle", workerData.source)(self, () => import(workerData.bundle));
`;

/** cRunner.ts가 만드는 브라우저 Worker를 대신한다. */
class BrowserWorker {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: { message: string; preventDefault(): void }) => void) | null = null;
  private readonly thread: Thread;

  constructor() {
    const source = SOURCE.replace("import(CLANG_URL)", "loadBundle()");
    if (source === SOURCE) throw new Error("public/c-worker.js에서 컴파일러를 불러오는 줄을 찾지 못했습니다.");
    // 브라우저 워커의 스택은 1MB쯤이다. 재귀가 넘치는 때를 비슷하게 맞춘다.
    this.thread = new Thread(BOOT, { eval: true, workerData: { source, bundle: compiler() }, resourceLimits: { stackSizeMb: 1 }, stderr: true });
    this.thread.on("message", (data) => this.onmessage?.({ data }));
    this.thread.on("error", (error) => this.onerror?.({ message: String(error), preventDefault: () => undefined }));
  }

  postMessage(message: unknown) {
    this.thread.postMessage(message);
  }

  terminate() {
    void this.thread.terminate();
  }
}
Object.assign(globalThis, { Worker: BrowserWorker });

export interface CProgramResult {
  /** 화면에 나오는 글. 프로그램이 읽어 간 입력도 그 자리에 함께 들어 있다. */
  screen: string;
  stdout: string;
  /** 경고, 표준 오류, 해제하지 않은 메모리 안내 */
  stderr: string;
  /** 컴파일 오류나 실행 중 오류 */
  error?: string;
  /** main이 0이 아닌 값을 돌려주었을 때의 안내 */
  result?: string;
  /** 위의 글을 모두 화면에 나타나는 차례대로 이은 것 */
  shown: string;
  files: Record<string, string>;
}

const asFiles = (code: string | CFile[]) => (typeof code === "string" ? splitCFiles(code) : code);

/** 실행 단추를 누른 것과 같다. */
export async function runCProgram(code: string | CFile[], options?: CRunOptions): Promise<CProgramResult> {
  const text = { screen: "", stdout: "", stderr: "" };
  const blocks: { isError: boolean; text: string }[] = [];
  const res = await runC(
    asFiles(code),
    {
      onStream(name, added) {
        if (name === "stderr") text.stderr += added;
        else text.screen += added;
        if (name === "stdout") text.stdout += added;
        const last = blocks.at(-1);
        if (last && last.isError === (name === "stderr")) last.text += added;
        else blocks.push({ isError: name === "stderr", text: added });
      },
    },
    options
  );
  const shown = [...blocks.map((b) => b.text.replace(/\n$/, "")), res.error, res.result].filter(Boolean).join("\n");
  return { ...text, shown, error: res.error, result: res.result, files: Object.fromEntries((res.files ?? []).map((file) => [file.name, file.text])) };
}

/** 채점 단추를 누른 것과 같다. 컴파일하지 못하면 tests가 null이다. */
export async function gradeCProgram(code: string | CFile[], tests: string): Promise<{ error?: string; warnings?: string; tests: LabTestResult[] | null }> {
  const { report, error } = await gradeC(asFiles(code), tests);
  if (!report || report.error) return { error: report?.error ?? error, tests: null };
  return { warnings: report.warnings, tests: report.tests };
}

export const closeC = forceStopC;
