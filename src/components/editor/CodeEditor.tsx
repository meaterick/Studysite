"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Compartment, EditorState, RangeSetBuilder, type Extension } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView, ViewPlugin, type ViewUpdate, drawSelection, dropCursor, highlightSpecialChars, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { HighlightStyle, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { python } from "@codemirror/lang-python";
import { tags as t } from "@lezer/highlight";
import { useTr } from "@/i18n/client";
import type { CodeLang } from "@/content/types";
import { cSupport } from "./cLanguage";
import EditorKeys from "./EditorKeys";

/** 웹 언어는 웹 실습에서만 쓰므로 편집기를 띄운 뒤에 불러온다. */
const web = (lang: "javascript" | "html" | "css") => () => import("./webLanguages").then((m) => m.WEB_LANGUAGES[lang]());
const LANGUAGE: Record<CodeLang, { indent: number; load: () => Extension | Promise<Extension> }> = {
  python: { indent: 4, load: python },
  c: { indent: 4, load: () => cSupport },
  javascript: { indent: 2, load: web("javascript") },
  html: { indent: 2, load: web("html") },
  css: { indent: 2, load: web("css") },
};

// CSS 변수 기반 문법 강조와 에디터 테마: 다크/라이트 전환 시 React 리렌더링이나 깜빡임 없이 즉시 반영된다.
const syntaxStyle = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword], color: "var(--syn-keyword)", fontWeight: "500" },
  { tag: [t.string, t.special(t.string), t.regexp], color: "var(--syn-string)" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "var(--syn-comment)", fontStyle: "italic" },
  { tag: [t.number, t.integer, t.float, t.bool, t.null], color: "var(--syn-number)" },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.className], color: "var(--syn-call)" },
  { tag: [t.standard(t.variableName), t.self, t.special(t.variableName)], color: "var(--syn-builtin)" },
  { tag: t.tagName, color: "var(--syn-keyword)" },
  { tag: t.attributeName, color: "var(--syn-call)" },
  { tag: t.attributeValue, color: "var(--syn-string)" },
  { tag: t.documentMeta, color: "var(--syn-comment)" },
  { tag: [t.operator, t.punctuation], color: "var(--text-secondary)" },
]);

const editorTheme = EditorView.theme({
  "&": {
    backgroundColor: "var(--code-bg)",
    color: "var(--text-primary)",
    // 터치 기기에서는 16px(globals.css). 아이폰은 글자가 그보다 작은 입력란을 누르면 화면을 확대해 버린다.
    fontSize: "var(--editor-font, 13px)",
    fontFamily: "var(--font-mono-code, ui-monospace, monospace)",
  },
  "&.cm-focused": {
    outline: "none",
  },
  ".cm-scroller": {
    fontFamily: "var(--font-mono-code, ui-monospace, monospace)",
    lineHeight: "1.6",
    overflow: "auto",
  },
  ".cm-content": {
    padding: "10px 12px 10px 6px",
    caretColor: "var(--text-primary)",
  },
  ".cm-gutters": {
    backgroundColor: "var(--code-bg)",
    color: "var(--text-muted)",
    borderRight: "1px solid var(--border-hairline)",
    minWidth: "2.5rem",
    userSelect: "none",
  },
  ".cm-lineNumbers .cm-gutterElement": {
    padding: "0 8px 0 6px",
    fontSize: "11.5px",
  },
  // 한글 설명을 낱말 가운데에서 끊지 않는다.
  ".cm-lineWrapping": {
    wordBreak: "keep-all",
  },
  ".cm-activeLine": {
    backgroundColor: "transparent",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "transparent",
    color: "var(--text-primary)",
  },
  ".cm-selectionBackground, ::selection": {
    backgroundColor: "color-mix(in srgb, var(--accent) 24%, transparent) !important",
  },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "var(--text-primary)",
    borderLeftWidth: "1.5px",
  },
  ".cm-matchingBracket": {
    backgroundColor: "color-mix(in srgb, var(--accent) 18%, transparent)",
    outline: "1px solid color-mix(in srgb, var(--accent) 45%, transparent)",
  },
});

/** 휴대폰에서는 줄을 바꾼다. 옆으로 밀어 가며 고치면 줄의 앞뒤를 함께 볼 수 없다. */
const NARROW = "(width < 48rem)";

const hanging = new Map<number, Decoration>();
/** 바뀐 줄이 들여쓰기보다 두 칸 안쪽에서 이어지게 한다. 새 줄로 잘못 읽지 않는다. */
function hangingLine(indent: number): Decoration {
  const depth = Math.min(indent, 16) + 2;
  let line = hanging.get(depth);
  if (!line) hanging.set(depth, (line = Decoration.line({ attributes: { style: `text-indent:-${depth}ch;padding-left:calc(6px + ${depth}ch)` } })));
  return line;
}

const wrapLines: Extension = [
  EditorView.lineWrapping,
  ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = this.indent(view);
      }
      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged) this.decorations = this.indent(update.view);
      }
      indent(view: EditorView): DecorationSet {
        const builder = new RangeSetBuilder<Decoration>();
        for (const { from, to } of view.visibleRanges) {
          for (let at = from; at <= to; ) {
            const line = view.state.doc.lineAt(at);
            builder.add(line.from, line.from, hangingLine(line.text.search(/\S|$/)));
            at = line.to + 1;
          }
        }
        return builder.finish();
      }
    },
    { decorations: (plugin) => plugin.decorations },
  ),
];

