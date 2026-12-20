"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import TownStrip from "./TownStrip";
import { buildSteps, itemDef, planTown, type TownItem, type TownTalkContext } from "@/lib/companion/town";

/** 5월 어느 날 낮 12시(한국 시간): 소개 마을은 늘 밝은 봄 한낮이다 */
const DEMO_NOW = Date.UTC(2026, 4, 12, 3, 0);
const DEMO_SEED = 4207;
/** 읍내 시대까지 연 마을 */
const DEMO_ERA = 5;
/** 주민들이 짓고 있는 콩빵집(다 지으면 잠시 뒤 다시 처음부터 짓는다) */
const DEMO_SITE = 8;
const DEMO_STEPS = buildSteps(itemDef("bakery")!);

/** 학습자가 골라 놓은 것 같은 소개 마을(왼쪽 끝 x, 그림 픽셀) */
const DEMO_ITEMS: TownItem[] = [
  // 집·마을
  { id: 1, kind: "hut-a", x: -200 },
  { id: 2, kind: "tent", x: -172 },
  { id: 3, kind: "hut-b", x: -146 },
  { id: 4, kind: "woodpile", x: -118 },
  { id: 5, kind: "house-b", x: -92 },
  { id: 6, kind: "well", x: -62 },
  { id: 7, kind: "cottage-a", x: -44 },
  { id: DEMO_SITE, kind: "bakery", x: -14 },
  { id: 9, kind: "stall-a", x: 16 },
  { id: 10, kind: "windmill", x: 42 },
  { id: 11, kind: "cottage-b", x: 72 },
  { id: 12, kind: "noticeboard", x: 100 },
  { id: 13, kind: "inn", x: 116 },
  { id: 14, kind: "beanfield", x: 152 },
  { id: 15, kind: "house-a", x: 182 },
  { id: 16, kind: "clocktower", x: 212 },
  // 나무
  { id: 20, kind: "tree-pine", x: -232 },
  { id: 21, kind: "tree-round", x: -130 },
  { id: 22, kind: "tree-round", x: -76 },
  { id: 23, kind: "tree-pine", x: 62 },
  { id: 24, kind: "tree-round", x: 146 },
  { id: 25, kind: "tree-pine", x: 236 },
  // 꾸미기·자연
  { id: 30, kind: "campfire", x: 30 },
  { id: 31, kind: "log", x: 46 },
  { id: 32, kind: "deco-flowers", x: -60 },
  { id: 33, kind: "deco-fence", x: 150 },
  { id: 34, kind: "deco-bench", x: 96 },
  { id: 35, kind: "deco-lamp", x: -20 },
  { id: 36, kind: "wildflowers", x: -184 },
  { id: 37, kind: "bush", x: -110 },
  { id: 38, kind: "grass", x: 204 },
  { id: 39, kind: "rock", x: -160 },
  { id: 40, kind: "deco-swing", x: 172 },
  { id: 41, kind: "wildflowers", x: 120 },
  { id: 42, kind: "bush", x: 226 },
];

/**
 * 첫 화면(로그인 전)에 보여 주는 소개 마을. 서버와 브라우저가 같은 입력으로 같은 마을을 그린다.
 * 학습자가 골라 놓은 것 같은 읍내에서, 주민들이 달려와 콩빵집을 뚝딱뚝딱 짓는다.
 */
export default function TownShowcase() {
  const [done, setDone] = useState(0);
  const doneRef = useRef(0);
  const [line, setLine] = useState<{ key: number; text: string } | null>(null);
  const seq = useRef(0);
  const plan = useMemo(
    () => planTown({ items: DEMO_ITEMS, building: { [DEMO_SITE]: done }, era: DEMO_ERA, now: DEMO_NOW, seed: DEMO_SEED }),
    [done]
  );
  const talk = useMemo<TownTalkContext>(() => ({ plan, villageName: "콩이네 마을", heroName: "콩이" }), [plan]);
  const onBuildStep = useCallback((item: number) => {
    if (item !== DEMO_SITE || doneRef.current >= DEMO_STEPS) return;
    doneRef.current += 1;
    setDone(doneRef.current);
    if (doneRef.current === DEMO_STEPS) setLine({ key: ++seq.current, text: "뚝딱! 콩빵집을 지었어요!" });
  }, []);
  const onNews = useCallback((text: string) => setLine({ key: ++seq.current, text }), []);

  // 다 지으면 잠시 뒤 다시 처음부터 짓는다(움직임 줄이기 설정에서는 다 지은 채로 둔다)
  useEffect(() => {
    if (done < DEMO_STEPS || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => {
      doneRef.current = 0;
      setDone(0);
    }, 9000);
    return () => window.clearTimeout(id);
  }, [done]);

  return (
    <TownStrip
      plan={plan}
      talk={talk}
      onBuildStep={onBuildStep}
      onNews={onNews}
      heroLine={line}
      focusX={-2}
      label="콩이와 친구들이 들판에 골라 놓은 것을 뚝딱뚝딱 짓는 마을"
    />
  );
}
