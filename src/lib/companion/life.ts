import { DEFAULT_HERO_NAME, josa, sanitizeHeroName } from "./rules";
import { planWild, townHash, type TileRect } from "./land";
import {
  MAX_VILLAGERS,
  buildSteps,
  centerOf,
  civComplete,
  footprint,
  itemDef,
  itemPropId,
  sourceLook,
  sourceOfKind,
  tierAt,
  townSources,
  wildHidden,
  wordsOf,
  type PoiKind,
  type SourceLook,
  type TownItem,
  type TownItemDef,
  type TownSource,
  type TownTier,
} from "./town";
import { isNightAt, seasonAt, type Season } from "./world";

// 마을의 삶: 무엇이 어디에 서 있고(planTown), 누가 살며, 어디에서 일하고 쉬는지와 주민의 말을 정한다. 순수 함수만 둔다.
// 자리는 땅의 칸(land.ts)으로 적고 y는 높이다. 방향은 라디안이며 0이 앞(+z), π/2가 오른쪽(+x)을 본다.
//
// - 첫 집은 콩이의 집이고, 그다음 집부터 새 친구가 이사 온다.
// - 계절은 한국 시간의 진짜 계절을 따른다. 밤에는 친구들이 집에 들어가고, 집이 생기기 전의 콩이는 모닥불 곁에서 쉰다.

export const BEAN_KINDS = 5;

// ─── 마을에 선 것 ───────────────────────────────────────────────────

/** 마을에 선 것 하나(지은 것과 숲의 것) */
export interface TownProp {
  /** 지은 것은 "item-12", 숲의 것은 "wild-137" */
  id: string;
  /** 모형 이름(짓기 목록의 kind와 같다) */
  kind: string;
  /** 이름표에 쓰는 이름 */
  name: string;
  /** 지은 것의 번호(TownItem id). 숲의 것에는 없다 */
  item?: number;
  /** 덮는 칸 */
  rect: TileRect;
  /** 가운데 */
  x: number;
  z: number;
  /** 바라보는 방향 */
  turn: number;
  size: number;
  /** 모양 번호(0~2): 지붕 색, 나무 모양 */
  look: number;
  /** 모은 뒤 다시 자라는 모습 */
  state: SourceLook;
  /** 짓는 중: 진행(0~1), 비계를 세울 만큼 높은가 */
  site?: { pct: number; tall: boolean };
  /** 집·가게처럼 건물 수에 넣는다 */
  building: boolean;
}

/** 땅 위의 한 점과 높이 */
export interface TownPoint {
  x: number;
  y: number;
  z: number;
}

/** 주민이 들르는 곳 */
export interface TownPoi {
  /** 마을이 바뀌어도 바뀌지 않는 이름 */
  key: string;
  kind: PoiKind;
  /** 걸어가 서는 자리 */
  x: number;
  z: number;
  /** 거기서 더 가는 곳: 들어갈 문턱, 앉을 자리, 올라설 자리 */
  on?: TownPoint;
  /** 바라보는 방향. 비우면 오던 방향 그대로 */
  face?: number;
  /** 문으로 들어가 잠시 안 보인다 */
  enter: boolean;
  act: "idle" | "work" | "sit";
  /** 낮에만·밤에만 */
  when?: "day" | "night";
  label: string;
}

/** 짓는 중인 것 하나 */
export interface TownSite {
  /** 짓는 것(TownProp id) */
  id: string;
  item: number;
  name: string;
  /** 진행(0~1) */
  pct: number;
  /** 다 짓기까지 망치질 수와 이미 한 수 */
  steps: number;
  done: number;
  x: number;
  z: number;
  /** 일하는 자리(TownPoi key) */
  spots: string[];
}

export interface TownVillager {
  id: number;
  name: string;
  /** 콩 종류(0~4) */
  bean: number;
  /** 주인공 콩이(처음부터 섬에 있던 주민) */
  hero: boolean;
  /** 처음 자리 */
  x: number;
  z: number;
  /** 밤에 돌아가는 집(TownPoi key). 집이 없으면 쉬는 자리 */
  home: string;
  /** 가장 좋아하는 일(TownPoi key, 없으면 빈 문자열) */
  job: string;
  /** 밤에도 모닥불 곁에 남는다 */
  nightOwl: boolean;
}

