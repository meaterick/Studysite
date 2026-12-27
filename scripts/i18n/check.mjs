// 번역한 글이 원문과 같은 구조인지 검사한다. 번역하는 동안(작업 파일)과 저장한 뒤(translations/)에 같은 규칙을 쓴다.
// 사용: node scripts/i18n/check.mjs <작업 폴더> <모듈 slug 또는 "모듈/파일" 목록이 든 .txt> [언어 ...]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const TARGETS = ["en", "zh", "es"];

const CODE = /``(?!`).+?(?<!`)``(?!`)|`[^`\n]+`/g;
const MATH = /\$\$[\s\S]+?\$\$|\$[^$\n]+\$/g;
const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]+/g;
const count = (list) => list.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());

function difference(a, b) {
  const [left, right] = [count(a), count(b)];
  const out = [];
  for (const [x, n] of left) if ((right.get(x) ?? 0) < n) out.push(x);
  return out;
}

/** 수식 안의 \text{…}는 번역할 수 있으므로 비워 두고 비교한다. */
const mathShape = (tex) => tex.replace(/\\(text|textbf|textit|mathrm|operatorname|mathbf|mathsf)\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, "\\$1{}").replace(/[가-힣]+/g, "").replace(/\s+/g, "");

const CELLS = (line) => line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).length;

