// 콩 마을 보상 규칙과 말. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다(DB·세션 접근 금지).
//
// - 경험치(XP)는 자동 채점 문항을 "처음" 맞힐 때만 쌓이고 절대 줄지 않는다(무처벌 원칙).
// - 처음엔 나무와 풀, 동물뿐인 숲에 콩이 혼자 산다. 문제를 맞히면 그 XP만큼 콩이(와 친구들)가 일한다:
//   5 XP가 일손 한 번이고, 한 번 일할 때마다 나무를 베거나 돌을 캐거나 열매를 따서 자원(나무·돌·식량) 하나를 모은다.
// - 무엇을 모을지는 지금 짓는 건물에 무엇이 모자란지로 정해진다(town.ts의 BUILD_ORDER와 자원 장부).
//   자원이 다 모이면 건물이 완공되고, 모닥불에서 시작한 마을이 왕국·기차역·로켓을 지닌 문명으로 자란다.

export type RewardSourceKind =
  | "check_pass"
  | "predict_pass"
  | "lab_pass"
  | "project_pass"
  | "module_milestone"
  | "field_milestone";

export const REWARD_XP: Record<RewardSourceKind, number> = {
  check_pass: 10,
  predict_pass: 15,
  lab_pass: 35,
  project_pass: 60,
  module_milestone: 80,
  field_milestone: 300,
};

export const REWARD_LABEL: Record<RewardSourceKind, string> = {
  check_pass: "확인 문제 정답",
  predict_pass: "출력 예측 정답",
  lab_pass: "코딩 실습 통과",
  project_pass: "미니 프로젝트 통과",
  module_milestone: "모듈 완주",
  field_milestone: "분야 완주",
};

/** 보상 종류 표시 순서(작은 보상부터) */
export const REWARD_KINDS: RewardSourceKind[] = [
  "check_pass",
  "predict_pass",
  "lab_pass",
  "project_pass",
  "module_milestone",
  "field_milestone",
];

export function isRewardKind(value: string): value is RewardSourceKind {
  return (REWARD_KINDS as string[]).includes(value);
}

// ─── 자원 ────────────────────────────────────────────────────────

/** 이만큼의 XP가 일손 한 번(자원 하나)이다. 보상 XP는 모두 5의 배수다 */
export const XP_PER_UNIT = 5;

/** 숲에서 모으는 자원: 나무(나무를 벤다), 돌(바위를 캔다), 식량(열매를 따거나 콩밭에서 거둔다) */
export type Resource = "wood" | "stone" | "food";

/** 자원 표시 순서. resources.png와 town/goods.png·town/site-piles.png의 칸 순서와 같다 */
export const RESOURCES: Resource[] = ["wood", "stone", "food"];

export type ResourceCount = Record<Resource, number>;

export interface ResourceInfo {
  name: string;
  /** public/sprites/resources.png 안의 순서(16×16 아이콘) */
  icon: number;
  /** "나무를 베러"처럼 숲에 가는 까닭 */
  errand: string;
  /** "나무를 베었어요"처럼 모아 온 일 */
  got: string;
  /** "나무를 베고"처럼 이어 말할 때 */
  and: string;
}

export const RESOURCE_INFO: Record<Resource, ResourceInfo> = {
  wood: { name: "나무", icon: 0, errand: "나무를 베러", got: "나무를 베었어요", and: "나무를 베고" },
  stone: { name: "돌", icon: 1, errand: "돌을 캐러", got: "돌을 캤어요", and: "돌을 캐고" },
  food: { name: "식량", icon: 2, errand: "열매를 따러", got: "열매를 땄어요", and: "열매를 따고" },
};

/** 콩밭이 생긴 뒤에는 식량을 열매 대신 콩밭에서 거둔다 */
const FARM_FOOD: Pick<ResourceInfo, "errand" | "got" | "and"> = { errand: "콩을 거두러", got: "콩을 거뒀어요", and: "콩을 거두고" };

/** 자원을 모으는 말(콩밭이 있으면 식량은 콩을 거둔다) */
export function resourceWords(r: Resource, farm = false): Pick<ResourceInfo, "errand" | "got" | "and"> {
  return r === "food" && farm ? FARM_FOOD : RESOURCE_INFO[r];
}

export const RESOURCE_SPRITE = { url: "/sprites/resources.png", size: 16, count: RESOURCES.length } as const;

export function noResources(): ResourceCount {
  return { wood: 0, stone: 0, food: 0 };
}

export function resourceTotal(c: ResourceCount): number {
  return c.wood + c.stone + c.food;
}

/** 모은 자원 한 줄: "나무 +2 · 식량 +1" */
export function resourceSummary(got: ResourceCount): string {
  return RESOURCES.filter((r) => got[r] > 0)
    .map((r) => `${RESOURCE_INFO[r].name} +${got[r]}`)
    .join(" · ");
}

/** 모을 자원 한 줄: "나무 3 · 돌 2"(0개는 뺀다) */
export function resourceList(c: ResourceCount): string {
  return RESOURCES.filter((r) => c[r] > 0)
    .map((r) => `${RESOURCE_INFO[r].name} ${c[r]}`)
    .join(" · ");
}