export interface TownPlan {
  tier: TownTier;
  /** 아직 아무것도 짓지 않은 야생 숲 */
  empty: boolean;
  season: Season;
  night: boolean;
  props: TownProp[];
  /** 친구들이 모이는 곳: 첫 모닥불(없으면 섬 가운데) */
  heart: { x: number; z: number };
  /** 콩이의 집이 있다 */
  heroHome: boolean;
  villagers: TownVillager[];
  pois: TownPoi[];
  sites: TownSite[];
  /** 모을 수 있는 곳(숲과 심은 것). 다시 자라는 중인 곳도 들어 있다(readyAt) */
  sources: TownSource[];
  population: number;
  buildings: number;
  /** 다 만든 별빛 로켓(TownProp id). 가끔 하늘로 날아올랐다 돌아온다 */
  rocket: string | null;
  /** 문명 완성: 마지막 시대의 과제까지 다 지었다(짓는 중인 것은 아직 아니다) */
  civDone: boolean;
}

/** 마을을 그리는 데 필요한 것 */
export interface TownInput {
  items: readonly TownItem[];
  /** 이번에 놓아서 짓는 중인 것: TownItem id → 한 망치질 수(buildSteps에 닿으면 다 지은 것) */
  building?: Readonly<Record<number, number>>;
  /** 열린 시대 번호 */
  era: number;
  now: number;
  /** 사용자마다 조금씩 다른 마을(숲, 친구 이름)을 만드는 수 */
  seed: number;
  /** 주인공 이름(비우면 "콩이") */
  heroName?: string;
  /** 다시 자라는 중인 곳: 모은 곳(TownSource id) → 모은 시각(ms). 지금 모으는 중인 곳은 빼고 넘긴다(아직 서 있다) */
  taken?: Readonly<Record<string, number>>;
}

/** 문턱 자리(모형의 가운데가 0, 앞이 +z): [x, z, 높이] */
const DOORS: Record<string, readonly [number, number, number]> = {
  tent: [0, 0.35, 0.03],
  "hut-a": [-0.21, 0.42, 0.11],
  "hut-b": [0, 0.52, 0.09],
  "cottage-a": [-0.42, 0.72, 0.14],
  "cottage-b": [-0.46, 0.62, 0.14],
  "house-a": [0, 0.76, 0.08],
  "house-b": [-0.46, 0.78, 0.14],
  inn: [0, 0.85, 0.12],
  castle: [0, 2.62, 0.12],
  bakery: [-0.66, 0.73, 0.16],
  windmill: [0, 0.9, 0.12],
  postoffice: [0, 0.84, 0.1],
  clocktower: [0, 0.62, 0.32],
  forge: [0.28, 0.6, 0.02],
  workshop: [0.12, 0.88, 0.16],
  greenhouse: [0, 1.5, 0.05],
  school: [0, 0.64, 0.2],
  library: [0, 0.72, 0.28],
  observatory: [0, 1.62, 0.12],
  archive: [0, 1.0, 0.22],
  pagoda: [0, 0.95, 0.2],
  lab: [0, 1.34, 0.1],
};

/** 비계 없이 바닥에서 짓는 낮은 것 */
const LOW = new Set(["tent", "campfire", "woodpile", "beanfield", "noticeboard", "stall-a", "stall-b", "bridge", "wall", "well"]);

/** 집·가게가 아닌 것(건물 수에 넣지 않는다) */
const NOT_BUILDINGS = new Set(["campfire", "woodpile", "beanfield", "bridge", "tower", "rocket", "wall", "gate"]);

const BEAN_NAMES: string[][] = [
  ["완두", "녹두", "풋콩", "콩콩", "새싹", "강두"],
  ["메주", "두부", "콩순", "노랑", "콩떡", "인절미"],
  ["팥돌", "팥순", "단팥", "팥떡", "팥죽", "홍두"],
  ["서리태", "쥐눈이", "까망", "검정", "흑임자", "까미"],
  ["강낭", "얼룩이", "호랑", "분홍", "몽글", "꽃콩"],
];

/** 문 앞에 설 때 자리에서 떨어지는 거리 */
const STEP_OUT = 0.34;
const BACK = Math.PI;
const LEFT = -Math.PI / 2;
const RIGHT = Math.PI / 2;

