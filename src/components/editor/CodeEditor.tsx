"use client";

import { useEffect, useRef } from "react";
import { Compartment, EditorState, type Extension } from "@codemirror/state";
import { EditorView, drawSelection, dropCursor, highlightSpecialChars, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { HighlightStyle, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { python } from "@codemirror/lang-python";
import { tags as t } from "@lezer/highlight";
import type { CodeLang } from "@/content/types";
import { cSupport } from "./cLanguage";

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
    fontSize: "13px",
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

export interface CodeEditorProps {
  lang?: CodeLang;
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  onGrade?: () => void;
  readOnly?: boolean;
  minHeight?: number;
  maxHeight?: number;
  ariaLabel?: string;
}

/**
 * CodeMirror 6 기반 경량 코드 편집기.
 * Monaco(25 MB)를 대체하며 키 입력 시 React 옵션 재할당이 없고 모바일 터치 편집에도 안정적이다.
 */
export default function CodeEditor({
  lang = "python",
  value,
  onChange,
  onRun,
  onGrade,
  readOnly = false,
  minHeight = 100,
  maxHeight = 520,
  ariaLabel = "코드 편집기",
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const readOnlyComp = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  const onGradeRef = useRef(onGrade);
  const initialValueRef = useRef(value);
  const initialReadOnlyRef = useRef(readOnly);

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
        EditorView.contentAttributes.of({ "aria-label": ariaLabel }),
        ro.of([EditorState.readOnly.of(initialReadOnlyRef.current), EditorView.editable.of(!initialReadOnlyRef.current)]),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;
    if (loaded instanceof Promise) {
      loaded.then(
        (extension) => {
          if (viewRef.current === view) view.dispatch({ effects: language.reconfigure(extension) });
        },
        () => undefined, // 색만 없을 뿐 편집은 그대로 된다.
      );
    }
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [ariaLabel, lang]);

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
    <div
      ref={hostRef}
      style={{ minHeight, maxHeight }}
      className="cm-code-host overflow-auto [&_.cm-editor]:min-h-[inherit] [&_.cm-scroller]:max-h-[inherit]"
    />
  );
}
