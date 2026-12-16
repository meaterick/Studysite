"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import PixelSprite from "./PixelSprite";
import type { CompanionMood } from "@/lib/companion/catalog";
import { josa } from "@/lib/companion/rules";

// 콩이(새싹콩): 내 학습 허브 곳곳을 돌아다니는 도트 친구.
// 집(정보 상자 윗변, 마을 모닥불 곁)에서 걷고, 공부하고, 낮잠 자고, 춤춘다.
// 가끔 상자 뒤로 쏙 숨었다가 화면에 보이는 분야 카드 위로 빼꼼 나타나고, 옆 카드로 폴짝 건너가기도 한다.
// 서는 곳은 [data-kong-perch] 요소(집 상자·분야 카드)의 윗변이다. 좌표는 집 상자 기준이라 스크롤과 상관없다.
// 화면의 글자·단추·카드는 절대 가리지 않는다: 분야 카드에서는 머리 위가 비어 있는 자리에만 서고,
// 거기서는 말풍선·하트 없이 조용히 놀다가, 집에 돌아와서 어디에 다녀왔는지 말한다.
// 마우스를 올리거나 키보드로 고르면 그 자리에 멈춘다. 움직임 줄이기 설정에서는 집에 가만히 있다.

/** 그림 크기(CSS px: 32px 그림의 2배) */
const SIZE = 64;
/**
 * 가리면 안 되는 것과 겹치는지 볼 때 쓰는 넉넉한 상자의 반폭과 키(그림 바닥 기준).
 * 어느 단계든 돌아다닐 때의 모습(걷기·공부, 머리 위 음표와 걸음 들썩임까지)이 이 안에 들어간다.
 */
const BODY_HALF = 24;
const BODY_TALL = SIZE - 6;
/** 몸 크기를 모를 때(무중단 배포 중 이전 서버의 값) 쓰는 크기(그림 px) */
const BODY_FALLBACK = { width: 16, height: 28 };
/** 카드 양 끝에서 이만큼 안쪽에만 선다(몸 반쪽 + 둥근 모서리) */
const EDGE = 40;
/** 처음 서는 곳: 집 상자 가운데(마을 모닥불)에서 오른쪽으로 */
const HOME_AT = 56;
/** 화면 위쪽(사이트 머리글)에 가리지 않고 몸이 다 보이는 윗변 높이 */
const TOP_SAFE = 136;
/** 걷는 빠르기(px/ms) */
const WALK = 0.07;
/** 설 자리를 고르는 간격(px) */
const STEP = 16;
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

/** 분야 이름에서 괄호 설명을 뺀다. 예: "데이터 처리 (NumPy · pandas)" → "데이터 처리" */
const shortTitle = (title: string) => title.replace(/\s*\(.*\)\s*$/, "");

/** 분야 카드에 들렀다가 집에 와서 하는 말 */
const BACK_LINES: ((title: string) => string)[] = [
  (t) => `${t} 쪽에 다녀왔어요!`,
  (t) => `킁킁, ${t} 냄새가 났어요!`,
  (t) => `${josa(t, "이/가")} 기다리고 있었어요.`,
  (t) => `${josa(t, "을/를")} 풀면 간식이 와요!`,
  (t) => `${t}, 같이 조금만 해 볼까요?`,
];

/** 서 있는 곳: 어느 윗변의 가운데에서 몇 px 옆인지 */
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
  spot: Spot | null;
  x: number;
  y: number;
  /** 바뀌면 하던 일을 그만둔다 */
  token: number;
  anim: Animation | null;
  animKind: "move" | "rise" | null;
  hover: boolean;
  focus: boolean;
  /** 사용자 동작에 따른 표정(쓰다듬기·먹이기·깊은 낮잠)이 있는 동안은 새 일을 시작하지 않는다 */
  override: CompanionMood | null;
  /** 집을 나와 한 일 수 */
  away: number;
  timer: number;
  summon: (() => void) | null;
}