/** 줄마다 제목·목록·표 가운데 무엇인지. 보통 글은 줄을 바꾸어도 뜻이 같아 세지 않는다. */
function outline(text) {
  return text.split("\n").flatMap((line) => {
    const t = line.trim();
    const indent = /^(?: {2,}|\t)/.test(line) ? ">" : "";
    if (/^#{2,3}\s/.test(t)) return [t.match(/^#+/)[0] + (t.match(/\{#[\w-]+\}\s*$/)?.[0].trim() ?? "")];
    if (/^-\s/.test(t)) return [`${indent}-`];
    if (/^\d+\.\s/.test(t)) return [`${indent}${t.match(/^\d+\./)[0]}`];
    if (t.startsWith("|")) return [`|${CELLS(t)}`];
    return [];
  });
}

/** 글 하나를 검사한다. errors는 고쳐야 하고, warnings는 눈으로 확인한다. */
export function checkText(source, text, kind, lang) {
  const errors = [];
  const warnings = [];
  if (!text.trim()) return { errors: ["비어 있음"], warnings };
  if (kind === "math" || kind === "diagram-text") {
    if (kind === "math" && mathShape(source) !== mathShape(text)) errors.push("수식이 달라짐(\\text{…} 안의 글만 바꿀 수 있음)");
    if (kind === "diagram-text" && source.split("\n").length !== text.split("\n").length) errors.push("줄 수가 달라짐");
    if (HANGUL.test(text)) warnings.push("한글이 남음");
    HANGUL.lastIndex = 0;
    return { errors, warnings };
  }
  if (kind === "ui") {
    // 화면 문구: {0}에는 값이, <0/>에는 태그가 들어간다. 자리는 옮겨도 되지만 빠지면 안 된다.
    const holes = (s) => (s.match(/\{\d+\}|<\d+\/>/g) ?? []).sort().join(" ");
    if (holes(source) !== holes(text)) errors.push(`자리표시가 달라짐: 원문 ${holes(source)} 번역 ${holes(text)}`);
    if (/\d+\/>/.test(source) && source.trim().startsWith("<") !== text.trim().startsWith("<") && /^<\d+\/>$/.test(text.trim())) errors.push("글이 없음");
    const korean = text.replace(/["'“‘「（(][^"'”’」）)\n]*["'”’」）)]/g, " ").match(HANGUL) ?? [];
    if (korean.length) errors.push(`한글이 남음: ${korean.slice(0, 5).join(" ")}`);
    if (!source.includes("\n") && text.includes("\n")) errors.push("한 줄 글에 줄바꿈이 들어감");
    if (lang === "zh" && (source.match(/[가-힣]/g) ?? []).length > 6 && !/[\u4e00-\u9fff]/.test(text)) errors.push("중국어가 아님");
    return { errors, warnings };
  }
  const [codeA, codeB] = [source.match(CODE) ?? [], text.match(CODE) ?? []];
  const lostCode = difference(codeA, codeB);
  const newCode = difference(codeB, codeA);
  // 한글이 든 코드는 번역할 수 있다: `(하한, 상한)`처럼 값의 자리를 설명하는 말. 실제 코드에 있는 글자는 번역하는 쪽이 그대로 둔다.
  const korean = lostCode.filter((c) => /[가-힣]/.test(c)).length;
  const fixed = lostCode.filter((c) => !/[가-힣]/.test(c));
  const added = newCode.filter((c) => !source.includes(c.replace(/^`+|`+$/g, "")));
  if (fixed.length) errors.push(`빠지거나 바뀐 코드: ${fixed.slice(0, 4).join("  ")}`);
  if (added.length > korean) errors.push(`원문에 없는 코드: ${added.slice(0, 4).join("  ")}`);
  const [plainA, plainB] = [source.replace(CODE, " "), text.replace(CODE, " ")];
  const [mathA, mathB] = [(plainA.match(MATH) ?? []).map(mathShape), (plainB.match(MATH) ?? []).map(mathShape)];
  const lostMath = difference(mathA, mathB);
  const newMath = difference(mathB, mathA);
  if (lostMath.length) errors.push(`빠지거나 바뀐 수식: ${lostMath.slice(0, 3).join("  ")}`);
  if (newMath.length) errors.push(`원문에 없는 수식: ${newMath.slice(0, 3).join("  ")}`);
  const [restA, restB] = [plainA.replace(MATH, " "), plainB.replace(MATH, " ")];
  const refs = (s) => [...s.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).concat([...s.matchAll(/\[\[(?:lesson|diagram):([a-z0-9-]+)/g)].map((m) => m[1]));
  if (difference(refs(restA), refs(restB)).length || difference(refs(restB), refs(restA)).length) errors.push("링크나 레슨 참조가 달라짐");
  const [lineA, lineB] = [outline(source).join(" "), outline(text).join(" ")];
  if (lineA !== lineB) errors.push(`제목·목록·표의 구조가 달라짐: 원문 [${lineA.slice(0, 90)}] 번역 [${lineB.slice(0, 90)}]`);
  if (!source.includes("\n") && text.includes("\n")) errors.push("한 줄 글에 줄바꿈이 들어감");
  if (kind === "message") {
    const holes = (s) => s.match(/\{[^{}]*\}/g) ?? [];
    if (holes(source).sort().join() !== holes(text).sort().join()) errors.push("중괄호 자리표시가 달라짐");
  }
  const bold = (s) => (s.match(/\*\*/g) ?? []).length;
  if (bold(restB) % 2 && bold(restA) % 2 === 0) errors.push("굵은 글 표시(**)의 짝이 맞지 않음");
  else if (bold(restA) !== bold(restB)) warnings.push(`굵은 글 ${bold(restA) / 2}곳 → ${bold(restB) / 2}곳`);
  const shown = kind === "message" || kind === "test" ? restB.replace(/\{[^{}]*\}/g, " ") : restB;
  const left = shown.match(HANGUL) ?? [];
  const quoted = shown.replace(/["'“‘「『(（《][^"'”’」』)）》\n]*["'”’」』)）》]/g, " ").match(HANGUL) ?? [];
  if (quoted.length) errors.push(`한글이 남음: ${quoted.slice(0, 5).join(" ")}`);
  else if (left.length) warnings.push(`따옴표나 괄호 안에 한글이 남음: ${left.slice(0, 5).join(" ")}`);
  if (lang !== "zh" && /[\u4e00-\u9fff]/.test(restB) && !/[\u4e00-\u9fff]/.test(restA)) errors.push("한자가 섞임");
  if (lang === "zh" && restA.match(HANGUL)?.join("").length > 6 && !/[\u4e00-\u9fff]/.test(restB)) errors.push("중국어가 아님");
  const numbers = (s) => (s.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []);
  const lostNumbers = difference(numbers(restA), numbers(restB)).filter((n) => Number(n) > 10 || n.includes("."));
  if (lostNumbers.length) warnings.push(`숫자 확인: ${lostNumbers.slice(0, 5).join(", ")}`);
  const length = (restA.match(/[가-힣]/g) ?? []).length;
  if (length > 60) {
    const ratio = restB.length / restA.length;
    const [low, high] = lang === "zh" ? [0.35, 1.6] : [1, 4.6];
    if (ratio < low || ratio > high) errors.push(`길이가 원문의 ${ratio.toFixed(2)}배(빠지거나 더한 내용이 있는지 확인)`);
  }
  return { errors, warnings };
}

/** 작업 파일: "@@번호 종류" 줄 다음에 글이 온다. */
export function readSegments(file) {
  const map = new Map();
  let current;
  for (const line of fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n")) {
    const head = line.match(/^@@(\d+)(?:\s+([\w-]+))?\s*$/);
    if (head) map.set(Number(head[1]), (current = { kind: head[2], lines: [] }));
    else current?.lines.push(line);
  }
  return new Map([...map].map(([n, s]) => [n, { kind: s.kind, text: s.lines.join("\n").replace(/^\n+|\s+$/g, "") }]));
}

/** 작업 파일의 이름에 적힌 언어. "loops@es+zh.txt"는 두 언어에만 번역이 없는 글이고, "loops.txt"는 모든 언어에 없는 글이다. */
export const langsOf = (file) => path.basename(file, ".txt").split("@")[1]?.split("+") ?? TARGETS;

export function checkFile(work, module, file, lang) {
  const target = path.join(work, lang, module, file);
  if (!fs.existsSync(target)) return [{ n: 0, level: "error", message: "번역 파일이 없음" }];
  const source = readSegments(path.join(work, "src", module, file));
  const translated = readSegments(target);
  const issues = [];
  let choices = [];
  for (const [n, s] of source) {
    const t = translated.get(n);
    if (!t) {
      issues.push({ n, level: "error", message: "번역이 빠짐" });
      continue;
    }
    const { errors, warnings } = checkText(s.text, t.text, s.kind, lang);
    if (s.kind === "choice") {
      if (choices.some(([a, b]) => a !== s.text && b === t.text)) errors.push("같은 문제의 다른 선택지와 똑같이 번역됨");
      choices.push([s.text, t.text]);
    } else choices = [];
    issues.push(...errors.map((message) => ({ n, level: "error", message })), ...warnings.map((message) => ({ n, level: "warning", message })));
  }
  for (const n of translated.keys()) if (!source.has(n)) issues.push({ n, level: "error", message: "원문에 없는 번호" });
  return issues;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [work, target, ...langs] = process.argv.slice(2);
  const files = target.endsWith(".txt")
    ? fs.readFileSync(target, "utf8").trim().split("\n")
    : fs.readdirSync(path.join(work, "src", target)).sort().map((file) => `${target}/${file}`);
  let errors = 0;
  for (const file of files)
    for (const lang of langsOf(file).filter((l) => !langs.length || langs.includes(l))) {
      const issues = checkFile(work, path.dirname(file), path.basename(file), lang);
      errors += issues.filter((i) => i.level === "error").length;
      for (const i of issues) console.log(`${i.level === "error" ? "오류" : "확인"} ${lang}/${file} @@${i.n}: ${i.message}`);
    }
  console.log(errors ? `오류 ${errors}개` : "오류 없음");
  process.exitCode = errors ? 1 : 0;
}
