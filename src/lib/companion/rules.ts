// 콩 마을 보상 규칙과 말. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다(DB·세션 접근 금지).
//
// - 경험치(XP)는 자동 채점 문항을 "처음" 맞힐 때만 쌓이고 절대 줄지 않는다(무처벌 원칙).
// - 쌓인 XP는 건설 자재다. 콩 주민들이 자재로 마을 건물을 하나씩 짓는다(건설 순서는 town.ts의 BUILD_ORDER).
// - 보상마다 다른 자재가 하늘에서 내려온다: 확인 문제는 벽돌, 출력 예측은 나무 판자, 코딩 실습은 돌 블록 …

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

export interface MaterialInfo {
  name: string;
  /** public/sprites/materials.png 안의 순서(16×16 아이콘). 마을에 내려오는 자재 꾸러미(crates.png)도 같은 순서다 */
  icon: number;
}

/** 보상마다 마을에 도착하는 건설 자재. 아이콘 순서는 generate-sprites.py의 MATERIALS와 같다. */
export const REWARD_MATERIAL: Record<RewardSourceKind, MaterialInfo> = {
  check_pass: { name: "벽돌", icon: 0 },
  predict_pass: { name: "나무 판자", icon: 1 },
  lab_pass: { name: "돌 블록", icon: 2 },
  project_pass: { name: "유리창", icon: 3 },
  module_milestone: { name: "자재 수레", icon: 4 },
  field_milestone: { name: "황금 망치", icon: 5 },
};

export const MATERIAL_SPRITE = { url: "/sprites/materials.png", size: 16, count: 6 } as const;

/** 보상 종류 표시 순서(값이 작은 자재부터) */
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

/** 레슨 알림 한 줄: "벽돌 도착! +10 XP", 여러 개면 "벽돌 · 자재 수레 도착! +90 XP" */
export function deliveryToast(kinds: RewardSourceKind[], gainedXp: number): string {
  const names = [...new Set(kinds.map((k) => REWARD_MATERIAL[k].name))].join(" · ");
  return `${names || "자재"} 도착! +${Math.max(0, Math.floor(gainedXp))} XP`;
}

// ─── 마을 이름 ───────────────────────────────────────────────────

export const VILLAGE_NAME_MAX = 10;
export const DEFAULT_VILLAGE_NAME = "콩 마을";

/**
 * 사용자가 지어 준 마을 이름을 정리한다. 글자·숫자·공백과 몇 가지 귀여운 기호만 남기고 10자로 자른다.
 * 제어 문자·보이지 않는 문자·결합 부호(글자 위로 쌓이는 장식 문자)는 지운다. 빈 문자열이면 기본 이름을 쓴다.
 */
export function sanitizeVillageName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const cleaned = raw
    .normalize("NFC")
    .replace(/[^\p{L}\p{N} ._~\-♥♡★☆]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, VILLAGE_NAME_MAX).join("").trim();
}

/** 화면에 쓰는 마을 이름: 지어 준 이름이 없으면 "콩 마을", "마을"로 끝나지 않으면 붙인다(예: "뽀삐" → "뽀삐 마을") */
export function villageDisplayName(custom: string): string {
  const name = sanitizeVillageName(custom);
  if (!name) return DEFAULT_VILLAGE_NAME;
  return /마을$/.test(name) ? name : `${name} 마을`;
}

/** 브라우저 컴포넌트에 넘기는 마을 요약(나머지는 town.ts의 townProgress·planTown으로 계산한다) */
export interface VillageView {
  /** 화면에 쓰는 이름 */
  name: string;
  /** 사용자가 지어 준 이름(없으면 빈 문자열) */
  customName: string;
  xp: number;
}

export function villageView(customName: string, xp: number): VillageView {
  const custom = sanitizeVillageName(customName);
  return { name: villageDisplayName(custom), customName: custom, xp: Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0)) };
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

// ─── 심부름꾼 콩의 말(무처벌 원칙: 쉬었다 와도 절대 탓하지 않는다) ─────────────────

