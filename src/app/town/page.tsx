import { cookies } from "next/headers";
import PixelStage from "@/components/companion/PixelStage";
import { getTr } from "@/i18n/server";
import { getCompanionSnapshot, townKeyOf } from "@/lib/companion/engine";
import { heroGreeting } from "@/lib/companion/rules";
import { civComplete, townSeed } from "@/lib/companion/town";
import { TOWN_GUIDE_COOKIE, TOWN_INCOME_COOKIE, parseTownIncome, townGuideCookie, townGuideSeen, townIncomeCookie } from "@/lib/companion/townCookie";
import { requireUser } from "@/lib/dal";
import { getLearningRecord } from "@/lib/learningStore";
import { studyPlanOf } from "@/lib/nextStudy";

export const generateMetadata = async () => ({ title: (await getTr())("콩 마을") });

/** 콩 마을: 문제를 맞혀 생긴 기운으로 숲에서 재료를 모아 마을을 짓는 화면. 무엇을 배웠는지(분야)는 마을과 상관없다. */
export default async function TownPage() {
  const user = await requireUser("/town");
  const snapshot = getCompanionSnapshot(user.id);
  const { town, village } = snapshot;
  const { next } = studyPlanOf(user.id, getLearningRecord(user.id));

  // 지난번 마을에 온 뒤 새로 생긴 기운은 콩이가 알린다. 어디까지 알렸는지는 쿠키가 기억한다
  // (처음이거나 다른 사람의 쿠키면 알리지 않고 인사만 한다).
  const townKey = townKeyOf(user.id);
  const jar = await cookies();
  const seenIncome = parseTownIncome(jar.get(TOWN_INCOME_COOKIE)?.value, townKey);
  // "키우는 법" 안내는 처음 온 날에만 펼쳐 둔다
  const guideSeen = townGuideSeen(jar.get(TOWN_GUIDE_COOKIE)?.value, townKey);

  return (
    <PixelStage
      userName={user.name}
      village={village}
      town={town}
      gained={seenIncome === null ? 0 : Math.max(0, town.income - seenIncome)}
      greeting={heroGreeting({
        tier: town.era,
        empty: town.items.length === 0,
        civDone: civComplete(town.items, town.era),
        heroName: village.heroName,
        sleepy: snapshot.sleepy,
        seed: snapshot.greetingSeed,
      })}
      sleepy={snapshot.sleepy}
      now={snapshot.now}
      townSeed={townSeed(townKey)}
      incomeCookie={seenIncome !== town.income ? townIncomeCookie(townKey, town.income) : null}
      storageKey={`kong-town:${townKey}`}
      studyHref={next?.href ?? null}
      guideOpen={!guideSeen}
      guideCookie={guideSeen ? null : townGuideCookie(townKey)}
    />
  );
}
