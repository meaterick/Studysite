"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import CodeBlock from "@/components/CodeBlock";
import CellOutputs from "@/components/assignment/CellOutputs";
import { useUserScope } from "@/components/UserScope";
import { useProgressItem } from "@/components/progress/ProgressStore";
import { RunText, loadRuntimeMessages, trHere, trRun } from "@/i18n/client";
import { exerciseKey } from "@/lib/progressIds";
import { useNearScreen } from "@/lib/useNearScreen";
import { revealBelow, useRevealWhenDone } from "@/lib/useRevealWhenDone";
import { useSavedCode } from "@/lib/useSavedCode";
import type { CodeLang, PageParts } from "@/content/types";
import { CODE_RUNTIMES, useCodeRun } from "@/lib/codeRuntime";
import { isCCompilerReady, subscribeCCompilerReady } from "@/lib/cRunner";
import { composePage, showsPage, type PageSource } from "@/lib/jsJob";
import { countTodos, type LabGradeReport, type LabTestResult } from "@/lib/labHarness";
import type { NotebookOutput } from "@/lib/notebook";
import { getExerciseSolution, recordExerciseGrade, recordExerciseHint } from "@/lib/labActions";
import Icon from "@/components/Icon";
import ProgramInput, { useProgramInput } from "@/components/ProgramInput";
import PagePreview, { useLivePage } from "./PagePreview";

const LabEditor = dynamic(() => import("./LabEditor"), {
  ssr: false,
  loading: () => <div className="py-8 text-center text-xs text-ink-muted">편집기를 불러오는 중…</div>,
});

export interface ExerciseView {
  /** 실습 전역 id("레슨id/키" 또는 "과제키/키") */
  id: string;
  lang: CodeLang;
  /** 건너뛰어도 되는 실습 */
  optional?: boolean;
  title: string;
  /** 제목 위의 작은 표시(예: "실습 1", "심화 문제 2") */
  label?: string;
  /** 서버에서 렌더링한 문제 설명 */
  prompt: ReactNode;
  starter: string;
  tests: string;
  /** 화면을 만드는 실습에서 미리 완성해 둔 나머지 부분 */
  page?: PageParts;
  /** 입력을 읽는 프로그램의 입력 칸에 미리 적어 둘 글 */
  stdin?: string;
  /** 실행 인자 칸에 미리 적어 둘 글 */
  args?: string;
  /** 서버에서 렌더링한 단계별 힌트. 정답 코드가 든 힌트에는 코드의 뼈대만 남긴 outline이 있다. */
  hints: { full: ReactNode; outline?: ReactNode }[];
  state: { attempts: number; bestPassed: number; hintsUsed: number; passed: boolean };
  /** 잠겨 있으면 그 이유 */
  locked?: string;
}

/** 정답 코드가 든 힌트는 뼈대를 먼저 보여 주고, 스스로 채워 본 뒤에 코드를 열게 한다. */
function Hint({ order, hint, open }: { order: number; hint: ExerciseView["hints"][number]; open: boolean }) {
  const [opened, setOpened] = useState(false);
  const full = open || opened || !hint.outline;
  return (
    <div className="no-bleed rounded-xl bg-[var(--surface-card-2)] px-4 py-3 text-[13.5px] leading-relaxed text-ink-body max-sm:text-[14.5px]">
      <p className="mb-1 text-2xs font-semibold text-ink-muted">힌트 {order}</p>
      <div>{full ? hint.full : hint.outline}</div>
      {!full && (
        <button type="button" onClick={() => setOpened(true)} className="btn btn-ghost btn-sm -ml-2.5 mt-1 text-xs">
          코드까지 보기
        </button>
      )}
    </div>
  );
}

