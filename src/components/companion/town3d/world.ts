import { doorLine, townThing, villagerLine, type TownPlan, type TownProp, type TownTalkContext } from "@/lib/companion/life";
import type { Resource } from "@/lib/companion/rules";
import type { TownSource } from "@/lib/companion/town";
import { Gestures, type Carry } from "./gestures";
import { Overlay, type Spot3 } from "./overlay";
import { TownScene, type TownGhost } from "./scene";

// 마을 장면을 손끝과 잇는다: 무엇을 눌렀는지 보고, 말풍선과 이름표를 띄우고, 화면(TownStage)에 알린다.

export type TownMode = "play" | "place" | "edit";

export interface TownInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** 화면이 장면에 건네는 것 */
export interface WorldView {
  plan: TownPlan;
  now: number;
  sleepy: boolean;
  mode: TownMode;
  /** 놓을 자리의 그림자 */
  ghost: TownGhost | null;
  /** 옮기는 중이라 그림자로만 보이는 것(TownProp id) */
  hide: string | null;
  /** 옮기거나 허물려고 고른 것(TownProp id) */
  selected: string | null;
  /** 안내 판과 단추에 가려진 곳(px) */
  insets: TownInsets;
  talk: TownTalkContext;
  /** 콩이가 할 말(key가 바뀌면 다시 말한다) */
  line: { key: number; text: string } | null;
  /** 늘어날 때마다 모두 만세 */
  cheer: number;
  /** 모으러 가고 있는 곳: TownSource id → 재료 */
  busy: Readonly<Record<string, { res: Resource }>>;
  /** 모을 수 있는 곳의 이름표 덧말 */
  sourceTag: (src: TownSource) => string;
}

/** 장면이 화면에 알리는 것 */
export interface WorldEvents {
  ready: () => void;
  step: (item: number) => void;
  gathered: (source: string) => void;
  woke: () => void;
  /** 콩이를 쓰다듬었다(낮잠 중이었으면 true) */
  hero: (napping: boolean) => void;
  /** 모을 곳을 눌렀다. 모으러 보냈으면 true */
  source: (id: string) => boolean;
  /** 지은 것을 골랐다(빈 곳이면 null) */
  item: (id: number | null) => void;
  /** 놓을 곳(땅의 점). commit이면 거기에 놓는다 */
  spot: (x: number, z: number, commit: boolean) => void;
  /** 고른 것을 끌기 시작했다. 옮기기로 바뀌면 true */
  drag: () => boolean;
  nudge: (dx: number, dz: number) => void;
  /** 고를 것을 하나씩 넘긴다 */
  next: (by: number) => void;
  rotate: () => void;
  commit: () => void;
  cancel: () => void;
  /** 끌거나 벌려 보았다(처음 온 사람에게 보이는 도움말을 접는다) */
  moved: () => void;
}

const TOUCH = 22;
const POKE_MS = 600;
const ARROWS: Record<string, readonly [number, number] | undefined> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** 같은 자리의 같은 그림자인지(화면을 다시 그릴 때마다 새 객체가 오므로 값으로 견준다) */
const sameGhost = (a: TownGhost | null, b: TownGhost | null) =>
  a === b || (!!a && !!b && a.kind === b.kind && a.look === b.look && a.r === b.r && a.ok === b.ok && a.rect.x === b.rect.x && a.rect.z === b.rect.z && a.rect.w === b.rect.w && a.rect.d === b.rect.d);

export class TownWorld {
  readonly scene: TownScene;
  private readonly canvas = document.createElement("canvas");
  private readonly layer = document.createElement("div");
  private readonly overlay: Overlay;
  private readonly gestures: Gestures;
  private readonly sizes: ResizeObserver;
  private readonly sight: IntersectionObserver;
  private view: WorldView;
  private hoverAt: { x: number; y: number } | null = null;
  private hoverSeen = 0;
  private quietUntil = 0;
  private readonly poked = new Map<string, number>();
  private width = 0;
  private height = 0;
  private visible = true;
  private warmed = false;
  private shown = false;
  private whole = false;
  private gone = false;

