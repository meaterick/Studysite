"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import TownStrip from "./TownStrip";
import { planTown, tripsFor, type RewardJob, type TownTalkContext, type TownTrip } from "@/lib/companion/town";

/** 5월 어느 날 낮 12시(한국 시간): 소개 마을은 늘 밝은 봄 한낮이다 */
const DEMO_NOW = Date.UTC(2026, 4, 12, 3, 0);
/** 숲을 일궈 집 여러 채를 지은 읍내 시대 마을. 다락방 이층집을 올리는 중이고, 데이터 기록관도 공사 중이다 */
const DEMO_XP = 1400;
const DEMO_AFFINITY = { python: 90, math: 70, data: 30 };
const DEMO_SEED = 4207;
/** 소개 마을에서 주민들이 숲에 다녀오는 일: 실습·확인 문제·출력 예측을 맞혀 나무를 베고 돌을 캐고 열매를 딴다 */
const DEMO_REWARDS: RewardJob[] = [
  { id: "demo-lab", kind: "lab_pass", field: "python", xp: 35 },
  { id: "demo-check", kind: "check_pass", field: "math", xp: 10 },
  { id: "demo-predict", kind: "predict_pass", field: "data", xp: 15 },
];
const DEMO_GAIN = DEMO_REWARDS.reduce((n, r) => n + r.xp, 0);
const DEMO_TRIPS: TownTrip[] = tripsFor(DEMO_REWARDS, DEMO_XP + DEMO_GAIN);

/**
 * 첫 화면(로그인 전)에 보여 주는 소개 마을. 서버와 브라우저가 같은 입력으로 같은 마을을 그린다.
 * 실제 허브처럼 주민들이 숲에서 나무를 베고 돌을 캐고 열매를 따 와, 눈앞에서 이층집이 올라간다.
 */
export default function TownShowcase({ fieldTitles }: { fieldTitles: Partial<Record<string, string>> }) {
  const [delivered, setDelivered] = useState(0);
  const [line, setLine] = useState<{ key: number; text: string } | null>(null);
  const seq = useRef(0);
  const plan = useMemo(
    () => planTown({ xp: DEMO_XP + delivered, affinity: DEMO_AFFINITY, now: DEMO_NOW, seed: DEMO_SEED }),
    [delivered]
  );
  const talk = useMemo<TownTalkContext>(() => ({ plan, villageName: "콩이네 마을", heroName: "콩이", fieldTitles }), [plan, fieldTitles]);
  const onDeliver = useCallback((t: TownTrip) => setDelivered((d) => Math.min(DEMO_GAIN, d + t.xp)), []);
  const onNews = useCallback((text: string) => setLine({ key: ++seq.current, text }), []);
  return (
    <TownStrip
      plan={plan}
      talk={talk}
      jobs={DEMO_TRIPS}
      onDeliver={onDeliver}
      onNews={onNews}
      heroLine={line}
      focus="site"
      label="콩이와 친구들이 숲을 일궈 마을을 짓는 모습"
    />
  );
}
