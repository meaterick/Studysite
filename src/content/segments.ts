import type { AssignmentSource, Exercise, LessonSource, ModuleSource } from "./types";

// 학습 자료에서 번역하는 글이 어디에 있는지 정한다. 번역할 글을 뽑는 스크립트(scripts/i18n)와 번역을 입히는 화면(localize.ts)이
// 같은 함수를 쓰므로 뽑은 글과 바꾸는 글이 어긋나지 않는다. 코드(시작 코드, 채점 코드, 답, 출력)와 정답은 번역하지 않는다.

export type SegmentKind =
  | "title" | "goal" | "why" | "summary" | "objective" | "text" | "math" | "diagram-text" | "image" | "question" | "choice" | "explanation"
  | "hint" | "point" | "reference" | "label" | "test" | "message";

/** 글 하나를 받아 바꾼 글을 돌려준다. 바꾸지 않으면 받은 글을 그대로 돌려준다. */
export type MapText = (text: string, kind: SegmentKind) => string;

export const hasHangul = (text: string) => /[가-힣]/.test(text);

/** 원문이 바뀌면 달라지는 짧은 키(cyrb53). 끝의 빈칸은 세지 않는다. 번역은 이 키로 찾으므로, 고친 원문에 예전 번역이 붙지 않는다. */
export function textKey(source: string): string {
  const text = source.trimEnd();
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    a = Math.imul(a ^ ch, 2654435761);
    b = Math.imul(b ^ ch, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** 울타리(```) 가운데 안의 글을 번역하는 것. 나머지는 코드나 코드의 출력이다. */
const FENCE_KINDS: Record<string, SegmentKind> = { math: "math", formula: "diagram-text", text: "diagram-text" };
const IMAGE_TEXT = /^(\s*(?:alt|caption|credit):\s*)(.*)$/;

/** 마크다운에서 글만 바꾼다. 빈 줄로 나뉜 문단·목록·표·제목이 한 단위이고, 코드 울타리와 그림 표시는 그대로 둔다. */
export function mapMarkdown(source: string, map: MapText, kind: SegmentKind = "text"): string {
  const lines = source.split("\n");
  const out: string[] = [];
  let buffer: string[] = [];
  const flush = () => {
    if (buffer.length === 0) return;
    const text = buffer.join("\n");
    out.push(hasHangul(text) ? map(text, kind) : text);
    buffer = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const fence = trimmed.match(/^```([\w-]*)$/);
    if (fence) {
      flush();
      out.push(lines[i]);
      const inside: string[] = [];
      for (i++; i < lines.length && lines[i].trim() !== "```"; i++) inside.push(lines[i]);
      const body = inside.join("\n");
      if (fence[1] === "image") {
        out.push(...inside.map((line) => line.replace(IMAGE_TEXT, (whole, head: string, text: string) => (hasHangul(text) ? head + map(text, "image") : whole))));
      } else if (FENCE_KINDS[fence[1]] && hasHangul(body)) out.push(map(body, FENCE_KINDS[fence[1]]));
      else out.push(...inside);
      if (i < lines.length) out.push(lines[i]);
      continue;
    }
    const callout = trimmed.match(/^:::(\w+)\s+(.+)$/);
    if (callout) {
      flush();
      out.push(`:::${callout[1]} ${hasHangul(callout[2]) ? map(callout[2], "title") : callout[2]}`);
    } else if (trimmed === "" || trimmed.startsWith(":::") || /^\[\[diagram:[a-z0-9-]+\]\]$/i.test(trimmed)) {
      flush();
      out.push(lines[i]);
    } else buffer.push(lines[i]);
  }
  flush();
  return out.join("\n");
}

// 채점 코드에서 화면에 나오는 글: 항목 이름과, 조건이 맞지 않을 때의 설명. 화면에 나올 때 번역으로 바꾸며 채점 코드는 고치지 않는다.

