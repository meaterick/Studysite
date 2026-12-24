// 코딩 실습 자동 채점과 과제 자동 테스트에 쓰는 Python 프로그램을 만든다.
// 만든 프로그램은 기존 Pyodide 워커(public/pyodide-worker.js)에서 runPython으로 실행하므로
// 학습자 코드는 브라우저 밖으로 나가지 않는다. 이 파일은 React·Node 의존성이 없어
// 화면 컴포넌트와 로컬 검증 스크립트(scripts/content/check-labs.ts)가 함께 쓴다.
import { LAB_FEEDBACK_PY } from "./labFeedback";
import { explainPythonError } from "./pyDiagnostics";

export interface LabTestResult {
  name: string;
  ok: boolean;
  message?: string;
}

export interface LabGradeReport {
  /** 학습자 코드가 출력한 내용 */
  stdout: string;
  /** 코드를 시작하지도 못한 오류(Python 문법 오류, C 컴파일 오류). 있으면 채점 항목을 실행하지 않는다. */
  error: string | null;
  /** 코드가 실행 도중에 멈췄으면 그 오류가 첫 항목으로 들어간다. */
  tests: LabTestResult[];
  /** 컴파일러가 알려 준 경고(C) */
  warnings?: string;
}

export interface AutoTestResult {
  id: string;
  ok: boolean;
  message?: string;
}

/** Python 문자열 리터럴. JSON 문자열 이스케이프는 Python에서도 그대로 유효하다. */
function pyString(text: string): string {
  return JSON.stringify(text);
}

/**
 * 코드를 문자열로 넘기면 워커의 loadPackagesFromImports가 import를 찾지 못한다.
 * 실행되지 않는 `if False:` 블록에 import 문만 따로 적어, numpy·sklearn 같은 패키지를 미리 불러오게 한다.
 */
export function importHints(...sources: string[]): string {
  const modules = new Set<string>();
  for (const source of sources) {
    let inTriple: string | null = null;
    for (const line of source.split("\n")) {
      const trimmed = line.trim();
      if (inTriple) {
        if (trimmed.includes(inTriple)) inTriple = null;
        continue;
      }
      if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
        const delim = trimmed.slice(0, 3);
        const rest = trimmed.slice(3);
        if (!rest.includes(delim)) inTriple = delim;
        continue;
      }
      if (trimmed.startsWith("#")) continue;
      const from = line.match(/^\s*from\s+([A-Za-z_][\w.]*)\s+import\b/);
      if (from) modules.add(from[1].split(".")[0]);
      const imp = line.match(/^\s*import\s+(.+)$/);
      if (imp) {
        for (const part of imp[1].split("#")[0].split(",")) {
          const name = part.trim().split(/\s+/)[0]?.split(".")[0];
          if (name && /^[A-Za-z_]\w*$/.test(name)) modules.add(name);
        }
      }
    }
  }
  if (modules.size === 0) return "";
  return `if False:\n${[...modules].map((m) => `    import ${m}`).join("\n")}\n`;
}

