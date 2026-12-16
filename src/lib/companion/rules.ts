import type { CompanionDefinition, CompanionStageMeta } from "./catalog";

// 새싹콩(콩이) 성장 규칙. 서버와 브라우저가 함께 쓰는 순수 함수만 둔다(DB·세션 접근 금지).
//
// - 경험치(XP)는 자동 채점 문항을 "처음" 맞힐 때만 쌓이고 절대 줄지 않는다(무처벌 원칙).
// - 레벨은 XP = 10 × (레벨 − 1)² 곡선을 따른다. 첫 정답에 바로 Lv.2, 첫 레슨 안에 씨앗에서 새싹이 돋고,
//   커리큘럼 전체(약 2.8만 XP)를 마치면 Lv.50을 넘는다. 진화 단계는 레벨 문턱으로 정한다.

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

export interface SnackInfo {
  name: string;
  /** public/sprites/snacks.png 안의 순서(16×16 아이콘) */
  icon: number;
}

/** 보상마다 콩이가 받아먹는 간식. 아이콘 순서는 generate-sprites.py의 SNACKS와 같다. */
export const REWARD_SNACK: Record<RewardSourceKind, SnackInfo> = {
  check_pass: { name: "쿠키", icon: 0 },
  predict_pass: { name: "딸기", icon: 1 },
  lab_pass: { name: "컵케이크", icon: 2 },
  project_pass: { name: "조각 케이크", icon: 3 },
  module_milestone: { name: "꿀단지", icon: 4 },
  field_milestone: { name: "3단 축하 케이크", icon: 5 },
};

export const SNACK_SPRITE = { url: "/sprites/snacks.png", size: 16, count: 6 } as const;

/** 보상 종류 표시 순서(값이 작은 간식부터) */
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

// ─── 레벨 곡선 ───────────────────────────────────────────────────

export const LEVEL_XP_UNIT = 10;
export const MAX_LEVEL = 99;

/** 해당 레벨이 시작되는 누적 XP */
export function xpForLevel(level: number): number {
  const l = Math.min(Math.max(1, Math.floor(level)), MAX_LEVEL);
  return LEVEL_XP_UNIT * (l - 1) * (l - 1);
}

export function levelForXp(xp: number): number {
  const safe = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
  let level = Math.min(MAX_LEVEL, Math.floor(Math.sqrt(safe / LEVEL_XP_UNIT)) + 1);
  // 부동소수점 오차 보정
  while (level < MAX_LEVEL && xpForLevel(level + 1) <= safe) level++;
  while (level > 1 && xpForLevel(level) > safe) level--;
  return level;
}

export function stageForLevel(def: CompanionDefinition, level: number): CompanionStageMeta {
  let current = def.stages[0];
  for (const s of def.stages) {
    if (level >= s.minLevel) current = s;
  }
  return current;
}

export function stageForXp(def: CompanionDefinition, xp: number): CompanionStageMeta {
  return stageForLevel(def, levelForXp(xp));
}

export interface GrowthState {
  xp: number;
  level: number;
  isMaxLevel: boolean;
  levelStartXp: number;
  /** 다음 레벨이 시작되는 누적 XP(최고 레벨이면 null) */
  nextLevelXp: number | null;
  xpToNextLevel: number;
  /** 현재 레벨 안에서 채운 비율(0~100) */
  levelPct: number;
  stage: CompanionStageMeta;
  nextStage?: CompanionStageMeta;
  /** 다음 진화가 시작되는 누적 XP(마지막 단계면 null) */
  nextStageXp: number | null;
  xpToNextStage: number;
  /** 현재 단계에서 다음 진화까지 채운 비율(0~100) */
  stagePct: number;
}

export function growthFor(def: CompanionDefinition, rawXp: number): GrowthState {
  const xp = Math.max(0, Math.floor(Number.isFinite(rawXp) ? rawXp : 0));
  const level = levelForXp(xp);
  const isMaxLevel = level >= MAX_LEVEL;
  const levelStartXp = xpForLevel(level);
  const nextLevelXp = isMaxLevel ? null : xpForLevel(level + 1);
  const levelSpan = nextLevelXp === null ? 1 : Math.max(1, nextLevelXp - levelStartXp);
  const levelPct = nextLevelXp === null ? 100 : Math.min(100, Math.floor(((xp - levelStartXp) / levelSpan) * 100));

  const stage = stageForLevel(def, level);
  const idx = def.stages.findIndex((s) => s.stage === stage.stage);
  const nextStage = idx >= 0 && idx < def.stages.length - 1 ? def.stages[idx + 1] : undefined;
  const stageStartXp = xpForLevel(stage.minLevel);
  const nextStageXp = nextStage ? xpForLevel(nextStage.minLevel) : null;
  const stageSpan = nextStageXp === null ? 1 : Math.max(1, nextStageXp - stageStartXp);
  const stagePct = nextStageXp === null ? 100 : Math.min(100, Math.floor(((xp - stageStartXp) / stageSpan) * 100));

  return {
    xp,
    level,
    isMaxLevel,
    levelStartXp,
    nextLevelXp,
    xpToNextLevel: nextLevelXp === null ? 0 : Math.max(0, nextLevelXp - xp),
    levelPct,
    stage,
    nextStage,
    nextStageXp,
    xpToNextStage: nextStageXp === null ? 0 : Math.max(0, nextStageXp - xp),
    stagePct,
  };
}

