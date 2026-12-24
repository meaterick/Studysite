"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import VillagerSprite, { type VillagerMood } from "./VillagerSprite";
import { heroRow } from "@/lib/companion/town";
import type { TownStripApi } from "./TownStrip";

// 놀러 다니는 콩이: 평소에는 마을(정보 상자 윗변의 도트 마을)에서 지내다가, 한가할 때 가끔 마을에서 쏙 숨어
// 화면에 보이는 분야 카드 위 빈자리로 빼꼼 나타난다. 거기서 걷고, 공부하고, 옆 카드로 폴짝 건너가다가
// 마을로 돌아와 놀다 온 이야기를 한다(말은 마을 안의 콩이가 한다). 짓기를 열면 곧바로 마을로 돌아온다.
// 서는 곳은 [data-kong-perch="field"] 요소(분야 카드)의 윗변이다. 좌표는 정보 상자([data-kong-perch="home"]) 기준이라 스크롤과 상관없다.
// 화면의 글자·단추·카드는 절대 가리지 않는다: 머리 위가 비어 있는 자리에만 서고, 말풍선 없이 조용히 논다.
// 마을에 있을 때는 이 그림이 보이지 않는다(마을 안의 콩이가 그 콩이다). 놀러 나간 콩이를 누르면 곧바로 마을로 돌아온다.
// 마우스를 올리거나 키보드로 고르면 그 자리에 멈춘다. 움직임 줄이기 설정에서는 놀러 나가지 않는다.

/** 그림 키(CSS px: 9×12 도트의 2배) */
const SIZE = 24;
/**
 * 가리면 안 되는 것과 겹치는지 볼 때 쓰는 넉넉한 상자의 반폭과 키(그림 바닥 기준).
 * 돌아다닐 때의 모습(걷기·망치질, 만세 부르며 들썩이는 높이까지)이 이 안에 들어간다.
 */
const BODY_HALF = 14;
const BODY_TALL = SIZE + 6;
/** 카드 양 끝에서 이만큼 안쪽에만 선다(몸 반쪽 + 둥근 모서리) */
const EDGE = 30;
/** 화면 위쪽(사이트 머리글)에 가리지 않고 몸이 다 보이는 윗변 높이 */
const TOP_SAFE = 136;
/** 걷는 빠르기(px/ms) */
const WALK = 0.07;
/** 설 자리를 고르는 간격(px) */
const STEP = 12;
/** 몸으로 가리면 안 되는 것: 글자·단추·그림·다른 카드 */
const SOLID = "h1, h2, h3, h4, h5, h6, p, a, button, input, select, textarea, label, img, svg, span, [data-kong-perch]";

// 사용자 동작·타이머·효과 안에서만 부른다(렌더링 중에는 쓰지 않는다).
const roll = () => Math.random();
const clock = () => performance.now();

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function pick<T>(list: T[]): T {
  return list[Math.floor(roll() * list.length)];
}

/** 카드 위에서 놀다가 마을에 돌아와서 하는 말 */
const BACK_LINES = [
  "저쪽에 놀러 갔다 왔어요!",
  "킁킁, 저쪽에서 달콤한 냄새가 났어요!",
  "구경 잘 했어요. 이제 뭘 지어 볼까요?",
  "폴짝폴짝 뛰어다녔더니 신나요!",
  "다녀왔어요! 마을이 그새 더 예뻐졌어요.",
];

/** 서 있는 곳: 분야 카드 윗변의 가운데에서 몇 px 옆인지 */
interface Spot {
  el: HTMLElement;
  at: number;
}

/** 갈 수 있는 분야 카드와 그 윗변의 빈자리(이어진 구간마다 가운데에서 몇 px) */
interface Perch {
  el: HTMLElement;
  runs: number[][];
}

interface PetState {
  /** 놀러 가 있는 분야 카드(마을에 있으면 null) */
  spot: Spot | null;
  x: number;
  y: number;
  /** 바뀌면 하던 일을 그만둔다 */
  token: number;
  anim: Animation | null;
  animKind: "move" | "rise" | null;
  hover: boolean;
  focus: boolean;
  /** 놀러 나와 한 일 수 */
  away: number;
  timer: number;
  /** 곧바로 마을로 돌아온다 */
  recall: (() => void) | null;
}