  constructor(
    private readonly host: HTMLElement,
    view: WorldView,
    private readonly on: { current: WorldEvents },
    readonly still: boolean
  ) {
    this.view = view;
    this.layer.className = "town-overlay";
    this.layer.setAttribute("aria-hidden", "true");
    this.scene = new TownScene(
      this.canvas,
      {
        step: (item) => on.current.step(item),
        gathered: (id) => on.current.gathered(id),
        woke: () => on.current.woke(),
        word: (text, x, y, z, strong) => this.overlay.word(text, x, y, z, strong),
        landed: (id) => this.chat(id),
        frame: () => this.frame(),
      },
      still
    );
    host.prepend(this.canvas, this.layer);
    this.overlay = new Overlay(this.layer, this.scene.camera);
    this.gestures = new Gestures(host, this.scene.camera, {
      tap: (x, y, touch) => this.tap(x, y, touch),
      lift: (x, y, touch, held) => this.lift(x, y, touch, held),
      press: (x, y) => this.press(x, y),
      hover: (at) => this.hover(at),
      wake: () => {
        this.wake();
        on.current.moved();
      },
    });
    this.sizes = new ResizeObserver(() => this.measure());
    this.sizes.observe(host);
    this.sight = new IntersectionObserver((list) => {
      this.visible = list[list.length - 1].isIntersecting;
      this.sync();
    });
    this.sight.observe(host);
    document.addEventListener("visibilitychange", this.sync);
    this.measure();
    this.scene.camera.setInsets(view.insets, true);
    this.overlay.setInsets(view.insets);
    this.scene.setTime(view.now);
    this.scene.setPlan(view.plan, { sleepy: view.sleepy, hide: view.hide });
    this.scene.frameTown(false, true);
    this.scene.setGhost(view.ghost);
    this.scene.select(view.selected);
    host.dataset.mode = view.mode;
    void this.scene.warm().then(() => {
      if (this.gone) return;
      this.warmed = true;
      this.sync();
      if (view.line) window.setTimeout(() => !this.gone && this.heroSays(this.view.line?.text), still ? 0 : 700);
    });
  }

  dispose() {
    this.gone = true;
    this.sizes.disconnect();
    this.sight.disconnect();
    document.removeEventListener("visibilitychange", this.sync);
    this.gestures.dispose();
    this.overlay.dispose();
    this.scene.dispose();
    this.canvas.remove();
    this.layer.remove();
  }