/** 클라이언트 컴포넌트에 넘기는 직렬화 가능한 캐릭터 요약 */
export interface CompanionView {
  characterId: string;
  species: string;
  nickname: string;
  xp: number;
  level: number;
  levelPct: number;
  xpToNextLevel: number;
  isMaxLevel: boolean;
  stage: number;
  stageName: string;
  tagline: string;
  spriteUrl: string;
  accentColor: string;
  /** 프레임 안 몸 크기(그림 px). catalog.ts의 body와 같다 */
  body: { width: number; height: number };
  nextStageName?: string;
  nextStageLevel?: number;
  xpToNextStage: number;
  stagePct: number;
  totalStages: number;
}

export function companionView(def: CompanionDefinition, xp: number, nickname: string): CompanionView {
  const g = growthFor(def, xp);
  return {
    characterId: def.id,
    species: def.species,
    nickname: nickname || def.defaultNickname,
    xp: g.xp,
    level: g.level,
    levelPct: g.levelPct,
    xpToNextLevel: g.xpToNextLevel,
    isMaxLevel: g.isMaxLevel,
    stage: g.stage.stage,
    stageName: g.stage.name,
    tagline: g.stage.tagline,
    spriteUrl: g.stage.spriteUrl,
    accentColor: g.stage.accentColor,
    body: g.stage.body,
    nextStageName: g.nextStage?.name,
    nextStageLevel: g.nextStage?.minLevel,
    xpToNextStage: g.xpToNextStage,
    stagePct: g.stagePct,
    totalStages: def.stages.length,
  };
}

/** 경험치가 늘었을 때의 변화(레벨 업·진화 여부). 문제 보상과 간식 먹이기가 함께 쓴다. */
export interface GrowthChange {
  gainedXp: number;
  previousXp: number;
  totalXp: number;
  previousLevel: number;
  level: number;
  leveledUp: boolean;
  previousStage: number;
  stage: number;
  evolved: boolean;
  stageName: string;
  spriteUrl: string;
}

export function growthChange(def: CompanionDefinition, previousXp: number, totalXp: number): GrowthChange {
  const before = growthFor(def, previousXp);
  const after = growthFor(def, totalXp);
  return {
    gainedXp: Math.max(0, after.xp - before.xp),
    previousXp: before.xp,
    totalXp: after.xp,
    previousLevel: before.level,
    level: after.level,
    leveledUp: after.level > before.level,
    previousStage: before.stage.stage,
    stage: after.stage.stage,
    evolved: after.stage.stage > before.stage.stage,
    stageName: after.stage.name,
    spriteUrl: after.stage.spriteUrl,
  };
}

// ─── 이름(애칭) ──────────────────────────────────────────────────

export const NICKNAME_MAX = 10;

/**
 * 사용자가 지어 준 애칭을 정리한다. 글자·숫자·공백과 몇 가지 귀여운 기호만 남기고 10자로 자른다.
 * 제어 문자·보이지 않는 문자·결합 부호(글자 위로 쌓이는 장식 문자)는 지운다. 빈 문자열이면 기본 이름을 쓴다.
 */