/**
 * 레슨 알림 한 줄: "콩이가 나무를 베었어요! +10 XP",
 * 여러 자원이면 "콩이가 나무를 베고 돌을 캤어요! +25 XP"(나무 → 돌 → 식량 순서).
 */
export function gatherToast(got: ResourceCount, gainedXp: number, heroName = "", farm = false): string {
  const who = heroName ? `${josa(heroName, "이/가")} ` : "";
  const xp = `+${Math.max(0, Math.floor(gainedXp))} XP`;
  const kinds = RESOURCES.filter((r) => got[r] > 0);
  if (kinds.length === 0) return `${who}숲에서 일하고 왔어요! ${xp}`;
  const words = kinds.map((r, i) => (i === kinds.length - 1 ? resourceWords(r, farm).got : resourceWords(r, farm).and));
  return `${who}${words.join(" ")}! ${xp}`;
}

// ─── 주인공 이름 ─────────────────────────────────────────────────

export const HERO_NAME_MAX = 10;
export const DEFAULT_HERO_NAME = "콩이";

/**
 * 사용자가 지어 준 주인공 이름을 정리한다. 글자·숫자·공백과 몇 가지 귀여운 기호만 남기고 10자로 자른다.
 * 제어 문자·보이지 않는 문자·결합 부호(글자 위로 쌓이는 장식 문자)는 지운다.
 * 예전에는 같은 칸에 마을 이름("초코 마을")을 저장했으므로 끝의 "마을"은 뗀다. 빈 문자열이면 기본 이름을 쓴다.
 */
export function sanitizeHeroName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const cleaned = raw
    .normalize("NFC")
    .replace(/[^\p{L}\p{N} ._~\-♥♡★☆]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const name = Array.from(cleaned).slice(0, HERO_NAME_MAX).join("").trim();
  const village = name.replace(/\s*마을$/, "").trim();
  return village || name;
}

/** 마을 이름: 주인공 이름 + "네 마을"(예: "콩이네 마을") */
export function villageNameOf(heroName: string): string {
  return `${heroName}네 마을`;
}

/** 브라우저 컴포넌트에 넘기는 마을 요약(나머지는 town.ts의 townProgress·planTown으로 계산한다) */
export interface VillageView {
  /** 주인공 이름(지어 준 이름이 없으면 "콩이") */
  heroName: string;
  /** 사용자가 지어 준 이름(없으면 빈 문자열) */
  customName: string;
  /** 마을 이름(예: "콩이네 마을") */
  name: string;
  xp: number;
}

export function villageView(customName: string, xp: number): VillageView {
  const custom = sanitizeHeroName(customName);
  const heroName = custom || DEFAULT_HERO_NAME;
  return {
    heroName,
    customName: custom,
    name: villageNameOf(heroName),
    xp: Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0)),
  };
}

// ─── 한국어 조사 ─────────────────────────────────────────────────

/** 숫자를 한국어로 읽었을 때의 받침(영·일·삼·육·칠·팔) */
const DIGIT_JONG: Record<string, number> = { "0": 21, "1": 8, "2": 0, "3": 16, "4": 0, "5": 0, "6": 1, "7": 8, "8": 8, "9": 0 };
/** 영문 끝 글자를 읽었을 때 받침처럼 들리는 경우(l → ㄹ, m → ㅁ, n → ㄴ) */
const LATIN_JONG: Record<string, number> = { l: 8, m: 16, n: 4 };

/** 마지막 글자의 종성 번호(0이면 받침 없음, 8이면 ㄹ). 끝에 붙은 ♥·★ 같은 기호는 읽지 않으므로 건너뛴다. 글자가 없으면 null */
function finalJong(word: string): number | null {
  const chars = Array.from(word.trim()).filter((ch) => /[\p{L}\p{N}]/u.test(ch));
  const last = chars[chars.length - 1];
  if (!last) return null;
  const code = last.codePointAt(0) ?? 0;
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28;
  if (last in DIGIT_JONG) return DIGIT_JONG[last];
  return LATIN_JONG[last.toLowerCase()] ?? 0;
}

export type JosaPair = "이/가" | "을/를" | "은/는" | "와/과" | "아/야" | "(으)로" | "이에요/예요";

/** 받침에 따라 알맞은 조사를 붙인다. 예: josa("콩 마을", "이/가") → "콩 마을이", josa("오두막", "(으)로") → "오두막으로" */
export function josa(word: string, pair: JosaPair): string {
  const jong = finalJong(word);
  const has = jong !== null && jong !== 0;
  switch (pair) {
    case "이/가":
      return word + (has ? "이" : "가");
    case "을/를":
      return word + (has ? "을" : "를");
    case "은/는":
      return word + (has ? "은" : "는");
    case "와/과":
      return word + (has ? "과" : "와");
    case "아/야":
      return word + (has ? "아" : "야");
    case "이에요/예요":
      return word + (has ? "이에요" : "예요");
    case "(으)로":
      return word + (has && jong !== 8 ? "으로" : "로");
  }
}