/** 통과 조건. 채점하면 같은 자리에서 항목마다 결과로 바뀐다. */
function Criteria({ names, results }: { names: string[]; results: LabTestResult[] | null }) {
  const passed = results?.filter((t) => t.ok).length ?? 0;
  // 틀린 항목이 여럿이면 앞에서부터 하나씩 고치도록 첫 항목만 눈에 띄게 한다.
  const firstFailed = results?.findIndex((t) => !t.ok) ?? -1;
  return (
    <>
      <p className={`text-xs font-semibold tabular-nums ${results && passed === results.length ? "text-[var(--status-good)]" : "text-ink"}`}>
        {results ? `${passed}/${results.length} 통과` : "통과 조건"}
      </p>
      <ul className="mt-2 space-y-2 text-[13px] max-sm:text-sm">
        {(results ?? names.map((name): Partial<LabTestResult> & { name: string } => ({ name }))).map((t, i) => (
          <li key={i} className={`flex items-start gap-2 ${t.ok ? "text-[var(--status-good)]" : i === firstFailed ? "text-ink" : "text-ink-secondary"}`}>
            {t.ok === undefined ? (
              <span aria-hidden className="mx-[4.5px] mt-[8px] h-1 w-1 shrink-0 max-sm:mt-[9px] rounded-full bg-[var(--text-muted)]" />
            ) : (
              <Icon name={t.ok ? "check" : "close"} size={13} strokeWidth={2} className={`mt-[3px] shrink-0 ${t.ok ? "" : "text-[var(--status-critical)]"}`} />
            )}
            <div className="min-w-0">
              <RunText text={t.name} />
              {t.ok !== undefined && <span className="sr-only">{t.ok ? " (통과)" : " (미통과)"}</span>}
              {t.message && (
                <p className={`mt-0.5 whitespace-pre-wrap break-words font-mono text-xs ${i === firstFailed ? "text-[var(--status-critical)]" : "text-ink-muted"}`}><RunText text={t.message} /></p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

const PART_NAMES: { part: keyof PageParts; lang: CodeLang; label: string }[] = [
  { part: "html", lang: "html", label: "HTML" },
  { part: "css", lang: "css", label: "CSS" },
  { part: "js", lang: "javascript", label: "JavaScript" },
];

/** 실행이 길어질 때만 참이 된다. 금세 끝나는 실행에서 단추가 깜빡이지 않게 한다. */
function useSlow(busy: boolean): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), 200);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);
  return slow;
}

/**
 * 학습자가 TODO를 직접 채우는 실습 문제. 코드는 브라우저에서만 실행된다.
 * 실행: 내 코드만 실행해 출력 확인 / 채점: 내 코드를 새로 실행한 뒤 채점 코드로 검사.
 */
export default function CodingExercise({ view }: { view: ExerciseView }) {
  const uid = useUserScope();
  const storeKey = `${uid}::lab:${view.id}`;
  const runtime = CODE_RUNTIMES[view.lang];
  const testNames = useMemo(() => runtime.testNames(view.tests), [runtime, view.tests]);
  const total = testNames.length;
  const { status, setStatus, outputs, setOutputs, run } = useCodeRun(runtime.run);
  const compilerReady = useSyncExternalStore(subscribeCCompilerReady, isCCompilerReady, () => true);
  const [progressEntry, updateProgress] = useProgressItem(exerciseKey(view.id), {
    done: view.state.passed,
    weak: false,
    view: { passed: view.state.passed },
  });
  const { code, codeRef, loaded, edit, reset } = useSavedCode(storeKey, view.starter);
  const program = useProgramInput(view.lang, code, view.stdin, view.args);
  const programInput = program.options;
  const ref = useRef<HTMLDivElement>(null);
  const near = useNearScreen(ref);
  const active = near && !view.locked;
  const [busy, setBusy] = useState<"run" | "grade" | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const outputRef = useRevealWhenDone<HTMLDivElement>(busy === "run", ref);
  const reportRef = useRevealWhenDone<HTMLDivElement>(busy === "grade", ref);
  const [report, setReport] = useState<LabGradeReport | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(view.state.attempts);
  const [best, setBest] = useState(view.state.bestPassed);
  const [passed, setPassed] = useState(progressEntry.done || view.state.passed);
  const [hintsShown, setHintsShown] = useState(Math.min(view.state.hintsUsed, view.hints.length));
  const [solution, setSolution] = useState<string | null>(null);
  const [solutionError, setSolutionError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (active) runtime.prepareNear?.();
  }, [active, runtime]);

  const onChange = useCallback(
    (next: string) => {
      if (next === codeRef.current) return;
      edit(next);
      runtime.prepareOnEdit?.();
    },
    [codeRef, edit, runtime]
  );

  // 화면이 있는 실습. HTML과 CSS는 고치는 대로 화면을 바꾸고, JavaScript는 실행하거나 채점할 때 새로 연다.
  const withPage = showsPage(view.lang, view.page);
  const live = withPage && view.lang !== "javascript";
  const livePage = useLivePage(view.lang, code, view.page, live && active && loaded);
  const [opened, setOpened] = useState<PageSource | null>(null);
  const openPage = useCallback(() => setOpened(composePage(view.lang, codeRef.current, view.page)), [codeRef, view.lang, view.page]);
  useEffect(() => {
    // 저장해 둔 코드를 불러온 뒤 화면을 처음 한 번 연다.
    if (withPage && !live && active && loaded) openPage();
  }, [withPage, live, active, loaded, openPage]);
  const learner = useMemo(() => (view.lang === "html" ? { html: code } : view.lang === "css" ? { css: code } : undefined), [view.lang, code]);
  const given = PART_NAMES.filter(({ part, lang }) => view.page?.[part] && lang !== view.lang);
  const [part, setPart] = useState<keyof PageParts | null>(null);

  const handleRun = useCallback(async () => {
    if (busy) return;
    setReport(null);
    setNotice(null);
    if (withPage) {
      openPage();
      revealBelow(pageRef.current, ref.current);
      return;
    }
    setBusy("run");
    await run(codeRef.current, { ns: `lab-run:${view.id}`, fresh: true, ...programInput });
    setBusy(null);
  }, [busy, codeRef, openPage, programInput, run, view.id, withPage]);

  const handleGrade = useCallback(async () => {
    if (busy) return;
    setBusy("grade");
    setNotice(null);
    setOutputs([]);
    setReport(null);
    if (withPage && !live) openPage();
    await loadRuntimeMessages();
    const { report: rep, error, images } = await runtime.grade(codeRef.current, view.tests, setStatus, view.page);
    setStatus(null);
    setBusy(null);
    if (!rep) {
      setNotice(error ? trRun(trHere, error) : "채점을 마치지 못했습니다. 다시 시도하십시오.");
      return;
    }
    setReport(rep);
    const out: NotebookOutput[] = [];
    // 화면이 있는 실습의 출력은 화면 아래에 따로 나온다.
    if (rep.stdout && !withPage) out.push({ type: "stream", name: "stdout", text: rep.stdout.replace(/\n$/, "") });
    for (const img of images ?? []) out.push({ type: "image", data: img });
    const good = rep.tests.filter((t) => t.ok).length;
    const solved = good > 0 && good === rep.tests.length;
    // 통과하지 못했으면 컴파일러의 경고가 까닭을 알려 줄 때가 많다.
    if (rep.warnings && !solved) out.push({ type: "stream", name: "stderr", text: trRun(trHere, rep.warnings) });
    setOutputs(out);
    // 조건은 다 맞았지만 코드가 도중에 멈춘 경우는 통과가 아니다.
    const ok = solved ? total : Math.min(good, total - 1);
    setAttempts((n) => n + 1);
    setBest((b) => Math.max(b, ok));
    if (solved) {
      setPassed(true);
      updateProgress({ done: true, weak: false, view: { passed: true } });
    }
    try {
      const r = await recordExerciseGrade(view.id, ok, total);
      if (r && !r.ok) {
        setNotice(r.error);
      } else if (r?.ok && (r.firstPass || (r as { reward?: unknown }).reward) && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("meatericked:companion-event", { detail: { kind: "lab_pass", reward: (r as { reward?: unknown }).reward } }));
      }
    } catch {
      setNotice("채점 결과를 서버에 기록하지 못했습니다. 결과는 이 화면에서만 보입니다.");
    }
  }, [busy, codeRef, live, openPage, runtime, setOutputs, setStatus, total, updateProgress, view.id, view.page, view.tests, withPage]);

  const handleReset = async () => {
    if (!confirm(trHere("시작 코드로 되돌리시겠습니까? 지금까지 작성한 코드는 사라집니다."))) return;
    await reset();
    if (withPage && !live) openPage();
    setOutputs([]);
    setReport(null);
    setNotice(null);
  };

  const showHint = () => {
    const next = Math.min(hintsShown + 1, view.hints.length);
    setHintsShown(next);
    recordExerciseHint(view.id, next).catch(() => undefined);
  };

  const canSeeSolution = passed || (attempts > 0 && hintsShown >= view.hints.length);
  const loadSolution = async () => {
    setSolutionError(null);
    try {
      const r = await getExerciseSolution(view.id);
      if (r.ok) setSolution(r.solution);
      else setSolutionError(r.error);
    } catch {
      setSolutionError("모범 답안을 불러오지 못했습니다. 잠시 후 다시 시도해 주십시오.");
    }
  };

  const todos = countTodos(code);
  const slow = useSlow(!!busy);
  /** 실행과 채점. 넓은 화면에서는 코드 위의 도구 줄에, 휴대폰에서는 엄지가 닿는 코드 아래에 크게 둔다. */
  const actions = (size: string) =>
    slow ? (
      <button type="button" onClick={runtime.stop} className={`btn btn-danger ${size}`}>
        중단
      </button>
    ) : (
      <>
        {!live && (
          <button type="button" onClick={() => void handleRun()} disabled={!loaded || !!busy} title="코드 실행 (Shift+Enter)" className={`btn btn-secondary ${size}`}>
            <Icon name="play" size={11} />
            실행
          </button>
        )}
        <button type="button" onClick={() => void handleGrade()} disabled={!loaded || !!busy} title="자동 채점 (Ctrl+Enter)" className={`btn btn-primary ${size}`}>
          <Icon name="check" size={13} strokeWidth={2} />
          채점
        </button>
      </>
    );

  return (
    <article
      ref={ref}
      id={`exercise-${view.id}`}
      data-done={passed}
      className="task-card scroll-mt-28 lg:scroll-mt-24"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {view.label && <span className="font-mono text-2xs font-medium text-ink-muted">{view.label}</span>}
            {view.optional && <span className="text-2xs font-medium text-ink-muted">선택</span>}
            {passed ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-good)]" aria-live="polite">
                <Icon name="check" size={13} strokeWidth={2.2} />
                통과
              </span>
            ) : attempts > 0 ? (
              <span className="text-xs tabular-nums text-ink-muted" aria-live="polite">
                최고 {best}/{total}
              </span>
            ) : null}
          </div>
          <h3 className="mt-1 text-base font-semibold tracking-[-0.02em] text-ink max-sm:text-[17px] max-sm:leading-snug">{view.title}</h3>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? `${view.title} 펼치기` : `${view.title} 접기`}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink pointer-coarse:-mr-2.5 pointer-coarse:-mt-1.5 pointer-coarse:h-11 pointer-coarse:w-11"
        >
          <Icon name="chevronDown" size={15} className={`transition-transform duration-200 ${collapsed ? "" : "rotate-180"}`} />
        </button>
      </header>

      <div className={collapsed ? "hidden" : ""}>
        <div className="mt-3 text-[14.5px] leading-relaxed text-ink-body max-sm:text-[15px]">{view.prompt}</div>

        {view.locked ? (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--surface-card-2)] px-4 py-3 text-sm text-ink-muted">
            <Icon name="lock" size={14} />
            {view.locked}
          </p>
        ) : (
          <>
            <div className="bleed mt-4 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] py-1.5 pl-3.5 pr-2 max-sm:py-1 max-sm:pl-4">
                <div className="flex items-center gap-2 font-mono text-2xs text-ink-muted">
                  {given.length > 0 ? (
                    <div role="tablist" aria-label="파일" className="-ml-1.5 flex">
                      {[{ part: null, label: runtime.label }, ...given].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          role="tab"
                          aria-selected={part === p.part}
                          title={p.part ? "읽기 전용" : undefined}
                          onClick={() => setPart(p.part)}
                          className={`rounded-md px-1.5 py-1 transition pointer-coarse:min-h-10 pointer-coarse:px-2.5 pointer-coarse:text-[13px] ${part === p.part ? "bg-[var(--surface-card-2)] font-semibold text-ink" : "hover:text-ink"}`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span>{runtime.label}</span>
                  )}
                  {todos > 0 && <span className="text-[var(--tier-advanced)]">· TODO {todos}</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleReset()}
                    disabled={!!busy}
                    className="btn btn-ghost btn-code px-2.5"
                  >
                    초기화
                  </button>
                  <span className="contents max-sm:hidden">{actions("btn-code")}</span>
                </div>
              </div>
              {given.map((p) => (
                <div key={p.part} className={part === p.part ? "max-h-[420px] overflow-y-auto" : "hidden"}>
                  <CodeBlock lang={p.lang} code={view.page?.[p.part] ?? ""} bare />
                </div>
              ))}
              <div className={part ? "hidden" : ""}>
                {active && loaded ? (
                  <LabEditor lang={view.lang} value={code} onChange={onChange} onRun={() => void handleRun()} onGrade={() => void handleGrade()} runLabel={live ? "화면" : "실행"} readOnly={!!busy} />
                ) : (
                  <CodeBlock lang={view.lang} code={code} bare />
                )}
              </div>
              {active && loaded && <ProgramInput program={program} onRun={() => void handleRun()} />}
              <div className="flex gap-2.5 border-t border-[var(--border-hairline)] bg-[var(--surface-page)] px-4 py-3 sm:hidden">{actions("flex-1")}</div>
              {withPage && (
                <div ref={pageRef}>
                  <PagePreview page={live ? livePage : opened} learner={learner} />
                </div>
              )}
              <div ref={outputRef}>
                <CellOutputs outputs={outputs} status={status} />
              </div>
            </div>
            {view.lang === "c" && !compilerReady && (
              <p className="mt-2 text-xs text-ink-muted">처음 실행할 때 C 컴파일러(약 22MB)를 한 번 내려받습니다.</p>
            )}

            {notice && (
              <p className="callout callout-warn mt-3.5" role="status">
                {notice}
              </p>
            )}

            <div ref={reportRef} className="mt-3.5 rounded-xl bg-[var(--surface-card-2)]/70 px-4 py-3 text-sm max-sm:mt-4" aria-live="polite">
              {report?.error ? (
                <>
                  <p className="font-medium text-[var(--status-critical)]">{view.lang === "c" ? "컴파일" : "문법"} 오류가 있어 채점하지 못했습니다.</p>
                  <pre className="mt-1 whitespace-pre-wrap break-keep break-words font-mono text-xs text-[var(--status-critical)]"><RunText text={report.error} /></pre>
                </>
              ) : (
                <Criteria names={testNames} results={report?.tests ?? null} />
              )}
            </div>

            {(view.hints.length > 0 || canSeeSolution || solution !== null) && (
              <div className="mt-3.5 space-y-2.5">
                {view.hints.slice(0, hintsShown).map((hint, i) => (
                  <Hint key={i} order={i + 1} hint={hint} open={passed} />
                ))}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {hintsShown < view.hints.length && (
                    <button type="button" onClick={showHint} className={`btn btn-sm text-xs ${report && !passed ? "btn-secondary" : "btn-ghost -ml-2"}`}>
                      {hintsShown === 0 ? "힌트 보기" : "다음 힌트"}
                      <span className="tabular-nums text-ink-muted">
                        {hintsShown + 1}/{view.hints.length}
                      </span>
                    </button>
                  )}
                  {solution === null && canSeeSolution && (
                    <button type="button" onClick={() => void loadSolution()} className="btn btn-ghost btn-sm text-xs">
                      {passed ? "모범 답안 비교" : "모범 답안 보기"}
                    </button>
                  )}
                  {solution === null && !canSeeSolution && attempts === 0 && hintsShown >= view.hints.length && view.hints.length > 0 && (
                    <span className="text-ink-muted">한 번 채점하면 모범 답안을 볼 수 있습니다</span>
                  )}
                  {solutionError && <span className="text-[var(--status-critical)]">{solutionError}</span>}
                </div>
                {solution !== null && (
                  <div className="pt-1">
                    <p className="mb-1.5 text-xs font-medium text-ink-muted">모범 답안</p>
                    <CodeBlock lang={view.lang} label={runtime.label} code={solution} />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </article>
  );
}
