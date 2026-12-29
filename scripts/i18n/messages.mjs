// 화면 코드에 적힌 한국어 문구를 뽑아 src/i18n/messages/<언어>/<묶음>.json을 맞춘다. 쓰지 않는 문구는 지우고, 번역이 없는 문구를 알려 준다.
// 사용: npm run i18n:messages                    지금 상태를 검사만 한다(번역이 없거나 안 쓰는 문구가 있으면 실패).
//       npm run i18n:messages -- <작업 폴더>      작업 폴더의 번역을 저장한다. 새 작업 폴더면 번역이 없는 문구를 <작업 폴더>/src/ui/<파일>.txt로 적는다.
// 문구의 키는 src/i18n/jsx/localize.ts가 화면을 그릴 때 만드는 키와 같아야 한다.
//
// 묶음: client 브라우저에서 실행하는 화면 · server 서버에서만 그리는 화면 · figures 서버에서 그리는 그림
//       runtime 코드의 실행 오류와 채점 설명 · 나머지는 조작하는 그림 파일 하나마다 하나
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { TARGETS, checkText, readSegments } from "./check.mjs";

const root = path.join(import.meta.dirname, "../..");
const store = path.join(root, "src/i18n/messages");
const HANGUL = /[가-힣]/;

// ─── 어느 파일의 문구인가 ─────────────────────────────────────────────────

/** 한국어로만 두는 화면과, 화면에 글을 내보내지 않는 파일 */
const KOREAN_ONLY = /^src\/(?:app\/(?:operator|api\/auth)|components\/security|lib\/(?:security|db|googleOAuth|userStore|operatorStats)|content\/(?:modules|curriculum|validate|course)|i18n)\b/;
/** 서버 액션이 돌려주는 문구. 브라우저의 화면이 보여 준다. */
const RETURNED = ["src/lib/rateLimit.ts", "src/lib/diskGuard.ts", "src/lib/companion/engine.ts"];
/** 코드를 실행하고 채점하는 파일. 문구가 학습자의 언어로 쓴 프로그램 안에도 있다. 줄마다 번역하므로 키도 줄마다 하나다(src/i18n/client.tsx의 trRun). */
const RUNTIME = /^src\/lib\/(?:pyDiagnostics|cDiagnostics|jsDiagnostics|labFeedback|labHarness|jsHarness|cHarness|cRuntime|riscvPy)\.ts$/;

/** 위의 파일을 부르는 파일. 실행하지 못한 까닭을 적는데, 화면에 바로 나오기도 하고 실행 결과에 섞여 나오기도 한다. */
const RUNNER = /^src\/lib\/(?:cRunner|jsRunner|pyRunner|codeRuntime|autoTests)\.ts$/;
const RUNTIME_WORKERS = ["public/pyodide-worker.js", "public/js-worker.js", "public/c-worker.js"];

function openProgram() {
  const config = ts.readConfigFile(path.join(root, "tsconfig.json"), ts.sys.readFile).config;
  const { options } = ts.parseJsonConfigFileContent({ ...config, include: [], files: [] }, ts.sys, root);
  const files = ts.sys.readDirectory(path.join(root, "src"), [".ts", ".tsx"]);
  return ts.createProgram(files, { ...options, noEmit: true });
}