/** 자리(rect)와 돌린 횟수(r)로, 모형 안의 자리를 섬의 자리로 바꾼다 */
export function placer(rect: TileRect, r: number): (x: number, z: number) => { x: number; z: number } {
  const c = centerOf(rect);
  const [cos, sin] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ][((r % 4) + 4) % 4];
  return (x, z) => ({ x: c.x + x * cos + z * sin, z: c.z - x * sin + z * cos });
}

/** 지은 것 하나에서 주민이 들르는 곳 */
function poisOf(def: TownItemDef, it: TownItem, id: string): TownPoi[] {
  const out: TownPoi[] = [];
  const at = placer(footprint(def, it), it.r);
  const turn = (it.r * Math.PI) / 2;
  const front = def.size[1] / 2 + STEP_OUT;
  const add = (suffix: string, kind: PoiKind, stand: [number, number], o: { face?: number; on?: [number, number, number]; act?: TownPoi["act"]; enter?: boolean; when?: TownPoi["when"] } = {}) => {
    const on = o.on && at(o.on[0], o.on[1]);
    out.push({
      key: `${id}:${suffix}`,
      kind,
      ...at(...stand),
      on: on && { ...on, y: o.on![2] },
      face: o.face === undefined ? undefined : o.face + turn,
      enter: o.enter ?? false,
      act: o.act ?? "idle",
      when: o.when,
      label: def.name,
    });
  };
  const door = (kind: PoiKind, when?: TownPoi["when"]) => {
    const d = DOORS[def.kind];
    if (d) add(kind, kind, [d[0], Math.max(front, d[1] + 1.3)], { on: [...d], face: BACK, enter: true, when });
  };
  switch (def.poi) {
    case "fire":
      add("fire-l", "fire", [-0.86, 0.1], { face: RIGHT });
      add("fire-r", "fire", [0.86, 0.1], { face: LEFT });
      break;
    case "log":
      for (const [i, x] of [-0.36, 0.2].entries()) add(`log-${i + 1}`, "log", [x, front], { on: [x, 0.02, 0.3], face: 0, act: "sit" });
      break;
    case "bench":
      for (const [i, x] of [-0.3, 0.26].entries()) add(i ? `bench-${i + 1}` : "bench", "bench", [x, front], { on: [x, 0.03, 0.29], face: 0, act: "sit" });
      break;
    case "swing":
      add("swing", "swing", [0, front], { on: [0, 0, 0.4], face: 0, act: "sit", when: "day" });
      break;
    case "board":
      add("board", "board", [0, front], { face: BACK });
      break;
    case "chop":
      add("chop", "chop", [0.72, 0.62], { face: BACK, act: "work" });
      break;
    case "well":
      add("well", "well", [1.12, 0.1], { face: LEFT, act: "work" });
      break;
    case "farm":
      add("farm-l", "farm", [-0.62, 0.68], { face: BACK, act: "work" });
      add("farm-r", "farm", [0.55, 0], { face: 0, act: "work" });
      break;
    case "shop":
      add("shop", "shop", [0.1, front], { face: BACK });
      break;
    case "flowers":
      add("flowers", "flowers", [0, front], { face: BACK, when: "day" });
      break;
    case "bakery":
    case "inn":
    case "read":
    case "lab":
    case "visit":
      door(def.poi);
      if (def.kind === "forge") add("anvil", "chop", [-0.62, 1.02], { face: BACK, act: "work" });
      break;
    case "station":
      // 철길을 건너 승강장에 올라선다
      for (const [i, x] of [0.5, -0.55].entries()) add(i ? `station-${i + 1}` : "station", "station", [x, front], { on: [x, 0.74, 0.21], face: 0 });
      break;
    case "rocket":
      add("rocket", "rocket", [1.0, front], { face: BACK - 0.4, when: "day" });
      break;
    case "stargaze":
      if (def.kind === "observatory") {
        add("stargaze", "stargaze", [1.1, front], { face: BACK - 0.5, when: "night" });
        door("read", "day");
      } else add("stargaze", "stargaze", [0.1, front], { face: BACK, when: "night" });
      break;
    case "fish":
      add("fish", "fish", [0, front], { on: [0, 1.0, 0.16], face: BACK, act: "work", when: "day" });
      break;
  }
  if (def.kind === "bridge") add("visit", "visit", [-2.3, 0], { on: [0.05, 0.12, 0.62], face: 0 });
  return out;
}

