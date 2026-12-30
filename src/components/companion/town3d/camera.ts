import { MathUtils, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from "three";

// 마을을 보는 눈. 땅의 한 점(x, z)을 가운데에 두고 돌고 다가간다. 가까이 가면 낮게, 멀리 가면 위에서 내려다본다.

const GROUND = new Plane(new Vector3(0, 1, 0), 0);
const FAR_OUT = 17.5;

export interface View {
  x: number;
  z: number;
  /** 도는 각도(라디안) */
  yaw: number;
  /** 화면 높이에 담기는 땅의 길이(칸) */
  span: number;
}

export class TownCamera {
  readonly eye = new PerspectiveCamera(32, 1, 0.5, 420);
  /** 지금 보는 곳과 가려는 곳 */
  readonly now: View = { x: 0, z: 0, yaw: 0.6, span: 14 };
  readonly goal: View = { ...this.now };
  /** 손을 뗀 뒤 미끄러지는 빠르기 */
  private readonly drift = new Vector2();
  private width = 1;
  private height = 1;
  private readonly inset = { top: 0, bottom: 0, left: 0, right: 0 };
  private shown = { top: 0, bottom: 0, left: 0, right: 0 };
  private readonly caster = new Raycaster();
  private readonly ndc = new Vector2();
  private readonly spot = new Vector3();
  /** 가장 가까이·멀리 볼 때의 길이 */
  readonly near = 4.2;
  far = 40;

  resize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.eye.aspect = this.width / this.height;
    // 세로로 긴 화면에서는 조금 넓게 본다
    this.eye.fov = MathUtils.clamp(40 - 9 * (this.eye.aspect - 0.5), 28, 40);
    this.far = MathUtils.clamp(40 / Math.min(1.25, Math.max(0.62, this.eye.aspect)), 34, 60);
    this.goal.span = this.clampSpan(this.goal.span);
  }

  /** 안내 판에 가려진 만큼(px) 보는 곳을 비켜 둔다 */
  setInsets(i: { top: number; bottom: number; left: number; right: number }, now = false) {
    Object.assign(this.inset, i);
    if (now) this.shown = { ...this.inset };
  }

  private clampSpan(v: number) {
    return MathUtils.clamp(v, this.near, this.far);
  }

  private clampGoal() {
    const { goal } = this;
    const r = Math.hypot(goal.x, goal.z);
    const most = FAR_OUT * MathUtils.clamp(1.25 - goal.span / 60, 0.45, 1);
    if (r > most) {
      goal.x *= most / r;
      goal.z *= most / r;
    }
    goal.span = this.clampSpan(goal.span);
  }

  jump(v: Partial<View>) {
    Object.assign(this.goal, v);
    this.clampGoal();
    Object.assign(this.now, this.goal);
    this.drift.set(0, 0);
    this.place();
  }

  go(v: Partial<View>) {
    Object.assign(this.goal, v);
    // 가까운 쪽으로 돈다
    this.now.yaw += Math.round((this.goal.yaw - this.now.yaw) / (Math.PI * 2)) * Math.PI * 2;
    this.clampGoal();
    this.drift.set(0, 0);
  }

  /** 화면의 (dx, dy)px만큼 땅을 끈다. soon이 아니면 부드럽게 따라간다(키보드) */
  pan(dx: number, dy: number, soon = true) {
    const k = this.now.span / this.height;
    const slope = 1 / Math.sin(this.pitch());
    const c = Math.cos(this.now.yaw);
    const s = Math.sin(this.now.yaw);
    const right = -dx * k;
    const back = -dy * k * slope;
    this.goal.x += right * c + back * s;
    this.goal.z += -right * s + back * c;
    this.clampGoal();
    if (!soon) return;
    this.now.x = this.goal.x;
    this.now.z = this.goal.z;
  }

  /** 손을 뗐다: 끌던 빠르기(px/초)로 조금 더 미끄러진다 */
  fling(vx: number, vy: number) {
    this.drift.set(MathUtils.clamp(vx, -1800, 1800), MathUtils.clamp(vy, -1800, 1800));
  }

  halt() {
    this.drift.set(0, 0);
  }

  /** (cx, cy)를 그 자리에 둔 채로 다가가거나(k < 1) 물러난다 */
  zoom(k: number, cx?: number, cy?: number, soon = false) {
    const before = cx === undefined ? null : this.ground(cx, cy!);
    this.goal.span = this.clampSpan(this.goal.span * k);
    if (!soon && cx === undefined) return;
    const old = { ...this.now };
    this.now.span = this.goal.span;
    this.place();
    const after = cx === undefined ? null : this.ground(cx, cy!);
    if (before && after) {
      this.goal.x += before.x - after.x;
      this.goal.z += before.z - after.z;
      this.clampGoal();
    }
    if (soon) {
      this.now.x = this.goal.x;
      this.now.z = this.goal.z;
    } else {
      Object.assign(this.now, { span: old.span });
    }
    this.place();
  }

  /** 두 손가락: 손가락 사이의 땅을 그대로 둔 채로 다가가고 돈다 */
  pinch(k: number, rad: number, cx: number, cy: number) {
    const { now, goal } = this;
    const before = this.ground(cx, cy);
    now.span = goal.span = this.clampSpan(goal.span * k);
    goal.yaw += rad;
    now.yaw = goal.yaw;
    this.place();
    const after = this.ground(cx, cy);
    if (before && after) {
      goal.x += before.x - after.x;
      goal.z += before.z - after.z;
      this.clampGoal();
    }
    now.x = goal.x;
    now.z = goal.z;
    this.place();
  }

  turn(rad: number, soon = false) {
    this.goal.yaw += rad;
    if (soon) this.now.yaw = this.goal.yaw;
  }

  /** 가까이서는 낮게(집의 앞모습이 보이게), 멀리서는 높이 내려다본다 */
  private pitch(): number {
    const k = MathUtils.clamp((this.now.span - this.near) / (32 - this.near), 0, 1);
    return MathUtils.degToRad(27 + 24 * Math.sqrt(k));
  }

  private place() {
    const { x, z, yaw, span } = this.now;
    const pitch = this.pitch();
    const { eye } = this;
    const dist = span / (2 * Math.tan(MathUtils.degToRad(eye.fov) / 2));
    eye.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist + 0.35, z + Math.cos(yaw) * Math.cos(pitch) * dist);
    eye.lookAt(x, 0.35, z);
    const { top, bottom, left, right } = this.shown;
    eye.setViewOffset(this.width, this.height, (right - left) / 2, (bottom - top) / 2, this.width, this.height);
    eye.updateMatrixWorld();
    eye.updateProjectionMatrix();
  }

  /** 움직이는 중이면 true */
  tick(dt: number, soon: boolean): boolean {
    const { now, goal, drift } = this;
    if (drift.lengthSq() > 200) {
      this.pan(drift.x * dt, drift.y * dt);
      drift.multiplyScalar(Math.exp(-dt * 4.6));
    } else drift.set(0, 0);
    const k = soon ? 1 : 1 - Math.exp(-dt * 7.5);
    let far = 0;
    for (const key of ["x", "z", "yaw", "span"] as const) {
      const d = goal[key] - now[key];
      far = Math.max(far, Math.abs(d) / (key === "span" ? now.span : 1));
      now[key] = Math.abs(d) < 1e-4 ? goal[key] : now[key] + d * k;
    }
    for (const key of ["top", "bottom", "left", "right"] as const) {
      const d = this.inset[key] - this.shown[key];
      if (Math.abs(d) > 0.5) far = Math.max(far, 0.01);
      this.shown[key] = Math.abs(d) < 0.5 ? this.inset[key] : this.shown[key] + d * k;
    }
    this.place();
    return far > 0.0008 || drift.lengthSq() > 0;
  }

  /** 화면의 점(캔버스 왼쪽 위에서 px)에서 쏜 선 */
  ray(px: number, py: number) {
    this.ndc.set((px / this.width) * 2 - 1, 1 - (py / this.height) * 2);
    this.caster.setFromCamera(this.ndc, this.eye);
    return this.caster.ray;
  }

  /** 화면의 점 아래 땅(높이 y의 평면) */
  ground(px: number, py: number, y = 0): { x: number; z: number } | null {
    GROUND.constant = -y;
    const at = this.ray(px, py).intersectPlane(GROUND, this.spot);
    return at && Math.hypot(at.x, at.z) < 60 ? { x: at.x, z: at.z } : null;
  }

  /** 땅의 점이 화면 어디에 보이는지(px)와 그 자리에서 한 칸의 크기(px) */
  project(x: number, y: number, z: number): { x: number; y: number; scale: number; seen: boolean } {
    const depth = this.spot.set(x, y, z).applyMatrix4(this.eye.matrixWorldInverse).z;
    const p = this.spot.applyMatrix4(this.eye.projectionMatrix);
    return {
      x: ((p.x + 1) / 2) * this.width,
      y: ((1 - p.y) / 2) * this.height,
      scale: this.height / (2 * Math.tan(MathUtils.degToRad(this.eye.fov) / 2)) / Math.max(0.1, -depth),
      seen: depth < -0.5 && p.x > -1.05 && p.x < 1.05 && p.y > -1.05 && p.y < 1.05,
    };
  }

  /** 가려지지 않은 화면 가운데의 땅 */
  centre(): { x: number; z: number } {
    return { x: this.goal.x, z: this.goal.z };
  }

  /** 여러 자리가 한눈에 들어오는 길이 */
  spanFor(points: readonly { x: number; z: number }[], at: { x: number; z: number }, yaw: number, least: number): number {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    let wide = 0;
    let deep = 0;
    for (const p of points) {
      const dx = p.x - at.x;
      const dz = p.z - at.z;
      wide = Math.max(wide, Math.abs(dx * c - dz * s));
      deep = Math.max(deep, Math.abs(dx * s + dz * c));
    }
    const openW = Math.max(80, this.width - this.inset.left - this.inset.right);
    const openH = Math.max(80, this.height - this.inset.top - this.inset.bottom);
    const span = Math.max(((wide * 2 + 3.4) * this.height) / openW, ((deep * 2 * 0.72 + 3) * this.height) / openH);
    return this.clampSpan(Math.max(least, span));
  }
}
