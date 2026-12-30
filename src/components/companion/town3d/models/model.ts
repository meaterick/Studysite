import type { Mesher } from "../mesher";

/** 모형 하나. 자리 가운데가 (0, 0)이고 앞(문이 있는 쪽)이 z+다. 1 = 땅 한 칸 */
export interface Model {
  /** 멈춰 있는 몸통 */
  draw: (m: Mesher, look: number) => void;
  /** 비치는 부분(유리·물·불꽃 가장자리) */
  clear?: (m: Mesher) => void;
  clearness?: number;
  /** 따로 움직이는 부분 */
  moving?: MovingPart[];
  /** 연기가 피어오르는 곳 */
  smoke?: readonly (readonly [number, number, number])[];
  /** 밤에 땅을 비추는 빛: [x, z, 반지름, 색, 불처럼 일렁이면 1] */
  lights?: readonly (readonly [number, number, number, number, number?])[];
  /** 물웅덩이(잔물결이 인다): [x, z, x 반지름, z 반지름, 높이] */
  pools?: readonly (readonly [number, number, number, number, number])[];
  /** 활활 타는 불: [x, y, z, 크기] */
  fire?: readonly (readonly [number, number, number, number])[];
}

export interface MovingPart {
  at: readonly [number, number, number];
  /** 붙은 벽의 방향(0 = 앞벽) */
  ry?: number;
  draw: (m: Mesher) => void;
  /**
   * spin: 앞을 보고 돈다(풍차) · turn: 세워 둔 채 돈다(별 보는 돔) · swing: 앞뒤로 흔들린다(그네)
   * bob: 위아래로 떠다닌다(열기구) · clock-h·clock-m: 시곗바늘 · fly: 로켓
   */
  motion: "spin" | "turn" | "swing" | "bob" | "clock-h" | "clock-m" | "fly";
  /** 빠르기나 폭 */
  rate?: number;
}
