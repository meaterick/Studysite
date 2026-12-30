import type { TownCamera } from "./camera";

// 손가락과 마우스로 마을을 움직인다.
// 손가락: 한 손가락으로 끌어 옮기고, 두 손가락으로 벌려 다가가고 비틀어 돌린다. 주민은 잠깐 누르고 있으면 들린다.
// 마우스: 끌어 옮기고, 바퀴로 다가가고, 오른쪽 단추(또는 Shift)로 끌어 돌린다. 주민은 바로 끌어 올린다.

/** 집어 든 것(주민, 놓을 자리)을 끄는 동안 */
export interface Carry {
  move(x: number, y: number): void;
  end(): void;
}

export interface GestureEvents {
  /** 눌렀다 뗐다 */
  tap(x: number, y: number, touch: boolean): void;
  /** 여기에 집을 것이 있으면 돌려준다. held는 손가락으로 잠깐 누르고 있었다 */
  lift(x: number, y: number, touch: boolean, held: boolean): Carry | null;
  /** 꾹 눌렀다. 받아 주면 true(손을 떼도 tap으로 치지 않는다) */
  press(x: number, y: number): boolean;
  /** 마우스가 지나간다(밖으로 나가면 null) */
  hover(at: { x: number; y: number } | null): void;
  /** 마을이 움직였다 */
  wake(): void;
}

const SLOP = { touch: 9, mouse: 4 };
const LIFT_MS = 240;
const PRESS_MS = 520;
/** 두 손가락이 이만큼(라디안) 비틀려야 돌기 시작한다. 벌리기만 할 때 흔들리지 않는다 */
const TWIST = 0.14;

interface Point {
  x: number;
  y: number;
}

export class Gestures {
  private readonly points = new Map<number, Point>();
  private mode: "idle" | "wait" | "pan" | "turn" | "pinch" | "carry" | "done" = "idle";
  private from: Point & { touch: boolean } = { x: 0, y: 0, touch: false };
  private carry: Carry | null = null;
  private liftTimer = 0;
  private pressTimer = 0;
  private trail: (Point & { t: number })[] = [];
  private pinch = { dist: 1, angle: 0, mid: { x: 0, y: 0 }, twist: 0, turning: false };
  private box: DOMRect;

  constructor(
    private readonly el: HTMLElement,
    private readonly camera: TownCamera,
    private readonly events: GestureEvents
  ) {
    this.box = el.getBoundingClientRect();
    el.addEventListener("pointerdown", this.down);
    el.addEventListener("pointermove", this.move);
    el.addEventListener("pointerup", this.up);
    el.addEventListener("pointercancel", this.cancel);
    el.addEventListener("pointerleave", this.leave);
    el.addEventListener("wheel", this.wheel, { passive: false });
    el.addEventListener("contextmenu", this.menu);
  }

  dispose() {
    this.drop();
    const { el } = this;
    el.removeEventListener("pointerdown", this.down);
    el.removeEventListener("pointermove", this.move);
    el.removeEventListener("pointerup", this.up);
    el.removeEventListener("pointercancel", this.cancel);
    el.removeEventListener("pointerleave", this.leave);
    el.removeEventListener("wheel", this.wheel);
    el.removeEventListener("contextmenu", this.menu);
  }

  private at(e: PointerEvent | WheelEvent): Point {
    return { x: e.clientX - this.box.left, y: e.clientY - this.box.top };
  }

  private quiet() {
    window.clearTimeout(this.liftTimer);
    window.clearTimeout(this.pressTimer);
  }

  private drop() {
    this.quiet();
    this.carry?.end();
    this.carry = null;
  }