const TEST_NAME = /^[ \t]*(?:@test|TEST|test)\(\s*(["'`])((?:\\.|(?!\1).)*)\1/;
/** 설명을 적는 함수와 그 설명이 몇 번째 인자인지(0부터) */
const CHECK_CALL = /^(?:await )?(CHECK\w*|ok|equal|near|sameColor|raise AssertionError)\((.*)\);?\s*(?:\/\/.*)?$/;
const noteAt = (name: string) => (name === "raise AssertionError" || name === "CHECK_NO_LEAK" ? 0 : name === "ok" || name === "CHECK" ? 1 : name === "near" ? 3 : 2);
const PYTHON_NOTE = /^assert .*?, *f?(["'])((?:\\.|(?!\1).)*[가-힣](?:\\.|(?!\1).)*)\1\s*$/;
const ONE_STRING = /^f?(["'])((?:\\.|(?!\1).)*)\1$/;

/** 따옴표와 괄호 밖에 있는 기호에서 나눈다. */
function splitOutside(code: string, mark: "," | "+"): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (ch === '"' || ch === "'" || ch === "`") {
      for (i++; i < code.length && code[i] !== ch; i++) if (code[i] === "\\") i++;
    } else if ("([{".includes(ch)) depth++;
    else if (")]}".includes(ch)) depth--;
    else if (ch === mark && depth === 0) {
      parts.push(code.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [...parts, code.slice(start).trim()];
}

/** 설명으로 적은 문자열. "크기: " + size + "px"처럼 이어 붙인 글은 "크기: {size}px"로 적는다. */
function noteText(argument: string | undefined): string | undefined {
  if (!argument) return undefined;
  const parts = splitOutside(argument, "+").map((part) => [part, part.match(ONE_STRING)?.[2]] as const);
  return parts.some(([, text]) => text !== undefined) ? parts.map(([part, text]) => text ?? `{${part.replace(/[{}\n]/g, " ")}}`).join("") : undefined;
}

export function testTexts(tests: string): { text: string; kind: SegmentKind }[] {
  const found: { text: string; kind: SegmentKind }[] = [];
  for (const line of tests.split("\n")) {
    if (!hasHangul(line)) continue;
    const name = line.match(TEST_NAME);
    if (name) {
      found.push({ text: name[2], kind: "test" });
      continue;
    }
    const code = line.trim();
    const call = code.match(CHECK_CALL);
    const note = call ? noteText(splitOutside(call[2], ",")[noteAt(call[1])]) : code.match(PYTHON_NOTE)?.[2];
    if (note) found.push({ text: note, kind: "message" });
  }
  // 값의 자리({idf('노트북')}) 안에만 한글이 있으면 번역할 글이 없다.
  return found.filter((x) => hasHangul(x.text.replace(/\{[^{}]*\}/g, "")));
}

const one = (map: MapText) => (text: string, kind: SegmentKind) => (hasHangul(text) ? map(text, kind) : text);

/** 실습과 과제의 ```text는 프로그램이 출력할 글이라 채점 코드와 똑같아야 한다. */
const keepOutput = (map: MapText): MapText => (text, kind) => (kind === "diagram-text" ? text : map(text, kind));

function mapExercise(e: Exercise, map: MapText): Exercise {
  const f = one(map);
  return { ...e, title: f(e.title, "title"), prompt: mapMarkdown(e.prompt, keepOutput(map)), hints: e.hints.map((h) => mapMarkdown(h, map, "hint")) };
}

export function mapLesson(l: LessonSource, map: MapText): LessonSource {
  const f = one(map);
  return {
    ...l,
    title: f(l.title, "title"),
    goal: f(l.goal, "goal"),
    why: f(l.why, "why"),
    body: mapMarkdown(l.body, map),
    experiment: l.experiment && {
      ...l.experiment,
      title: f(l.experiment.title, "title"),
      instructions: mapMarkdown(l.experiment.instructions, map),
      expected: mapMarkdown(l.experiment.expected, map),
    },
    exercises: l.exercises?.map((e) => mapExercise(e, map)),
    predicts: l.predicts?.map((p) => ({ ...p, question: p.question && f(p.question, "question"), explanation: mapMarkdown(p.explanation, map, "explanation") })),
    checks: l.checks.map((c) => ({
      ...c,
      question: mapMarkdown(c.question, map, "question"),
      choices: c.choices.map((x) => f(x, "choice")),
      explanation: mapMarkdown(c.explanation, map, "explanation"),
    })),
    descriptive: l.descriptive?.map((d) => ({
      ...d,
      question: mapMarkdown(d.question, map, "question"),
      answer: mapMarkdown(d.answer, map),
      keyPoints: d.keyPoints.map((k) => f(k, "point")),
    })),
    references: l.references?.map((r) => ({ ...r, title: f(r.title, "reference"), note: r.note && f(r.note, "reference") })),
  };
}

function mapAssignment(a: AssignmentSource, map: MapText): AssignmentSource {
  const f = one(map);
  return {
    ...a,
    title: f(a.title, "title"),
    summary: mapMarkdown(a.summary, map),
    requirements: a.requirements.map((r) => f(r, "point")),
    tasks: a.tasks.map((t) => ({
      ...t,
      title: f(t.title, "title"),
      instructions: mapMarkdown(t.instructions, keepOutput(map)),
      cells: t.cells.map((c) =>
        c.kind === "code"
          ? { ...c, label: c.label && f(c.label, "label") }
          : { ...c, prompt: mapMarkdown(c.prompt, map), placeholder: c.placeholder && f(c.placeholder, "label"), template: c.template && mapMarkdown(c.template, map) },
      ),
    })),
    rubric: a.rubric.map((r) => ({ ...r, label: f(r.label, "label"), guide: f(r.guide, "point") })),
    autoTests: a.autoTests.map((t) => ({ ...t, title: f(t.title, "test"), hint: t.hint && f(t.hint, "hint") })),
    challenges: a.challenges.map((e) => mapExercise(e, map)),
  };
}

/** 레슨을 뺀 모듈의 글(소개, 목표, 백지 복습, 과제). 운영자만 보는 채점 참고는 번역하지 않는다. */
export function mapModuleHead(m: ModuleSource, map: MapText): ModuleSource {
  const f = one(map);
  return {
    ...m,
    title: f(m.title, "title"),
    summary: f(m.summary, "summary"),
    anchor: mapMarkdown(m.anchor, map),
    objectives: m.objectives.map((o) => f(o, "objective")),
    checkpoint: m.checkpoint && mapMarkdown(m.checkpoint, map),
    recall: m.recall.map((r) => ({ ...r, prompt: mapMarkdown(r.prompt, map, "question"), hint: r.hint && mapMarkdown(r.hint, map, "hint") })),
    assignment: m.assignment && mapAssignment(m.assignment, map),
    references: m.references?.map((r) => ({ ...r, title: f(r.title, "reference"), note: r.note && f(r.note, "reference") })),
  };
}

/** 레슨의 채점 코드에 적힌 글 */
export const exerciseTests = (exercises: Exercise[] | undefined) => (exercises ?? []).flatMap((e) => testTexts(e.tests));
