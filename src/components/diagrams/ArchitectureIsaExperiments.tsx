"use client";

import { useState } from "react";
import { colors } from "./DiagramFrame";
import { CodeLines, Measurements, PresetButtons, Slider, SmallButton, StepButtons, rowClass, thClass } from "./controls";
import { Panel } from "./LogicCircuitExperiments";
import { REGISTER_NAMES, SPECS, assemble, encode, encodeFields, hex, loadWord, startCpu, stepCpu, type CpuState, type Program } from "./riscv";

const HIGHLIGHT = { background: "color-mix(in srgb, var(--series-orange) 16%, transparent)" };

// ─── 어셈블리 코드를 한 명령어씩 실행하는 실험 ──────────────────────────────────────────

interface StepProgram {
  source: string;
  registers?: Record<string, number>;
  words?: Record<number, number[]>;
  /** 표에 보일 레지스터 */
  show: string[];
  /** 표에 보일 메모리. 워드 단위로 한 줄씩 적는다. */
  memory?: { start: number; rows: number };
}

const load = (p: StepProgram): [Program, CpuState] => {
  const program = assemble(p.source);
  return [program, startCpu(program, p.registers, p.words)];
};

const twoHex = (value: number) => value.toString(16).toUpperCase().padStart(2, "0");

/** 메모리의 워드를 낮은 주소의 바이트부터 적는다. sp를 주면 스택이 사용하는 구역을 함께 표시한다. */
function MemoryRows({ state, start, rows, sp }: { state: CpuState; start: number; rows: number; sp?: number }) {
  const access = state.last?.access;
  const touched = (a: number) => access !== undefined && a >= access.address && a < access.address + access.size;
  const cell = "px-1 py-0.5";
  return (
    <table className="w-full text-center font-mono text-xs tabular-nums">
      <caption className="sr-only">메모리의 내용</caption>
      <thead><tr className={rowClass}>{["주소", "+0", "+1", "+2", "+3", sp === undefined ? "워드의 값" : "값"].map((h) => <th key={h} scope="col" className={`${thClass} !px-1`}>{h}</th>)}</tr></thead>
      <tbody>
        {Array.from({ length: rows }, (_, i) => start + 4 * i).map((address) => {
          const unused = sp !== undefined && address < sp;
          return (
            <tr key={address} className={rowClass} style={unused ? { opacity: 0.45 } : undefined}>
              <td className={`${cell} whitespace-nowrap`}>{hex(address)}{sp === address && <span className="ml-1 font-semibold" style={{ color: colors.blue }}>← sp</span>}</td>
              {[0, 1, 2, 3].map((k) => <td key={k} className={cell} style={touched(address + k) ? HIGHLIGHT : undefined}>{twoHex(state.memory[address + k] ?? 0)}</td>)}
              <td className={`${cell} font-semibold`}>{loadWord(state.memory, address)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function RiscvStepper<Name extends string>({ title, programs, note, stack = false }: { title: string; programs: Record<Name, StepProgram>; note: string; stack?: boolean }) {
  const names = Object.keys(programs) as Name[];
  const [name, setName] = useState(names[0]);
  const [[program, state], setRun] = useState(() => load(programs[names[0]]));
  const choose = (next: Name) => { setName(next); setRun(load(programs[next])); };
  const { show, memory } = programs[name];
  const { last } = state;
  // 끝나지 않는 프로그램도 보여 주므로 한 번에 실행하는 명령어의 수를 제한한다.
  const finish = () => {
    let s = state;
    for (let i = 0; i < 300 && !s.done; i++) s = stepCpu(program, s);
    setRun([program, s]);
  };
  const written = last && SPECS[last.ins.op].format !== "S" && SPECS[last.ins.op].format !== "B" && last.ins.rd ? REGISTER_NAMES[last.ins.rd] : null;
  return (
    <Panel
      title={title}
      controls={
        <>
          <PresetButtons label="프로그램" options={names} value={name} onChange={choose} />
          <div className="flex flex-wrap gap-1.5">
            <StepButtons onNext={() => setRun([program, stepCpu(program, state)])} onReset={() => choose(name)} done={state.done} />
            <SmallButton onClick={finish} disabled={state.done}>끝까지 실행</SmallButton>
          </div>
        </>
      }
      note={note}
    >
      <div className="min-h-[3.6rem] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card-2)] px-3 py-2 text-sm text-ink" aria-live="polite">
        <span className="mr-2 font-mono text-xs font-semibold" style={{ color: colors.blue }}>{last ? `${hex(last.address)}: ${last.ins.text}` : "실행 전"}</span>
        <span className="block text-ink-secondary">{state.note}{state.done ? " 프로그램이 끝났다." : ""}</span>
      </div>
      <div className="flex flex-wrap gap-4">
        <div className="min-w-0 flex-1 basis-[210px]"><CodeLines lines={program.lines} active={last?.ins.line ?? null} label="어셈블리 코드" /></div>
        <div className="min-w-0 flex-1 basis-[210px] space-y-3 overflow-x-auto">
          <table className="w-full text-center font-mono text-xs tabular-nums">
            <caption className="sr-only">레지스터의 값</caption>
            <thead><tr className={rowClass}>{["레지스터", "십진수", "16진수"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
            <tbody>
              {show.map((r) => {
                const value = state.x[REGISTER_NAMES.indexOf(r)];
                return (
                  <tr key={r} className={rowClass} style={r === written ? HIGHLIGHT : undefined}>
                    <th scope="row" className="px-1 py-0.5 font-semibold text-ink">{r}</th>
                    <td className="px-1 py-0.5">{value}</td>
                    <td className="px-1 py-0.5">{hex(value, 8)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {memory && <MemoryRows state={state} {...memory} sp={stack ? state.x[2] : undefined} />}
        </div>
      </div>
      <Measurements values={[["PC(다음 명령어의 주소)", state.done ? "끝" : hex(state.pc)], ["실행한 명령어", `${state.count}개`]]} />
    </Panel>
  );
}

export function RiscvArithmeticExperiment() {
  return (
    <RiscvStepper
      title="산술 명령어를 하나씩 실행하기"
      note="색칠한 줄은 방금 실행한 명령어이고, 색칠한 레지스터는 그 결과를 저장한 레지스터다."
      programs={{
        "(g + h) - (i + j)": { source: "add  t0, a0, a1   # g + h\nadd  t1, a2, a3   # i + j\nsub  a0, t0, t1   # 두 합의 차", registers: { a0: 7, a1: 5, a2: 3, a3: 2 }, show: ["a0", "a1", "a2", "a3", "t0", "t1"] },
        "x × 5": { source: "slli t0, a0, 2    # x × 4\nadd  a0, t0, a0   # x × 4 + x", registers: { a0: 6 }, show: ["a0", "t0"] },
        "32비트 상수": { source: "li   a0, 0x12345678\nli   a1, 0x12345FFF\nli   a2, 100", show: ["a0", "a1", "a2"] },
      }}
    />
  );
}

const ARRAY = { 0x1000: [3, -1, 4, 10] };

export function RiscvMemoryExperiment() {
  return (
    <RiscvStepper
      title="적재와 저장 명령어로 배열 다루기"
      note="메모리의 바이트는 16진수로 적었다. 한 줄은 4바이트이고, 오른쪽 끝에는 이를 부호 있는 정수로 읽은 값을 적었다. 색칠한 칸은 방금 접근한 바이트다."
      programs={{
        "A[3] = A[1] + A[2]": { source: "lw   t0, 4(a0)    # A[1]\nlw   t1, 8(a0)    # A[2]\nadd  t0, t0, t1\nsw   t0, 12(a0)   # A[3]", registers: { a0: 0x1000 }, words: ARRAY, show: ["a0", "t0", "t1"], memory: { start: 0x1000, rows: 4 } },
        "A[i] 읽기": { source: "slli t0, a1, 2    # i × 4\nadd  t0, a0, t0   # A[i]의 주소\nlw   a2, 0(t0)", registers: { a0: 0x1000, a1: 2 }, words: ARRAY, show: ["a0", "a1", "a2", "t0"], memory: { start: 0x1000, rows: 4 } },
        "바이트 읽기": { source: "li   t0, 0x123456F0\nsw   t0, 0(a0)\nlb   a1, 0(a0)    # 부호 확장\nlbu  a2, 0(a0)    # 영 확장\nlbu  a3, 3(a0)", registers: { a0: 0x1000 }, show: ["t0", "a1", "a2", "a3"], memory: { start: 0x1000, rows: 2 } },
      }}
    />
  );
}

export function RiscvBranchExperiment() {
  return (
    <RiscvStepper
      title="분기 명령어의 실행 순서"
      note="레이블은 다음 명령어의 주소에 붙인 이름이므로 실행되지 않는다."
      programs={{
        "1부터 4까지의 합": { source: "    li   a0, 0\n    li   t0, 1\nloop:\n    bgt  t0, a1, done\n    add  a0, a0, t0\n    addi t0, t0, 1\n    j    loop\ndone:", registers: { a1: 4 }, show: ["a0", "a1", "t0"] },
        "if와 else": { source: "    bne  a0, a1, else\n    li   a2, 1\n    j    end\nelse:\n    li   a2, 2\nend:", registers: { a0: 5, a1: 7 }, show: ["a0", "a1", "a2"] },
        "배열의 최댓값": { source: "    lw   t0, 0(a0)\n    li   t1, 1\nloop:\n    bge  t1, a1, done\n    addi a0, a0, 4\n    lw   t2, 0(a0)\n    ble  t2, t0, next\n    mv   t0, t2\nnext:\n    addi t1, t1, 1\n    j    loop\ndone:\n    mv   a0, t0", registers: { a0: 0x1000, a1: 4 }, words: ARRAY, show: ["a0", "a1", "t0", "t1", "t2"] },
      }}
    />
  );
}

const FACT = `    call fact
    j    end
fact:
    addi sp, sp, -16
    sw   ra, 12(sp)
    sw   a0, 8(sp)
    li   t0, 1
    bgt  a0, t0, more
    li   a0, 1
    addi sp, sp, 16
    ret
more:
    addi a0, a0, -1
    call fact
    lw   t1, 8(sp)
    lw   ra, 12(sp)
    addi sp, sp, 16
    mul  a0, a0, t1
    ret
end:`;

export function RiscvStackExperiment() {
  return (
    <RiscvStepper
      stack
      title="함수 호출에서 스택이 바뀌는 과정"
      note="흐린 줄은 sp보다 작은 주소, 곧 스택이 사용하지 않는 구역이다. 함수가 끝나도 저장했던 값은 지워지지 않는다."
      programs={{
        "3!의 재귀 호출": { source: FACT, registers: { a0: 3 }, show: ["a0", "t1", "ra", "sp"], memory: { start: 0x8000 - 48, rows: 12 } },
        "ra를 저장하지 않은 함수": { source: "    call outer\n    j    end\nouter:\n    call inner\n    ret\ninner:\n    li   a0, 7\n    ret\nend:", show: ["a0", "ra", "sp"], memory: { start: 0x8000 - 8, rows: 2 } },
      }}
    />
  );
}

// ─── 명령어를 32비트로 바꾸는 실험 ───────────────────────────────────────────────────

const ENCODED = ["add", "sub", "addi", "lw", "sw", "beq", "lui"] as const;
type Encoded = (typeof ENCODED)[number];

const fieldColor = (name: string) =>
  name === "opcode" ? colors.violet : name.startsWith("funct") ? colors.magenta : name === "rd" ? colors.orange : name === "rs1" ? colors.blue : name === "rs2" ? colors.aqua : colors.green;

export function InstructionEncoderExperiment() {
  const [op, setOp] = useState<Encoded>("add");
  const [rd, setRd] = useState(10);
  const [rs1, setRs1] = useState(11);
  const [rs2, setRs2] = useState(12);
  const [imm, setImm] = useState(8);
  const { format } = SPECS[op];
  const has = { rd: format !== "S" && format !== "B", rs1: format !== "U", rs2: format === "R" || format === "S" || format === "B", imm: format !== "R" };
  // 분기의 거리는 2의 배수, lui의 즉시값은 부호 없는 20비트다.
  const value = format === "U" ? Math.abs(imm) : format === "B" ? imm & ~1 : imm;
  const fields = encodeFields({ op, rd, rs1, rs2, imm: value });
  const reg = (n: number) => REGISTER_NAMES[n];
  const text = { R: `${op} ${reg(rd)}, ${reg(rs1)}, ${reg(rs2)}`, I: op === "lw" ? `lw ${reg(rd)}, ${value}(${reg(rs1)})` : `${op} ${reg(rd)}, ${reg(rs1)}, ${value}`, S: `${op} ${reg(rs2)}, ${value}(${reg(rs1)})`, B: `${op} ${reg(rs1)}, ${reg(rs2)}, PC ${value < 0 ? "-" : "+"} ${Math.abs(value)}`, U: `${op} ${reg(rd)}, ${value}`, J: "" }[format];
  const meaning = (name: string) =>
    name === "opcode" ? "명령어의 종류" : name.startsWith("funct") ? "같은 종류 안의 구분" : name === "rd" ? `${reg(rd)}(x${rd})` : name === "rs1" ? `${reg(rs1)}(x${rs1})` : name === "rs2" ? `${reg(rs2)}(x${rs2})` : `즉시값 ${value}의 비트`;
  const register = (label: string, n: number, set: (v: number) => void) => <Slider label={label} value={n} min={0} max={31} step={1} onChange={set} format={(v) => `${reg(v)} (x${v})`} />;
  return (
    <Panel
      title="명령어를 32비트 기계어로 바꾸기"
      controls={
        <>
          <PresetButtons label="명령어" options={ENCODED} value={op} onChange={setOp} />
          {has.rd && register("rd", rd, setRd)}
          {has.rs1 && register("rs1", rs1, setRs1)}
          {has.rs2 && register("rs2", rs2, setRs2)}
          {has.imm && <Slider label={format === "B" ? "이동할 거리(바이트)" : "즉시값"} value={value} min={format === "U" ? 0 : -64} max={64} step={format === "B" ? 2 : 1} onChange={setImm} color="var(--series-orange)" />}
        </>
      }
      note="필드의 색은 위의 32비트와 아래의 표에서 같다. 비트 번호는 왼쪽 끝이 31, 오른쪽 끝이 0이다."
    >
      <div aria-live="polite" className="space-y-1.5 text-center">
        <p className="font-mono text-base font-semibold text-ink">{text}</p>
        <p className="flex flex-wrap justify-center gap-x-1.5 font-mono text-[11.5px] max-md:text-2xs font-bold sm:text-sm">
          {fields.map((f) => <span key={f.name} style={{ color: fieldColor(f.name) }}>{f.bits}</span>)}
        </p>
        <p className="font-mono text-sm text-ink-secondary">{hex(encode({ op, rd, rs1, rs2, imm: value }), 8)} <span className="font-sans text-xs text-ink-muted">({format} 형식)</span></p>
      </div>
      <div className="scroll-x">
        <table className="w-full text-left text-xs tabular-nums">
          <caption className="sr-only">명령어의 필드</caption>
          <thead><tr className={rowClass}>{["필드", "비트 번호", "값", "뜻"].map((h) => <th key={h} scope="col" className={thClass}>{h}</th>)}</tr></thead>
          <tbody>
            {fields.map((f) => (
              <tr key={f.name} className={rowClass}>
                <th scope="row" className="px-1 py-1 font-mono font-semibold sm:px-2" style={{ color: fieldColor(f.name) }}>{f.name}</th>
                <td className="px-1 py-1 font-mono sm:px-2">{f.high === f.low ? f.high : `${f.high}~${f.low}`}</td>
                <td className="px-1 py-1 font-mono sm:px-2">{f.bits}</td>
                <td className="px-1 py-1 text-ink-secondary sm:px-2">{meaning(f.name)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
