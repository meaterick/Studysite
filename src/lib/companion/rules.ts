// 콩 마을 보상 규칙과 말. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다(DB·세션 접근 금지).
//
// - 경험치(XP)는 자동 채점 문항을 "처음" 맞힐 때만 쌓이고 절대 줄지 않는다(무처벌 원칙).
// - 5 XP마다 콩이의 기운 1이 생긴다. 어느 분야의 어떤 문제인지는 상관없다.
// - 기운으로 숲에서 재료(나무·돌·열매)를 모으고, 그 재료로 무엇을 어디에 지을지는 학습자가 정한다(town.ts).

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

// ─── 기운과 재료 ─────────────────────────────────────────────────

/** 이만큼의 XP가 기운 1이다. 보상 XP는 모두 5의 배수다 */
export const XP_PER_UNIT = 5;

/** 숲에서 모으는 재료: 나무(나무를 베어서)·돌(바위를 캐서)·열매(덤불에서 따서) */
export type Resource = "wood" | "stone" | "food";

/** 아이콘 순서. resources.png와 town/site-piles.png의 칸 순서와 같다 */
export const RESOURCES: Resource[] = ["wood", "stone", "food"];

export interface ResourceInfo {
  name: string;
  /** public/sprites/resources.png 안의 순서(16×16 아이콘) */
  icon: number;
}

export const RESOURCE_INFO: Record<Resource, ResourceInfo> = {
  wood: { name: "나무", icon: 0 },
  stone: { name: "돌", icon: 1 },
  food: { name: "열매", icon: 2 },
};

export const RESOURCE_SPRITE = { url: "/sprites/resources.png", size: 16, count: RESOURCES.length } as const;

/** 받은 보상 XP로 생긴 기운 한 줄: "기운 +2" */
export function resourceToast(units: number): string {
  return `기운 +${Math.max(0, Math.floor(units)).toLocaleString("ko-KR")}`;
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

/** 브라우저 컴포넌트에 넘기는 마을 이름 요약(마을 모습은 town.ts의 townState·planTown으로 계산한다) */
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
  1: ["숲의 나무를 누르면 제가 베어 올게요!", "모닥불을 피우면 밤에도 따뜻할 거예요.", "덤불에 열매가 주렁주렁 열렸어요!"],
  2: ["불을 피웠어요! 천막을 치면 우리 집이 생겨요.", "장작더미를 쌓고 콩밭을 일궈 볼까요?", "어디에 무엇을 놓을지는 마음대로예요!"],
  3: ["집을 하나 더 지으면 새 친구가 이사 와요!", "우물물이 시원하면 좋겠어요.", "밀짚모자 어때요? 농부가 된 기분이에요!"],
  4: [
    "빵 굽는 냄새가 솔솔! 마을이 북적이기 시작했어요.",
    "가로등을 세우면 밤길이 환해요.",
    "마음에 안 들면 옮기거나 허물어도 괜찮아요. 재료는 그대로 돌아와요!",
  ],
  5: ["이층집이 늘어선 읍내를 만들어요!", "풍차를 세우면 빙글빙글 돌 거예요.", "연못을 파면 친구들이 낚시하러 가요."],
  6: ["별빛 성을 지을 수 있대요. 어디에 지을까요?", "성벽을 쌓아 우리만의 왕국을 만들어요!", "처음엔 숲뿐이었는데, 왕국이 됐어요!"],
  7: ["도서관은 늘 조용하고 따뜻해요.", "천문대에서 별을 보면 마음이 반짝여요.", "언젠가 별까지 닿을 수 있을까요?"],
  8: ["기차역을 지으면 칙칙폭폭 기차가 와요!", "열기구를 띄우면 하늘에서 마을이 보여요!", "처음엔 모닥불 하나였는데, 이제 기계 시대예요!"],
  9: ["별빛 로켓을 만들 수 있어요!", "맨손으로 시작한 마을이 우주를 꿈꿔요. 고마워요!", "이 마을은 전부 우리가 고른 자리에 지었어요!"],
};

/** 마지막 시대의 과제까지 다 지은 뒤의 첫마디 */
const DONE_LINES = [
  "문명을 다 이뤘어요! 이제 마음껏 꾸며 볼까요?",
  "맨손으로 시작한 마을이 별까지 닿았어요. 고마워요!",
  "처음엔 모닥불 하나였는데… 우리 정말 대단해요!",
];

export interface GreetingContext {
  /** 열린 시대 번호 */
  tier: number;
  /** 아직 아무것도 짓지 않았다 */
  empty: boolean;
  /** 문명을 다 이뤘다 */
  civDone?: boolean;
  /** 주인공 이름(비우면 "콩이") */
  heroName?: string;
  sleepy?: boolean;
  /** 날마다 다른 대사를 고르기 위한 값(예: 날짜 숫자). 서버·브라우저에서 같은 값을 써야 한다. */
  seed?: number;
}

/** 허브에 들어왔을 때 콩이가 하는 첫마디 */
export function heroGreeting(ctx: GreetingContext): string {
  if (ctx.sleepy) return "쿨쿨… 새근새근… (눌러서 깨워 주세요)";
  if (ctx.empty) {
    const name = sanitizeHeroName(ctx.heroName ?? "") || DEFAULT_HERO_NAME;
    return `안녕하세요! 저는 ${josa(name, "이에요/예요")}. 아직은 이 숲에 저 혼자예요. 나무를 누르면 제가 베어 올게요!`;
  }
  const lines = ctx.civDone ? DONE_LINES : (TIER_LINES[ctx.tier] ?? TIER_LINES[1]);
  const seed = Math.abs(Math.floor(ctx.seed ?? 0));
  return lines[seed % lines.length];
}

const POKE_LINES = [
  "헤헤, 간지러워요!",
  "머리 위 새싹 예쁘죠? 헤헤",
  "같이 마을 만드니까 행복해요!",
  "영차영차! 오늘은 뭘 지어 볼까요?",
  "한 시대씩 자라는 게 신나요!",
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