export function sanitizeNickname(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const cleaned = raw
    .normalize("NFC")
    .replace(/[^\p{L}\p{N} ._~\-♥♡★☆]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, NICKNAME_MAX).join("").trim();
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

/** 받침에 따라 알맞은 조사를 붙인다. 예: josa("콩이", "이/가") → "콩이가", josa("새싹콩", "(으)로") → "새싹콩으로" */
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

// ─── 말풍선 대사(무처벌 원칙: 쉬었다 와도 절대 탓하지 않는다) ─────────────────────

const STAGE_LINES: Record<number, string[]> = {
  1: [
    "톡톡! 씨앗 속에서 다 듣고 있어요. 문제를 풀어 주면 힘이 나요.",
    "꼼지락꼼지락… 조금만 더 하면 머리에서 새싹이 쏙 돋을 것 같아요!",
    "오늘은 어떤 걸 배워요? 꼼지락거리며 기다리고 있을게요.",
  ],
  2: [
    "머리에 떡잎이 났어요! 제 보물 1호예요.",
    "어디서 쿠키 냄새가 나요… 확인 문제 하나 풀어 볼까요?",
    "같이 공부하면 무럭무럭 자랄 거예요!",
  ],
  3: [
    "새싹이 간질간질해요. 쑥쑥 자라는 중인가 봐요!",
    "목도리 펄럭! 오늘은 어떤 분야를 탐험해 볼까요?",
    "한 레슨씩 물 주듯이, 새싹을 키워 봐요!",
  ],
  4: [
    "안경 닦아 두었어요. 오늘도 한 레슨 같이 읽어요!",
    "예전에 푼 문제를 다시 풀면 더 오래 기억난대요.",
    "모범생 새싹콩 출석했습니다!",
  ],
  5: [
    "박사가 되어도 배울 건 끝이 없네요. 그래서 더 재밌어요!",
    "학사모가 살짝 무겁지만… 새싹이 받쳐 줘요!",
    "새로운 분야에 도전해 보는 건 어때요? 제가 응원할게요.",
  ],
  6: [
    "배운 것들이 별처럼 반짝여요. 함께 와 줘서 고마워요!",
    "새싹 끝에 별꽃이 피었어요. 다음엔 어디로 가 볼까요?",
    "별빛 콩이 되어도 간식은 여전히 좋아요. 헤헤.",
  ],
};

export interface GreetingContext {
  stage: number;
  xp: number;
  userName?: string;
  topFieldTitle?: string;
  sleepy?: boolean;
  /** 날마다 다른 대사를 고르기 위한 값(예: 날짜 숫자). 서버·브라우저에서 같은 값을 써야 한다. */
  seed?: number;
}

export function companionGreeting(ctx: GreetingContext): string {
  if (ctx.sleepy) return "쿨쿨… 새근새근… (눌러서 깨워 주세요)";
  if (ctx.xp === 0) {
    return "안녕하세요! 아직 작은 씨앗이지만 다 들려요. 문제를 풀어 주면 머리에서 새싹이 쏙 돋을 거예요!";
  }
  const lines = STAGE_LINES[ctx.stage] ?? STAGE_LINES[1];
  const seed = Math.abs(Math.floor(ctx.seed ?? 0));
  const pick = seed % (lines.length + (ctx.topFieldTitle ? 1 : 0));
  if (ctx.topFieldTitle && pick === lines.length) {
    return `요즘은 ${ctx.topFieldTitle}에서 받은 간식이 제일 맛있어요!`;
  }
  return lines[pick];
}

const POKE_LINES = [
  "헤헤, 간지러워요!",
  "쓰담쓰담 좋아요 ♥",
  "기분이 몽글몽글해져요~",
  "한 번만 더 해 주세요!",
  "같이 공부해서 행복해요!",
  "꺄르르~",
];

const STAGE_POKE: Record<number, string[]> = {
  1: ["씨앗이 따끈따끈해졌어요!", "톡! 톡! 여기 있어요!"],
  2: ["떡잎은 살살 만져 주세요~ 헤헤", "냠냠 간식 주시는 거예요?"],
  3: ["새싹이 간질간질해요!", "목도리가 펄럭펄럭~"],
  4: ["앗, 책 떨어뜨릴 뻔했어요!", "책 읽던 중이었는데… 좋아요!"],
  5: ["박사님도 쓰다듬는 건 좋아해요.", "학사모 술이 흔들흔들~"],
  6: ["별가루가 반짝반짝 흩날려요!", "별꽃이 더 밝게 빛나요!"],
};

export const POKE_COMBO = 5;

/** 쓰다듬을 때 대사. n은 연달아 쓰다듬은 횟수, roll은 0 이상 1 미만의 난수. */
export function pokeLine(stage: number, n: number, roll: number): string {
  if (n > 0 && n % POKE_COMBO === 0) return "신난다! 같이 춤춰요 ♪";
  const pool = [...POKE_LINES, ...(STAGE_POKE[stage] ?? [])];
  const r = Math.min(0.999999, Math.max(0, roll));
  return pool[Math.floor(r * pool.length)];
}

export function wakeLine(userName?: string): string {
  return userName ? `하암~ 잘 잤다! ${userName}님, 다시 만나서 반가워요.` : "하암~ 잘 잤다! 다시 만나서 반가워요.";
}

export function evolutionMessage(nickname: string, stageName: string): string {
  return `${josa(nickname, "이/가")} ${josa(stageName, "(으)로")} 자랐어요!`;
}

export function snackToast(kind: RewardSourceKind): string {
  return `${REWARD_SNACK[kind].name} 냠냠!`;
}