export function planTown(input: TownInput): TownPlan {
  const seed = Math.abs(Math.floor(input.seed)) || 1;
  const tier = tierAt(input.era);
  const heroName = sanitizeHeroName(input.heroName ?? "") || DEFAULT_HERO_NAME;
  const items = [...input.items].filter((it) => itemDef(it.kind)).sort((a, b) => a.id - b.id);

  const props: TownProp[] = [];
  const pois: TownPoi[] = [];
  const sites: TownSite[] = [];
  const homes: { def: TownItemDef; poi: TownPoi; rank: number }[] = [];
  const siteItems = new Set<number>();
  let fire: { x: number; z: number } | null = null;
  let rocket: string | null = null;

  const taken = input.taken ?? {};
  const takenAt = (id: string): number | null => {
    const at = taken[id];
    return typeof at === "number" && Number.isFinite(at) ? at : null;
  };

  for (const it of items) {
    const def = itemDef(it.kind)!;
    const id = itemPropId(it.id);
    const rect = footprint(def, it);
    const c = centerOf(rect);
    const steps = buildSteps(def);
    const done = input.building?.[it.id];
    const pct = done === undefined || done >= steps ? undefined : Math.max(0, done) / steps;
    const source = sourceOfKind(def.kind);
    const wild = def.group === "nature";
    const [w, d] = def.size;
    const tall = !LOW.has(def.kind) && (def.group === "home" || def.group === "village");
    props.push({
      id,
      kind: def.kind,
      name: def.name,
      item: it.id,
      rect,
      ...c,
      // 심은 나무와 바위는 저마다 조금씩 돌아서 있다
      turn: (it.r * Math.PI) / 2 + (wild ? townHash(it.id, seed, 61) * Math.PI * 2 : 0),
      size: wild ? 0.92 + townHash(it.id, seed, 62) * 0.2 : 1,
      look: it.id % 3,
      state: source && pct === undefined ? sourceLook(source, takenAt(id), input.now) : "ready",
      site: pct === undefined ? undefined : { pct, tall },
      building: pct === undefined && !NOT_BUILDINGS.has(def.kind) && (def.group === "home" || def.group === "village"),
    });
    if (pct !== undefined) {
      // 공사장: 양옆에서 망치질하는 자리와, 높은 것은 앞쪽 비계에 올라서는 자리(높이는 그리는 쪽이 진행에 맞춰 정한다)
      siteItems.add(it.id);
      const at = placer(rect, it.r);
      const turn = (it.r * Math.PI) / 2;
      const spots: string[] = [];
      const spot = (suffix: string, kind: PoiKind, x: number, z: number, face: number, on?: [number, number]) => {
        const key = `${id}:site-${suffix}`;
        pois.push({ key, kind, ...at(x, z), on: on && { ...at(...on), y: 0 }, face: face + turn, enter: false, act: "work", label: def.name });
        spots.push(key);
      };
      spot("l", "build", -w / 2 - 0.3, d * 0.12, RIGHT);
      spot("r", "build", w / 2 + 0.3, -d * 0.08, LEFT);
      if (tall) spot("top", "scaffold", w * 0.2, d / 2 + 0.62, BACK, [w * 0.12, d / 2 + 0.2]);
      sites.push({ id, item: it.id, name: def.name, pct, steps, done: Math.max(0, done ?? 0), ...c, spots });
      continue;
    }
    const here = poisOf(def, it, id);
    pois.push(...here);
    if (def.poi === "fire") fire ??= c;
    if (def.kind === "rocket") rocket = id;
    if (def.residents) {
      const d0 = DOORS[def.kind];
      const at = placer(rect, it.r);
      const stand = at(d0[0], Math.max(d / 2 + STEP_OUT, d0[1] + 1.3));
      const on = at(d0[0], d0[1]);
      homes.push({
        def,
        rank: def.group === "home" ? 0 : 1,
        poi: { key: `${id}:home`, kind: "home", ...stand, on: { ...on, y: d0[2] }, face: BACK + (it.r * Math.PI) / 2, enter: true, act: "idle", label: def.name },
      });
    }
  }

  // 야생 숲: 놓은 것에 가린 곳만 치워지고 나머지는 늘 제자리다. 모은 곳은 다시 자라는 동안 그루터기·어린나무·돌 부스러기가 된다
  for (const w of planWild(seed)) {
    if (wildHidden(w.rect, items)) continue;
    const source = sourceOfKind(w.kind);
    props.push({
      id: w.id,
      kind: w.kind,
      name: w.name,
      rect: w.rect,
      x: w.x,
      z: w.z,
      turn: w.turn * Math.PI * 2,
      size: w.size,
      look: w.look,
      state: source ? sourceLook(source, takenAt(w.id), input.now) : "ready",
      building: false,
    });
    if (w.kind === "wildflowers") pois.push({ key: w.id, kind: "flowers", x: w.x, z: w.z + 0.7, face: BACK, enter: false, act: "idle", when: "day", label: w.name });
  }
  const sources = townSources({ seed, items, taken, skip: siteItems });

  // 주민: 처음엔 콩이 하나뿐이다. 첫 집은 콩이의 집(집 묶음을 먼저)이고, 그다음 자리부터 새 친구가 이사 온다.
  // 앞쪽 주민부터 공사장 일자리를 맡고, 나머지는 마을 일을 하거나 쉰다.
  homes.sort((a, b) => a.rank - b.rank);
  pois.push(...homes.map((h) => h.poi));
  const beds = homes.flatMap((h) => Array.from({ length: h.def.residents! }, () => h.poi));
  const population = Math.max(1, Math.min(MAX_VILLAGERS, beds.length));
  const first = homes[0];
  if (first) first.poi.label = `${heroName}네 ${first.def.name}`;
  // 콩이가 쉬는 자리: 모닥불 곁 → 집 앞 → 빈터의 맨땅
  const rest: TownPoi = fire
    ? { key: "hero-rest", kind: "rest", x: fire.x - 1, z: fire.z - 0.53, face: 0.9, enter: false, act: "sit", label: "모닥불 곁" }
    : first
      ? { key: "hero-rest", kind: "rest", x: first.poi.x + 0.7, z: first.poi.z + 0.2, face: 0, enter: false, act: "sit", label: "집 앞" }
      : { key: "hero-rest", kind: "rest", x: -0.6, z: 0.9, face: 0.35, enter: false, act: "sit", label: "빈터" };
  pois.push(rest);

  // 새로 놓은 것부터 짓는다
  sites.sort((a, b) => b.item - a.item);
  const builderJobs = sites.flatMap((s) => s.spots);
  const REST_KINDS: PoiKind[] = ["home", "rest", "flowers", "fire", "log", "bench", "swing", "stargaze", "inn", "build", "scaffold"];
  const workPois = pois.filter((p) => !REST_KINDS.includes(p.kind) && p.when !== "night");
  const restPois = pois.filter((p) => ["fire", "log", "bench"].includes(p.kind));
  const villagers: TownVillager[] = [];
  const usedNames = new Set<string>([heroName]);
  for (let i = 0; i < population; i++) {
    const hero = i === 0;
    const bean = hero ? 0 : (i - 1 + seed) % BEAN_KINDS;
    let name = heroName;
    if (!hero) {
      const pool = BEAN_NAMES[bean];
      const k0 = Math.floor((i - 1) / BEAN_KINDS) + seed;
      name = pool[k0 % pool.length];
      for (let k = 1; usedNames.has(name) && k <= pool.length; k++) name = pool[(k0 + k) % pool.length];
      if (usedNames.has(name)) name = `${pool[k0 % pool.length]}${i}`;
      usedNames.add(name);
    }
    let job = "";
    if (i < builderJobs.length) job = builderJobs[i];
    else if (workPois.length > 0) job = workPois[(i + seed) % workPois.length].key;
    else if (restPois.length > 0) job = restPois[i % restPois.length].key;
    else if (hero) job = "hero-rest";
    const at = pois.find((p) => p.key === job) ?? rest;
    const spread = at.act === "sit" || at.kind === "build" || at.kind === "scaffold" ? 0 : 0.5;
    villagers.push({
      id: i,
      name,
      bean,
      hero,
      x: at.x + (townHash(i, seed, 51) - 0.5) * spread,
      z: at.z + (townHash(i, seed, 52) - 0.5) * spread,
      home: beds[i]?.key ?? "hero-rest",
      job,
      nightOwl: i < 2,
    });
  }

  return {
    tier,
    empty: items.length === 0,
    season: seasonAt(input.now),
    night: isNightAt(input.now),
    props,
    heart: fire ?? { x: 0, z: 0 },
    heroHome: homes.length > 0,
    villagers,
    pois,
    sites,
    sources,
    population,
    buildings: props.filter((p) => p.building).length,
    rocket,
    civDone: civComplete(items.filter((it) => !siteItems.has(it.id)), tier.tier),
  };
}