export interface CodeEditorProps {
  lang?: CodeLang;
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  onGrade?: () => void;
  /** 화면 키보드 위 단추 줄에 쓸 실행 단추의 이름 */
  runLabel?: string;
  readOnly?: boolean;
  minHeight?: number;
  maxHeight?: number;
  ariaLabel?: string;
}

/**
 * CodeMirror 6 기반 경량 코드 편집기. 키 입력 시 React 옵션 재할당이 없고 모바일 터치 편집에도 안정적이다.
 */
export default function CodeEditor({
  lang = "python",
  value,
  onChange,
  onRun,
  onGrade,
  runLabel = "실행",
  readOnly = false,
  minHeight = 100,
  maxHeight = 520,
  ariaLabel = "코드 편집기",
}: CodeEditorProps) {
  const label = useTr()(ariaLabel);
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const readOnlyComp = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  const onGradeRef = useRef(onGrade);
  const initialValueRef = useRef(value);
  const initialReadOnlyRef = useRef(readOnly);
  const keysRef = useRef<HTMLDivElement>(null);
  /** 손가락으로 쓰는 기기에서 초점이 들어온 편집기. 화면 키보드 위에 단추 줄을 붙인다. */
  const [touched, setTouched] = useState<EditorView | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  useEffect(() => {
    onRunRef.current = onRun;
  }, [onRun]);
  useEffect(() => {
    onGradeRef.current = onGrade;
  }, [onGrade]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const ro = readOnlyComp.current;
    const { indent, load } = LANGUAGE[lang];
    const language = new Compartment();
    const wrapping = new Compartment();
    const narrow = window.matchMedia(NARROW);
    const loaded = load();
    const shortcuts = keymap.of([
      {
        key: "Shift-Enter",
        run: () => {
          if (onRunRef.current) {
            onRunRef.current();
            return true;
          }
          return false;
        },
      },
      {
        key: "Mod-Enter",
        run: () => {
          if (onGradeRef.current) {
            onGradeRef.current();
            return true;
          }
          if (onRunRef.current) {
            onRunRef.current();
            return true;
          }
          return false;
        },
      },
    ]);

    const state = EditorState.create({
      doc: initialValueRef.current,
      extensions: [
        shortcuts,
        lineNumbers(),
        highlightSpecialChars(),
        history(),
        drawSelection(),
        dropCursor(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        indentUnit.of(" ".repeat(indent)),
        EditorState.tabSize.of(indent),
        language.of(loaded instanceof Promise ? [] : loaded),
        syntaxHighlighting(syntaxStyle),
        editorTheme,
        wrapping.of(narrow.matches ? wrapLines : []),
        // 커서가 단추 줄 뒤에 숨지 않게 한다.
        EditorView.coveredMargins.of(() => {
          const bar = keysRef.current;
          return bar?.offsetHeight ? { bottom: (window.visualViewport?.height ?? window.innerHeight) - bar.offsetHeight, elt: bar } : null;
        }),
        EditorView.contentAttributes.of({ "aria-label": label }),
        ro.of([EditorState.readOnly.of(initialReadOnlyRef.current), EditorView.editable.of(!initialReadOnlyRef.current)]),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
          if (update.focusChanged) setTouched(update.view.hasFocus && window.matchMedia("(pointer: coarse)").matches ? update.view : null);
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;
    const onResize = () => view.dispatch({ effects: wrapping.reconfigure(narrow.matches ? wrapLines : []) });
    narrow.addEventListener("change", onResize);
    if (loaded instanceof Promise) {
      loaded.then(
        (extension) => {
          if (viewRef.current === view) view.dispatch({ effects: language.reconfigure(extension) });
        },
        () => undefined, // 색만 없을 뿐 편집은 그대로 된다.
      );
    }
    return () => {
      narrow.removeEventListener("change", onResize);
      view.destroy();
      viewRef.current = null;
      setTouched(null);
    };
  }, [label, lang]);

  // 외부 상태 변경(초기화 버튼·비동기 저장 복원 등)만 에디터 문서에 반영한다.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: readOnlyComp.current.reconfigure([EditorState.readOnly.of(readOnly), EditorView.editable.of(!readOnly)]),
    });
  }, [readOnly]);

  return (
    <>
      {/* 휴대폰에서는 코드 길이만큼 늘려 페이지만 넘긴다. 칸 안을 또 넘기게 하면 코드를 누른 채로는 화면이 내려가지 않는다. */}
      <div
        ref={hostRef}
        style={{ "--min": `${minHeight}px`, "--max": `${maxHeight}px` } as CSSProperties}
        className="cm-code-host max-h-[var(--max)] min-h-[var(--min)] overflow-auto max-md:max-h-none max-md:min-h-24 [&_.cm-editor]:min-h-[inherit] [&_.cm-scroller]:max-h-[inherit]"
      />
      {touched && (
        <EditorKeys
          view={touched}
          lang={lang}
          barRef={keysRef}
          runLabel={runLabel}
          onRun={onRun && !readOnly ? () => onRunRef.current?.() : undefined}
          onGrade={onGrade && !readOnly ? () => onGradeRef.current?.() : undefined}
        />
      )}
    </>
  );
}
