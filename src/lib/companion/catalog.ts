export type CompanionMood = "idle" | "studying" | "celebrate";

export interface CompanionStageMeta {
  stage: number;
  name: string;
  minXp: number;
  tagline: string;
  spriteUrl: string;
  frameSize: number;
  framesPerRow: number;
  rows: Record<CompanionMood, number>;
  accentColor: string;
}

export interface CompanionDefinition {
  id: string;
  name: string;
  description: string;
  stages: CompanionStageMeta[];
}

const DEFAULT_SHEET = {
  frameSize: 32,
  framesPerRow: 4,
  rows: { idle: 0, studying: 1, celebrate: 2 } as Record<CompanionMood, number>,
};

/**
 * 데이터 주도 도트 캐릭터 카탈로그.
 * 추후 새 캐릭터·스킨·방 소품 등을 추가할 때 코드 분기 없이 데이터 정의만 확장할 수 있다.
 */
export const COMPANION_CATALOG: Record<string, CompanionDefinition> = {
  "core-bot": {
    id: "core-bot",
    name: "코어 봇",
    description: "문제 풀이와 코딩 실습의 경험치로 함께 진화하는 레트로 픽셀 파트너",
    stages: [
      {
        stage: 1,
        name: "픽셀 코어",
        minXp: 0,
        tagline: "첫 학습을 기다리는 반짝이는 픽셀 캡슐",
        spriteUrl: "/sprites/characters/core-bot/stage-1.png",
        accentColor: "#2dd4bf",
        ...DEFAULT_SHEET,
      },
      {
        stage: 2,
        name: "호기심 봇",
        minXp: 60,
        tagline: "안테나가 돋고 작은 CRT 화면에 눈이 켜졌어요",
        spriteUrl: "/sprites/characters/core-bot/stage-2.png",
        accentColor: "#14b8a6",
        ...DEFAULT_SHEET,
      },
      {
        stage: 3,
        name: "탐구자 봇",
        minXp: 180,
        tagline: "헤드셋과 코랄 스카프를 두른 호기심 탐험가",
        spriteUrl: "/sprites/characters/core-bot/stage-3.png",
        accentColor: "#3b82f6",
        ...DEFAULT_SHEET,
      },
      {
        stage: 4,
        name: "엔지니어 봇",
        minXp: 400,
        tagline: "트윈 부스터와 네온 바이저로 무장한 실력자",
        spriteUrl: "/sprites/characters/core-bot/stage-4.png",
        accentColor: "#8b5cf6",
        ...DEFAULT_SHEET,
      },
      {
        stage: 5,
        name: "아키텍트 봇",
        minXp: 800,
        tagline: "픽셀 날개와 황금 왕관이 빛나는 마스터 파트너",
        spriteUrl: "/sprites/characters/core-bot/stage-5.png",
        accentColor: "#f59e0b",
        ...DEFAULT_SHEET,
      },
    ],
  },
};

export const DEFAULT_CHARACTER_ID = "core-bot";

export function getCompanionDefinition(characterId = DEFAULT_CHARACTER_ID): CompanionDefinition {
  return COMPANION_CATALOG[characterId] ?? COMPANION_CATALOG[DEFAULT_CHARACTER_ID];
}

export function getStageMeta(characterId: string, stage: number): CompanionStageMeta {
  const def = getCompanionDefinition(characterId);
  return def.stages.find((s) => s.stage === stage) ?? def.stages[0];
}