const TIER_LINES: Record<number, string[]> = {
  1: [
    "모닥불 곁에서 첫 공사를 준비하고 있어요. 문제를 풀면 자재가 와요!",
    "벽돌 한 장이면 장작더미를 쌓을 수 있어요. 확인 문제 하나 풀어 볼까요?",
    "오늘은 어떤 걸 배워요? 망치 들고 기다릴게요.",
  ],
  2: [
    "오두막이 생겨서 밤에도 따뜻해요. 다음 건물도 같이 지어요!",
    "우물 파고 콩밭 일구고… 자재만 오면 바로 시작해요!",
    "한 문제 한 문제가 벽돌 한 장이에요.",
  ],
  3: [
    "빵 굽는 냄새가 솔솔! 마을이 북적이기 시작했어요.",
    "새 이웃이 이사 와서 일손이 늘었어요. 영차영차!",
    "레슨 하나 끝낼 때마다 마을이 한 뼘씩 자라요.",
  ],
  4: [
    "이층집이 늘어선 읍내가 됐어요. 다들 공부 덕분이에요!",
    "예전에 푼 문제를 다시 풀면 더 오래 기억난대요.",
    "비계 위에서 보면 마을이 한눈에 보여요!",
  ],
  5: [
    "여관에 손님이 들기 시작했어요. 다음엔 무엇을 지을까요?",
    "돌다리 건너 새 집터를 봐 두었어요!",
    "새로운 분야에 도전하면 그 분야 건물도 지어져요.",
  ],
  6: [
    "별빛 성이 마을을 지켜 줘요. 함께 지어 줘서 고마워요!",
    "성채 도시가 되어도 망치질은 계속돼요. 헤헤.",
    "배운 것들이 마을 곳곳에서 반짝여요.",
  ],
};

export interface GreetingContext {
  tier: number;
  xp: number;
  userName?: string;
  topFieldTitle?: string;
  sleepy?: boolean;
  /** 날마다 다른 대사를 고르기 위한 값(예: 날짜 숫자). 서버·브라우저에서 같은 값을 써야 한다. */
  seed?: number;
}

export function villageGreeting(ctx: GreetingContext): string {
  if (ctx.sleepy) return "쿨쿨… 새근새근… (눌러서 깨워 주세요)";
  if (ctx.xp === 0) {
    return "안녕하세요! 콩 마을 심부름꾼이에요. 문제를 맞히면 하늘에서 자재가 내려오고, 주민들이 그걸로 마을을 지어요!";
  }
  const lines = TIER_LINES[ctx.tier] ?? TIER_LINES[1];
  const seed = Math.abs(Math.floor(ctx.seed ?? 0));
  const pick = seed % (lines.length + (ctx.topFieldTitle ? 1 : 0));
  if (ctx.topFieldTitle && pick === lines.length) {
    return `요즘은 ${ctx.topFieldTitle}에서 자재가 제일 많이 와요!`;
  }
  return lines[pick];
}

const POKE_LINES = [
  "헤헤, 간지러워요!",
  "영차영차! 오늘도 짓는 중이에요",
  "망치질하다 왔어요. 뚝딱!",
  "모자 삐뚤어졌어요? 헤헤",
  "같이 지으니까 행복해요!",
  "꺄르르~",
];

export const POKE_COMBO = 5;

/** 심부름꾼에게 인사할 때 대사. n은 연달아 인사한 횟수, roll은 0 이상 1 미만의 난수. */
export function pokeLine(n: number, roll: number): string {
  if (n > 0 && n % POKE_COMBO === 0) return "신난다! 같이 춤춰요 ♪";
  const r = Math.min(0.999999, Math.max(0, roll));
  return POKE_LINES[Math.floor(r * POKE_LINES.length)];
}

export function wakeLine(userName?: string): string {
  return userName ? `하암~ 잘 잤다! ${userName}님, 다시 같이 지어요.` : "하암~ 잘 잤다! 다시 같이 지어요.";
}
