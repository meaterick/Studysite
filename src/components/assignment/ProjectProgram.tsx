"use client";

import { useCallback, useRef, useState } from "react";
import Icon from "@/components/Icon";
import ProgramInput, { useProgramInput } from "@/components/ProgramInput";
import { runCProject, useCodeRun } from "@/lib/codeRuntime";
import CellOutputs from "./CellOutputs";
import type { ProjectFile } from "./ProjectPage";

/**
 * C 프로젝트의 모든 칸(파일)을 함께 컴파일한 프로그램. 프로그램이 저장한 파일은 다음 실행 때도 남아 있다.
 * onRan은 실행에 쓴 칸들과, 오류가 났으면 그 칸을 알려 준다.
 */
export function useProjectProgram(files: ProjectFile[], read: () => ProjectFile[], onRan: (files: ProjectFile[], failed: ProjectFile | null) => void, stdin?: string) {
  const { status, outputs, run: start } = useCodeRun(runCProject);
  const input = useProgramInput("c", files.map((f) => f.code).join("\n"), stdin);
  const { options } = input;
  const [running, setRunning] = useState(false);
  const [disk, setDisk] = useState<Record<string, string>>({});
  const busy = useRef(false);

  const run = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRunning(true);
    const ran = read();
    const res = await start(ran, { ...options, disk });
    if (res.files) setDisk(Object.fromEntries(res.files.map((f) => [f.name, f.text])));
    // 오류 문구는 "파일 이름 N번째 줄"로 시작한다. 파일을 알 수 없으면 main이 있는 파일로 본다.
    const { error } = res;
    onRan(ran, error ? (ran.find((f) => f.name && error.startsWith(f.name)) ?? ran.find((f) => /\bmain\s*\(/.test(f.code)) ?? null) : null);
    busy.current = false;
    setRunning(false);
  }, [disk, onRan, options, read, start]);

  return { run, running, status, outputs, input, saved: Object.keys(disk), clearSaved: () => setDisk({}) };
}

export function ProjectProgram({ program }: { program: ReturnType<typeof useProjectProgram> }) {
  const { run, running, status, outputs, input, saved, clearSaved } = program;
  return (
    <div className="not-prose bleed overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--code-bg)]">
      <div className="flex items-center justify-between gap-2 py-1.5 pl-4 pr-2 text-xs">
        <span className="font-medium text-ink-secondary">프로그램 실행</span>
        <button type="button" onClick={() => void run()} disabled={running} className="btn btn-primary btn-code">
          <Icon name="play" size={11} />
          {running ? "실행 중…" : "실행"}
        </button>
      </div>
      <ProgramInput program={input} onRun={() => void run()} />
      <CellOutputs outputs={outputs} status={status} />
      {saved.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2 text-xs text-ink-muted">
          <span>
            다음 실행에도 남아 있는 파일: <span className="font-mono">{saved.join(", ")}</span>
          </span>
          <button type="button" onClick={clearSaved} disabled={running} className="underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
            지우기
          </button>
        </p>
      )}
    </div>
  );
}