// ─── 주민의 말 ────────────────────────────────────────────────────

export interface TownTalkContext {
  plan: TownPlan;
  /** 마을 이름(예: "콩이네 마을") */
  villageName: string;
  /** 주인공 이름(예: "콩이") */
  heroName: string;
}

const SEASON_LINES: Record<Season, string> = {
  spring: "꽃잎이 날려서 코가 간질간질해요",
  summer: "더워요… 나무를 심으면 그늘이 생길 거예요",
  autumn: "낙엽 밟는 소리가 바삭바삭 좋아요",
  winter: "눈 덮인 지붕이 꼭 솜사탕 같아요!",
};

const JOB_LINES: Partial<Record<PoiKind, string>> = {
  chop: "장작 패던 중이었는데!",
  farm: "콩밭이 쑥쑥 자라고 있어요",
  well: "우물물이 아주 시원해요",
  shop: "싱싱한 과일 사 가세요~",
  bakery: "갓 구운 콩빵 냄새 나죠?",
  board: "게시판에 새 소식이 붙었어요",
  fish: "월척을 낚을 뻔했어요!",
  stargaze: "저기 저 별이 제일 반짝여요",
  read: "도서관에서 그림책 읽는 게 제일 좋아요",
  station: "다음 기차는 언제 오려나요? 칙칙폭폭!",
  lab: "별빛 연구소에서 실험하던 중이에요!",
  rocket: "로켓이 날아오를 때 정말 멋져요!",
  visit: "여기 구경하는 게 제일 재밌어요",
};

