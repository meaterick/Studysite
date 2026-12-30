import { Group, Mesh, MeshBasicMaterial } from "three";
import type { Effects } from "./effects";
import type { Library } from "./library";
import { townMaterial } from "./materials";
import { TRAIN, railAt } from "./models/civic";
import type { Placed, PropField } from "./props";

// 스스로 움직이는 탈것: 기차역 둘레를 도는 기차, 하늘로 날아올랐다 돌아오는 별빛 로켓.

const LAP_S = 8.5;
const STOP = 0.115;
/** 로켓: 날아오르는 시간, 하늘에 머무는 시간, 내려앉는 시간 */
const FLY_S = 4.2;
const AWAY_S = 7;
const BACK_S = 3.4;

interface Train {
  group: Group;
  cars: Group[];
  from: number;
  laps: number;
  start: number;
  /** 다음에 떠나는 시각 */
  next: number;
  puff: number;
}

export class Rides {
  readonly group = new Group();
  private readonly trains = new Map<string, Train>();
  private readonly solid = townMaterial();
  private readonly fire = new MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.95, depthWrite: false });
  private readonly flame: Mesh;
  private rocket: { id: string; stage: "pad" | "fly" | "away" | "back"; until: number } | null = null;

  constructor(
    private readonly lib: Library,
    private readonly effects: Effects,
    private readonly props: PropField,
    private readonly word: (text: string, x: number, y: number, z: number, strong?: boolean) => void
  ) {
    this.flame = new Mesh(
      lib.piece("jet", (m) => m.lathe([[0, -1.5], [0.07, -1.1], [0.19, -0.5], [0.2, -0.18], [0.12, 0]], 0, 0, 0, 0xffffff, { seg: 9 })),
      this.fire
    );
    this.flame.visible = false;
    this.group.add(this.flame);
  }

  set(rocket: string | null, t: number) {
    const stations = [...this.props.placed.values()].filter((p) => p.prop.kind === "station" && !p.prop.site);
    const seen = new Set<string>();
    for (const p of stations) {
      seen.add(p.prop.id);
      let tr = this.trains.get(p.prop.id);
      if (!tr) {
        const group = new Group();
        const cars = TRAIN.map((c, i) => {
          const car = new Group();
          const mesh = new Mesh(this.lib.piece(`car/${i}`, c.draw), this.solid);
          mesh.receiveShadow = true;
          car.add(mesh);
          group.add(car);
          return car;
        });
        tr = { group, cars, from: STOP, laps: 0, start: 0, next: t + 3 + Math.random() * 6, puff: 0 };
        this.trains.set(p.prop.id, tr);
        this.group.add(group);
      }
      tr.group.position.set(p.prop.x, 0, p.prop.z);
      tr.group.rotation.y = p.prop.turn;
      this.along(tr, tr.from);
    }
    for (const [id, tr] of this.trains) {
      if (seen.has(id)) continue;
      tr.group.removeFromParent();
      this.trains.delete(id);
    }
    if (rocket !== (this.rocket?.id ?? null)) {
      this.rocket = rocket ? { id: rocket, stage: "pad", until: t + 14 + Math.random() * 16 } : null;
      this.props.lift = 0;
      this.flame.visible = false;
    }
  }

  private along(tr: Train, s: number) {
    const lap = 14.22;
    tr.cars.forEach((car, i) => {
      const at = railAt(s - TRAIN[i].gap / lap);
      car.position.set(at.x, 0.03, at.z);
      car.rotation.y = at.ry;
    });
  }

  /** 기차역을 눌렀다: 곧 떠난다 */
  whistle(id: string, t: number) {
    const tr = this.trains.get(id);
    if (tr && tr.laps === 0) tr.next = t;
  }

  /** 로켓을 눌렀다: 발사대에 있으면 곧 날아오른다 */
  launch(t: number): boolean {
    if (this.rocket?.stage !== "pad") return false;
    this.rocket.until = t;
    return true;
  }

  tick(dt: number, t: number): boolean {
    let busy = false;
    for (const tr of this.trains.values()) {
      if (tr.laps === 0) {
        if (t < tr.next) continue;
        tr.laps = 1 + Math.floor(Math.random() * 2);
        tr.start = t;
      }
      const life = tr.laps * LAP_S + 1.8;
      const k = Math.min(1, (t - tr.start) / life);
      // 천천히 떠나 같은 빠르기로 돌다가 천천히 멈춘다
      const edge = 1.8 / life;
      const flat = 1 - edge;
      const go = k < edge ? (k * k) / (2 * edge) : k > 1 - edge ? flat - (1 - k) ** 2 / (2 * edge) : k - edge / 2;
      const s = STOP + (go / flat) * tr.laps;
      this.along(tr, s);
      tr.puff += dt;
      if (tr.puff > 0.34) {
        tr.puff = 0;
        const at = tr.cars[0].localToWorld(tr.cars[0].position.clone().set(0, 0.68, 0.26));
        this.effects.burst("snow", at.x, at.y, at.z, 1, { spread: 0.12, up: 1.1, size: 1.3 });
      }
      if (k >= 1) {
        tr.laps = 0;
        tr.next = t + 9 + Math.random() * 16;
        tr.puff = 0;
      }
    }
    if (this.rocket) busy = this.fly(this.rocket, t) || busy;
    return busy;
  }

  private fly(r: NonNullable<Rides["rocket"]>, t: number): boolean {
    const p = this.props.placed.get(r.id);
    if (!p) return false;
    if (r.stage === "pad") {
      if (t < r.until) return false;
      r.stage = "fly";
      r.until = t + FLY_S;
      this.word("3, 2, 1, 슝!", p.prop.x, 1.9, p.prop.z, true);
    }
    const left = r.until - t;
    if (r.stage === "fly") {
      const k = 1 - left / FLY_S;
      const up = Math.max(0, k - 0.12) / 0.88;
      this.props.lift = up <= 0 ? 0.01 : up ** 2.4 * 34;
      this.jet(p, this.props.lift, 1);
      if (k < 0.5) this.effects.burst("snow", p.prop.x, 0.5, p.prop.z, 2, { spread: 2.6, up: 0.7, size: 2.2, wide: 0.5 });
      else this.effects.burst("spark", p.prop.x, this.props.lift, p.prop.z, 1, { spread: 0.5, up: 0.1 });
      if (left <= 0) [r.stage, r.until, this.props.lift, this.flame.visible] = ["away", t + AWAY_S, null, false];
      return true;
    }
    if (r.stage === "away") {
      if (left <= 0) [r.stage, r.until] = ["back", t + BACK_S];
      return false;
    }
    const k = 1 - left / BACK_S;
    this.props.lift = (1 - k) ** 2 * 26;
    this.jet(p, this.props.lift, 0.6);
    if (k > 0.7) this.effects.burst("snow", p.prop.x, 0.5, p.prop.z, 1, { spread: 2, up: 0.5, size: 1.8, wide: 0.5 });
    if (left <= 0) {
      r.stage = "pad";
      r.until = t + 45 + Math.random() * 50;
      this.props.lift = 0;
      this.flame.visible = false;
      this.props.move(r.id, "bounce");
    }
    return true;
  }

  private jet(p: Placed, lift: number, power: number) {
    this.flame.visible = true;
    this.flame.position.set(p.prop.x, 0.5 + lift, p.prop.z);
    const w = 0.85 + Math.random() * 0.3;
    this.flame.scale.set(w * power, (0.8 + Math.random() * 0.4) * power, w * power);
  }

  dispose() {
    this.solid.dispose();
    this.fire.dispose();
  }
}