const GRADE_HARNESS = `
def __aegis_lab_grade(src, tests):
    import io, json, contextlib, traceback, math, sys

    class _BoundedOut:
        def __init__(self, limit=24000):
            self._chunks = []
            self._size = 0
            self._limit = limit
            self._truncated = False
        def write(self, s):
            if not s:
                return 0
            if self._size < self._limit:
                take = s[: self._limit - self._size]
                self._chunks.append(take)
                self._size += len(take)
                if len(take) < len(s):
                    self._truncated = True
            else:
                self._truncated = True
            return len(s)
        def flush(self):
            pass
        def getvalue(self):
            text = "".join(self._chunks)
            if self._truncated:
                text += "\\n...(출력 한도를 초과해 이후 내용은 생략했습니다)"
            return text

    report = {"stdout": "", "error": None, "tests": []}
    ns = {"__name__": "__main__"}
    out = _BoundedOut()
    try:
        code = compile(src, "<내 코드>", "exec")
    except SyntaxError as e:
        report["error"] = f"SyntaxError: {e.msg} ({e.lineno}번째 줄)"
        return json.dumps(report, ensure_ascii=False)

    def where_in(e):
        """오류가 난 학습자 코드의 줄 번호"""
        frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "<내 코드>"]
        return f" ({frames[-1].lineno}번째 줄)" if frames else ""

    results = report["tests"]
    try:
        with contextlib.redirect_stdout(out):
            exec(code, ns)
    except BaseException as e:
        # 도중에 멈춰도 그때까지 만든 함수와 변수는 채점한다. TODO를 일부만 채운 사람도 어디까지 맞았는지 볼 수 있다.
        results.append({"name": "코드가 끝까지 실행된다", "ok": False, "message": f"{type(e).__name__}: {e}{where_in(e)}"})
    stopped = bool(results)
    report["stdout"] = out.getvalue()[-6000:]
    prepare = __aegis_feedback(ns)

    def checking(e):
        """학습자 코드 밖에서 난 오류면 그때 확인하던 채점 코드 한 줄"""
        frames = traceback.extract_tb(e.__traceback__)
        mine = [f for f in frames if f.filename == "<내 코드>"]
        lines = [f.lineno for f in frames if f.filename == "<채점 코드>"]
        return tests.split("\\n")[lines[-1] - 1].strip() if lines and not mine else None

    def test(name):
        def run(fn):
            try:
                with contextlib.redirect_stdout(_BoundedOut(4096)):
                    fn()
                results.append({"name": name, "ok": True})
            except AssertionError as e:
                results.append({"name": name, "ok": False, "message": str(e) or "기대한 결과와 다릅니다."})
            except BaseException as e:
                if stopped and isinstance(e, NameError) and not where_in(e):
                    results.append({"name": name, "ok": False, "message": "코드가 앞에서 멈춰 확인하지 못했습니다."})
                else:
                    results.append({"name": name, "ok": False, "message": f"{type(e).__name__}: {e}{where_in(e)}", "check": checking(e)})
            return fn
        return run

    def approx(a, b, tol=1e-6):
        np = sys.modules.get("numpy")
        if np is not None:
            return bool(np.allclose(np.asarray(a, dtype=float), np.asarray(b, dtype=float), atol=tol, rtol=tol))
        if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
            return len(a) == len(b) and all(approx(x, y, tol) for x, y in zip(a, b))
        return math.isclose(float(a), float(b), rel_tol=tol, abs_tol=tol)

    def rerun(**given):
        """주어진 값만 바꾸어 학습자 코드를 처음부터 다시 실행하고 그때의 변수들을 돌려준다. 값을 그냥 적어 넣은 답을 걸러 낸다."""
        import ast
        tree, left = ast.parse(src), dict(given)
        again = {"__name__": "__main__"}
        for node in tree.body:
            name = node.targets[0].id if isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name) else None
            if name in left:
                again[f"__given_{name}__"] = left.pop(name)
                node.value = ast.copy_location(ast.Name(f"__given_{name}__", ast.Load()), node.value)
        if left:
            raise AssertionError(f"{', '.join(left)}에 값을 넣는 줄을 찾을 수 없습니다. 시작 코드에 있던 그 줄은 지우지 마십시오.")
        with contextlib.redirect_stdout(_BoundedOut(4096)):
            exec(compile(tree, "<내 코드>", "exec"), again)
        return again

    scope = dict(ns)
    scope.update(test=test, approx=approx, rerun=rerun, output=report["stdout"])
    try:
        exec(prepare(tests, "<채점 코드>", scope), scope)
    except BaseException as e:
        results.append({"name": "채점 코드 실행", "ok": False, "message": f"{type(e).__name__}: {e}{where_in(e)}"})
    return json.dumps(report, ensure_ascii=False)
`;

