"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import TownStrip, { type TownStripApi } from "./TownStrip";
import { buildSteps, itemDef, planTown, type TownItem, type TownTalkContext } from "@/lib/companion/town";

/** 5월 어느 날 낮 12시(한국 시간): 소개 마을은 늘 밝은 봄 한낮이다 */
const DEMO_NOW = Date.UTC(2026, 4, 12, 3, 0);
const DEMO_SEED = 4207;
/** 읍내 시대까지 연 마을 */
const DEMO_ERA = 5;
/** 주민들이 짓고 있는 콩빵집(다 지으면 잠시 뒤 다시 처음부터 짓는다) */
const DEMO_SITE = 5;
const DEMO_STEPS = buildSteps(itemDef("bakery")!);
/** 숲에서 한 번 모으러 보내는 간격(ms)과, 그루터기가 이만큼 생기면 숲이 다시 자란다 */
const GATHER_EVERY = 6500;
const REGROW_AFTER = 6;

/** 숲 빈터에 학습자가 지어 놓은 것 같은 작은 읍내(왼쪽 끝 x, 그림 픽셀) */
const DEMO_ITEMS: TownItem[] = [
  { id: 1, kind: "hut-a", x: -128 },
  { id: 2, kind: "tent", x: -102 },
  { id: 3, kind: "well", x: -36 },
  { id: 4, kind: "cottage-a", x: -20 },
  { id: DEMO_SITE, kind: "bakery", x: 6 },
  { id: 6, kind: "stall-a", x: 36 },
  { id: 7, kind: "house-b", x: 62 },
  { id: 8, kind: "windmill", x: 92 },
  { id: 9, kind: "campfire", x: -66 },
  { id: 10, kind: "log", x: -52 },
  { id: 11, kind: "deco-flowers", x: -30 },
  { id: 12, kind: "deco-lamp", x: 30 },
  { id: 13, kind: "beanfield", x: 120 },
  { id: 14, kind: "tree-round", x: -150 },
  { id: 15, kind: "tree-pine", x: 140 },
];

const reducedMotion = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * 첫 화면(로그인 전)에 보여 주는 소개 마을. 서버와 브라우저가 같은 입력으로 같은 마을을 그린다.
 * 야생 숲 빈터에 콩이가 일으킨 작은 읍내가 있고(콩이는 읍내 시대의 모자를 썼다), 주민들이 콩빵집을 뚝딱뚝딱 짓는 사이
 * 손이 빈 주민이 가까운 숲으로 달려가 나무를 베고 바위를 캐고 열매를 딴다(그루터기가 쌓이면 숲이 다시 자란다).
 */
export default function TownShowcase() {
  const [done, setDone] = useState(0);
  const doneRef = useRef(0);
  const [taken, setTaken] = useState<Record<string, number>>({});
  const [line, setLine] = useState<{ key: number; text: string } | null>(null);
  const seq = useRef(0);
  const api = useRef<TownStripApi | null>(null);
  const plan = useMemo(
    () => planTown({ items: DEMO_ITEMS, building: { [DEMO_SITE]: done }, era: DEMO_ERA, now: DEMO_NOW, seed: DEMO_SEED, taken }),
    [done, taken]
  );
  const planRef = useRef(plan);
  useEffect(() => {
    planRef.current = plan;
  }, [plan]);
  const talk = useMemo<TownTalkContext>(() => ({ plan, villageName: "콩이네 마을", heroName: "콩이" }), [plan]);
  const onBuildStep = useCallback((item: number) => {
    if (item !== DEMO_SITE || doneRef.current >= DEMO_STEPS) return;
    doneRef.current += 1;
    setDone(doneRef.current);
    if (doneRef.current === DEMO_STEPS) setLine({ key: ++seq.current, text: "뚝딱! 콩빵집을 지었어요!" });
  }, []);
  const onNews = useCallback((text: string) => setLine({ key: ++seq.current, text }), []);
  // 다 모은 곳은 그루터기·돌 부스러기·열매 없는 덤불이 되고, 여럿 쌓이면 숲이 한꺼번에 다시 자란다
  const onGathered = useCallback((id: string) => {
    setTaken((t) => (Object.keys(t).length >= REGROW_AFTER ? {} : { ...t, [id]: DEMO_NOW }));
  }, []);

  // 다 지으면 잠시 뒤 다시 처음부터 짓는다(움직임 줄이기 설정에서는 다 지은 채로 둔다)
  useEffect(() => {
    if (done < DEMO_STEPS || reducedMotion()) return;
    const id = window.setTimeout(() => {
      doneRef.current = 0;
      setDone(0);
    }, 9000);
    return () => window.clearTimeout(id);
  }, [done]);

  // 가끔 보이는 곳 가까이의 나무·바위·덤불로 모으러 보낸다(소개 마을은 서버 없이 곧바로 받아 준다)
  useEffect(() => {
    if (reducedMotion()) return;
    const id = window.setInterval(() => {
      const strip = api.current;
      if (!strip) return;
      const center = strip.viewCenter();
      const ready = planRef.current.sources
        .filter((s) => s.readyAt <= DEMO_NOW)
        .sort((a, b) => Math.abs(a.face - center) - Math.abs(b.face - center));
      const pick = ready[Math.floor(Math.random() * Math.min(3, ready.length))];
      if (pick && strip.gather(pick.id)) strip.confirmGather(pick.id);
    }, GATHER_EVERY);
    return () => window.clearInterval(id);
  }, []);

  return (
    <TownStrip
      plan={plan}
      talk={talk}
      onBuildStep={onBuildStep}
      onNews={onNews}
      onGathered={onGathered}
      apiRef={api}
      heroLine={line}
      focusX={-6}
      label="야생 숲 한가운데에서 콩이와 친구들이 나무를 베고 열매를 따 모은 재료로 마을을 짓는 모습"
    />
  );
}
