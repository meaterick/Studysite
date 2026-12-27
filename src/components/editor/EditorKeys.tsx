"use client";

import { useEffect, type RefObject } from "react";
import { createPortal } from "react-dom";
import { insertBracket } from "@codemirror/autocomplete";
import { cursorCharLeft, cursorCharRight, indentLess, indentMore, redo, undo } from "@codemirror/commands";
import type { EditorView } from "@codemirror/view";
import Icon, { type IconName } from "@/components/Icon";
import { useKeyboardInset } from "@/components/useKeyboardInset";
import type { CodeLang } from "@/content/types";

/** 화면 키보드에서 두세 번 눌러야 나오는 기호. 그 언어에서 자주 쓰는 차례로 둔다. */
const SYMBOLS: Record<CodeLang, string> = {
  python: `:=()"'[]_{}#+-*/%<>!,.`,
  c: `;(){}"=*&[]<>+-%\\'#!|/_,.`,
  javascript: `(){};="'\`[]<>$+-*/!&|:?._,`,
  html: `<>/="-!#.'&;:`,
  css: `{}:;#.-()%,"'>*@`,
};

const NAMES: Record<string, string> = { "(": "여는 소괄호", ")": "닫는 소괄호", "[": "여는 대괄호", "]": "닫는 대괄호", "{": "여는 중괄호", "}": "닫는 중괄호", "'": "작은따옴표", '"': "큰따옴표", "`": "백틱", _: "밑줄", ",": "쉼표", ".": "마침표", ":": "쌍점", ";": "쌍반점" };

const MOVES: { label: string; icon: IconName; run: (view: EditorView) => boolean }[] = [
  { label: "되돌리기", icon: "undo", run: undo },
  { label: "다시 하기", icon: "redo", run: redo },
  { label: "내어쓰기", icon: "outdent", run: indentLess },
  { label: "들여쓰기", icon: "indent", run: indentMore },
  { label: "커서를 왼쪽으로", icon: "arrowLeft", run: cursorCharLeft },
  { label: "커서를 오른쪽으로", icon: "arrowRight", run: cursorCharRight },
];

/**
 * 휴대폰에서 코드를 고치는 동안 화면 키보드 바로 위에 붙는 단추 줄. 화면 키보드에 없거나 찾기 어려운 기호, 들여쓰기, 커서 옮기기와
 * 실행·채점을 모은다. 화면 키보드가 올라와 있을 때만 보인다(globals.css의 .editor-keys).
 */
export default function EditorKeys({
  view,
  lang,
  barRef,
  runLabel,
  onRun,
  onGrade,
}: {
  view: EditorView;
  lang: CodeLang;
  /** 편집기가 커서를 이 줄 위로 올리는 데 쓴다. */
  barRef: RefObject<HTMLDivElement | null>;
  runLabel: string;
  onRun?: () => void;
  onGrade?: () => void;
}) {
  useKeyboardInset();

  // 키보드가 다 올라온 뒤에 커서가 가려져 있으면 보이는 곳으로 옮긴다.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let timer: ReturnType<typeof setTimeout>;
    const settle = () => {
      clearTimeout(timer);
      timer = setTimeout(() => view.dispatch({ scrollIntoView: true }), 120);
    };
    viewport.addEventListener("resize", settle);
    return () => {
      clearTimeout(timer);
      viewport.removeEventListener("resize", settle);
    };
  }, [view]);

  const insert = (text: string) => {
    const pair = insertBracket(view.state, text);
    if (pair) view.dispatch(pair);
    else view.dispatch(view.state.replaceSelection(text), { scrollIntoView: true, userEvent: "input.type" });
  };
  /** 결과가 보이도록 키보드를 내리고 실행한다. */
  const finish = (run: () => void) => {
    view.contentDOM.blur();
    run();
  };

  return createPortal(
    // 단추를 눌러도 편집기의 초점이 풀리지 않아야 키보드가 내려가지 않는다.
    <div ref={barRef} className="editor-keys" role="toolbar" aria-label="코드 입력 단추" onMouseDown={(e) => e.preventDefault()}>
      <div className="flex items-center">
        {MOVES.map((move) => (
          <button key={move.label} type="button" tabIndex={-1} aria-label={move.label} onClick={() => move.run(view)}>
            <Icon name={move.icon} size={18} />
          </button>
        ))}
        <span className="flex-1" />
        {onRun && (
          <button type="button" tabIndex={-1} className="editor-keys-run" onClick={() => finish(onRun)}>
            {runLabel}
          </button>
        )}
        {onGrade && (
          <button type="button" tabIndex={-1} className="editor-keys-run editor-keys-main" onClick={() => finish(onGrade)}>
            채점
          </button>
        )}
      </div>
      <div className="editor-keys-strip">
        {[...SYMBOLS[lang]].map((symbol) => (
          <button key={symbol} type="button" tabIndex={-1} aria-label={NAMES[symbol] ?? symbol} onClick={() => insert(symbol)}>
            {symbol}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}
