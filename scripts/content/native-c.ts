/**
 * C 실습과 코드 셀을 이 컴퓨터의 C 컴파일러로 실행한다(콘텐츠 검사용).
 * 브라우저에서는 public/c-worker.js가 같은 채점 코드를 WebAssembly로 컴파일한다. 두 환경은 포인터와 long의 크기가 다르므로
 * (브라우저 32비트, 이 컴퓨터는 대개 64비트) 콘텐츠의 결과가 그 크기에 달라지면 안 된다.
 */
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { C_NATIVE, cGradeSource, cTestNames, parseCReport } from "../../src/lib/cHarness";
import type { LabTestResult } from "../../src/lib/labHarness";

const RUN_LIMIT_MS = 10_000;
/** clang은 설치되어 있어도 정의되지 않은 동작 검사(UBSan) 라이브러리가 빠진 배포판이 있어, 실제로 연결되는 컴파일러를 고른다. */
const CANDIDATES = process.env.CC ? [process.env.CC] : ["clang", "cc", "gcc"];

export interface CRunResult {
  /** 컴파일 오류와 경고. 비어 있지 않으면 학습자에게도 보인다. */
  diagnostics: string;
  compiled: boolean;
  stdout: string;
  /** 실행 중 오류(정의되지 않은 동작 검사에 걸린 줄 등). 정상으로 끝나면 null */
  error: string | null;
}

export class NativeC {
  private supports = new Map<boolean, string>();
  private count = 0;
  private tools?: { builder: string; checker: string };

  constructor(private readonly dir: string) {}

  /** builder는 실행 파일을 만들고, checker는 브라우저와 같은 경고를 낸다(clang이 있으면 clang). */
  private compilers() {
    if (this.tools) return this.tools;
    fs.writeFileSync(path.join(this.dir, "probe.c"), "int main(void) { return 0; }\n");
    const builder = CANDIDATES.find((cc) => spawnSync(cc, ["probe.c", "-o", "probe", "-fsanitize=undefined"], { cwd: this.dir }).status === 0);
    if (!builder) throw new Error(`C 컴파일러(${CANDIDATES.join(", ")})를 쓸 수 없습니다. clang이나 gcc를 설치하거나 CC로 지정하십시오.`);
    this.tools = { builder, checker: !process.env.CC && spawnSync("clang", ["--version"]).status === 0 ? "clang" : builder };
    return this.tools;
  }

  private cc(compiler: string, args: string[]) {
    const res = spawnSync(compiler, args, { cwd: this.dir, encoding: "utf8" });
    return { ok: res.status === 0, diagnostics: (res.stderr ?? "").trim() };
  }

  private support(grade: boolean): string {
    const ready = this.supports.get(grade);
    if (ready) return ready;
    const object = path.join(this.dir, grade ? "aegis-grade.o" : "aegis-run.o");
    fs.writeFileSync(path.join(this.dir, C_NATIVE.runtimeFile), C_NATIVE.runtime);
    const built = this.cc(this.compilers().builder, ["-c", C_NATIVE.runtimeFile, "-o", object, "-std=gnu17", ...(grade ? ["-DAEGIS_GRADE"] : [])]);
    if (!built.ok) throw new Error(`채점 지원 코드가 컴파일되지 않습니다.\n${built.diagnostics}`);
    this.supports.set(grade, object);
    return object;
  }

  private build(source: string, grade: boolean) {
    const name = `program-${this.count++}`;
    fs.writeFileSync(path.join(this.dir, `${name}.c`), source);
    const exe = path.join(this.dir, name);
    const { builder, checker } = this.compilers();
    const checked = this.cc(checker, [`${name}.c`, "-fsyntax-only", ...C_NATIVE.args]);
    if (!checked.ok) return { exe, ...checked };
    const built = this.cc(builder, [`${name}.c`, this.support(grade), "-o", exe, ...C_NATIVE.args, "-lm"]);
    return { exe, ok: built.ok, diagnostics: built.ok ? checked.diagnostics : built.diagnostics };
  }

  private exec(exe: string, args: string[]) {
    const res = spawnSync(exe, args, { cwd: this.dir, encoding: "utf8", timeout: RUN_LIMIT_MS, stdio: ["ignore", "pipe", "pipe", "pipe"] });
    const problem = res.signal === "SIGTERM" ? `${RUN_LIMIT_MS / 1000}초 안에 끝나지 않음` : res.stderr.trim().split("\n")[0] || (res.signal ? `신호 ${res.signal}로 멈춤` : "");
    return { stdout: res.stdout, report: parseCReport(res.output?.[3] ?? ""), status: res.status, problem };
  }

  run(code: string): CRunResult {
    const built = this.build(`${code}\n`, false);
    if (!built.ok) return { diagnostics: built.diagnostics, compiled: false, stdout: "", error: null };
    const res = this.exec(built.exe, []);
    return { diagnostics: built.diagnostics, compiled: true, stdout: res.stdout, error: res.status === 0 ? null : res.problem || `종료 코드 ${res.status}` };
  }

  /** 채점 항목마다 프로그램을 새로 시작한다(브라우저와 같다). 컴파일하지 못하면 tests가 null이다. */
  grade(code: string, tests: string): { diagnostics: string; tests: LabTestResult[] | null } {
    const built = this.build(cGradeSource(code, tests), true);
    if (!built.ok) return { diagnostics: built.diagnostics, tests: null };
    const results = cTestNames(tests).map((name, i): LabTestResult => {
      const { report, problem, status } = this.exec(built.exe, [String(i)]);
      if (report?.kind === "pass") return { name, ok: true };
      return { name, ok: false, message: report?.kind === "fail" ? report.message : problem || `종료 코드 ${status}` };
    });
    // 이름을 세는 정규식이 놓친 TEST가 있으면 다음 번호도 실행된다.
    const extra = this.exec(built.exe, [String(results.length)]);
    if (extra.status !== 2) results.push({ name: "(이름을 읽지 못한 TEST)", ok: false, message: "TEST(\"이름\")은 줄 머리에 쓴다." });
    return { diagnostics: built.diagnostics, tests: results };
  }
}