function graph(program) {
  const options = program.getCompilerOptions();
  const name = (file) => path.relative(root, file).split(path.sep).join("/");
  const nodes = new Map();
  for (const source of program.getSourceFiles()) {
    const id = name(source.fileName);
    if (!id.startsWith("src/")) continue;
    const links = [];
    const lazy = [];
    const visit = (node) => {
      const from = (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && !node.isTypeOnly && !node.importClause?.isTypeOnly && node.moduleSpecifier;
      const called = ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0];
      const spec = from || called;
      if (spec && ts.isStringLiteral(spec)) {
        const found = ts.resolveModuleName(spec.text, source.fileName, options, ts.sys).resolvedModule?.resolvedFileName;
        if (found && !found.includes("node_modules")) (called ? lazy : links).push(name(found));
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    const first = source.statements[0];
    const directive = first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) ? first.expression.text : "";
    nodes.set(id, { source, links, lazy, directive });
  }
  return nodes;
}

function reach(nodes, starts, stop = () => false) {
  const seen = new Set();
  const queue = [...starts];
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id) || !nodes.has(id) || KOREAN_ONLY.test(id) || RUNTIME.test(id)) continue;
    seen.add(id);
    if (stop(id)) continue;
    const { links, lazy } = nodes.get(id);
    queue.push(...links, ...(id.endsWith("diagrams/lazy.tsx") ? [] : lazy));
  }
  return seen;
}

/** 묶음 이름 → 파일 목록 */
export function groupsOf(nodes) {
  const isServerAction = (id) => nodes.get(id).directive === "use server";
  const pages = [...nodes.keys()].filter((id) => id.startsWith("src/app/") && !KOREAN_ONLY.test(id));
  const all = reach(nodes, pages);
  const lazyFigures = [...new Set(nodes.get("src/components/diagrams/lazy.tsx").lazy)];
  const client = reach(nodes, [...all].filter((id) => nodes.get(id).directive === "use client"), isServerAction);
  for (const id of RETURNED) client.add(id);
  const groups = new Map([["client", [...client]]]);
  for (const id of lazyFigures) groups.set(path.basename(id, ".tsx"), [...reach(nodes, [id], isServerAction)].filter((x) => !client.has(x)));
  const rest = [...all].filter((id) => !client.has(id));
  groups.set("figures", rest.filter((id) => id.startsWith("src/components/diagrams/")));
  groups.set("server", rest.filter((id) => !id.startsWith("src/components/diagrams/")));
  groups.set("runtime", [...nodes.keys()].filter((id) => RUNTIME.test(id) || RUNNER.test(id)).concat(RUNTIME_WORKERS));
  return groups;
}

// ─── 문구의 키 ───────────────────────────────────────────────────────────

const HOLE = Symbol("값");
const TAG = Symbol("태그");
const MOST = 24;

const product = (lists) => lists.reduce((all, list) => all.flatMap((a) => list.map((b) => [...a, ...b])).slice(0, MOST), [[]]);
const joined = (parts) => parts.filter((p) => typeof p === "string").join("");
const isKorean = (parts) => HANGUL.test(joined(parts));

const unwrap = (node) => {
  while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node)) node = node.expression;
  return node;
};

/** 글로 쓰이는 식이 가질 수 있는 모양들. 조건에 따라 달라지는 글은 경우마다 하나씩 만든다. */
function shapes(raw, used) {
  const node = unwrap(raw);
  const pick = (list) => {
    // 한국어가 없는 여러 갈래는 값 하나로 본다.
    if (list.length > 1 && !list.some(isKorean)) return [[HOLE]];
    return list;
  };
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    used.add(node);
    return [[node.text]];
  }
  if (ts.isNumericLiteral(node)) return [[node.text]];
  if (ts.isTemplateExpression(node)) {
    used.add(node);
    return product([[[node.head.text]], ...node.templateSpans.flatMap((s) => [pick(shapes(s.expression, used)), [[s.literal.text]]])]);
  }
  if (ts.isConditionalExpression(node)) return pick([...shapes(node.whenTrue, used), ...shapes(node.whenFalse, used)]);
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.PlusToken) {
      const both = [shapes(node.left, used), shapes(node.right, used)];
      if (joinsText(node)) return product(both);
    }
    if (op === ts.SyntaxKind.QuestionQuestionToken || op === ts.SyntaxKind.BarBarToken) return pick([...shapes(node.left, used), ...shapes(node.right, used)]);
    if (op === ts.SyntaxKind.AmpersandAmpersandToken) return pick([[""], ...shapes(node.right, used)]);
  }
  return [[HOLE]];
}

