// 실행하기 전에 JavaScript 코드에 덧붙이는 것들. 모두 같은 줄 안에 넣으므로 학습자 코드의 줄 번호는 바뀌지 않는다.
// 화면 컴포넌트와 검사 스크립트가 함께 쓴다. React·Node 의존성이 없다.
import type { SyntaxNode, Tree } from "@lezer/common";
import { parser } from "@lezer/javascript";

interface Insertion {
  at: number;
  text: string;
}

function insertAll(code: string, insertions: Insertion[]): string {
  let out = code;
  for (const { at, text } of insertions.sort((a, b) => b.at - a.at)) out = out.slice(0, at) + text + out.slice(at);
  return out;
}

function hasError(tree: Tree): boolean {
  let found = false;
  tree.iterate({ enter: (node) => void (found ||= node.type.isError) });
  return found;
}

const COMMENTS = new Set(["LineComment", "BlockComment"]);
const isPunctuation = (node: SyntaxNode) => /^[()[\]{},;]$/.test(node.name);

function children(node: SyntaxNode): SyntaxNode[] {
  const found: SyntaxNode[] = [];
  for (let child = node.firstChild; child; child = child.nextSibling) found.push(child);
  return found;
}

// ─── 끝나지 않는 반복 막기 ─────────────────────────────────────────────
/**
 * 반복문이 한 번 돌 때마다 __tick()을 부르고, [...값]과 f(...값)은 __each()로 하나씩 세면서 꺼내게 한다.
 * 화면 실습의 코드는 페이지와 같은 스레드에서 돌 수 있어 끝나지 않는 반복을 바깥에서 멈출 방법이 없다. 워커는 시간이 지나면
 * 종료할 수 있지만, 끝나지 않는 반복이 값을 모으면 그 전에 메모리가 바닥나 레슨을 연 탭이 통째로 꺼진다.
 * 문법 오류가 있는 코드는 그대로 둔다(브라우저가 원래 위치를 알려 준다).
 */
export function guardLoops(code: string): string {
  const tree = parser.parse(code);
  if (hasError(tree)) return code;
  const insertions: Insertion[] = [];
  tree.iterate({
    enter({ name, node }) {
      if (name === "Spread" && (node.parent?.name === "ArrayExpression" || node.parent?.name === "ArgList")) {
        let value = node.nextSibling;
        while (value && COMMENTS.has(value.name)) value = value.nextSibling;
        // 꺼낼 수 없는 값이면 브라우저처럼 그 식의 이름으로 알리도록 함께 넘긴다.
        if (value) insertions.push({ at: value.from, text: "__each(" }, { at: value.to, text: `, ${JSON.stringify(code.slice(value.from, value.to).slice(0, 60))})` });
      }
      if (name !== "ForStatement" && name !== "WhileStatement" && name !== "DoStatement") return;
      const body = name === "DoStatement" ? node.firstChild?.nextSibling : node.lastChild;
      if (!body) return;
      if (body.name === "Block") insertions.push({ at: body.from + 1, text: "__tick();" });
      else insertions.push({ at: body.from, text: "{__tick();" }, { at: body.to, text: "}" });
    },
  });
  return insertAll(code, insertions);
}

/** HTML 안의 <script>에도 같은 장치를 넣고, 오류가 난 줄을 찾을 수 있게 시작하는 줄 번호를 이름으로 붙인다. */
export function guardHtmlScripts(html: string): string {
  return html.replace(/(<script(?:\s[^>]*)?>)([\s\S]*?)(<\/script>)/gi, (_, open: string, code: string, close: string, at: number) => {
    const line = html.slice(0, at + open.length).split("\n").length;
    return `${open}${guardLoops(code)}\n//# sourceURL=inline-${line}.js\n${close}`;
  });
}

// ─── 채점 코드에 이름표 붙이기 ─────────────────────────────────────────
/** 비교 함수마다 이름표가 들어갈 인자의 자리(lib/jsHarness.ts의 채점 도구와 같다) */
const LABEL_AT: Record<string, number> = { equal: 3, near: 4, ok: 2, throws: 2, rejects: 2 };

/** 이름 대신 적을 만한 식: 함수를 부른 결과나 속성을 읽은 값 */
const ORIGINS = new Set(["CallExpression", "AwaitExpression", "MemberExpression", "NewExpression"]);
const FUNCTIONS = new Set(["ArrowFunction", "FunctionDeclaration", "FunctionExpression", "MethodDeclaration", "Script"]);