/** 주민을 들었다 놓았을 때 하는 말. roll은 0 이상 1 미만. */
export function villagerLine(ctx: TownTalkContext, villager: TownVillager, roll: number): string {
  const { plan, villageName, heroName } = ctx;
  const job = plan.pois.find((p) => p.key === villager.job);
  const lines: string[] = [
    "우와, 하늘을 날았어요!",
    "어질어질… 살살 내려 주세요",
    "무엇을 어디에 지을지는 마음대로예요!",
    "숲에서 나무를 베어 오면 뭐든 지을 수 있어요",
    `${josa(villageName, "이/가")} 점점 예뻐져요`,
    SEASON_LINES[plan.season],
    plan.night ? "하암… 오늘은 이만 쉴래요" : "오늘은 또 뭘 지어 볼까요?",
  ];
  if (villager.hero) {
    lines.push(
      plan.population > 1 ? `친구가 ${plan.population - 1}명이나 생겼어요. 처음엔 저 혼자였는데!` : "아직은 저 혼자예요. 마을을 키우면 친구들이 올 거예요!",
      plan.heroHome ? "우리 집이 생겼어요. 얼마나 아늑한지 몰라요!" : "아직 집이 없어서 땅바닥에서 자요…"
    );
  } else {
    lines.push(`저는 ${josa(villager.name, "이에요/예요")}. ${josa(heroName, "이/가")} 반겨 줘서 이사 왔어요!`);
  }
  if (job && (job.kind === "build" || job.kind === "scaffold")) {
    // 공사장 자리 key는 "item-3:site-l" 꼴이다. 모닥불은 "피우는", 나무는 "심는" 중이다
    const kind = plan.props.find((p) => p.id === job.key.split(":")[0])?.kind;
    const def = kind ? itemDef(kind) : undefined;
    lines.push(`${josa(job.label, "을/를")} ${def ? wordsOf(def).doing : "짓는"} 중이었어요!`, "망치질은 제가 제일 잘해요. 뚝딱뚝딱!");
  } else if (job && JOB_LINES[job.kind]) {
    lines.push(JOB_LINES[job.kind]!);
  }
  if (plan.empty) lines.push("나무를 두 번 베어 오면 첫 모닥불을 피울 수 있어요!");
  else if (plan.rocket) lines.push("우리 마을이 별까지 닿았어요. 정말 멋져요!");
  return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, roll) * lines.length))];
}

