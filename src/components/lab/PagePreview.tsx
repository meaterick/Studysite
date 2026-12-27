"use client";

import { useEffect, useRef, useState } from "react";
import CellOutputs from "@/components/assignment/CellOutputs";
import type { CodeLang, PageParts } from "@/content/types";
import { RunText, loadRuntimeMessages, trHere, trRun } from "@/i18n/client";
import { composePage, type PageSource } from "@/lib/jsJob";
import type { OpenPage } from "@/lib/jsRunner";
import { appendOutput, type NotebookOutput } from "@/lib/notebook";

const MIN_HEIGHT = 72;
const MAX_HEIGHT = 420;
const TYPING_PAUSE_MS = 300;

/** 폭에 따라 모양이 달라지는 코드. 이런 화면에만 폭을 바꾸는 단추를 둔다. */
const RESPONSIVE = /@media|@container|auto-fi(?:t|ll)|flex-wrap|flex-flow|clamp\(|\dvw/;
const WIDTHS = [
  { label: "휴대폰", width: 360 },
  { label: "태블릿", width: 768 },
  { label: "PC", width: 1200 },
];

/** 입력이 멈춘 뒤의 화면. 처음 한 번은 바로 보여 준다. */
export function useLivePage(lang: CodeLang, code: string, given: PageParts | undefined, ready: boolean): PageSource | null {
  const [page, setPage] = useState<PageSource | null>(null);
  const first = useRef(true);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(
      () => {
        first.current = false;
        setPage(composePage(lang, code, given));
      },
      first.current ? 0 : TYPING_PAUSE_MS,
    );
    return () => clearTimeout(timer);
  }, [lang, code, given, ready]);
  return page;
}

/** 학습자의 출력이 아니라, 연습 화면이 막은 동작을 알리는 줄 */
const REPORTED = /^\[(?:폼 제출|링크 이동|알림 창|확인 창|입력 창)\].*$/gm;

const sameButCss = (a: PageSource, b: PageSource) => a.html === b.html && JSON.stringify(a.scripts) === JSON.stringify(b.scripts);

/**
 * 웹 페이지를 보여 주는 칸. page가 새 값이 될 때마다 새 화면을 보이지 않게 연 뒤, 다 그려지면 바꾸어 깜빡이지 않게 한다.
 * 화면은 출처가 없는 프레임 안에서 살아 있으므로 학습자가 누르고 입력할 수 있다.
 */
export default function PagePreview({
  page,
  learner,
}: {
  page: PageSource | null;
  /** 학습자가 고치는 HTML·CSS. 브라우저가 말없이 건너뛴 실수를 찾아 알려 준다. */
  learner?: { html?: string; css?: string };
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const shown = useRef<{ open: OpenPage; page: PageSource } | null>(null);
  const learnerRef = useRef(learner);
  const [outputs, setOutputs] = useState<NotebookOutput[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [height, setHeight] = useState(MIN_HEIGHT);
  const [width, setWidth] = useState<number | null>(null);
  const [room, setRoom] = useState(0);

  useEffect(() => {
    learnerRef.current = learner;
  }, [learner]);

  useEffect(() => {
    if (!page) return;
    let current = true;
    let next: OpenPage | null = null;
    void Promise.all([import("@/lib/jsRunner"), loadRuntimeMessages()]).then(([{ openPage, pageProblems }]) => {
      if (!current || !hostRef.current) return;
      const check = () => setProblems(learnerRef.current ? pageProblems(learnerRef.current) : []);
      // CSS만 바뀌었으면 화면을 다시 만들지 않는다. 입력해 둔 값과 스크롤 위치가 남는다.
      if (shown.current && sameButCss(shown.current.page, page)) {
        shown.current.open.restyle(page.css ?? "");
        shown.current.page = page;
        check();
        return;
      }
      let collected: NotebookOutput[] = [];
      let tall = MIN_HEIGHT;
      let visible = false;
      const add = (output: NotebookOutput) => {
        collected = appendOutput(collected, output);
        if (visible) setOutputs(collected);
      };
      const open = openPage(hostRef.current, page, {
        onStream: (name, text) => add({ type: "stream", name, text: text.replace(REPORTED, (line) => trRun(trHere, line)) }),
        onError: (text) => add({ type: "error", text: trRun(trHere, text) }),
        onHeight: (value) => {
          tall = value;
          if (visible) setHeight(value);
        },
      });
      next = open;
      open.frame.className = "absolute inset-0 h-full w-full border-0 bg-white opacity-0";
      void open.opened.then((end) => {
        if (!current) return;
        shown.current?.open.close();
        shown.current = end === "done" ? { open, page } : null;
        open.frame.classList.remove("opacity-0");
        visible = true;
        setOutputs(collected);
        setHeight(tall);
        check();
      });
    });
    return () => {
      current = false;
      if (next && shown.current?.open !== next) next.close();
    };
  }, [page]);

  useEffect(() => () => {
    shown.current?.open.close();
    shown.current = null;
  }, []);

  const responsive = !!page && RESPONSIVE.test(`${page.css ?? ""}${page.html ?? ""}`);
  useEffect(() => {
    const box = boxRef.current;
    if (!box || !responsive) return;
    const observer = new ResizeObserver(() => setRoom(box.clientWidth));
    observer.observe(box);
    return () => observer.disconnect();
  }, [responsive]);

  const chosen = responsive ? width : null;
  const scale = chosen && room ? Math.min(1, room / chosen) : 1;
  const tall = Math.min(Math.max(height, MIN_HEIGHT), MAX_HEIGHT / scale);

  return (
    <div className="border-t border-[var(--border-hairline)]">
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-2 bg-[var(--surface-card)] pl-3.5 pr-2">
        <span className="text-2xs text-ink-muted">화면</span>
        {responsive && (
          <div role="radiogroup" aria-label="화면 폭" className="flex gap-0.5 py-1 pointer-coarse:py-0.5">
            {[{ label: "맞춤", width: null }, ...WIDTHS].map((w) => (
              <button
                key={w.label}
                type="button"
                role="radio"
                aria-checked={chosen === w.width}
                title={w.width ? `폭 ${w.width}px` : "이 칸의 폭"}
                onClick={() => setWidth(w.width)}
                className={`rounded-md px-2 py-0.5 text-2xs transition pointer-coarse:min-h-10 pointer-coarse:min-w-11 pointer-coarse:px-2.5 pointer-coarse:text-[13px] ${chosen === w.width ? "bg-[var(--surface-card-2)] font-semibold text-ink" : "text-ink-muted hover:text-ink"}`}
              >
                {w.label}
                {w.width && <span className="ml-1 font-mono text-[10px] tabular-nums opacity-70 max-sm:hidden">{w.width}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
      <div ref={boxRef} className={`overflow-hidden ${chosen ? "bg-[var(--surface-card-2)]" : "bg-white"}`} style={{ height: tall * scale }}>
        <div
          ref={hostRef}
          className="relative mx-auto bg-white"
          style={{ width: chosen ?? "100%", height: tall, ...(scale < 1 && { transform: `scale(${scale})`, transformOrigin: "0 0" }) }}
        />
      </div>
      <CellOutputs outputs={outputs} />
      {problems.length > 0 && (
        <ul className="space-y-1 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2.5 text-xs text-[var(--status-serious)]">
          {problems.map((problem) => (
            <li key={problem} className="break-words">
              <RunText text={problem} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
