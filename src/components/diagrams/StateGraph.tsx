import { cardBg, colors, ink, inkMuted, inkSecondary } from "./DiagramFrame";
import { mono } from "./chart";

export interface GraphNode {
  id: string;
  x: number;
  y: number;
  label: string;
  /** 이름 아래에 적는 작은 글 */
  detail?: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  label: string;
  /** 두 상태를 잇는 선이 진행 방향의 왼쪽으로 휘는 정도. 자기 자신으로 돌아오는 선에서는 고리가 놓이는 방향(도)이며 0이 오른쪽, 90이 위쪽이다. */
  bend?: number;
  /** 글을 놓는 위치. 0은 선의 시작, 1은 끝이며 생략하면 가운데다. */
  labelAt?: number;
  /** 정해진 위치에서 글을 더 옮기는 거리. 긴 글이 선과 겹칠 때 쓴다. */
  shift?: [x: number, y: number];
}

const unit = (x: number, y: number) => {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
};

/** 선의 끝에서 방향 d로 그리는 화살촉 */
function Arrow({ x, y, d, color, size }: { x: number; y: number; d: { x: number; y: number }; color: string; size: number }) {
  const back = { x: x - d.x * size * 1.7, y: y - d.y * size * 1.7 };
  return <path d={`M${x},${y} L${back.x - d.y * size * 0.75},${back.y + d.x * size * 0.75} L${back.x + d.y * size * 0.75},${back.y - d.x * size * 0.75} Z`} fill={color} />;
}

function Label({ x, y, text, active, fontSize }: { x: number; y: number; text: string; active: boolean; fontSize: number }) {
  return (
    <text x={x} y={y + fontSize * 0.36} textAnchor="middle" fontSize={fontSize} fontWeight={active ? 700 : 600} fontFamily={mono} fill={active ? colors.orange : inkSecondary} stroke={cardBg} strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">
      {text}
    </text>
  );
}

/** 상태 전이도. 지금 상태는 채운 원, 방금 지나온 선은 주황색으로 그린다. */
export function StateGraph({ nodes, edges, current, lastEdge, start, radius = 21, fontSize = 11 }: { nodes: readonly GraphNode[]; edges: readonly GraphEdge[]; current?: string; lastEdge?: number; start?: string; radius?: number; fontSize?: number }) {
  const at = Object.fromEntries(nodes.map((n) => [n.id, n]));
  return (
    <g>
      {edges.map((edge, i) => {
        const active = i === lastEdge;
        const color = active ? colors.orange : inkMuted;
        const width = active ? 2.4 : 1.4;
        const p = at[edge.from];
        const q = at[edge.to];
        if (edge.from === edge.to) {
          const angle = ((edge.bend ?? 90) * Math.PI) / 180;
          const ray = (a: number, r: number) => ({ x: p.x + r * Math.cos(a), y: p.y - r * Math.sin(a) });
          const a = ray(angle + 0.45, radius);
          const b = ray(angle - 0.45, radius + 2);
          const c1 = ray(angle + 0.62, radius * 2.35);
          const c2 = ray(angle - 0.62, radius * 2.35);
          const label = ray(angle, radius * 2.15 + fontSize * 0.55);
          return (
            <g key={i}>
              <path d={`M${a.x},${a.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${b.x},${b.y}`} fill="none" stroke={color} strokeWidth={width} />
              <Arrow x={b.x} y={b.y} d={unit(b.x - c2.x, b.y - c2.y)} color={color} size={5} />
              <Label x={label.x} y={label.y} text={edge.label} active={active} fontSize={fontSize} />
            </g>
          );
        }
        const d = unit(q.x - p.x, q.y - p.y);
        const bend = edge.bend ?? 0;
        const c = { x: (p.x + q.x) / 2 + d.y * bend * 2, y: (p.y + q.y) / 2 - d.x * bend * 2 };
        const out = unit(c.x - p.x, c.y - p.y);
        const into = unit(q.x - c.x, q.y - c.y);
        const a = { x: p.x + out.x * radius, y: p.y + out.y * radius };
        const b = { x: q.x - into.x * (radius + 2), y: q.y - into.y * (radius + 2) };
        const t = edge.labelAt ?? 0.5;
        const on = (from: number, control: number, to: number) => (1 - t) ** 2 * from + 2 * t * (1 - t) * control + t ** 2 * to;
        const label = { x: on(a.x, c.x, b.x), y: on(a.y, c.y, b.y) };
        const side = bend < 0 ? -1 : 1;
        return (
          <g key={i}>
            <path d={`M${a.x},${a.y} Q${c.x},${c.y} ${b.x - into.x * 3},${b.y - into.y * 3}`} fill="none" stroke={color} strokeWidth={width} />
            <Arrow x={b.x} y={b.y} d={into} color={color} size={5} />
            <Label x={label.x + d.y * side * fontSize * 0.95 + (edge.shift?.[0] ?? 0)} y={label.y - d.x * side * fontSize * 0.95 + (edge.shift?.[1] ?? 0)} text={edge.label} active={active} fontSize={fontSize} />
          </g>
        );
      })}
      {start && (
        <g>
          <path d={`M${at[start].x - radius - 24},${at[start].y} H${at[start].x - radius - 5}`} stroke={inkMuted} strokeWidth={1.4} />
          <Arrow x={at[start].x - radius - 2} y={at[start].y} d={{ x: 1, y: 0 }} color={inkMuted} size={5} />
        </g>
      )}
      {nodes.map((node) => {
        const active = node.id === current;
        return (
          <g key={node.id}>
            <circle cx={node.x} cy={node.y} r={radius} fill={active ? colors.blue : cardBg} stroke={active ? colors.blue : ink} strokeWidth={1.7} />
            <text x={node.x} y={node.y + (node.detail ? -1.5 : 4.5)} textAnchor="middle" fontSize={fontSize + 1.5} fontWeight="700" fill={active ? "#fff" : ink}>{node.label}</text>
            {node.detail && <text x={node.x} y={node.y + fontSize + 0.5} textAnchor="middle" fontSize={fontSize - 1} fontWeight="600" fontFamily={mono} fill={active ? "#fff" : inkSecondary}>{node.detail}</text>}
          </g>
        );
      })}
    </g>
  );
}
