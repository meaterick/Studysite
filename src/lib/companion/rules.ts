// 콩 마을 보상 규칙과 말. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다(DB·세션 접근 금지).
//
// - 경험치(XP)는 자동 채점 문항을 "처음" 맞힐 때만 쌓이고 절대 줄지 않는다(무처벌 원칙).
// - 처음엔 야생 숲에 콩이 혼자 산다. 문제를 맞히면 콩이(와 친구들)가 숲에서 자원을 모아 와 마을을 짓는다
//   (건설 순서는 town.ts의 BUILD_ORDER).
// - 보상마다 모아 오는 자원이 다르다: 확인 문제는 나뭇가지, 출력 예측은 돌멩이, 코딩 실습은 통나무 …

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

export interface ResourceInfo {
  name: string;
  /** public/sprites/resources.png 안의 순서(16×16 아이콘). 주민이 이고 나르는 그림(town/goods.png)도 같은 순서다 */
  icon: number;
  /** "나뭇가지를 주우러"처럼 숲에 가는 까닭 */
  errand: string;
  /** "나뭇가지를 주웠어요"처럼 모아 온 일 */
  got: string;
}

/** 보상마다 숲에서 모아 오는 자원. 아이콘 순서는 generate-sprites.py의 RESOURCES와 같다. */
export const REWARD_RESOURCE: Record<RewardSourceKind, ResourceInfo> = {
  check_pass: { name: "나뭇가지", icon: 0, errand: "나뭇가지를 주우러", got: "나뭇가지를 주웠어요" },
  predict_pass: { name: "돌멩이", icon: 1, errand: "돌멩이를 주우러", got: "돌멩이를 주웠어요" },
  lab_pass: { name: "통나무", icon: 2, errand: "통나무를 하러", got: "통나무를 해 왔어요" },
  project_pass: { name: "큰 돌", icon: 3, errand: "큰 돌을 캐러", got: "큰 돌을 캐 왔어요" },
  module_milestone: { name: "열매 바구니", icon: 4, errand: "열매를 따러", got: "열매 바구니를 채웠어요" },
  field_milestone: { name: "반짝 수정", icon: 5, errand: "반짝 수정을 캐러", got: "반짝 수정을 캤어요" },
};

export const RESOURCE_SPRITE = { url: "/sprites/resources.png", size: 16, count: 6 } as const;

/** 보상 종류 표시 순서(작은 자원부터) */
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

/** 레슨 알림 한 줄: "콩이가 나뭇가지를 주웠어요! +10 XP", 여러 개면 "콩이가 나뭇가지 · 열매 바구니를 모았어요! +90 XP" */
export function gatherToast(kinds: RewardSourceKind[], gainedXp: number, heroName = ""): string {
  const unique = [...new Set(kinds)];
  const who = heroName ? `${josa(heroName, "이/가")} ` : "";
  const xp = `+${Math.max(0, Math.floor(gainedXp))} XP`;
  if (unique.length === 1) return `${who}${REWARD_RESOURCE[unique[0]].got}! ${xp}`;
  const names = unique.map((k) => REWARD_RESOURCE[k].name).join(" · ");
  return `${who}${josa(names || "자원", "을/를")} 모았어요! ${xp}`;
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
    "숲에서 혼자 지내요. 문제를 맞히면 나뭇가지를 주워 올게요!",
    "모닥불을 피우면 친구가 찾아올지도 몰라요.",
    "큰 나무 구멍 집은 아늑해요. 그래도 마을이 있으면 좋겠어요!",
  ],
  2: [
    "모닥불이 따뜻해요. 천막을 치면 첫 친구가 온대요!",
    "한 문제 한 문제가 나뭇가지 한 개예요.",
    "밤에도 모닥불 곁이라 하나도 안 무서워요.",
  ],
  3: [
    "오두막이 생겼어요! 우물도 파고 콩밭도 일궈요.",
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
    "여관에 손님이 들기 시작했어요. 다음엔 무엇을 지을까요?",
    "돌다리 건너 새 집터를 봐 두었어요!",
    "처음엔 저 혼자였는데, 이제 도시가 됐어요!",
  ],
  7: [
    "별빛 성이 마을을 지켜 줘요. 함께 지어 줘서 고마워요!",
    "성채 도시가 되어도 망치질은 계속돼요. 헤헤.",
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
    return `안녕하세요! 저는 ${josa(name, "이에요/예요")}. 문제를 맞히면 숲에서 나뭇가지를 주워 모닥불을 피울게요!`;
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
  "영차영차! 오늘도 짓는 중이에요",
  "숲에서 반짝이는 돌을 봤어요!",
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