/** 더하기가 글을 잇는 것인가. i + 1처럼 수를 더하는 식은 값 하나다. */
const joinsText = (node) =>
  ts.isStringLiteralLike(node) ||
  ts.isTemplateExpression(node) ||
  (ts.isParenthesizedExpression(node) && joinsText(node.expression)) ||
  (ts.isConditionalExpression(node) && (joinsText(node.whenTrue) || joinsText(node.whenFalse))) ||
  (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken && (joinsText(node.left) || joinsText(node.right)));

function toKey(parts) {
  let [holes, tags] = [0, 0];
  return parts
    .map((p) => (p === HOLE ? `{${holes++}}` : p === TAG ? `<${tags++}/>` : p))
    .join("")
    .trim();
}

const ENTITIES = { nbsp: "\u00a0", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", middot: "·", rarr: "→", larr: "←", hellip: "…", ldquo: "“", rdquo: "”", times: "×", ndash: "–", mdash: "—" };
/** JSX에 적은 글에서 줄바꿈과 들여쓰기를 걷어 낸다(React가 하는 것과 같게). */
function jsxText(raw) {
  const lines = raw.split(/\r?\n/);
  const kept = lines.map((line, i) => (i ? line.replace(/^[ \t]+/, "") : line)).map((line, i) => (i < lines.length - 1 ? line.replace(/[ \t]+$/, "") : line));
  return kept
    .filter(Boolean)
    .join(" ")
    .replace(/&(#\d+|\w+);/g, (whole, name) => (name[0] === "#" ? String.fromCodePoint(Number(name.slice(1))) : (ENTITIES[name] ?? whole)));
}

/** 태그 하나 안의 글과 값과 태그를 늘어놓은 것에서 키를 만든다. localize.ts의 translateChildren과 같은 순서다. */
function childKeys(children) {
  const keys = [];
  const isText = (c) => Array.isArray(c);
  const strip = (c) => !isText(c) && c !== "wordy";
  let [from, to] = [0, children.length];
  while (from < to && strip(children[from])) from++;
  while (to > from && strip(children[to - 1])) to--;
  const middle = children.slice(from, to);
  const parts = middle.flatMap((c) => (isText(c) ? c : c === "none" ? [] : [TAG]));
  if (parts.includes(TAG) && !middle.includes("list")) {
    if (isKorean(parts)) keys.push(toKey(parts));
    return keys;
  }
  for (let i = 0; i < children.length; i++) {
    if (!isText(children[i])) continue;
    let end = i + 1;
    while (end < children.length && isText(children[end])) end++;
    const run = children.slice(i, end).flat();
    if (isKorean(run)) keys.push(toKey(run));
    i = end;
  }
  return keys;
}

const workerSource = (id) => ts.createSourceFile(id, fs.readFileSync(path.join(root, id), "utf8"), ts.ScriptTarget.Latest, true);
const unescape = (text) => text.replace(/\\(.)/g, (_, ch) => (ch === "n" ? "\n" : ch === "t" ? "\t" : ch));

/** 이 함수에 준 글은 화면에 나오지 않는다. */
const NOT_SHOWN = /^(?:Error|TypeError|RangeError|LearnerError|console\.\w+|recordSecurityEvent|.*\.(?:includes|startsWith|endsWith|replace|replaceAll|split|test|match|matchAll|indexOf|localeCompare|exec|has|get))$/;

function keysOf(source, checker) {
  const keys = [];
  const used = new Set();
  // 자유 실행 칸의 시작 코드처럼 주석으로 시작하는 것은 코드이므로 번역하지 않는다.
  const add = (list) => keys.push(...list.filter((k) => HANGUL.test(k) && !/^(?:#|\/\/|<!--)/.test(k)));

  /** 태그 안에 적은 것 하나가 될 수 있는 모양들: 글(배열), "wordy" 글이 든 태그, "plain" 글이 없는 태그, "list" 배열, "none" 없음 */
  const childShapes = (child) => {
    if (ts.isJsxText(child)) return [[jsxText(child.text)]];
    if (ts.isJsxSelfClosingElement(child)) return ["plain"];
    if (ts.isJsxElement(child) || ts.isJsxFragment(child)) return [child.children.some((c) => !ts.isJsxText(c) || jsxText(c.text)) ? "wordy" : "plain"];
    if (!child.expression) return ["none"];
    return expressionShapes(child.expression);
  };
  const expressionShapes = (raw) => {
    const node = unwrap(raw);
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)) return childShapes(node);
    if (ts.isConditionalExpression(node)) return distinct([...expressionShapes(node.whenTrue), ...expressionShapes(node.whenFalse)]);
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return distinct(["none", ...expressionShapes(node.right)]);
    if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node) || ts.isBinaryExpression(node)) return shapes(node, used);
    return typeShapes(checker.getTypeAtLocation(node));
  };
  const distinct = (list) => {
    const seen = new Map(list.map((x) => [Array.isArray(x) ? toKey(x) : `#${x}`, x]));
    const texts = [...seen.values()].filter(Array.isArray);
    if (texts.length > 1 && !texts.some(isKorean)) return [[HOLE], ...[...seen.values()].filter((x) => !Array.isArray(x))];
    return [...seen.values()];
  };
  const typeShapes = (type) => {
    const members = type.isUnion() ? type.types : [type];
    const out = new Set();
    for (const t of members) {
      if (t.flags & (ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike)) out.add("text");
      else if (t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.BooleanLike | ts.TypeFlags.Void)) out.add("none");
      else if (checker.isArrayType(t) || checker.isTupleType(t)) out.add("list");
      else out.add("wordy");
    }
    return [...out].map((x) => (x === "text" ? [HOLE] : x));
  };

  const element = (node) => {
    const opening = ts.isJsxElement(node) ? node.openingElement : undefined;
    if (opening?.attributes.properties.some((a) => a.name?.getText() === "translate")) return;
    const children = node.children.filter((c) => !(ts.isJsxText(c) && !jsxText(c.text)) && !(ts.isJsxExpression(c) && !c.expression));
    if (children.length === 0) return;
    const options = children.map(childShapes);
    if (children.length === 1) return add(options[0].filter(Array.isArray).map(toKey));
    let combos = [[]];
    for (const option of options) combos = combos.flatMap((a) => option.map((b) => [...a, b])).slice(0, MOST);
    for (const combo of combos) add(childKeys(combo));
  };

  const visit = (node) => {
    if (ts.isTypeNode(node) || ts.isImportDeclaration(node)) return;
    if (ts.isJsxElement(node) || ts.isJsxFragment(node)) element(node);
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const name = node.expression.getText();
      if (NOT_SHOWN.test(name)) return ts.isPropertyAccessExpression(node.expression) ? visit(node.expression) : undefined;
      if (name === "josa") return node.arguments[0] && visit(node.arguments[0]);
    }
    if (ts.isFunctionDeclaration(node) && node.name?.text === "josa") return;
    if (ts.isPropertyAssignment(node)) {
      // 그림은 목록의 이름을 그대로 단추나 표에 보인다({ "하나씩 도착": … }).
      if (/\/components\/diagrams\//.test(source.fileName) && (ts.isStringLiteral(node.name) || ts.isIdentifier(node.name))) add([node.name.text]);
      return visit(node.initializer);
    }
    if (ts.isElementAccessExpression(node)) return visit(node.expression);
    if (ts.isCaseClause(node)) return node.statements.forEach(visit);
    if (ts.isBinaryExpression(node)) {
      const op = node.operatorToken.kind;
      if (op === ts.SyntaxKind.EqualsEqualsEqualsToken || op === ts.SyntaxKind.ExclamationEqualsEqualsToken) return [node.left, node.right].forEach((x) => ts.isStringLiteralLike(x) || visit(x));
    }
    const textual = ts.isStringLiteralLike(node) || ts.isTemplateExpression(node) || (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken);
    if (textual && !used.has(node)) {
      const mine = new Set();
      const list = shapes(node, mine);
      // 더하기가 숫자 계산이면 글이 아니다.
      if ([...mine].some((x) => !used.has(x))) {
        mine.forEach((x) => used.add(x));
        add(list.filter(isKorean).map(toKey));
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return [...new Set(keys)];
}

/** 프로그램 안에서 만든 가짜 서버의 자료와 정규식처럼 화면 문구가 아닌 것 */
const isData = (node) => {
  for (let at = node; at.parent; at = at.parent) if (ts.isPropertyAssignment(at.parent) && /^(?:todos|users|teams|words|json|text|name|title)$/.test(at.parent.name.getText())) return true;
  return false;
};

/** 코드를 실행하고 채점하는 파일의 문구. 그 안에 적은 Python, C, JavaScript 프로그램에서도 뽑는다. */
function runtimeKeys(source) {
  const keys = new Set();
  const add = (parts) => {
    for (const line of parts.flatMap((p) => (typeof p === "string" ? p.split(/(\n)/) : [p])).reduce((lines, p) => (p === "\n" ? lines.push([]) : lines.at(-1).push(p), lines), [[]])) {
      // 정규식으로 바꾸어 넣는 글의 $1도 값이다.
      const key = toKey(line.flatMap((p) => (typeof p === "string" ? p.split(/(\$\d)/).map((x, i) => (i % 2 ? HOLE : x)) : [p])));
      if (HANGUL.test(key) && !/^<.*>$|^throw /.test(key)) keys.add(key);
    }
  };
  const program = (text) => {
    if (/cRuntime|cHarness/.test(source.fileName)) {
      for (const [, body] of text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").matchAll(/"((?:[^"\\\n]|\\.)*)"/g))
        add(unescape(body).replaceAll("%%", "\0").split(/(%(?:\.\*)?[-\d.]*(?:ll|l|h)?[dusxcf]|@[AF]%u@)/).map((p, i) => (i % 2 ? HOLE : p.replaceAll("\0", "%"))));
    } else if (/labHarness|labFeedback|riscvPy/.test(source.fileName)) {
      for (const [, , body] of text.replace(/"""[\s\S]*?"""/g, "").replace(/^\s*#.*$/gm, "").matchAll(/(f?)"((?:[^"\\\n]|\\.)*)"/g)) add(unescape(body).split(/(\{[^{}]*\})/).map((p, i) => (i % 2 ? HOLE : p)));
    } else walk(ts.createSourceFile("program.js", text, ts.ScriptTarget.Latest, true));
  };
  const walk = (file) => {
    const used = new Set();
    const visit = (node) => {
      const textual = ts.isStringLiteralLike(node) || ts.isTemplateExpression(node) || (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken);
      if (textual && !used.has(node)) {
        const mine = new Set();
        const list = shapes(node, mine);
        const long = [...mine].filter((x) => x.getText().split("\n").length > 12);
        if ([...mine].every((x) => used.has(x))) return ts.forEachChild(node, visit);
        mine.forEach((x) => used.add(x));
        if (long.length) long.forEach((x) => program(ts.isStringLiteralLike(x) && !ts.isTaggedTemplateExpression(x.parent) ? x.text : x.getText().slice(1, -1).replace(/\$\{[^}]*\}/g, "0")));
        else if (!isData(node)) list.filter(isKorean).forEach(add);
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  };
  walk(source);
  return [...keys];
}

/** 묶음 이름 → 키 → 처음 나온 파일 */
export function collect() {
  const program = openProgram();
  const nodes = graph(program);
  const checker = program.getTypeChecker();
  const byFile = new Map();
  const groups = new Map();
  for (const [group, files] of groupsOf(nodes)) {
    const keys = new Map();
    for (const id of files.sort()) {
      if (!byFile.has(id)) byFile.set(id, group === "runtime" && !RUNNER.test(id) ? runtimeKeys(nodes.get(id)?.source ?? workerSource(id)) : keysOf(nodes.get(id).source, checker));
      for (const key of byFile.get(id)) if (!keys.has(key)) keys.set(key, id);
    }
    groups.set(group, keys);
  }
  return groups;
}

// ─── 저장 ────────────────────────────────────────────────────────────────

const read = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {});

function main(work) {
  const groups = collect();
  const problems = [];
  const wanted = new Map();
  for (const lang of TARGETS) {
    const files = fs.existsSync(path.join(store, lang)) ? fs.readdirSync(path.join(store, lang)) : [];
    const known = Object.assign({}, ...files.map((f) => read(path.join(store, lang, f))));
    if (work) {
      const dir = path.join(work, "src/ui");
      for (const file of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
        const target = path.join(work, lang, "ui", file);
        if (!fs.existsSync(target)) continue;
        const texts = readSegments(target);
        for (const [n, s] of readSegments(path.join(dir, file))) {
          const text = texts.get(n)?.text;
          if (text === undefined) continue;
          // 실험이 값으로 쓰는 한글("안녕"의 바이트)처럼 그대로 보여야 하는 글은 "="로 적는다.
          const { errors } = text === "=" ? { errors: [] } : checkText(s.text, text, s.kind, lang);
          if (errors.length) console.log(`저장하지 않음 ${lang}/ui/${file} @@${n}: ${errors[0]}`);
          // 조사처럼 번역할 것이 없는 글은 "-"로 적는다.
          else known[s.text] = text === "-" ? "" : text === "=" ? s.text : text;
        }
      }
    }
    for (const [group, keys] of groups) {
      const file = path.join(store, lang, `${group}.json`);
      const before = read(file);
      const messages = {};
      for (const [key, from] of keys) {
        if (known[key] !== undefined) messages[key] = known[key];
        else {
          problems.push(`${lang}/${group} 번역 없음: ${key.slice(0, 80)} (${from})`);
          wanted.set(key, { from, langs: [...new Set([...(wanted.get(key)?.langs ?? []), lang])] });
        }
      }
      for (const key of Object.keys(before)) if (!keys.has(key)) problems.push(`${lang}/${group} 쓰지 않음: ${key.slice(0, 80)}`);
      if (work) {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, `${JSON.stringify(messages, null, 1)}\n`);
      }
    }
    if (work) for (const f of files) if (!groups.has(f.slice(0, -5))) fs.rmSync(path.join(store, lang, f));
  }
  if (!work) {
    problems.slice(0, 40).forEach((p) => console.log(p));
    console.log(problems.length ? `화면 문구 ${problems.length}건을 확인하십시오.` : "화면 문구: 빠진 번역 없음");
    process.exitCode = problems.length ? 1 : 0;
    return;
  }
  console.log([...groups].map(([g, keys]) => `${g} ${keys.size}`).join(" · "));
  const dir = path.join(work, "src/ui");
  if (fs.existsSync(dir)) return console.log(`번역이 없는 문구 ${wanted.size}개. 새로 번역하려면 새 작업 폴더를 지정하십시오.`);
  fs.mkdirSync(dir, { recursive: true });
  const byFile = Map.groupBy(wanted, ([, { from, langs }]) => path.basename(from).replace(/\.tsx?$/, "") + (langs.length === TARGETS.length ? "" : `@${langs.join("+")}`));
  for (const [name, list] of byFile) fs.writeFileSync(path.join(dir, `${name}.txt`), list.map(([key], i) => `@@${i + 1} ui\n${key}\n`).join(""));
  console.log(`번역할 문구 ${wanted.size}개(${[...wanted.keys()].join("").length}자), 파일 ${byFile.size}개`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv[2]);
