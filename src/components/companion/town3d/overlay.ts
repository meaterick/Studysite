import { trHere } from "@/i18n/client";
import type { Resource } from "@/lib/companion/rules";
import type { TownCamera } from "./camera";

// 장면 위에 뜨는 글: 말풍선, 이름표, 떠오르는 글자, 하트, 모으러 가는 곳의 표시.
// 글자는 3D가 아니라 HTML로 두어 언제나 또렷하고, 매 장면마다 자리만 옮긴다. 화면 읽기 프로그램에는 aria-live가 따로 알린다.

export interface Spot3 {
  x: number;
  y: number;
  z: number;
}

interface Bubble {
  el: HTMLElement;
  text: HTMLElement;
  w: number;
  h: number;
  /** 화면 밖에 있어도 가장자리에 보인다 */
  always: boolean;
  timer: number;
  open: boolean;
}

interface Float {
  el: HTMLElement;
  at: Spot3;
}

const HEART = '<svg viewBox="0 0 24 22" width="20" height="18"><path d="M12 21C6 16.500 1.500 12.500 1.500 7.700 1.500 4.200 4.200 1.500 7.500 1.500c1.900 0 3.500.900 4.500 2.400 1-1.500 2.600-2.400 4.500-2.400 3.300 0 6 2.700 6 6.200C22.500 12.500 18 16.500 12 21z" fill="#ff5d83" stroke="#fff" stroke-width="1.600"/></svg>';

const div = (className: string, parent: HTMLElement): HTMLElement => {
  const el = document.createElement("div");
  el.className = className;
  parent.appendChild(el);
  return el;
};

export class Overlay {
  private readonly bubbles = new Map<number, Bubble>();
  private readonly floats = new Set<Float>();
  private readonly marks = new Map<string, Float>();
  private readonly tagEl: HTMLElement;
  private tagAt: (() => Spot3 | null) | null = null;
  private tagText = "";
  private tagTimer = 0;
  private width = 1;
  private height = 1;
  private inset = { top: 0, bottom: 0, left: 0, right: 0 };

  constructor(
    private readonly root: HTMLElement,
    private readonly camera: TownCamera
  ) {
    this.tagEl = div("town-tag", root);
  }

  resize(width: number, height: number) {
    [this.width, this.height] = [width, height];
  }

  setInsets(i: { top: number; bottom: number; left: number; right: number }) {
    this.inset = i;
  }

  // ─── 말풍선 ───

  /** 주민(id)이 말한다. 긴 말은 오래 떠 있다 */
  say(id: number, raw: string, always = false) {
    const text = trHere(raw);
    let b = this.bubbles.get(id);
    if (!b) {
      const el = div("town-bubble", this.root);
      b = { el, text: div("town-bubble-text", el), w: 0, h: 0, always, timer: 0, open: false };
      this.bubbles.set(id, b);
    }
    b.always = always;
    b.text.textContent = text;
    b.w = b.el.offsetWidth;
    b.h = b.el.offsetHeight;
    b.open = true;
    b.el.dataset.show = "true";
    window.clearTimeout(b.timer);
    b.timer = window.setTimeout(() => this.hush(id), Math.min(9000, 2800 + text.length * 85));
  }

  hush(id: number) {
    const b = this.bubbles.get(id);
    if (!b) return;
    window.clearTimeout(b.timer);
    b.open = false;
    delete b.el.dataset.show;
  }

  talking(id: number): boolean {
    return this.bubbles.get(id)?.open ?? false;
  }

  // ─── 이름표 ───

  /** at 위에 이름표를 띄운다. ms를 주면 그 뒤에 사라진다 */
  tag(text: string | null, at: (() => Spot3 | null) | null = null, ms = 0) {
    window.clearTimeout(this.tagTimer);
    if (text === null || !at) {
      this.tagAt = null;
      delete this.tagEl.dataset.show;
      return;
    }
    if (text !== this.tagText) this.tagEl.textContent = trHere((this.tagText = text));
    this.tagAt = at;
    this.tagEl.dataset.show = "true";
    if (ms) this.tagTimer = window.setTimeout(() => this.tag(null), ms);
  }

  // ─── 떠오르는 것 ───

  private float(el: HTMLElement, at: Spot3, ms: number) {
    const f = { el, at };
    this.floats.add(f);
    this.put(f);
    window.setTimeout(() => {
      this.floats.delete(f);
      el.remove();
    }, ms);
  }

  word(raw: string, x: number, y: number, z: number, strong = false) {
    if (this.floats.size > 18) return;
    const el = div("town-word", this.root);
    if (strong) el.dataset.strong = "true";
    div("", el).textContent = trHere(raw);
    this.float(el, { x, y, z }, strong ? 1700 : 1200);
  }

  heart(x: number, y: number, z: number, delay = 0) {
    const el = div("town-word", this.root);
    const inner = div("", el);
    inner.innerHTML = HEART;
    inner.style.animationDelay = `${delay}ms`;
    this.float(el, { x, y, z }, 1200 + delay);
  }

  // ─── 모으러 가는 곳 ───

  /** 주민이 모으러 가고 있는 곳마다 재료 표시를 띄운다 */
  setMarks(list: readonly { id: string; res: Resource; at: Spot3 }[]) {
    const keep = new Set(list.map((m) => m.id));
    for (const [id, f] of this.marks) {
      if (keep.has(id)) continue;
      f.el.remove();
      this.marks.delete(id);
    }
    for (const m of list) {
      const f = this.marks.get(m.id);
      if (f) f.at = m.at;
      else {
        const el = div("town-mark", this.root);
        el.dataset.res = m.res;
        div("", el);
        const made = { el, at: m.at };
        this.marks.set(m.id, made);
        this.put(made);
      }
    }
  }

  // ─── 매 장면 ───

  private put(f: Float) {
    const p = this.camera.project(f.at.x, f.at.y, f.at.z);
    f.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
    f.el.style.visibility = p.seen ? "" : "hidden";
  }

  /** where는 주민의 머리 위(집 안에 있으면 null) */
  tick(where: (id: number) => Spot3 | null) {
    const { inset } = this;
    for (const [id, b] of this.bubbles) {
      if (!b.open) continue;
      const at = where(id);
      const p = at && this.camera.project(at.x, at.y, at.z);
      if (!p || (!p.seen && !b.always)) {
        b.el.style.visibility = "hidden";
        continue;
      }
      const half = b.w / 2;
      const x = Math.max(inset.left + half + 10, Math.min(this.width - inset.right - half - 10, p.x));
      const y = Math.max(inset.top + b.h + 8, Math.min(this.height - inset.bottom - 12, p.y - 10));
      b.el.style.visibility = "";
      b.el.style.transform = `translate3d(${(x - half).toFixed(1)}px, ${(y - b.h).toFixed(1)}px, 0)`;
      const tail = Math.max(16 - half, Math.min(half - 16, p.x - x));
      b.el.style.setProperty("--tail", `${tail.toFixed(1)}px`);
    }
    if (this.tagAt) {
      const at = this.tagAt();
      const p = at && this.camera.project(at.x, at.y, at.z);
      this.tagEl.style.visibility = p?.seen ? "" : "hidden";
      if (p) {
        const x = Math.max(60, Math.min(this.width - 60, p.x));
        this.tagEl.style.transform = `translate3d(${x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    }
    for (const f of this.floats) this.put(f);
    for (const f of this.marks.values()) this.put(f);
  }

  dispose() {
    for (const b of this.bubbles.values()) window.clearTimeout(b.timer);
    window.clearTimeout(this.tagTimer);
    this.root.replaceChildren();
  }
}