// ─── 콩이의 말(무처벌 원칙: 쉬었다 와도 절대 탓하지 않는다) ─────────────────

const TIER_LINES: Record<number, string[]> = {
  1: [
    "숲에서 혼자 지내요. 문제를 맞히면 나무를 베어 모닥불을 피울게요!",
    "토끼랑 새들이 제 친구예요. 그래도 마을이 있으면 좋겠어요!",
    "숲에는 나무도 돌도 열매도 가득해요. 무엇부터 지어 볼까요?",
  ],
  2: [
    "모닥불이 따뜻해요. 천막을 치면 첫 친구가 온대요!",
    "한 문제 한 문제가 나무 한 그루예요. 영차!",
    "밤에도 모닥불 곁이라 하나도 안 무서워요.",
  ],
  3: [
    "콩밭을 일궜어요! 이제 열매 대신 콩을 거둬요.",
    "친구랑 같이 지으니까 금방이에요. 영차영차!",
    "레슨 하나 끝낼 때마다 마을이 한 뼘씩 자라요.",
  ],
  4: [
    "빵 굽는 냄새가 솔솔! 마을이 북적이기 시작했어요.",
    "새 친구가 이사 와서 일손이 늘었어요.",
    "예전에 푼 문제를 다시 풀면 더 오래 기억난대요.",
  ],
  5: [
    "이층집이 늘어선 읍내가 됐어요. 다 공부 덕분이에요!",
    "새로운 분야를 공부하면 그 분야 건물도 지어져요.",
    "마을이 넓어지면서 숲이 조금씩 물러나요.",
  ],
  6: [
    "별빛 성이 마을을 지켜 줘요. 함께 지어 줘서 고마워요!",
    "이제 왕국이에요! 성벽 쌓느라 돌을 정말 많이 캤어요.",
    "처음엔 저 혼자였는데, 왕국이 됐어요!",
  ],
  7: [
    "책숲 도서관은 늘 조용하고 따뜻해요.",
    "공부하는 마을답게 어디서나 책 읽는 친구가 보여요.",
    "언젠가 별까지 닿을 수 있을까요?",
  ],
  8: [
    "칙칙폭폭! 기차 소리가 들리면 신나요.",
    "처음엔 나무 한 그루였는데, 이제 기차가 달려요!",
    "기계가 늘어도 나무 베기는 제가 제일 잘해요.",
  ],
  9: [
    "별까지 가는 길을 연구하고 있어요!",
    "숲에서 시작한 마을이 우주를 꿈꿔요. 고마워요!",
    "배운 것들이 마을 곳곳에서 반짝여요.",
  ],
};

export interface GreetingContext {
  tier: number;
  xp: number;
  /** 주인공 이름(비우면 "콩이") */
  heroName?: string;
  topFieldTitle?: string;
  sleepy?: boolean;
  /** 날마다 다른 대사를 고르기 위한 값(예: 날짜 숫자). 서버·브라우저에서 같은 값을 써야 한다. */
  seed?: number;
}

/** 허브에 들어왔을 때 콩이가 하는 첫마디 */
export function heroGreeting(ctx: GreetingContext): string {
  if (ctx.sleepy) return "쿨쿨… 새근새근… (눌러서 깨워 주세요)";
  if (ctx.xp === 0) {
    const name = sanitizeHeroName(ctx.heroName ?? "") || DEFAULT_HERO_NAME;
    return `안녕하세요! 저는 ${josa(name, "이에요/예요")}. 문제를 맞히면 숲에서 나무를 베어 모닥불을 피울게요!`;
  }
  const lines = TIER_LINES[ctx.tier] ?? TIER_LINES[1];
  const seed = Math.abs(Math.floor(ctx.seed ?? 0));
  const pick = seed % (lines.length + (ctx.topFieldTitle ? 1 : 0));
  if (ctx.topFieldTitle && pick === lines.length) {
    return `요즘은 ${ctx.topFieldTitle} 공부 덕분에 일손이 바빠요!`;
  }
  return lines[pick];
}

const POKE_LINES = [
  "헤헤, 간지러워요!",
  "목도리 예쁘죠? 헤헤",
  "같이 마을 만드니까 행복해요!",
  "영차영차! 오늘도 나무 베는 중이에요",
  "숲에서 아기 토끼를 봤어요!",
  "꺄르르~",
];

export const POKE_COMBO = 5;

/** 콩이를 쓰다듬을 때 대사. n은 연달아 쓰다듬은 횟수, roll은 0 이상 1 미만의 난수. */
export function pokeLine(n: number, roll: number): string {
  if (n > 0 && n % POKE_COMBO === 0) return "신난다! 같이 춤춰요 ♪";
  const r = Math.min(0.999999, Math.max(0, roll));
  return POKE_LINES[Math.floor(r * POKE_LINES.length)];
}

export function wakeLine(userName?: string): string {
  return userName ? `하암~ 잘 잤다! ${userName}님, 다시 같이 마을을 만들어요.` : "하암~ 잘 잤다! 다시 같이 마을을 만들어요.";
}