function syncPause(s: PetState) {
  const a = s.anim;
  if (!a) return;
  const stop = s.hover || s.focus;
  if (stop && a.playState === "running") a.pause();
  else if (!stop && a.playState === "paused") a.play();
}

export interface KongPetProps {
  spriteUrl: string;
  /** 단추 이름(쓰다듬기·깨우기) */
  label: string;
  alt: string;
  /** 사용자 동작에 따른 표정. 있는 동안은 그 자리에서 기다린다 */
  mood: CompanionMood | null;
  /** 말풍선(바뀔 때마다 lineKey가 늘어난다). 집에 있을 때만 보인다 */
  line: string;
  lineKey: number;
  /** 늘어나면 곧바로 집으로 돌아온다(간식을 먹이거나 마을 소식을 전할 때) */
  summon: number;
  /** 눌렀다. 낮잠 중이었으면 true */
  onPoke: (napping: boolean) => void;
  /** 분야 카드에 다녀와서 한마디 */
  onChatter: (text: string) => void;
  /** 프레임 안 몸 크기(그림 px). 말풍선 높이와 누를 수 있는 자리를 몸에 맞춘다 */
  body?: { width: number; height: number };
  /** 머리 위에 띄울 것(하트·글자·간식). 집에 있을 때만 보인다 */
  children?: ReactNode;
}