// ─── 눌러 보기 ────────────────────────────────────────────────────
// 마을의 나무·바위·풀·건물에 마우스를 올리면 이름표가 뜨고, 누르면 소리 글자와 부스러기가 튀며 살짝 움직인다.
// 여기서는 무엇인지(이름·소리·부스러기·움직임)만 정한다. 놀잇거리일 뿐이라 기운·재료는 바뀌지 않는다.

/** 눌렀을 때 튀는 부스러기: 나무·돌·풀잎·단풍잎·눈·열매·꽃잎·불티·물방울 */
export type TownChips = "wood" | "stone" | "leaf" | "fall" | "snow" | "berry" | "petal" | "spark" | "water";
/** 눌렀을 때 움직임: sway 살랑(나무·풀) · bounce 통통(건물·소품) · jolt 덜컹(바위·울타리) */
export type TownPokeMotion = "sway" | "bounce" | "jolt";

export interface TownThing {
  /** 이름표(마우스를 올리거나 손가락으로 누르면 뜬다) */
  label: string;
  /** 눌렀을 때 뜨는 소리 글자 */
  sound: string;
  chips: TownChips | null;
  motion: TownPokeMotion | null;
}

interface ThingRow {
  /** 이름(지은 것은 TownProp.name을 쓴다) */
  label?: string;
  sound: string;
  chips?: TownChips;
  motion?: TownPokeMotion;
  /** 잎이 달린 나무·풀: 가을엔 단풍잎이, 겨울엔 눈이 떨어진다 */
  leafy?: boolean;
}

const KNOCK: ThingRow = { sound: "똑똑!", motion: "bounce" };

const THING_ROWS: Record<string, ThingRow | undefined> = {
  // 자연
  "tree-round": { label: "참나무", sound: "바스락!", chips: "leaf", motion: "sway", leafy: true },
  "tree-pine": { label: "소나무", sound: "바스락!", chips: "leaf", motion: "sway", leafy: true },
  sapling: { label: "어린나무", sound: "쑥쑥!", chips: "leaf", motion: "sway", leafy: true },
  bush: { label: "덤불", sound: "부스럭!", chips: "berry", motion: "sway" },
  grass: { label: "풀숲", sound: "사락사락", chips: "leaf", motion: "sway", leafy: true },
  wildflowers: { label: "들꽃", sound: "살랑살랑", chips: "petal", motion: "sway" },
  "deco-mushroom": { label: "버섯", sound: "뽀잉!", motion: "bounce" },
  rock: { label: "바위", sound: "딱!", chips: "stone", motion: "jolt" },
  boulder: { label: "큰 바위", sound: "쿵!", chips: "stone", motion: "jolt" },
  crystal: { label: "반짝 수정", sound: "반짝!", chips: "spark", motion: "bounce" },
  stump: { label: "그루터기", sound: "똑똑!", motion: "bounce" },
  rubble: { label: "돌 부스러기", sound: "달그락!", chips: "stone", motion: "jolt" },
  // 집
  tent: KNOCK,
  "hut-a": KNOCK,
  "hut-b": KNOCK,
  "cottage-a": KNOCK,
  "cottage-b": KNOCK,
  "house-a": KNOCK,
  "house-b": KNOCK,
  inn: KNOCK,
  castle: { sound: "빰빠밤!", motion: "bounce" },
  // 마을
  campfire: { sound: "타닥타닥!", chips: "spark", motion: "bounce" },
  woodpile: { sound: "탁!", chips: "wood", motion: "jolt" },
  beanfield: { sound: "쑥쑥!", chips: "leaf", motion: "sway", leafy: true },
  well: { sound: "퐁당!", chips: "water", motion: "bounce" },
  noticeboard: { sound: "팔랑!", motion: "bounce" },
  bakery: { sound: "고소한 냄새~", motion: "bounce" },
  "stall-a": { sound: "어서 오세요!", motion: "bounce" },
  "stall-b": { sound: "어서 오세요!", motion: "bounce" },
  bridge: { sound: "졸졸졸", chips: "water", motion: "bounce" },
  windmill: { sound: "빙글빙글!", motion: "bounce" },
  postoffice: { sound: "편지 왔어요!", motion: "bounce" },
  clocktower: { sound: "댕~ 댕~", motion: "bounce" },
  forge: { sound: "깡! 깡!", chips: "spark", motion: "bounce" },
  workshop: { sound: "뚝딱!", chips: "wood", motion: "bounce" },
  greenhouse: { sound: "쑥쑥!", chips: "leaf", motion: "bounce" },
  gate: { sound: "끼이익!", motion: "bounce" },
  wall: { sound: "탄탄!", motion: "jolt" },
  school: { sound: "딩동댕!", motion: "bounce" },
  library: { sound: "쉿!", motion: "bounce" },
  observatory: { sound: "반짝반짝!", chips: "spark", motion: "bounce" },
  archive: { sound: "사각사각", motion: "bounce" },
  pagoda: { sound: "딩~", motion: "bounce" },
  station: { sound: "칙칙폭폭!", motion: "bounce" },
  tower: { sound: "삐삐삐!", chips: "spark", motion: "bounce" },
  lab: { sound: "삐빅!", chips: "spark", motion: "bounce" },
  rocket: { sound: "출발 준비 완료!" },
  // 꾸미기
  log: { sound: "통통!", motion: "bounce" },
  signpost: { sound: "삐걱!", motion: "sway" },
  "deco-flowers": { sound: "향긋!", chips: "petal", motion: "sway" },
  "deco-fence": { sound: "탁탁!", motion: "jolt" },
  "deco-bench": { sound: "쉬어 가요~", motion: "bounce" },
  "deco-lamp": { sound: "깜빡!", motion: "sway" },
  "deco-swing": { sound: "흔들흔들!", motion: "sway" },
  "deco-pond": { sound: "퐁당!", chips: "water" },
  "deco-telescope": { sound: "반짝반짝!", chips: "spark", motion: "bounce" },
  "deco-balloon": { sound: "둥실둥실!", motion: "sway" },
};

