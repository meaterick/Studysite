import { Fragment, type ReactNode } from "react";
import { cardBg, colors, ink, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";
import { INPUT_X, circuitWires, gateGeometry, type CircuitSpec, type GateSpec, type Signals } from "./logicCircuits";
import type { Bit } from "./logicSimulations";

const LOW = "var(--border-strong)";
export const wireColor = (value: Bit | undefined) => (value === undefined ? inkSecondary : value ? colors.orange : LOW);

/**
 * "(A·B)' + C'"처럼 적은 논리식을 부정하는 부분 위에 줄을 그어 보여 준다. 작은따옴표는 바로 앞의 변수나 괄호를 부정한다.
 */
export function Expr({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  const bar = (child: ReactNode) => <span className="mx-px inline-block border-t border-current pt-px leading-none">{child}</span>;
  for (let i = 0; i < text.length; ) {
    let end = i + 1;
    let node: ReactNode = text[i];
    if (text[i] === "(") {
      for (let depth = 1; depth; end++) depth += text[end] === "(" ? 1 : text[end] === ")" ? -1 : 0;
      const inner = <Expr text={text.slice(i + 1, end - 1)} />;
      node = text[end] === "'" ? inner : <>({inner})</>;
    } else {
      const name = /^[A-Z][a-z0-9]*/.exec(text.slice(i))?.[0];
      if (name) {
        end = i + name.length;
        node = name.length > 1 ? <>{name[0]}<sub>{name.slice(1)}</sub></> : name;
      }
    }
    const negated = text[end] === "'";
    nodes.push(<Fragment key={i}>{negated ? bar(node) : node}</Fragment>);
    i = negated ? end + 1 : end;
  }
  return <span className="whitespace-nowrap">{nodes}</span>;
}

/** 게이트 기호. 좌표는 입력 쪽 변의 가운데다. */
export function GateShape({ gate, color = ink }: { gate: Pick<GateSpec, "type" | "x" | "y"> & { inputs: readonly unknown[] }; color?: string }) {
  const { x, y, type } = gate;
  const { height, body, bubble } = gateGeometry(gate);
  const top = y - height / 2;
  const bottom = y + height / 2;
  const right = x + body;
  const back = `Q${x + 11},${y} ${x},${top}`;
  const shape =
    type === "NOT" || type === "BUF"
      ? `M${x},${top} L${right},${y} L${x},${bottom} Z`
      : type === "AND" || type === "NAND"
        ? `M${x},${top} H${x + body / 2} A${body / 2},${height / 2} 0 0 1 ${x + body / 2},${bottom} H${x} Z`
        : `M${x},${top} Q${x + body * 0.62},${top} ${right},${y} Q${x + body * 0.62},${bottom} ${x},${bottom} ${back} Z`;
  return (
    <g stroke={color} strokeWidth={1.8} fill={cardBg} strokeLinejoin="round">
      {(type === "XOR" || type === "XNOR") && <path d={`M${x - 5},${bottom} Q${x + 6},${y} ${x - 5},${top}`} fill="none" />}
      <path d={shape} />
      {bubble && <circle cx={right + 4} cy={y} r={3.6} />}
    </g>
  );
}

function Terminal({ x, y, value }: { x: number; y: number; value?: Bit }) {
  return (
    <g>
      <rect x={x} y={y - 10} width={20} height={20} rx={5} fill={value ? colors.orange : cardBg} stroke={wireColor(value)} strokeWidth={1.4} />
      {value !== undefined && (
        <text x={x + 10} y={y + 4.5} textAnchor="middle" fontSize="12.5" fontWeight="700" fontFamily={mono} fill={value ? "#fff" : ink}>{value}</text>
      )}
    </g>
  );
}

function Name({ x, y, text, anchor }: { x: number; y: number; text: string; anchor: "start" | "end" }) {
  return (
    <text x={x} y={y + 4.5} textAnchor={anchor} fontSize="13" fontWeight="700" fill={ink}>
      {text[0]}
      {text.length > 1 && <tspan dy="3" fontSize="9.5">{text.slice(1)}</tspan>}
    </text>
  );
}

/** 회로 하나. values가 있으면 1인 배선을 주황색 굵은 선으로 그리고 값을 적는다. */
export function CircuitGraphic({ spec, values }: { spec: CircuitSpec; values?: Signals }) {
  const wires = circuitWires(spec);
  // 1인 배선을 나중에 그려, 겹치는 곳에서 가려지지 않게 한다.
  const ordered = values ? [...wires].sort((a, b) => values[a.id] - values[b.id]) : wires;
  return (
    <g>
      {ordered.map((wire) => {
        const value = values?.[wire.id];
        return (
          <g key={wire.id} stroke={wireColor(value)} fill="none" strokeWidth={value ? 2.6 : 1.6}>
            {wire.paths.map((d, i) => <path key={i} d={d} />)}
            {wire.joints.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={3} fill={wireColor(value)} stroke="none" />)}
          </g>
        );
      })}
      {spec.gates.map((gate) => {
        const { out } = gateGeometry(gate);
        const value = values?.[gate.id];
        const last = spec.outputs.some((o) => o.from === gate.id);
        return (
          <g key={gate.id}>
            <GateShape gate={gate} />
            {value !== undefined && !last && (
              <text x={out.x + 5} y={out.y - 5} fontSize="11" fontWeight="700" fontFamily={mono} fill={value ? colors.orange : inkSecondary}>{value}</text>
            )}
          </g>
        );
      })}
      {spec.inputs.map((input) => (
        <g key={input.id}>
          <Name x={input.id.length > 1 ? 1 : 10} y={input.y} text={input.id} anchor="start" />
          <Terminal x={INPUT_X - 20} y={input.y} value={values?.[input.id]} />
        </g>
      ))}
      {spec.outputs.map((output) => {
        const y = spec.gates.find((g) => g.id === output.from)!.y;
        return (
          <g key={output.label}>
            <Terminal x={spec.width - INPUT_X} y={y} value={values?.[output.from]} />
            <Name x={spec.width - INPUT_X + 24} y={y} text={output.label} anchor="start" />
          </g>
        );
      })}
    </g>
  );
}
