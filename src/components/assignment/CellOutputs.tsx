import Raw from "@/components/Raw";
import { keepsShape } from "@/lib/codeShape";
import type { NotebookOutput } from "@/lib/notebook";

type Stream = Extract<NotebookOutput, { type: "stream" }>;
type Part = Stream[] | Exclude<NotebookOutput, Stream>;

const inTerminal = (o: NotebookOutput): o is Stream => o.type === "stream" && o.name !== "stderr";

/** 프로그램이 읽어 간 입력은 터미널에서처럼 앞뒤 출력에 이어서 보여 준다. */
function joinTerminal(outputs: NotebookOutput[]): Part[] {
  const parts: Part[] = [];
  for (const [i, o] of outputs.entries()) {
    const last = parts.at(-1);
    if (o.type !== "stream") parts.push(o);
    else if (Array.isArray(last) && inTerminal(o) && inTerminal(outputs[i - 1])) last.push(o);
    else parts.push([o]);
  }
  return parts;
}

const TEXT = "whitespace-pre-wrap break-keep break-words";
/** 줄을 맞춘 출력(표, 배열)은 좁은 화면에서 줄을 바꾸면 칸이 어긋나므로 옆으로 넘겨 본다. */
const shape = (text: string) => (text.split("\n").some(keepsShape) ? `${TEXT} max-sm:overflow-x-auto max-sm:whitespace-pre` : TEXT);

/** 코드 셀 실행 결과(표준 출력·입력·오류·그림·파일)를 보여 준다. 작업 공간과 운영자 화면이 함께 쓴다. */
export default function CellOutputs({ outputs, status }: { outputs?: NotebookOutput[]; status?: string | null }) {
  if (!status && (!outputs || outputs.length === 0)) return null;
  return (
    <div className="border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3 font-mono text-[12.5px] leading-relaxed max-sm:text-[13px]">
      {status && <p className="text-ink-muted">{status}</p>}
      {joinTerminal(outputs ?? []).map((part, i) => {
        if (Array.isArray(part))
          return (
            <pre key={i} className={`${shape(part.map((o) => o.text).join(""))} ${part[0].name === "stderr" ? "text-[var(--status-critical)]" : "text-ink-body"}`}>
              {part.map((o, j) => (o.name === "stdin" ? <span key={j} className="text-[var(--accent)]"><Raw text={o.text} /></span> : <Raw key={j} text={o.text} />))}
            </pre>
          );
        if (part.type === "image")
          return (
            // eslint-disable-next-line @next/next/no-img-element -- 실행 결과로 만든 data URL 그림이라 next/image 최적화 대상이 아니다
            <img
              key={i}
              src={`data:image/png;base64,${part.data}`}
              alt={`실행 결과 그림 ${i + 1}`}
              className="my-2 max-w-full rounded-lg bg-white"
            />
          );
        if (part.type === "file")
          return (
            <figure key={i} className="mt-2 border-l-2 border-[var(--border-strong)] pl-3">
              <figcaption className="text-2xs text-ink-muted">파일 <Raw text={part.name} /></figcaption>
              <pre className={`${shape(part.text)} text-ink-body`}>{part.text ? <Raw text={part.text} /> : "(빈 파일)"}</pre>
            </figure>
          );
        return (
          <pre key={i} className={`${shape(part.text)} ${part.type === "error" ? "text-[var(--status-critical)]" : "text-ink-body"}`}>
            <Raw text={part.text} />
          </pre>
        );
      })}
    </div>
  );
}