/** 마을에 선 것 하나가 무엇인지(이름표·소리·부스러기·움직임) */
export function townThing(p: Pick<TownProp, "kind" | "name" | "state" | "site">, season: Season): TownThing | null {
  // 다시 자라는 중이면 그 모습(그루터기·어린나무·돌 부스러기)으로 부른다
  const look = p.state === "stump" || p.state === "sapling" || p.state === "rubble" ? p.state : p.kind;
  const row = THING_ROWS[look];
  if (!row) return null;
  const label = look === p.kind && p.state !== "bare" ? p.name : row.label!;
  // 짓는 중인 것은 망치 소리가 난다(아직 흔들 것이 없다). 모닥불은 "피우는 중", 나무는 "심는 중"
  if (p.site) {
    const def = itemDef(p.kind);
    return { label: `${label} · ${def ? wordsOf(def).doing : "짓는"} 중`, sound: "뚝딱뚝딱!", chips: "wood", motion: null };
  }
  let sound = row.sound;
  let chips = p.state === "bare" ? "leaf" : (row.chips ?? null);
  if (row.leafy && season === "autumn") chips = "fall";
  if ((row.leafy || p.kind === "bush") && season === "winter" && look !== "stump" && look !== "rubble") {
    sound = "사르륵!";
    chips = "snow";
  }
  return { label, sound, chips, motion: row.motion ?? null };
}

/** 문을 두드렸을 때 안에서 나온 주민이 하는 말. roll은 0 이상 1 미만 */
export function doorLine(hero: boolean, roll: number): string {
  const lines = hero ? ["불렀어요?", "네~ 나가요!", "누가 왔나 했어요!"] : ["누구세요?", "네~ 나가요!", "놀러 왔어요?", "안녕하세요!"];
  return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, roll) * lines.length))];
}

/** 다 지었을 때 소식: "오두막을 지었어요!", 나무는 "참나무를 심었어요!", 모닥불은 "모닥불을 피웠어요!" */
export function builtNews(def: TownItemDef): string {
  return `${josa(def.name, "을/를")} ${wordsOf(def).done}!`;
}