  private measure() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (w < 2 || h < 2 || (w === this.width && h === this.height)) return;
    const first = this.width === 0;
    [this.width, this.height] = [w, h];
    this.scene.resize(w, h);
    this.overlay.resize(w, h);
    // 화면을 돌리면 다시 마을을 가운데에 둔다
    if (!first) this.scene.frameTown(this.whole, true);
  }

  private readonly sync = () => {
    this.scene.setActive(this.warmed && this.visible && !document.hidden);
  };

  private wake() {
    this.scene.livelyFor(900);
    this.scene.invalidate();
  }

  // ─── 화면이 바뀌면 ───

  set(next: WorldView) {
    const old = this.view;
    this.view = next;
    const { scene } = this;
    if (next.insets !== old.insets) {
      scene.camera.setInsets(next.insets);
      this.overlay.setInsets(next.insets);
      this.wake();
    }
    if (next.now !== old.now) scene.setTime(next.now);
    if (next.plan !== old.plan || next.hide !== old.hide) scene.setPlan(next.plan, { sleepy: next.sleepy, hide: next.hide });
    if (!sameGhost(next.ghost, old.ghost)) scene.setGhost(next.ghost);
    if (next.selected !== old.selected) scene.select(next.selected);
    if (next.busy !== old.busy) this.mark();
    if (next.mode !== old.mode) {
      this.host.dataset.mode = next.mode;
      this.overlay.tag(null);
      // 놓을 곳과 고른 것을 말풍선이 가리지 않게 한다
      if (next.mode !== "play") this.quiet();
      this.hoverAt = null;
      delete this.host.dataset.point;
    }
    if (next.line && next.line.key !== old.line?.key) this.heroSays(next.line.text);
    if (next.cheer !== old.cheer) scene.crew.cheer(2.4);
  }

  private mark() {
    const { plan, busy } = this.view;
    this.overlay.setMarks(
      plan.sources
        .filter((s) => busy[s.id])
        .map((s) => ({ id: s.id, res: s.res, at: { x: s.x, y: (this.scene.props.placed.get(s.id)?.top ?? 1) + 0.12, z: s.z } }))
    );
    this.wake();
  }

  private frame() {
    if (!this.shown) {
      this.shown = true;
      this.on.current.ready();
    }
    if (this.hoverAt && performance.now() - this.hoverSeen > 80) this.look();
    this.overlay.tick((id) => this.headOf(id));
  }

  private headOf(id: number): Spot3 | null {
    const b = this.scene.crew.beans.get(id);
    if (!b || (b.mode === "inside" && b.show < 0.3)) return null;
    return { x: b.pose.x, y: b.pose.y + 1.02, z: b.pose.z };
  }

  // ─── 말 ───

  private heroSays(text: string | undefined) {
    const hero = this.view.plan.villagers.find((v) => v.hero);
    if (!text || !hero) return;
    this.scene.crew.bringOut(hero.id);
    this.overlay.say(hero.id, text, true);
    this.wake();
  }

  /** 콩이가 하던 말을 거둔다 */
  private quiet() {
    const hero = this.view.plan.villagers.find((v) => v.hero);
    if (hero) this.overlay.hush(hero.id);
  }

  /** 들었다 놓은 주민이 한마디 한다 */
  private chat(id: number) {
    const v = this.view.plan.villagers.find((x) => x.id === id);
    if (!v) return;
    this.overlay.say(id, villagerLine(this.view.talk, v, Math.random()));
    this.wake();
  }

  // ─── 누르기 ───

  private tap(x: number, y: number, touch: boolean) {
    const { view, scene } = this;
    const { current: on } = this.on;
    this.host.focus({ preventScroll: true });
    if (view.mode === "place") {
      const g = scene.camera.ground(x, y);
      if (g) on.spot(g.x, g.z, !touch);
      return;
    }
    if (view.mode === "edit") {
      const hit = scene.pick(x, y, touch ? TOUCH : 4, (p) => p.item !== undefined);
      on.item(hit?.type === "prop" ? hit.prop.item! : null);
      return;
    }
    const hit = scene.pick(x, y, touch ? TOUCH : 4);
    if (!hit) return this.overlay.tag(null);
    if (hit.type === "bean") return this.pokeHero(hit.id);
    if (touch) this.label(hit.prop, 1900);
    if (view.plan.sources.some((s) => s.id === hit.prop.id) && on.source(hit.prop.id)) return;
    this.poke(hit.prop);
  }

  /** 주민을 콕 눌렀다: 폴짝 뛴다. 콩이에게서는 하트가 피어오른다 */
  private pokeHero(id: number) {
    const { crew } = this.scene;
    const b = crew.beans.get(id);
    const got = crew.grab(id);
    if (!b || !got) return;
    this.hush();
    crew.drop(id, true, !b.v.hero);
    this.wake();
    if (!b.v.hero) {
      if (this.still) this.chat(id);
      return;
    }
    for (let k = 0; k < (got.napping ? 1 : 2); k++) this.overlay.heart(b.x + (k ? 0.24 : -0.16), b.y + 1, b.z, k * 160);
    this.on.current.hero(got.napping);
  }

  /** 마을의 것을 눌렀다: 소리 글자와 부스러기가 튀고 흔들린다. 안에 있던 주민은 나와 본다 */
  private poke(p: TownProp) {
    const { scene, view } = this;
    const now = performance.now();
    const thing = townThing(p, view.plan.season);
    if (!thing || now - (this.poked.get(p.id) ?? -Infinity) < POKE_MS) return;
    this.poked.set(p.id, now);
    const top = scene.props.placed.get(p.id)?.top ?? 1;
    let sound = thing.sound;
    if (p.kind === "station" && !p.site) scene.rides.whistle(p.id, scene.time);
    if (p.kind === "rocket" && !p.site && view.plan.rocket === p.id && !scene.rides.launch(scene.time)) sound = "곧 새 로켓이 서요!";
    this.overlay.word(sound, p.x, top + 0.1, p.z);
    if (thing.chips) scene.effects.burst(thing.chips, p.x, Math.min(1.6, top * 0.6), p.z, 9, { wide: Math.min(p.rect.w, p.rect.d) * 0.3, up: 2 });
    if (thing.motion) scene.props.move(p.id, thing.motion);
    this.wake();
    if (!p.building || p.site) return;
    const who = scene.crew.callOut(p.id);
    if (who === "asleep") window.setTimeout(() => this.overlay.word("쿨쿨…", p.x, top + 0.1, p.z), 700);
    else if (who) this.overlay.say(who.v.id, doorLine(who.v.hero, Math.random()));
  }

  private press(x: number, y: number): boolean {
    if (this.view.mode !== "play") return false;
    const hit = this.scene.pick(x, y, TOUCH, (p) => p.item !== undefined);
    if (hit?.type !== "prop") return false;
    navigator.vibrate?.(14);
    this.on.current.item(hit.prop.item!);
    return true;
  }

  // ─── 끌기 ───

  private lift(x: number, y: number, touch: boolean, held: boolean): Carry | null {
    const { view, scene } = this;
    const { camera, crew } = scene;
    if (view.mode === "place" || view.mode === "edit") {
      // 놓을 자리의 그림자(또는 고른 것)를 손가락으로 끌어 옮긴다. 마우스는 가리키기만 해도 따라온다
      const from = camera.ground(x, y);
      const rect = view.mode === "place" ? (touch ? view.ghost?.rect : undefined) : view.plan.props.find((p) => p.id === view.selected)?.rect;
      const edge = touch ? 0.8 : 0;
      if (!from || !rect || from.x < rect.x - edge || from.x > rect.x + rect.w + edge || from.z < rect.z - edge || from.z > rect.z + rect.d + edge) return null;
      if (view.mode === "edit" && !this.on.current.drag()) return null;
      const off = { x: rect.x + rect.w / 2 - from.x, z: rect.z + rect.d / 2 - from.z };
      return {
        move: (px, py) => {
          const p = camera.ground(px, py);
          if (p) this.on.current.spot(p.x + off.x, p.z + off.z, false);
        },
        end: () => undefined,
      };
    }
    // 손가락은 잠깐 누르고 있어야 주민이 들린다(그냥 끌면 땅이 움직인다)
    if (this.still || (touch && !held)) return null;
    const hit = scene.pick(x, y, touch ? TOUCH : 3);
    if (hit?.type !== "bean") return null;
    const b = crew.beans.get(hit.id)!;
    const got = crew.grab(hit.id);
    if (!got) return null;
    if (touch) navigator.vibrate?.(12);
    this.hush();
    this.overlay.hush(hit.id);
    const move = (px: number, py: number) => {
      const p = camera.ground(px, py, 1.25);
      if (!p) return;
      const far = Math.max(1, Math.hypot(p.x, p.z) / 17.4);
      crew.hold(hit.id, p.x / far, 0.85, p.z / far);
      this.wake();
    };
    move(x, y);
    return {
      move,
      end: () => {
        crew.drop(hit.id, false, true);
        this.wake();
        if (b.v.hero && got.napping) this.on.current.hero(true);
      },
    };
  }

  // ─── 이름표 ───

  /** 누른 뒤 잠깐은 이름표를 띄우지 않는다(말풍선을 가리지 않게) */
  private hush() {
    this.quietUntil = performance.now() + 1000;
    this.overlay.tag(null);
  }

  private label(p: TownProp, ms = 0) {
    const { view } = this;
    const top = this.scene.props.placed.get(p.id)?.top ?? 1;
    const src = view.mode === "play" ? view.plan.sources.find((s) => s.id === p.id) : undefined;
    const name = view.mode === "edit" ? p.name : townThing(p, view.plan.season)?.label;
    if (!name) return this.overlay.tag(null);
    this.overlay.tag(src && !view.busy[src.id] ? `${name} · ${view.sourceTag(src)}` : name, () => ({ x: p.x, y: top + 0.08, z: p.z }), ms);
  }

  private hover(at: { x: number; y: number } | null) {
    this.hoverAt = at;
    if (!at) {
      this.overlay.tag(null);
      delete this.host.dataset.point;
      return;
    }
    if (this.view.mode === "place") {
      const g = this.scene.camera.ground(at.x, at.y);
      if (g) this.on.current.spot(g.x, g.z, false);
      return;
    }
    if (this.still) this.look();
  }

  /** 마우스 아래에 무엇이 있는지 본다(주민은 스스로 움직이므로 가만히 두어도 다시 본다) */
  private look() {
    this.hoverSeen = performance.now();
    const at = this.hoverAt;
    const { mode, plan } = this.view;
    if (!at || mode === "place") return;
    const hit = this.scene.pick(at.x, at.y, 3, mode === "edit" ? (p) => p.item !== undefined : undefined);
    if (hit) this.host.dataset.point = "true";
    else delete this.host.dataset.point;
    if (!hit || this.hoverSeen < this.quietUntil) this.overlay.tag(null);
    else if (hit.type === "prop") this.label(hit.prop);
    else if (this.overlay.talking(hit.id)) this.overlay.tag(null);
    else this.overlay.tag(plan.villagers.find((v) => v.id === hit.id)?.name ?? null, () => this.headOf(hit.id));
    if (this.still) this.scene.invalidate();
  }

  // ─── 키보드 ───

  /** 쓴 글쇠면 true */
  key(key: string): boolean {
    const { camera } = this.scene;
    const { mode } = this.view;
    const { current: on } = this.on;
    const arrow = ARROWS[key];
    if (arrow) {
      const [ax, ay] = arrow;
      if (mode === "edit") on.next(ax || ay);
      else if (mode === "place") {
        // 화면에서 본 방향에 가장 가까운 칸 쪽으로 옮긴다
        const c = Math.cos(camera.goal.yaw);
        const s = Math.sin(camera.goal.yaw);
        const x = ax * c + ay * s;
        const z = -ax * s + ay * c;
        if (Math.abs(x) >= Math.abs(z)) on.nudge(Math.sign(x), 0);
        else on.nudge(0, Math.sign(z));
      } else camera.pan(-ax * 90, -ay * 90, false);
    } else if (key === "+" || key === "=") this.zoom(0.78);
    else if (key === "-" || key === "_") this.zoom(1.28);
    else if (key === "[" || key === "q") this.turn(-1);
    else if (key === "]" || key === "e") this.turn(1);
    else if (key === "Home" || key === "0") this.frameAll();
    else if (key === "Escape" && mode !== "play") on.cancel();
    else if (mode === "place" && key === "r") on.rotate();
    else if (mode === "place" && (key === "Enter" || key === " ")) on.commit();
    else return false;
    this.wake();
    return true;
  }

  // ─── 화면의 단추 ───

  zoom(k: number) {
    this.scene.camera.zoom(k);
    this.wake();
  }

  /** 45도씩 돌아가며 본다 */
  turn(by: number) {
    const step = Math.PI / 4;
    const { camera } = this.scene;
    camera.go({ yaw: camera.goal.yaw + by * step });
    this.wake();
  }

  /** 마을 전체와 가운데를 번갈아 본다 */
  frameAll() {
    this.whole = !this.whole;
    this.scene.frameTown(this.whole);
  }

  /** 가려지지 않은 화면의 가운데 */
  centre() {
    return this.scene.camera.centre();
  }

  /** 화면에 보이지 않으면 그쪽으로 간다 */
  show(x: number, z: number) {
    const p = this.scene.camera.project(x, 0.4, z);
    const { insets: i } = this.view;
    if (p.seen && p.x > i.left + 44 && p.x < this.width - i.right - 44 && p.y > i.top + 70 && p.y < this.height - i.bottom - 40) return;
    this.scene.camera.go({ x, z });
    this.wake();
  }

  gather(id: string) {
    const src = this.view.plan.sources.find((s) => s.id === id);
    if (!src) return;
    this.quiet();
    this.scene.crew.gather(id);
    this.scene.props.move(id, src.kind === "tree" || src.kind === "bush" ? "sway" : "jolt");
    this.show(src.x, src.z);
    this.wake();
  }

  confirm(id: string) {
    this.scene.crew.confirm(id);
    this.scene.invalidate();
  }

  cancel(id: string) {
    this.scene.crew.cancel(id);
    this.scene.invalidate();
  }

  /** 단추로 콩이를 깨운다 */
  pokeFirst() {
    const hero = this.view.plan.villagers.find((v) => v.hero);
    if (hero) this.pokeHero(hero.id);
  }

  /** 새로 지은 것 위에 뜨는 글자 */
  shout(id: string | "hero", text: string) {
    const p = id === "hero" ? undefined : this.view.plan.props.find((x) => x.id === id);
    const at = p ? { x: p.x, y: (this.scene.props.placed.get(id)?.top ?? 1) + 0.25, z: p.z } : this.headOf(this.view.plan.villagers.find((v) => v.hero)?.id ?? 0);
    if (at) this.overlay.word(text, at.x, at.y, at.z, true);
    this.wake();
  }
}