/** 채점 코드에서만 쓰는 이름. 값이 null이면 그 자리에 실제 값을 적고, 글이면 그 식을 적는다. */
type Locals = Map<string, string | null>;

function rootName(node: SyntaxNode | null, code: string): string | null {
  let at = node;
  while (at && (at.name === "MemberExpression" || at.name === "CallExpression")) at = at.firstChild;
  return at?.name === "VariableName" ? code.slice(at.from, at.to) : null;
}

/** 이 함수에서 만든 이름을 모은다. 안쪽 함수의 이름은 넣지 않는다. */
function localsOf(scope: SyntaxNode, code: string): { locals: Locals; changed: Set<string> } {
  const locals: Locals = new Map();
  const changed = new Set<string>();
  const visit = (node: SyntaxNode) => {
    if (node.name === "VariableDefinition") locals.set(code.slice(node.from, node.to), null);
    for (const child of children(node)) if (!FUNCTIONS.has(child.name)) visit(child);
    if (node.name === "VariableDeclaration" && node.firstChild?.name === "const") {
      const parts = children(node);
      parts.forEach((part, i) => {
        const value = part.name === "VariableDefinition" && parts[i + 1]?.name === "Equals" ? parts[i + 2] : undefined;
        if (value && ORIGINS.has(value.name)) locals.set(code.slice(part.from, part.to), code.slice(value.from, value.to));
      });
    }
    if (node.name === "ExpressionStatement") {
      // cart.add(1);처럼 상태를 바꾼 이름은 처음 만든 식으로 적으면 뜻이 달라지므로 이름 그대로 적는다.
      let expression = node.firstChild;
      if (expression?.name === "AwaitExpression") expression = expression.lastChild;
      const target = expression?.firstChild;
      if (expression?.name === "AssignmentExpression" && target?.name === "MemberExpression") markChanged(target);
      if (expression?.name !== "CallExpression" || !target) return;
      if (target.name === "MemberExpression") markChanged(target);
      else if (!(code.slice(target.from, target.to) in LABEL_AT)) for (const argument of children(expression.lastChild ?? expression)) markChanged(argument);
    }
  };
  const markChanged = (node: SyntaxNode) => {
    const root = rootName(node, code);
    if (root) changed.add(root);
  };
  // 자기 이름은 바깥에서 만든 것이므로 빼고 안쪽만 본다.
  for (const child of children(scope)) if (!FUNCTIONS.has(child.name)) visit(child);
  return { locals, changed };
}

/**
 * equal(total([1, 2]), 3)이 틀렸을 때 "total([1, 2]) = 2 (기대한 값 3)"이라고 알려 주도록,
 * 비교한 식의 글과 그 자리에서 이름의 값을 읽는 함수를 마지막 인자로 붙인다. 채점 코드가 학습자의 반복자를 펼칠 때도 끝나지 않는 것을 막는다.
 */
export function prepareJsTests(tests: string): string {
  const tree = parser.parse(tests);
  if (hasError(tree)) return tests;
  const insertions: Insertion[] = [];
  const scopes = new Map<string, ReturnType<typeof localsOf>>();
  tree.iterate({
    enter({ name, node }) {
      if (name !== "CallExpression" || node.firstChild?.name !== "VariableName") return;
      const at = LABEL_AT[tests.slice(node.firstChild.from, node.firstChild.to)];
      const list = node.getChild("ArgList");
      if (at === undefined || !list?.lastChild) return;
      const given = children(list).filter((child) => !isPunctuation(child) && !COMMENTS.has(child.name));
      if (given.length === 0 || given.length > at) return;
      const locals: Record<string, string | null> = {};
      const kept = new Set<string>();
      for (let scope: SyntaxNode | null = node.parent; scope; scope = scope.parent) {
        if (!FUNCTIONS.has(scope.name)) continue;
        const key = `${scope.name}:${scope.from}`;
        const found = scopes.get(key) ?? localsOf(scope, tests);
        scopes.set(key, found);
        found.changed.forEach((word) => kept.add(word));
        found.locals.forEach((origin, word) => {
          if (!(word in locals)) locals[word] = origin;
        });
      }
      kept.forEach((word) => delete locals[word]);
      const text = JSON.stringify(tests.slice(given[0].from, given[0].to));
      insertions.push({
        at: list.lastChild.from,
        text: `${", undefined".repeat(at - given.length)}, {text: ${text}, locals: ${JSON.stringify(locals)}, see: (__name) => eval(__name)}`,
      });
    },
  });
  return guardLoops(insertAll(tests, insertions));
}