function syncPause(s: PetState) {
  const a = s.anim;
  if (!a) return;
  const stop = s.hover || s.focus;
  if (stop && a.playState === "running") a.pause();
  else if (!stop && a.playState === "paused") a.play();
}

export interface KongPetProps {
  /** 마을 안의 콩이를 다루는 손잡이 */
  api: RefObject<TownStripApi | null>;
  heroName: string;
  /** 지금 시대(콩이의 옷차림) */
  era: number;
  /** 놀러 나간 콩이를 눌렀다(마을로 돌아온 뒤에 부른다) */
  onPoke: () => void;
  /** 바뀔 때마다 놀러 나간 콩이가 곧바로 마을로 돌아온다(짓기를 열었을 때) */
  recall?: number;
}

export default function KongPet({ api, heroName, era, onPoke, recall = 0 }: KongPetProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const riseRef = useRef<HTMLSpanElement>(null);
  const puffRef = useRef<HTMLSpanElement>(null);
  const st = useRef<PetState>({
    spot: null,
    x: 0,
    y: 0,
    token: 0,
    anim: null,
    animKind: null,
    hover: false,
    focus: false,
    away: 0,
    timer: 0,
    recall: null,
  });
  const [activity, setActivity] = useState<VillagerMood>("idle");

  // ─── 놀러 다니기 ───
  useEffect(() => {
    const anchor = anchorRef.current;
    const rise = riseRef.current;
    const home = anchor?.closest<HTMLElement>('[data-kong-perch="home"]');
    if (!anchor || !rise || !home) return;
    const s = st.current;
    const reduced = prefersReducedMotion();

    const measure = (spot: Spot) => {
      const base = home.getBoundingClientRect();
      const r = spot.el.getBoundingClientRect();
      const half = Math.max(0, r.width / 2 - EDGE);
      const at = Math.max(-half, Math.min(half, spot.at));
      return { x: r.left - base.left - home.clientLeft + r.width / 2 + at, y: r.top - base.top - home.clientTop };
    };

    const setPos = (x: number, y: number) => {
      s.x = x;
      s.y = y;
      anchor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const setDir = (dir: 1 | -1) => anchor.style.setProperty("--kong-dir", String(dir));

    /** 분야 카드에 선다(보인다) */
    const settle = (spot: Spot) => {
      s.spot = spot;
      delete anchor.dataset.home;
    };

    /** 마을로 돌아간다(이 그림은 숨는다) */
    const settleHome = () => {
      s.spot = null;
      s.away = 0;
      anchor.dataset.home = "true";
    };

    const snap = () => {
      if (s.anim || !s.spot) return;
      // 서 있던 분야 카드가 사라지면(허브에 담기 등) 곧바로 마을로 돌아온다
      if (!s.spot.el.isConnected) {
        settleHome();
        api.current?.heroPop();
        return;
      }
      const p = measure(s.spot);
      setPos(p.x, p.y);
    };

    /** 하던 움직임을 그 자리에서 멈춘다 */
    const stopAnim = () => {
      const a = s.anim;
      if (a) {
        if (s.animKind === "move") {
          try {
            a.commitStyles();
          } catch {
            // 그려지지 않은 요소면 마지막 자리 그대로 둔다
          }
        }
        a.cancel();
        s.anim = null;
        s.animKind = null;
        const m = new DOMMatrixReadOnly(getComputedStyle(anchor).transform);
        s.x = m.m41;
        s.y = m.m42;
        if (s.spot) {
          const base = home.getBoundingClientRect();
          const r = s.spot.el.getBoundingClientRect();
          s.spot = { el: s.spot.el, at: s.x - (r.left - base.left - home.clientLeft + r.width / 2) };
        }
      }
      rise.style.transform = "";
      delete anchor.dataset.ducked;
      delete anchor.dataset.walk;
    };

    const play = (el: HTMLElement, kind: "move" | "rise", frames: Keyframe[], ms: number, easing = "linear") =>
      new Promise<boolean>((resolve) => {
        const a = el.animate(frames, { duration: Math.max(1, ms), easing });
        s.anim = a;
        s.animKind = kind;
        syncPause(s);
        a.finished.then(
          () => {
            if (s.anim === a) {
              s.anim = null;
              s.animKind = null;
            }
            resolve(true);
          },
          () => resolve(false)
        );
      });

    /** 기다린다. 마우스를 올렸거나 탭이 숨어 있으면 시간이 가지 않는다 */
    const wait = (ms: number, my: number) =>
      new Promise<boolean>((resolve) => {
        let left = ms;
        let last = clock();
        const id = window.setInterval(() => {
          const now = clock();
          if (!s.hover && !s.focus && !document.hidden) left -= now - last;
          last = now;
          if (my !== s.token) {
            window.clearInterval(id);
            resolve(false);
          } else if (left <= 0) {
            window.clearInterval(id);
            resolve(true);
          }
        }, 100);
      });

    const puff = () => {
      const box = puffRef.current;
      if (!box || reduced) return;
      const p = document.createElement("span");
      p.innerHTML = "<i></i><i></i><i></i>";
      box.appendChild(p);
      window.setTimeout(() => p.remove(), 600);
    };

    const moveTo = (tx: number, ty: number, ms: number, arc = 0) => {
      const fx = s.x;
      const fy = s.y;
      const steps = arc ? 16 : 1;
      const frames: Keyframe[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        frames.push({ transform: `translate3d(${fx + (tx - fx) * t}px, ${fy + (ty - fy) * t - arc * 4 * t * (1 - t)}px, 0)` });
      }
      setPos(tx, ty);
      return play(anchor, "move", frames, ms);
    };

    /** 서 있는 윗변 뒤로 쏙 숨는다 */
    const duck = () => {
      anchor.dataset.ducked = "true";
      puff();
      rise.style.transform = `translateY(${SIZE + 4}px)`;
      return play(rise, "rise", [{ transform: "translateY(0)" }, { transform: `translateY(${SIZE + 4}px)` }], 300, "cubic-bezier(0.5, 0, 0.9, 0.5)");
    };

    /** 윗변 뒤에서 빼꼼 나온다 */
    const peek = async () => {
      rise.style.transform = "";
      const ok = await play(
        rise,
        "rise",
        [{ transform: `translateY(${SIZE + 4}px)` }, { transform: "translateY(-6px)", offset: 0.75 }, { transform: "translateY(0)" }],
        520,
        "ease-out"
      );
      delete anchor.dataset.ducked;
      return ok;
    };

    const visible = (r: DOMRect) => r.top >= TOP_SAFE && r.top <= window.innerHeight - 24 && r.left >= 0 && r.right <= window.innerWidth;

    /** 가리면 안 되는 것들의 자리(콩이 자신은 뺀다) */
    const solids = () => {
      const out: DOMRect[] = [];
      for (const el of document.querySelectorAll<HTMLElement>(SOLID)) {
        if (anchor.contains(el)) continue;
        const q = el.getBoundingClientRect();
        if (q.width > 1 && q.height > 1) out.push(q);
      }
      return out;
    };

    /** 윗변(top) 위, 가로 x1~x2에 몸(과 뛰어오르는 높이)이 들어갈 만큼 비어 있나 */
    const clear = (solid: DOMRect[], top: number, x1: number, x2: number, lift = 0) =>
      solid.every((q) => q.bottom <= top - BODY_TALL - lift || q.top >= top - 1 || q.right <= x1 || q.left >= x2);

    /** 분야 카드 윗변에서 몸이 아무것도 가리지 않는 자리들(이어진 구간별) */
    const freeRuns = (el: HTMLElement, solid: DOMRect[]) => {
      const runs: number[][] = [];
      const r = el.getBoundingClientRect();
      const half = r.width / 2 - EDGE;
      if (half < 0 || !visible(r)) return runs;
      const mid = r.left + r.width / 2;
      let run: number[] = [];
      for (let at = -half; at <= half + 0.5; at += STEP) {
        if (clear(solid, r.top, mid + at - BODY_HALF, mid + at + BODY_HALF)) run.push(at);
        else if (run.length > 0) {
          runs.push(run);
          run = [];
        }
      }
      if (run.length > 0) runs.push(run);
      return runs;
    };

    /** 갈 수 있는 분야 카드들 */
    const perches = (except: HTMLElement | null): Perch[] => {
      const solid = solids();
      const out: Perch[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('[data-kong-perch="field"]')) {
        if (el === except) continue;
        const runs = freeRuns(el, solid);
        if (runs.length > 0) out.push({ el, runs });
      }
      return out;
    };

    /** 지금 선 자리가 속한 빈 구간. 자리가 막혔거나 안 보이면 없다 */
    const myRun = () => {
      const spot = s.spot;
      if (!spot || !spot.el.isConnected) return null;
      return freeRuns(spot.el, solids()).find((run) => run.some((at) => Math.abs(at - spot.at) <= STEP * 0.75)) ?? null;
    };

    /** 같은 줄 바로 옆 카드로 폴짝 건너갈 자리(가는 길 위도 비어 있어야 한다) */
    const hopTarget = (): Spot | null => {
      const from = s.spot?.el;
      if (!from) return null;
      const r = from.getBoundingClientRect();
      const solid = solids();
      const base = home.getBoundingClientRect();
      const fromX = base.left + home.clientLeft + s.x;
      for (const p of perches(from)) {
        const q = p.el.getBoundingClientRect();
        if (Math.abs(q.top - r.top) > 6) continue;
        const gap = q.left >= r.right ? q.left - r.right : r.left - q.right;
        if (gap < 0 || gap >= 64) continue;
        const mid = q.left + q.width / 2;
        const ats = p.runs.flat().sort((a, b) => Math.abs(mid + a - fromX) - Math.abs(mid + b - fromX));
        for (const at of ats.slice(0, 3)) {
          const toX = mid + at;
          const lift = 18 + Math.abs(toX - fromX) * 0.04;
          if (clear(solid, Math.min(r.top, q.top), Math.min(fromX, toX) - BODY_HALF, Math.max(fromX, toX) + BODY_HALF, lift)) return { el: p.el, at };
        }
      }
      return null;
    };

    const act = async (m: VillagerMood, ms: number, my: number) => {
      setActivity(m);
      const ok = await wait(ms, my);
      setActivity("idle");
      return ok;
    };

    const lookAround = async (my: number) => {
      for (let i = 0; i < 2; i++) {
        setDir(roll() < 0.5 ? 1 : -1);
        if (!(await wait(700 + roll() * 900, my))) return false;
      }
      return true;
    };

    /** 분야 카드 윗변의 빈 구간 안에서 걷는다 */
    const walk = async (my: number) => {
      const spot = s.spot;
      if (!spot) return false;
      const ats = (myRun() ?? []).filter((at) => Math.abs(at - spot.at) >= 40);
      if (ats.length === 0) return lookAround(my);
      const target = { el: spot.el, at: pick(ats) };
      const to = measure(target);
      setDir(to.x >= s.x ? 1 : -1);
      anchor.dataset.walk = "true";
      setActivity("walk");
      const ok = await moveTo(to.x, to.y, Math.abs(to.x - s.x) / WALK);
      delete anchor.dataset.walk;
      setActivity("idle");
      if (ok) s.spot = target;
      return ok && my === s.token;
    };

    /** 분야 카드 윗변 뒤에서 빼꼼 나타난다. 마을에서 나오는 길이면 마을의 콩이가 먼저 쏙 숨는다 */
    const visit = async (p: Perch, my: number) => {
      if (s.spot) {
        if (!(await duck()) || my !== s.token) return false;
      } else {
        await api.current?.heroDuck();
        if (my !== s.token) {
          api.current?.heroPop();
          return false;
        }
        anchor.dataset.ducked = "true";
        rise.style.transform = `translateY(${SIZE + 4}px)`;
      }
      if (!(await wait(450 + roll() * 700, my))) {
        if (!s.spot) api.current?.heroPop();
        return false;
      }
      const spot = { el: p.el, at: pick(pick(p.runs)) };
      s.away = 0;
      settle(spot);
      const at = measure(spot);
      setPos(at.x, at.y);
      setDir(roll() < 0.5 ? 1 : -1);
      return (await peek()) && my === s.token;
    };

    /** 마을로 돌아간다: 카드 뒤로 쏙 숨고, 마을의 콩이가 빼꼼 나와 어디에 다녀왔는지 말한다 */
    const goHome = async (my: number) => {
      const from = s.spot?.el;
      if (!(await duck()) || my !== s.token) return false;
      settleHome();
      api.current?.heroPop(from && roll() < 0.6 ? pick(BACK_LINES) : undefined);
      return true;
    };

    const hop = async (target: Spot, my: number) => {
      const to = measure(target);
      const dist = Math.abs(to.x - s.x);
      setDir(to.x >= s.x ? 1 : -1);
      setActivity("cheer");
      const ok = await moveTo(to.x, to.y, Math.min(1100, 420 + dist * 0.9), 18 + dist * 0.04);
      setActivity("idle");
      if (!ok || my !== s.token) return false;
      settle(target);
      puff();
      return true;
    };

    /** 분야 카드를 떠난다: 마을이 화면에 안 보이면 보이는 다른 카드로, 아니면 마을로 */
    const leave = async (my: number) => {
      const spots = perches(s.spot?.el ?? null);
      if (spots.length > 0 && !visible(home.getBoundingClientRect())) await visit(pick(spots), my);
      else await goHome(my);
    };

    const loop = async (my: number) => {
      while (my === s.token) {
        const atHome = !s.spot;
        if (!(await wait(atHome ? 7000 + roll() * 9000 : 3000 + roll() * 3000, my))) return;
        const r = roll();
        if (atHome) {
          // 마을 안의 콩이가 한가하고 갈 만한 분야 카드가 보일 때만 놀러 간다
          if (!api.current?.heroFree()) continue;
          const spots = perches(null);
          if (spots.length === 0) continue;
          if (r < (visible(home.getBoundingClientRect()) ? 0.4 : 0.9)) await visit(pick(spots), my);
        } else {
          s.away++;
          // 서 있던 자리가 화면 밖으로 나갔거나, 무엇이 위에 생겨 가리게 되었으면 떠난다
          const next = r < 0.3 ? hopTarget() : null;
          if (!myRun() || s.away > 3) await leave(my);
          else if (next) await hop(next, my);
          else if (r < 0.55) await walk(my);
          else if (r < 0.75) await act("work", 4000 + roll() * 3000, my);
          else await leave(my);
        }
      }
    };

    const start = (delay: number) => {
      window.clearTimeout(s.timer);
      const my = ++s.token;
      if (!reduced) s.timer = window.setTimeout(() => void loop(my), delay);
    };

    // 놀러 나간 콩이를 누르면 펑! 하고 곧바로 마을로 돌아온다.
    s.recall = () => {
      s.token++;
      window.clearTimeout(s.timer);
      stopAnim();
      setActivity("idle");
      if (s.spot) {
        puff();
        settleHome();
        api.current?.heroPop();
      }
      start(12000);
    };

    settleHome();
    anchor.dataset.placed = "true";
    const ro = new ResizeObserver(snap);
    ro.observe(document.body);
    window.addEventListener("resize", snap);
    start(9000);

    return () => {
      s.token++;
      window.clearTimeout(s.timer);
      ro.disconnect();
      window.removeEventListener("resize", snap);
      s.anim?.cancel();
      s.anim = null;
      s.recall = null;
    };
  }, [api]);

  // 짓기를 열면 놀러 나간 콩이가 마을로 돌아와 공사를 돕는다
  const recallSeen = useRef(recall);
  useEffect(() => {
    if (recall === recallSeen.current) return;
    recallSeen.current = recall;
    st.current.recall?.();
  }, [recall]);

  const hold = (on: boolean, kind: "hover" | "focus") => {
    st.current[kind] = on;
    syncPause(st.current);
  };

  const poke = () => {
    st.current.recall?.();
    onPoke();
  };

  return (
    <div ref={anchorRef} className="kong-pet" data-home="true">
      <span ref={puffRef} aria-hidden="true" className="kong-pet-puffs" />
      <button
        type="button"
        className="kong-pet-body"
        aria-label={`${heroName} 마을로 부르기`}
        onClick={poke}
        onPointerEnter={() => hold(true, "hover")}
        onPointerLeave={() => hold(false, "hover")}
        onFocus={() => hold(true, "focus")}
        onBlur={() => hold(false, "focus")}
      >
        <span ref={riseRef} className="kong-pet-rise">
          <span className="kong-pet-step">
            <span className="kong-pet-face">
              <VillagerSprite mood={activity} row={heroRow(era)} scale={2} />
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}