  private readonly down = (e: PointerEvent) => {
    if (e.target instanceof Element && e.target.closest("button, a")) return;
    this.box = this.el.getBoundingClientRect();
    const p = this.at(e);
    const touch = e.pointerType !== "mouse";
    if (this.points.size === 0) this.mode = "idle";
    if (this.points.size >= 2) return;
    this.points.set(e.pointerId, p);
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // 이미 뗀 손가락이면 넘어간다
    }
    this.camera.halt();
    if (this.points.size === 2) {
      if (this.mode === "carry") return;
      this.quiet();
      this.mode = "pinch";
      this.pinch = { ...this.gauge(), twist: 0, turning: false };
      return;
    }
    this.from = { ...p, touch };
    this.trail = [];
    if (e.button === 2 || e.button === 1 || e.shiftKey) {
      this.mode = "turn";
      return;
    }
    this.mode = "wait";
    if (!touch) return;
    this.liftTimer = window.setTimeout(() => {
      if (this.mode !== "wait") return;
      this.carry = this.events.lift(p.x, p.y, true, true);
      if (this.carry) this.mode = "carry";
    }, LIFT_MS);
    this.pressTimer = window.setTimeout(() => {
      if (this.mode === "wait" && this.events.press(p.x, p.y)) this.mode = "done";
    }, PRESS_MS);
  };

  private gauge() {
    const [a, b] = [...this.points.values()];
    return { dist: Math.max(20, Math.hypot(b.x - a.x, b.y - a.y)), angle: Math.atan2(b.y - a.y, b.x - a.x), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  }

  private readonly move = (e: PointerEvent) => {
    const p = this.at(e);
    const old = this.points.get(e.pointerId);
    if (!old) {
      if (e.pointerType === "mouse" && this.points.size === 0) {
        this.box = this.el.getBoundingClientRect();
        this.events.hover(this.at(e));
      }
      return;
    }
    this.points.set(e.pointerId, p);
    this.events.wake();
    if (this.mode === "wait") {
      const { from } = this;
      if (Math.hypot(p.x - from.x, p.y - from.y) < (from.touch ? SLOP.touch : SLOP.mouse)) return;
      this.quiet();
      this.carry = this.events.lift(from.x, from.y, from.touch, false);
      this.mode = this.carry ? "carry" : "pan";
      if (this.mode === "pan") {
        this.events.hover(null);
        this.trail = [{ ...p, t: e.timeStamp }];
        return;
      }
    }
    if (this.mode === "carry") this.carry?.move(p.x, p.y);
    else if (this.mode === "turn") this.camera.turn((old.x - p.x) * 0.0065, true);
    else if (this.mode === "pan") {
      this.camera.pan(p.x - old.x, p.y - old.y);
      this.trail.push({ ...p, t: e.timeStamp });
      if (this.trail.length > 8) this.trail.shift();
    } else if (this.mode === "pinch" && this.points.size === 2) {
      const g = this.gauge();
      const was = this.pinch;
      const da = Math.atan2(Math.sin(g.angle - was.angle), Math.cos(g.angle - was.angle));
      const twist = was.twist + da;
      const turning = was.turning || Math.abs(twist) > TWIST;
      this.camera.pinch(was.dist / g.dist, turning ? da : 0, was.mid.x, was.mid.y);
      this.camera.pan(g.mid.x - was.mid.x, g.mid.y - was.mid.y);
      this.pinch = { ...g, twist, turning };
    }
  };

  private readonly up = (e: PointerEvent) => {
    const p = this.points.get(e.pointerId);
    if (!p) return;
    this.points.delete(e.pointerId);
    this.quiet();
    const { mode, from } = this;
    this.events.wake();
    if (mode === "pinch") {
      // 한 손가락이 남으면 이어서 끈다
      this.mode = this.points.size === 1 ? "pan" : "idle";
      this.trail = [];
      return;
    }
    if (this.points.size > 0) return;
    this.mode = "idle";
    if (mode === "wait") this.events.tap(from.x, from.y, from.touch);
    else if (mode === "carry") this.drop();
    else if (mode === "pan") {
      const first = this.trail.find((q) => e.timeStamp - q.t < 90);
      const last = this.trail[this.trail.length - 1];
      const s = first && last ? (last.t - first.t) / 1000 : 0;
      if (s > 0.008) this.camera.fling((last.x - first!.x) / s, (last.y - first!.y) / s);
    }
  };

  private readonly cancel = (e: PointerEvent) => {
    if (!this.points.delete(e.pointerId)) return;
    if (this.points.size > 0) return;
    this.drop();
    this.mode = "idle";
  };

  private readonly leave = () => {
    if (this.points.size === 0) this.events.hover(null);
  };

  private readonly wheel = (e: WheelEvent) => {
    e.preventDefault();
    this.box = this.el.getBoundingClientRect();
    const p = this.at(e);
    const by = Math.max(-90, Math.min(90, e.deltaY * (e.deltaMode === 1 ? 18 : 1)));
    // 트랙패드에서 두 손가락을 벌리면 ctrlKey가 켜진 작은 값이 이어서 온다
    this.camera.zoom(Math.exp(by * (e.ctrlKey ? 0.011 : 0.0026)), p.x, p.y, e.ctrlKey);
    this.events.wake();
  };

  private readonly menu = (e: Event) => e.preventDefault();
}
