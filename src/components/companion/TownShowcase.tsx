"use client";

import { useMemo } from "react";
import TownStrip from "./TownStrip";
import { planTown, type TownTalkContext } from "@/lib/companion/town";

/** 5월 어느 날 낮 12시(한국 시간): 소개 마을은 늘 밝은 봄 한낮이다 */
const DEMO_NOW = Date.UTC(2026, 4, 12, 3, 0);
/** 집 열두 채를 짓고 이층집을 올리는 중인 배움 읍내. 데이터 기록관도 공사 중이다 */
const DEMO_XP = 1400;
const DEMO_AFFINITY = { python: 90, math: 70, data: 30 };
const DEMO_SEED = 4207;

/**
 * 첫 화면(로그인 전)에 보여 주는 소개 마을. 서버와 브라우저가 같은 입력으로 같은 마을을 그린다.
 * 주민들은 실제 허브처럼 공사장에서 망치질하고 장작을 패며, 들어 올리면 말을 한다.
 */
export default function TownShowcase({ fieldTitles }: { fieldTitles: Partial<Record<string, string>> }) {
  const plan = useMemo(
    () => planTown({ xp: DEMO_XP, affinity: DEMO_AFFINITY, placed: { flowers: true, lamp: true }, theme: "meadow", now: DEMO_NOW, seed: DEMO_SEED }),
    []
  );
  const talk = useMemo<TownTalkContext>(() => ({ plan, villageName: "콩 마을", fieldTitles }), [plan, fieldTitles]);
  return <TownStrip plan={plan} talk={talk} focus="site" label="콩 주민들이 마을을 짓는 모습" />;
}