/** 채점 코드의 @test("이름")을 순서대로 읽는다. 채점하기 전에 통과 조건으로 보여 준다. */
export function pythonTestNames(tests: string): string[] {
  return [...tests.matchAll(/@test\(\s*(["'])((?:\\.|(?!\1).)*)\1\s*\)/g)].map((m) => m[2].replace(/\\(["'\\])/g, "$1"));
}

/** 학습자 코드를 빈 이름공간에서 실행한 뒤 채점 코드를 이어서 실행하고, 결과를 JSON 문자열로 돌려주는 프로그램 */
export function buildGradeProgram(userCode: string, tests: string): string {
  return `${importHints(userCode, tests)}${LAB_FEEDBACK_PY}${GRADE_HARNESS}
__aegis_lab_grade(${pyString(userCode)}, ${pyString(tests)})
`;
}

/** 오류 문장 아래에 그때 확인하던 채점 코드와 우리말 설명을 붙인다. */
function withHelp(message: string, check?: string | null): string {
  return [message, check && `확인하던 코드: ${check.length > 100 ? `${check.slice(0, 99)}…` : check}`, explainPythonError(message)].filter(Boolean).join("\n");
}

export function parseGradeReport(raw: string | undefined): LabGradeReport | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Omit<LabGradeReport, "tests"> & { tests: (LabTestResult & { check?: string | null })[] };
    if (!data || !Array.isArray(data.tests)) return null;
    return {
      stdout: String(data.stdout ?? ""),
      error: data.error ? withHelp(String(data.error)) : null,
      tests: data.tests.map(({ name, ok, message, check }) => ({ name, ok, ...(message && { message: withHelp(message, check) }) })),
    };
  } catch {
    return null;
  }
}

const AUTOTEST_HARNESS = `
def __aegis_assignment_tests(payload):
    import io, json, contextlib
    tests = json.loads(payload)
    g = globals()
    g.pop("__aegis_assignment_tests", None)
    prepare = g.pop("__aegis_feedback")(g)
    results = []
    for t in tests:
        scope = dict(g)
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                exec(prepare(t["code"], "<자동 테스트>", scope), scope)
            results.append({"id": t["id"], "ok": True})
        except AssertionError as e:
            results.append({"id": t["id"], "ok": False, "message": str(e) or "조건을 만족하지 않습니다."})
        except NameError as e:
            results.append({"id": t["id"], "ok": False, "message": f"{e}: 관련 코드 셀을 먼저 실행했는지 확인하십시오."})
        except BaseException as e:
            results.append({"id": t["id"], "ok": False, "message": f"{type(e).__name__}: {e}"})
    return json.dumps(results, ensure_ascii=False)
`;

/**
 * 과제 이름공간에서 자동 테스트를 실행하는 프로그램. 테스트마다 이름공간의 얕은 복사본에서 실행해,
 * 테스트가 만든 변수가 학습자의 작업 공간에 남지 않게 한다.
 */
export function buildAutoTestProgram(tests: { id: string; code: string }[]): string {
  const payload = JSON.stringify(tests.map((t) => ({ id: t.id, code: t.code })));
  return `${importHints(...tests.map((t) => t.code))}${LAB_FEEDBACK_PY}${AUTOTEST_HARNESS}
__aegis_assignment_tests(${pyString(payload)})
`;
}

export function parseAutoTestResults(raw: string | undefined): AutoTestResult[] | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return null;
    return (data as AutoTestResult[]).map((t) => (t.message ? { ...t, message: withHelp(t.message) } : t));
  } catch {
    return null;
  }
}

/**
 * 출력 예측 문제의 비교 규칙: 줄 끝 공백·앞뒤 빈 줄·연속 공백 차이, NumPy가 자리를 맞추려고 넣는
 * 괄호 안쪽 공백(`[ 6 15]`)은 무시한다.
 */
export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) =>
      line
        .replace(/[ \t]+/g, " ")
        .replace(/([[(]) /g, "$1")
        .replace(/ ([\])])/g, "$1")
        .trim()
    )
    .join("\n")
    .replace(/^\n+|\n+$/g, "");
}

/** 코드에 남은 `TODO` 표시 수 */
export function countTodos(code: string): number {
  return (code.match(/TODO/g) ?? []).length;
}
