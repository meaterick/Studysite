import { useEffect, useRef } from "react";
import { builtNews, type TownPlan, type TownProp } from "@/lib/companion/life";
import { josa } from "@/lib/companion/rules";
import { itemDef } from "@/lib/companion/town";

export interface TownNews {
  /** 콩이가 하는 말 */
  lines: string[];
  /** 새로 지은 것(또는 콩이) 위에 뜨는 글자 */
  words: { id: string | "hero"; text: string }[];
  /** 모두 만세를 부를 일인가 */
  cheer: boolean;
}

/** 다 지은 순간 그 위에 뜨는 글자 */
function builtWord(p: TownProp): string {
  if (p.kind === "campfire") return "화르르!";
  return itemDef(p.kind)?.group === "nature" || p.kind === "deco-flowers" ? "쑥쑥!" : "뚝딱!";
}

/** 이 브라우저가 이미 축하한 것(TownProp id)의 목록을 읽고 새 목록을 적는다. 처음이거나 읽을 수 없으면 null */
function swapBuilt(key: string, ids: string[]): Set<string> | null {
  try {
    const raw = window.localStorage.getItem(key);
    window.localStorage.setItem(key, JSON.stringify(ids));
    const old = raw ? (JSON.parse(raw) as unknown) : null;
    return Array.isArray(old) ? new Set(old.filter((x): x is string => typeof x === "string")) : null;
  } catch {
    return null;
  }
}

/**
 * 마을에 새로 생긴 일을 알린다: 완공(지난번에 없던 것), 콩이의 첫 집, 이사 온 친구, 새 시대, 문명 완성.
 * 망치질이 잇달아 끝나 마을이 금세 다시 그려져도 앞선 소식이 사라지지 않도록, 타이머는 화면을 떠날 때만 지운다.
 */
export function useTownNews(plan: TownPlan, storageKey: string, heroName: string, tell: (news: TownNews) => void) {
  const timers = useRef(new Set<number>());
  const seen = useRef<{ tier: number; people: number; home: boolean; civ: boolean } | null>(null);
  const latest = useRef({ tell, heroName });
  useEffect(() => {
    latest.current = { tell, heroName };
  });
  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((id) => window.clearTimeout(id));
      list.clear();
      seen.current = null;
    };
  }, []);
  useEffect(() => {
    const was = seen.current;
    seen.current = { tier: plan.tier.tier, people: plan.villagers.length, home: plan.heroHome, civ: plan.civDone };
    const done = plan.props.filter((p) => p.item !== undefined && !p.site);
    const known = swapBuilt(
      `${storageKey}:built3`,
      done.map((p) => p.id)
    );
    const built = known ? done.filter((p) => !known.has(p.id)) : [];
    const defs = built.flatMap((p) => itemDef(p.kind) ?? []);
    const grown = was && plan.tier.tier > was.tier ? plan.tier : null;
    const friends = was ? plan.villagers.slice(was.people).filter((v) => !v.hero) : [];
    const name = latest.current.heroName;
    const lines: string[] = [];
    if (defs.length > 0 && defs.length <= 2) lines.push(...defs.map((d) => builtNews(d)));
    else if (defs.length > 2) lines.push(`뚝딱뚝딱! ${josa(defs[0].name, "와/과")} ${defs.length - 1}개를 더 지었어요!`);
    if (was && !was.home && plan.heroHome) lines.push(`이제 ${name}에게도 집이 생겼어요!`);
    if (friends.length > 0) lines.push(`새 친구 ${josa(friends.map((v) => v.name).join(", "), "이/가")} 이사 왔어요!`);
    if (grown) lines.push(`${josa(grown.name, "이/가")} 열렸어요! ${josa(name, "이/가")} ${grown.dress}.`);
    if (was && !was.civ && plan.civDone) lines.push("드디어 우리 문명을 다 이뤘어요!");
    if (lines.length === 0) return;
    const words = built.slice(0, 6).map((p): TownNews["words"][number] => ({ id: p.id, text: builtWord(p) }));
    if (grown) words.push({ id: "hero", text: "짜잔!" });
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      latest.current.tell({ lines, words, cheer: built.length > 0 || friends.length > 0 || !!grown });
    }, 450);
    timers.current.add(timer);
  }, [plan, storageKey]);
}