export default function KongPet({ spriteUrl, label, alt, mood, line, lineKey, summon, onPoke, onChatter, body, children }: KongPetProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const riseRef = useRef<HTMLSpanElement>(null);
  const puffRef = useRef<HTMLSpanElement>(null);
  const onChatterRef = useRef(onChatter);
  const summonSeen = useRef(summon);
  const st = useRef<PetState>({
    spot: null,
    x: 0,
    y: 0,
    token: 0,
    anim: null,
    animKind: null,
    hover: false,
    focus: false,
    override: mood,
    away: 0,
    timer: 0,
    summon: null,
  });
  const [activity, setActivity] = useState<CompanionMood>("idle");
  const [hiddenKey, setHiddenKey] = useState(-1);

  useEffect(() => {
    onChatterRef.current = onChatter;
  }, [onChatter]);

  useEffect(() => {
    st.current.override = mood;
  }, [mood]);

  // 말풍선은 글 길이만큼 보였다가 사라진다.
  useEffect(() => {
    const ms = Math.min(9000, 2800 + line.length * 90);
    const id = window.setTimeout(() => setHiddenKey(lineKey), ms);
    return () => window.clearTimeout(id);
  }, [line, lineKey]);

  // ─── 돌아다니기 ───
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
      // 말풍선이 상자(허브 폭) 밖으로 나가지 않게 옆으로 민다
      const width = home.clientWidth;
      const half = Math.min(120, width / 2 - 4);
      const shift = Math.max(0, half + 4 - x) - Math.max(0, x + half + 4 - width);
      anchor.style.setProperty("--kong-shift", `${Math.round(shift)}px`);
    };

    const setDir = (dir: 1 | -1) => anchor.style.setProperty("--kong-dir", String(dir));

    /** 선 곳을 정한다. 집을 떠나 있으면 말풍선과 머리 위 효과를 숨긴다(화면을 가리지 않게) */
    const settle = (spot: Spot) => {
      s.spot = spot;
      if (spot.el === home) delete anchor.dataset.away;
      else anchor.dataset.away = "true";
    };

    const snap = () => {
      if (s.anim || !s.spot) return;
      // 서 있던 분야 카드가 사라지면(허브에 담기 등) 곧바로 집으로 돌아온다
      if (!s.spot.el.isConnected) {
        settle({ el: home, at: HOME_AT });
        s.away = 0;
      }
      const p = measure(s.spot);
      setPos(p.x, p.y);
    };

    /** 하던 움직임을 그 자리에서 멈추고, 숨어 있었으면 다시 보이게 한다 */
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

    /** 기다린다. 마우스를 올렸거나 반응하는 중이거나 탭이 숨어 있으면 시간이 가지 않는다 */
    const wait = (ms: number, my: number) =>
      new Promise<boolean>((resolve) => {
        let left = ms;
        let last = clock();
        const id = window.setInterval(() => {
          const now = clock();
          if (!s.hover && !s.focus && !s.override && !document.hidden) left -= now - last;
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

    /** 지금 선 자리가 속한 빈 구간(분야 카드에서). 자리가 막혔거나 안 보이면 없다 */
    const myRun = () => {
      const spot = s.spot!;
      if (!spot.el.isConnected) return null;
      return freeRuns(spot.el, solids()).find((run) => run.some((at) => Math.abs(at - spot.at) <= STEP * 0.75)) ?? null;
    };

    /** 같은 줄 바로 옆 카드로 폴짝 건너갈 자리(가는 길 위도 비어 있어야 한다) */
    const hopTarget = (): Spot | null => {
      const from = s.spot!.el;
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

    const act = async (m: CompanionMood, ms: number, my: number) => {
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

    /** 같은 윗변 위에서 걷는다(분야 카드에서는 빈 구간 안에서만) */
    const walk = async (my: number) => {
      const spot = s.spot!;
      let ats: number[] = [];
      if (spot.el === home) {
        const half = home.getBoundingClientRect().width / 2 - EDGE;
        for (let at = -half; at <= half; at += STEP) ats.push(at);
      } else ats = myRun() ?? [];
      ats = ats.filter((at) => Math.abs(at - spot.at) >= 40);
      if (ats.length === 0) return lookAround(my);
      const target = { el: spot.el, at: pick(ats) };
      const to = measure(target);
      setDir(to.x >= s.x ? 1 : -1);
      anchor.dataset.walk = "true";
      const ok = await moveTo(to.x, to.y, Math.abs(to.x - s.x) / WALK);
      delete anchor.dataset.walk;
      if (ok) s.spot = target;
      return ok && my === s.token;
    };

    /** 쏙 숨었다가 다른 곳에서 빼꼼 */
    const popTo = async (spot: Spot, my: number) => {
      if (!(await duck()) || my !== s.token) return false;
      if (!(await wait(450 + roll() * 700, my))) return false;
      settle(spot);
      const p = measure(spot);
      setPos(p.x, p.y);
      setDir(roll() < 0.5 ? 1 : -1);
      return (await peek()) && my === s.token;
    };

    const visit = (p: Perch, my: number) => {
      s.away = 0;
      return popTo({ el: p.el, at: pick(pick(p.runs)) }, my);
    };

    const goHome = async (my: number) => {
      const from = s.spot?.el;
      if (!(await popTo({ el: home, at: HOME_AT + (roll() - 0.5) * 120 }, my))) return false;
      s.away = 0;
      const title = from && from !== home ? from.dataset.kongLabel : undefined;
      if (title && roll() < 0.6) onChatterRef.current(pick(BACK_LINES)(shortTitle(title)));
      return true;
    };

    const hop = async (target: Spot, my: number) => {
      const to = measure(target);
      const dist = Math.abs(to.x - s.x);
      setDir(to.x >= s.x ? 1 : -1);
      const ok = await moveTo(to.x, to.y, Math.min(1100, 420 + dist * 0.9), 18 + dist * 0.04);
      if (!ok || my !== s.token) return false;
      settle(target);
      puff();
      return true;
    };

    /** 분야 카드를 떠난다: 집이 화면에 안 보이면 보이는 다른 카드로, 아니면 집으로 */
    const leave = async (my: number) => {
      const spots = perches(s.spot!.el);
      if (spots.length > 0 && !visible(home.getBoundingClientRect())) await visit(pick(spots), my);
      else await goHome(my);
    };

    const loop = async (my: number) => {
      while (my === s.token) {
        const atHome = s.spot?.el === home;
        if (!(await wait(atHome ? 2600 + roll() * 4400 : 3000 + roll() * 3000, my))) return;
        const r = roll();
        if (atHome) {
          const spots = perches(null);
          const homeSeen = visible(home.getBoundingClientRect());
          if (spots.length > 0 && r < (homeSeen ? 0.3 : 0.85)) await visit(pick(spots), my);
          else if (r < 0.55) await walk(my);
          else if (r < 0.7) await act("studying", 5000 + roll() * 5000, my);
          else if (r < 0.8) await act("celebrate", 2600, my);
          else if (r < 0.9) await act("sleep", 7000 + roll() * 7000, my);
          else await lookAround(my);
        } else {
          s.away++;
          // 서 있던 자리가 화면 밖으로 나갔거나, 무엇이 위에 생겨 가리게 되었으면 떠난다
          const next = r < 0.3 ? hopTarget() : null;
          if (!myRun() || s.away > 3) await leave(my);
          else if (next) await hop(next, my);
          else if (r < 0.55) await walk(my);
          else if (r < 0.75) await act("studying", 4000 + roll() * 3000, my);
          else await leave(my);
        }
      }
    };

    const start = (delay: number) => {
      window.clearTimeout(s.timer);
      const my = ++s.token;
      if (!reduced) s.timer = window.setTimeout(() => void loop(my), delay);
    };

    // 간식을 먹이거나 마을 소식이 오면 어디에 있든 펑! 하고 집으로 돌아온다.
    s.summon = () => {
      s.token++;
      window.clearTimeout(s.timer);
      stopAnim();
      setActivity("idle");
      if (s.spot?.el !== home) {
        settle({ el: home, at: HOME_AT });
        snap();
        puff();
        s.away = 0;
      }
      start(4000);
    };

    settle({ el: home, at: HOME_AT });
    snap();
    anchor.dataset.placed = "true";
    const ro = new ResizeObserver(snap);
    ro.observe(document.body);
    window.addEventListener("resize", snap);
    start(5000);

    return () => {
      s.token++;
      window.clearTimeout(s.timer);
      ro.disconnect();
      window.removeEventListener("resize", snap);
      s.anim?.cancel();
      s.anim = null;
      s.summon = null;
    };
  }, []);

  useEffect(() => {
    if (summon === summonSeen.current) return;
    summonSeen.current = summon;
    st.current.summon?.();
  }, [summon]);

  const hold = (on: boolean, kind: "hover" | "focus") => {
    st.current[kind] = on;
    syncPause(st.current);
  };

  const poke = () => {
    const napping = activity === "sleep";
    if (napping) setActivity("idle");
    onPoke(napping);
  };

  const size = body ?? BODY_FALLBACK;
  // 몸 크기(CSS px). 말풍선·머리 위 효과·누르는 자리가 이 값을 따른다(globals.css의 .kong-pet)
  const bodyVars = { "--kong-w": `${size.width * 2}px`, "--kong-h": `${size.height * 2}px` } as CSSProperties;

  return (
    <div ref={anchorRef} className="kong-pet" style={bodyVars}>
      <span aria-hidden="true" className="kong-pet-bubble" data-show={hiddenKey !== lineKey}>
        <span key={lineKey}>{line}</span>
      </span>
      <span aria-hidden="true" className="kong-pet-over">
        {children}
      </span>
      <span ref={puffRef} aria-hidden="true" className="kong-pet-puffs" />
      <button
        type="button"
        className="kong-pet-body"
        aria-label={label}
        onClick={poke}
        onPointerEnter={() => hold(true, "hover")}
        onPointerLeave={() => hold(false, "hover")}
        onFocus={() => hold(true, "focus")}
        onBlur={() => hold(false, "focus")}
      >
        <span ref={riseRef} className="kong-pet-rise">
          <span className="kong-pet-step">
            <span className="kong-pet-face">
              <PixelSprite spriteUrl={spriteUrl} mood={mood ?? activity} scale={2} alt={alt} />
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}
