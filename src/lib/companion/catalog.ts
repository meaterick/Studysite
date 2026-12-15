export type CompanionMood = "idle" | "studying" | "celebrate" | "sleep" | "love";

export interface SpriteSheet {
  /** 한 프레임의 가로·세로 픽셀 */
  frameSize: number;
  /** 한 줄(표정)에 들어 있는 프레임 수 */
  framesPerRow: number;
  /** 표정별 행 번호 */
  rows: Record<CompanionMood, number>;
}

/** scripts/sprites/generate-sprites.py가 만드는 시트 배치와 같아야 한다. */
export const SPRITE_SHEET: SpriteSheet = {
  frameSize: 32,
  framesPerRow: 4,
  rows: { idle: 0, studying: 1, celebrate: 2, sleep: 3, love: 4 },
};

export interface CompanionStageMeta {
  stage: number;
  name: string;
  /** 이 레벨에 닿으면 이 모습으로 자란다. */
  minLevel: number;
  tagline: string;
  spriteUrl: string;
  accentColor: string;
}

export interface CompanionDefinition {
  id: string;
  species: string;
  defaultNickname: string;
  description: string;
  stages: CompanionStageMeta[];
}

const SPRITE_BASE = "/sprites/characters/kongryong";

/**
 * 데이터 주도 도트 캐릭터 카탈로그.
 * 새 캐릭터를 더할 때는 스프라이트 시트와 이 정의만 추가하면 되고, 엔진·화면 코드는 바꾸지 않는다.
 */
export const COMPANION_CATALOG: Record<string, CompanionDefinition> = {
  kongryong: {
    id: "kongryong",
    species: "콩룡",
    defaultNickname: "콩이",
    description: "공부 간식을 먹고 알에서 깨어나 쑥쑥 자라는 동글동글 아기 용",
    stages: [
      {
        stage: 1,
        name: "꼼지락 알",
        minLevel: 1,
        tagline: "알 속에서 누군가 꼼지락꼼지락… 문제를 풀면 빼꼼 얼굴을 내밀어요.",
        spriteUrl: `${SPRITE_BASE}/stage-1.png`,
        accentColor: "#f4c06a",
      },
      {
        stage: 2,
        name: "아기 콩룡",
        minLevel: 3,
        tagline: "알껍질 모자를 쓴 갓 태어난 아기예요. 간식이라면 뭐든 좋아해요!",
        spriteUrl: `${SPRITE_BASE}/stage-2.png`,
        accentColor: "#5fd3a6",
      },
      {
        stage: 3,
        name: "꼬마 콩룡",
        minLevel: 7,
        tagline: "말랑한 뿔이 돋고 작은 날개가 파닥파닥! 스카프를 두른 호기심 대장이에요.",
        spriteUrl: `${SPRITE_BASE}/stage-3.png`,
        accentColor: "#ff8a8f",
      },
      {
        stage: 4,
        name: "학생 콩룡",
        minLevel: 13,
        tagline: "나비넥타이를 매고 책을 끼고 다니는 모범생. 공부할 땐 동그란 안경을 써요.",
        spriteUrl: `${SPRITE_BASE}/stage-4.png`,
        accentColor: "#6f8cf6",
      },
      {
        stage: 5,
        name: "박사 콩룡",
        minLevel: 21,
        tagline: "학사모를 쓰고 졸업장을 품은 지식 박사님. 날개도 제법 늠름해졌어요.",
        spriteUrl: `${SPRITE_BASE}/stage-5.png`,
        accentColor: "#f4b63c",
      },
      {
        stage: 6,
        name: "별빛 콩룡",
        minLevel: 36,
        tagline: "별 왕관과 하늘빛 날개를 얻은 전설의 콩룡. 배운 것들이 별처럼 반짝여요.",
        spriteUrl: `${SPRITE_BASE}/stage-6.png`,
        accentColor: "#b49cf6",
      },
    ],
  },
};

export const DEFAULT_CHARACTER_ID = "kongryong";

/** 예전 캐릭터 ID(core-bot 등)나 모르는 ID는 기본 캐릭터로 이어 준다. */
export function getCompanionDefinition(characterId: string = DEFAULT_CHARACTER_ID): CompanionDefinition {
  return COMPANION_CATALOG[characterId] ?? COMPANION_CATALOG[DEFAULT_CHARACTER_ID];
}

export function getStageMeta(characterId: string, stage: number): CompanionStageMeta {
  const def = getCompanionDefinition(characterId);
  return def.stages.find((s) => s.stage === stage) ?? def.stages[0];
}
