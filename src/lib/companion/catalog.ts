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
  /**
   * 32×32 프레임 안에서 몸이 차지하는 크기(그림 px, 기본 표정 기준). 둘레는 투명하다.
   * width: 가운데를 기준으로 좌우가 같은 폭(그림이 좌우로 뒤집혀도 맞게), height: 프레임 바닥에서 머리 꼭대기까지.
   * 화면이 말풍선 높이와 누를 수 있는 자리를 몸에 맞추는 데 쓴다(테스트가 스프라이트와 같은지 확인한다).
   */
  body: { width: number; height: number };
}

export interface CompanionDefinition {
  id: string;
  species: string;
  defaultNickname: string;
  description: string;
  stages: CompanionStageMeta[];
}

const SPRITE_BASE = "/sprites/characters/kongi";

/**
 * 데이터 주도 도트 캐릭터 카탈로그.
 * 새 캐릭터를 더할 때는 스프라이트 시트와 이 정의만 추가하면 되고, 엔진·화면 코드는 바꾸지 않는다.
 */
export const COMPANION_CATALOG: Record<string, CompanionDefinition> = {
  kongi: {
    id: "kongi",
    species: "새싹콩",
    defaultNickname: "콩이",
    description: "공부 간식을 먹고 머리에 새싹을 틔우며 쑥쑥 자라는 작은 콩",
    stages: [
      {
        stage: 1,
        name: "꼼지락 씨앗",
        minLevel: 1,
        tagline: "흙 위에서 꼼지락거리는 작은 씨앗콩. 문제를 풀어 주면 머리에서 새싹이 쏙 돋아요.",
        spriteUrl: `${SPRITE_BASE}/stage-1.png`,
        accentColor: "#f4c06a",
        body: { width: 10, height: 11 },
      },
      {
        stage: 2,
        name: "아기 새싹콩",
        minLevel: 3,
        tagline: "머리에 떡잎 두 장이 돋았어요! 마을 콩 주민들과 꼭 닮은 아기 콩이에요.",
        spriteUrl: `${SPRITE_BASE}/stage-2.png`,
        accentColor: "#5fb85a",
        body: { width: 10, height: 14 },
      },
      {
        stage: 3,
        name: "꼬마 새싹콩",
        minLevel: 7,
        tagline: "빨간 목도리를 두른 호기심 대장. 새싹도 한 뼘 더 자랐어요.",
        spriteUrl: `${SPRITE_BASE}/stage-3.png`,
        accentColor: "#ff8a8f",
        body: { width: 14, height: 18 },
      },
      {
        stage: 4,
        name: "학생 새싹콩",
        minLevel: 13,
        tagline: "책을 옆구리에 끼고 다니는 모범생. 공부할 땐 동그란 안경을 써요.",
        spriteUrl: `${SPRITE_BASE}/stage-4.png`,
        accentColor: "#6f8cf6",
        body: { width: 16, height: 20 },
      },
      {
        stage: 5,
        name: "박사 새싹콩",
        minLevel: 21,
        tagline: "학사모를 쓴 지식 박사님. 새싹이 모자 한가운데로 쏙 올라와요.",
        spriteUrl: `${SPRITE_BASE}/stage-5.png`,
        accentColor: "#8b86c9",
        body: { width: 14, height: 25 },
      },
      {
        stage: 6,
        name: "별빛 새싹콩",
        minLevel: 36,
        tagline: "새싹 끝에 별꽃이 핀 황금빛 콩. 배운 것들이 별처럼 반짝여요.",
        spriteUrl: `${SPRITE_BASE}/stage-6.png`,
        accentColor: "#f4b63c",
        body: { width: 16, height: 28 },
      },
    ],
  },
};

export const DEFAULT_CHARACTER_ID = "kongi";

/** 예전 캐릭터 ID(core-bot, kongryong 등)나 모르는 ID는 기본 캐릭터로 이어 준다(경험치는 그대로). */
export function getCompanionDefinition(characterId: string = DEFAULT_CHARACTER_ID): CompanionDefinition {
  return COMPANION_CATALOG[characterId] ?? COMPANION_CATALOG[DEFAULT_CHARACTER_ID];
}

/**
 * 몸을 프레임의 세로 가운데로 옮기려면 위로 몇 그림 px 올리는지(맨 아래 두 줄은 발밑 그림자).
 * 땅이 없는 작은 자리(레슨 위젯, 진화 장면)에서 쓴다. 땅 위에 서는 곳(허브, 소개 화면)은 올리지 않는다.
 */
export function bodyLift(body: { height: number } | undefined): number {
  // 무중단 배포 중 이전 버전 서버가 준 값에는 body가 없을 수 있다
  if (!body) return 0;
  return Math.max(0, Math.floor((SPRITE_SHEET.frameSize - 2 - body.height) / 2));
}

export function getStageMeta(characterId: string, stage: number): CompanionStageMeta {
  const def = getCompanionDefinition(characterId);
  return def.stages.find((s) => s.stage === stage) ?? def.stages[0];
}
