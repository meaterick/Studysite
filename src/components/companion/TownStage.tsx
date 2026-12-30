"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useId, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import Icon, { type IconName } from "@/components/Icon";
import Link from "@/components/Link";
import { gatherTownSourceAction, moveTownItemAction, placeTownItemAction, removeTownItemAction, renameHeroAction } from "@/lib/companion/actions";
import { planTown, type TownPlan, type TownTalkContext } from "@/lib/companion/life";
import {
  DEFAULT_HERO_NAME,
  HERO_NAME_MAX,
  POKE_COMBO,
  RESOURCES,
  RESOURCE_INFO,
  REWARD_XP,
  XP_PER_UNIT,
  josa,
  pokeLine,
  sanitizeHeroName,
  villageNameOf,
  wakeLine,
  type Resource,
  type VillageView,
} from "@/lib/companion/rules";
import {
  BUILD_GROUPS,
  BUILD_ITEMS,
  GATHER_PROBLEM_TEXT,
  GATHER_WORDS,
  GATHER_YIELD,
  PLACE_PROBLEM_TEXT,
  STARTER_ENERGY,
  TOWN_TIERS,
  buildSteps,
  centerOf,
  checkGather,
  fitProblem,
  footprint,
  isSpot,
  itemDef,
  itemPropId,
  nearestSpot,
  placeProblem,
  questDone,
  questsOf,
  recipeParts,
  recipeText,
  recipeTotal,
  shortOf,
  shortText,
  sourceLook,
  spotAround,
  wordsOf,
  type Recipe,
  type TownItem,
  type TownItemDef,
  type TownSource,
  type TownSpot,
  type TownState,
} from "@/lib/companion/town";
import { townGoalCookie } from "@/lib/companion/townCookie";
import type { TownApi } from "./town3d/TownCanvas";
import type { TownInsets, WorldEvents, WorldView } from "./town3d/world";
import HeroSprite from "./HeroSprite";
import { EnergyIcon, ItemThumb, ResourceIcon } from "./TownIcons";
import { useTownNews } from "./useTownNews";

// three.js와 모형은 이 화면에서만, 글과 단추가 보인 다음에 받는다
const TownCanvas = dynamic(() => import("./town3d/TownCanvas"), { ssr: false });

export interface TownStageProps {
  userName: string;
  village: VillageView;
  /** 서버가 계산한 마을(놓인 것·기운·재료·시대·다시 자라는 중인 곳) */
  town: TownState;
  /** 지난번 마을 화면에 온 뒤 문제를 맞혀 새로 생긴 기운 */
  gained: number;
  greeting: string;
  sleepy: boolean;
  /** 서버가 그린 시각(마을의 계절과 밤을 서버와 브라우저가 똑같이 그리도록) */
  now: number;
  /** 사용자마다 조금씩 다른 마을(숲, 친구 이름) */
  townSeed: number;
  /** 사용자마다 다른 마을 열쇠. 다 지은 것(localStorage)과 고른 목표(쿠키)를 기억하는 이름에 쓴다 */
  townKey: string;
  /** 여기까지 받은 기운을 기억하는 쿠키(다음 방문에 "기운이 N만큼 생겼어요"를 알리려고) */
  incomeCookie: string | null;
  /** 지난번에 짓기 목록에서 고른 목표(짓는 것의 종류) */
  wish: string | null;
  /** "문제 풀기"가 여는 곳(가장 최근에 공부한 분야의 다음 레슨) */
  studyHref: string;
}

/** 짓기·옮기기·허물기의 결과 */
type Saved = Awaited<ReturnType<typeof placeTownItemAction>>;

/** 지금 모으는 중인 곳: TownSource id → 모으는 재료와 서버가 받아 주었는지 */
type Busy = Record<string, { res: Resource; ok: boolean }>;

/**
 * 화면에 보이는 기운과 재료: 서버가 아직 받아 주지 않은 모으기만큼 기운을 먼저 빼고(눌렀을 때 바로 줄어든다),
 * 받아 주었어도 주민이 아직 일하는 중인 재료는 빼 둔다(나무가 넘어갈 때 늘어난다).
 */
function displayOf(town: TownState, busy: Busy): TownState {
  const list = Object.values(busy);
  const materials = { ...town.materials };
  for (const b of list) if (b.ok) materials[b.res] = Math.max(0, materials[b.res] - GATHER_YIELD);
  return { ...town, energy: Math.max(0, town.energy - list.filter((b) => !b.ok).length), materials };
}

const without = <T,>(record: Record<string, T>, id: string | number): Record<string, T> => {
  if (record[id] === undefined) return record;
  const rest = { ...record };
  delete rest[id];
  return rest;
};

/** 이 시대의 남은 과제가 되는 것들(모두 지으면 다음 시대가 열린다) */
const questDefs = (state: TownState): TownItemDef[] =>
  questsOf(state.era)
    .filter((q) => !questDone(state.items, q))
    .map((q) => itemDef(q.kinds[0])!);

/** 저절로 정해지는 목표: 지금 재료로 지을 수 있는 남은 과제, 없으면 재료가 가장 적게 드는 과제 */
function questGoal(state: TownState): TownItemDef | undefined {
  const left = questDefs(state);
  return left.find((d) => !shortText(shortOf(state, d))) ?? left.sort((a, b) => recipeTotal(a) - recipeTotal(b))[0];
}

/** 지금 지을 수 있는 종류인지: 시대가 열렸고, 하나만 짓는 것이면 아직 없다 */
const canChoose = (state: TownState, def: TownItemDef) => def.era <= state.era && !(def.unique && state.items.some((it) => it.kind === def.kind));

/** 재료 셋을 읽기 좋게: "나무 12 · 돌 3 · 열매 9" */
const materialsText = (m: Recipe) => RESOURCES.map((r) => `${RESOURCE_INFO[r].name} ${m[r]}`).join(" · ");

/** 드는 재료의 그림과 수. have를 주면 "모은 것/드는 것"으로 적는다 */
function Amounts({ of, have }: { of: readonly { res: Resource; n: number }[]; have?: Recipe }) {
  return (
    <span aria-hidden="true" className="town-amounts">
      {of.map((p) => (
        <span key={p.res}>
          <ResourceIcon res={p.res} size={14} />
          {have ? `${have[p.res]}/${p.n}` : p.n}
        </span>
      ))}
    </span>
  );
}

/** 짓기 목록의 한 묶음. 재료가 모자란 것은 흐리게 보이고, 고르면 목표가 된다 */
function Shelf({ label, defs, have, onPick }: { label: string; defs: readonly TownItemDef[]; have: TownState; onPick: (def: TownItemDef) => void }) {
  return (
    <ul aria-label={label} className="town-cards">
      {defs.map((d) => {
        const need = shortText(shortOf(have, d));
        return (
          <li key={d.kind}>
            <button
              type="button"
              onClick={() => onPick(d)}
              aria-label={`${d.name} · ${recipeText(d)}${need ? ` · ${need} 더 필요해요` : ""}`}
              data-short={need ? "true" : undefined}
              className="town-card"
            >
              <ItemThumb kind={d.kind} size={56} />
              {d.name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function IconButton({ icon, label, onClick, disabled }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="town-icon">
      <Icon name={icon} size={18} />
    </button>
  );
}

/** 아래 줄에 보이는 것: 지금의 목표(와 지을 것 목록) · 놓을 자리 고르기 · 고른 것 · 옮길 자리 고르기 · 콩이 */
type Ui =
  | { kind: "goal"; list: boolean }
  | { kind: "place"; item: string }
  | { kind: "item"; id: number; sure: boolean }
  | { kind: "move"; id: number }
  | { kind: "hero"; naming: boolean };

const GOAL: Ui = { kind: "goal", list: false };

/** 놓을 자리의 그림자. aim은 가리킨 점(돌려도 이 점을 가운데로 둔다) */
interface Ghost {
  kind: string;
  at: TownSpot;
  aim: { x: number; z: number };
}

/** 확인 문제 하나를 처음 맞히면 생기는 기운 */
const CHECK_ENERGY = Math.floor(REWARD_XP.check_pass / XP_PER_UNIT);

const gainedLine = (n: number) => `문제를 맞혀서 기운이 ${n}만큼 생겼어요! 숲에서 재료를 모아 볼까요?`;

/** 남은 시간을 대충: "40분쯤" · "2시간쯤" */
const timeLeft = (ms: number) => {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  return min < 60 ? `${min}분쯤` : `${Math.ceil(min / 60)}시간쯤`;
};

/** 숲의 것에 뜨는 이름표: 모을 수 있으면 "베면 나무 +3", 다시 자라는 중이면 "2시간쯤 뒤 다시 자라요" */
function sourceTagText(src: TownSource, now: number): string {
  if (src.readyAt <= now) return `${GATHER_WORDS[src.kind].when} ${RESOURCE_INFO[src.res].name} +${GATHER_YIELD}`;
  const again = src.kind === "bush" ? "다시 열려요" : src.kind === "tree" ? "다시 자라요" : "다시 생겨요";
  return `${timeLeft(src.readyAt - now)} 뒤 ${again}`;
}

function restingLine(src: TownSource, now: number): string {
  const t = timeLeft(src.readyAt - now);
  const look = sourceLook(src.kind, src.takenAt, now);
  if (src.kind === "bush") return `열매를 다 땄어요. ${t} 뒤에 다시 열려요!`;
  if (src.kind === "tree") return `${look === "sapling" ? "어린나무" : "그루터기"}예요. ${t} 뒤에 다시 다 자라요!`;
  return `돌 부스러기예요. ${t} 뒤에 바위가 다시 생겨요!`;
}

/** 재료 하나를 모으러 보내는 단추의 글 */
const GO: Record<Resource, string> = { wood: "나무 베기", stone: "바위 캐기", food: "열매 따기" };

// 사용자 동작(누르기)과 타이머 안에서만 부른다. 렌더링 중에는 쓰지 않는다.
const roll = () => Math.random();
const wallClock = () => Date.now();

/** 3D 코드를 받지 못했거나 그리다 멈추면 글과 단추만으로 이어서 쓴다 */
class SceneGuard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * 콩 마을 화면(/town). 3D 섬이 화면을 채우고, 언제나 보이는 것은 넷뿐이다: 가진 것(기운과 재료), 한눈에 보기,
 * 지금의 목표, 할 일 단추. 나머지는 마을에서 그것을 눌렀을 때만 아래 줄에 나온다.
 *
 * - 숲의 나무·바위·덤불을 누르면 콩이나 친구가 기운 1로 재료를 3개 모아 온다. 벤 곳은 시간이 지나면 다시 자란다.
 * - 지은 것을 누르면 옮기거나 허물 수 있다. 허물면 재료가 그대로 돌아온다. 콩이를 누르면 이름을 바꿀 수 있다.
 * - 목표를 누르면 지을 수 있는 것의 목록이 펴진다. 재료가 있으면 바로 놓고, 모자라면 그것이 새 목표가 된다.
 * - 할 일 단추는 목표에 모자란 재료를 모으고, 다 모이면 짓고, 기운이 없으면 문제를 풀러 간다.
 *
 * 3D를 그릴 수 없는 기기에서도 이 단추로 모으고 지을 수 있다(모으기는 가까운 곳부터, 놓기는 빈자리에).
 */
export default function TownStage(props: TownStageProps) {
  const { userName, townSeed, townKey, incomeCookie, gained } = props;
  const [customName, setCustomName] = useState(props.village.customName);
  // 서버가 준 마을에서 시작하고, 그다음부터는 모으기·놓기·옮기기·허물기 결과(서버의 마을 전체)로 바꾼다
  const [town, setTown] = useState(props.town);
  const [busy, setBusy] = useState<Busy>({});
  // 모으기 결과를 기다리는 동안에도 최신 값을 읽을 수 있게 같은 값을 들고 있는다(누르기·서버 응답 안에서만 읽는다)
  const busyRef = useRef<Busy>({});
  /** 서버에는 한 번에 하나씩 차례로 보낸다(모으기를 여러 번 눌러도 순서대로) */
  const chain = useRef<Promise<void>>(Promise.resolve());
  /** 이번에 놓아서 짓는 중인 것: TownItem id → 마친 망치질 수 */
  const [building, setBuilding] = useState<Record<string, number>>({});
  const [ui, setUi] = useState<Ui>(GOAL);
  /** 짓기 목록에서 고른 목표. 없으면(다 지었으면) 시대의 과제가 목표다 */
  const [wish, setWish] = useState(props.wish);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [sleepy, setSleepy] = useState(props.sleepy);
  const [heroLine, setHeroLine] = useState(() => ({ key: 0, text: gained > 0 && !props.sleepy ? gainedLine(gained) : props.greeting }));
  const [cheer, setCheer] = useState(0);
  const [draft, setDraft] = useState("");
  const [announce, setAnnounce] = useState("");
  const [now, setNow] = useState(props.now);
  /** 3D 장면: 불러오는 중 · 보인다 · 이 기기에서는 그릴 수 없다 */
  const [view, setView] = useState<"loading" | "ready" | "failed">("loading");
  const [insets, setInsets] = useState<TownInsets>({ top: 64, bottom: 88, left: 0, right: 0 });
  const listId = useId();
  const [pending, startTransition] = useTransition();
  const sceneRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const api = useRef<TownApi | null>(null);
  const lineSeq = useRef(0);
  const pokes = useRef(0);
  const heroName = sanitizeHeroName(customName) || DEFAULT_HERO_NAME;
  const villageName = villageNameOf(heroName);
  const live = view === "ready";

  // 여기까지 받은 기운을 쿠키에 적는다(다음 방문에는 그 뒤에 생긴 기운만 알린다)
  useEffect(() => {
    if (incomeCookie) document.cookie = incomeCookie;
  }, [incomeCookie]);

  // 고른 목표도 쿠키에 적는다(문제를 풀고 돌아와도 그 재료를 이어서 모은다)
  useEffect(() => {
    document.cookie = townGoalCookie(townKey, wish);
  }, [townKey, wish]);

  // 마을의 밤은 한국 시간을 따른다. 페이지를 오래 열어 두면 1분마다 시각을 다시 읽는다.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // 위아래 줄에 가려진 만큼 마을을 비켜 그린다
  useEffect(() => {
    const [scene, hud, panel] = [sceneRef.current, hudRef.current, panelRef.current];
    if (!scene || !hud || !panel) return;
    const measure = () => {
      const box = scene.getBoundingClientRect();
      const top = Math.round(hud.getBoundingClientRect().bottom - box.top);
      const bottom = Math.round(Math.max(0, box.bottom - panel.getBoundingClientRect().top));
      setInsets((old) => (old.top === top && old.bottom === bottom ? old : { top, bottom, left: 0, right: 0 }));
    };
    const ro = new ResizeObserver(measure);
    for (const el of [scene, hud, panel]) ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** 짓기 목록을 다시 펴면 보던 곳에서 이어진다 */
  const scrolled = useRef(0);
  const shelfRef = useCallback((el: HTMLDivElement | null) => {
    if (el) el.scrollTop = scrolled.current;
  }, []);

  /** 콩이 말풍선. 화면 읽기 프로그램에도 알린다 */
  const speak = useCallback((text: string) => {
    setHeroLine({ key: ++lineSeq.current, text });
    setAnnounce(text);
  }, []);

  /** 평소 화면으로 돌아간다 */
  const close = () => {
    setUi(GOAL);
    setGhost(null);
    setNotice(null);
  };

  /** 콩이를 쓰다듬었다(낮잠 중이었으면 깨운다). 다섯 번 연달아 쓰다듬으면 다 같이 만세 */
  const onHero = (napping: boolean) => {
    if (napping || sleepy) {
      setSleepy(false);
      speak(wakeLine(userName));
      return;
    }
    const n = ++pokes.current;
    speak(pokeLine(n, roll()));
    if (n % POKE_COMBO === 0) setCheer((c) => c + 1);
    if (ui.kind === "hero") return;
    setUi({ kind: "hero", naming: false });
    setNotice(null);
  };

  // 주민이 망치질을 한 번 마칠 때마다 그만큼 올라간 공사장을 그린다
  const onStep = useCallback(
    (item: number) => {
      const it = town.items.find((x) => x.id === item);
      const def = it ? itemDef(it.kind) : undefined;
      if (!def) return;
      const steps = buildSteps(def);
      setBuilding((b) => (b[item] === undefined || b[item] >= steps ? b : { ...b, [item]: b[item] + 1 }));
    },
    [town.items]
  );

  // 모으는 중인 곳은 아직 서 있다(나무가 넘어간 뒤에 그루터기로 그린다)
  const taken = useMemo(() => {
    const t = { ...town.taken };
    for (const id of Object.keys(busy)) delete t[id];
    return t;
  }, [town.taken, busy]);
  // 마을에 보이는 시대(콩이의 옷차림). 과제를 짓는 동안에는 그대로 두었다가 다 지으면 올린다
  const [shownEra, setShownEra] = useState(props.town.era);
  const plan: TownPlan = useMemo(
    () => planTown({ items: town.items, building: view === "failed" ? {} : building, era: shownEra, now, seed: townSeed, heroName, taken }),
    [town.items, building, view, shownEra, now, townSeed, heroName, taken]
  );
  if (plan.sites.length === 0 && shownEra !== town.era) setShownEra(town.era);
  const shown = useMemo(() => displayOf(town, busy), [town, busy]);

  useTownNews(plan, `kong-town:${townKey}`, heroName, (news) => {
    for (const w of news.words) api.current?.shout(w.id, w.text);
    if (news.cheer) setCheer((c) => c + 1);
    speak(news.lines.join(" "));
  });

  const updateBusy = (fn: (b: Busy) => Busy) => {
    busyRef.current = fn(busyRef.current);
    setBusy(busyRef.current);
  };

  /** 서버에 차례로 보낸다 */
  const enqueue = (job: () => Promise<void>) => {
    chain.current = chain.current.then(job).catch(() => {});
  };

  // ─── 숲에서 모으기 ───

  /** 다 모았다(나무가 넘어갔다): 재료가 늘고, 그곳은 다시 자라는 중으로 그린다 */
  const onGathered = (id: string) => {
    const g = busyRef.current[id];
    if (!g) return;
    updateBusy((b) => without(b, id));
    setAnnounce(`${RESOURCE_INFO[g.res].name} ${GATHER_YIELD}개를 모았어요.`);
  };

  /** 숲의 나무·바위·덤불을 눌렀다: 기운이 있고 다 자랐으면 콩이(손이 빈 주민)를 보낸다 */
  const onSource = (id: string): boolean => {
    if (busyRef.current[id]) return true;
    const at = wallClock();
    const energy = displayOf(town, busyRef.current).energy;
    const check = checkGather({ items: town.items, taken: town.taken, energy }, townSeed, id, at);
    if (!check.ok) {
      const src = plan.sources.find((x) => x.id === id);
      if (check.problem === "resting" && src) speak(restingLine(src, at));
      else if (check.problem === "energy") speak(town.income > STARTER_ENERGY ? "기운을 다 썼어요. 문제를 맞히면 기운이 또 생겨요!" : GATHER_PROBLEM_TEXT.energy);
      else speak(GATHER_PROBLEM_TEXT[check.problem]);
      return false;
    }
    const { res } = check.source;
    updateBusy((b) => ({ ...b, [id]: { res, ok: false } }));
    if (live) api.current?.gather(id);
    const undo = (why: string) => {
      updateBusy((b) => without(b, id));
      api.current?.cancel(id);
      speak(why);
    };
    enqueue(async () => {
      try {
        const r = await gatherTownSourceAction(id);
        if (r.town) setTown(r.town);
        if (!r.ok) return undo(r.error);
        updateBusy((b) => (b[id] ? { ...b, [id]: { ...b[id], ok: true } } : b));
        if (live && api.current) api.current.confirm(id);
        else onGathered(id);
      } catch {
        undo("저장하지 못했어요. 잠시 뒤 다시 해 주세요.");
      }
    });
    return true;
  };

  /** 단추로 모으기: 보고 있는 곳에서 가장 가까운 곳으로 보낸다(심어 둔 나무는 나중에) */
  const gather = (res: Resource) => {
    const c = api.current?.centre() ?? plan.heart;
    const at = wallClock();
    const far = (s: TownSource) => Math.hypot(s.x - c.x, s.z - c.z) + (s.id.startsWith("item-") ? 40 : 0);
    const src = plan.sources.filter((s) => s.res === res && s.readyAt <= at && !busyRef.current[s.id]).sort((a, b) => far(a) - far(b))[0];
    if (src) onSource(src.id);
    else speak(GATHER_PROBLEM_TEXT.resting);
  };

  const sourceTag = useCallback((src: TownSource) => sourceTagText(src, wallClock()), []);
  const talk: TownTalkContext = useMemo(() => ({ plan, villageName, heroName }), [plan, villageName, heroName]);

  // ─── 짓기 ───

  /** 옮기는 중인 것, 그리고 지금 놓을 자리를 고르는 것(새로 짓거나 옮긴다) */
  const moving = ui.kind === "move" ? town.items.find((x) => x.id === ui.id) : undefined;
  const placingDef = ui.kind === "place" ? itemDef(ui.item) : moving && itemDef(moving.kind);

  /** 그 자리에 놓을 수 없는 까닭(놓을 수 있으면 null). 재료는 화면에 보이는 만큼으로 본다 */
  const spotProblem = (def: TownItemDef, at: TownSpot) => (moving ? fitProblem(town.items, def.kind, at, moving.id) : placeProblem(shown, def.kind, at));

  /** 그림자를 가리킨 점 둘레의 빈자리에 둔다 */
  const aimAt = (def: TownItemDef, x: number, z: number, r: number): Ghost => {
    const at = nearestSpot(town.items, def.kind, x, z, r, moving?.id) ?? spotAround(def, x, z, r);
    const next = { kind: def.kind, at, aim: { x, z } };
    setGhost((old) => (old && old.kind === next.kind && old.at.x === at.x && old.at.z === at.z && old.at.r === at.r ? { ...old, aim: next.aim } : next));
    return next;
  };

  const onSpot = (x: number, z: number, commit: boolean) => {
    if (!placingDef) return;
    setNotice(null);
    const g = aimAt(placingDef, x, z, ghost?.at.r ?? 0);
    if (commit) onCommit(g);
  };

  const onRotate = () => {
    if (!ghost || !placingDef) return;
    setNotice(null);
    aimAt(placingDef, ghost.aim.x, ghost.aim.z, (ghost.at.r + 1) % 4);
  };

  /** 키보드는 한 칸씩, 겹쳐도 그 자리 그대로 옮긴다 */
  const onNudge = (dx: number, dz: number) => {
    if (!ghost || !placingDef) return;
    const at = { ...ghost.at, x: ghost.at.x + dx, z: ghost.at.z + dz };
    if (!isSpot(at)) return;
    const aim = centerOf(footprint(placingDef, at));
    setNotice(null);
    setGhost({ kind: ghost.kind, at, aim });
    api.current?.show(aim.x, aim.z);
  };

  /** 짓기·옮기기·허물기는 한 번에 하나씩만(모으기와 함께 차례로 서버에 보낸다). 안 되면 까닭을 보여 준다 */
  const save = (run: () => Promise<Saved>, done: () => void) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setNotice(null);
    enqueue(async () => {
      try {
        const res = await run();
        if (res.town) setTown(res.town);
        if (res.ok) done();
        else setNotice(res.error);
      } catch {
        setNotice("저장하지 못했어요. 잠시 뒤 다시 해 주세요.");
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    });
  };

  /** 여기에 놓는다 */
  const onCommit = (g = ghost) => {
    if (!g || !placingDef) return;
    const def = placingDef;
    const why = spotProblem(def, g.at);
    if (why) {
      setNotice(PLACE_PROBLEM_TEXT[why]);
      return;
    }
    if (moving) {
      save(() => moveTownItemAction(moving.id, g.at), close);
      return;
    }
    save(
      async () => {
        const res = await placeTownItemAction(def.kind, g.at);
        // 3D 마을에서는 주민이 와서 지으므로 공사장부터 그린다
        if (res.ok && res.itemId !== null && live) {
          const made = res.itemId;
          setBuilding((b) => ({ ...b, [made]: 0 }));
        }
        return res;
      },
      () => {
        if (wish === def.kind) setWish(null);
        close();
        speak(`좋아요! ${josa(def.name, "을/를")} ${wordsOf(def).stem} 볼게요!`);
      }
    );
  };

  /** 놓을 자리 고르기로: 보는 곳에서 가장 가까운 빈자리에 먼저 놓아 본다 */
  const startPlace = (def: TownItemDef) => {
    const c = api.current?.centre() ?? plan.heart;
    const at = nearestSpot(town.items, def.kind, c.x, c.z, 0, undefined, Infinity);
    const why = at ? placeProblem(shown, def.kind, at) : null;
    if (!at || why) {
      close();
      speak(why ? PLACE_PROBLEM_TEXT[why] : "놓을 빈자리가 없어요. 지은 것을 눌러 옮기거나 허물어 주세요.");
      return;
    }
    const aim = centerOf(footprint(def, at));
    setUi({ kind: "place", item: def.kind });
    setNotice(null);
    setGhost({ kind: def.kind, at, aim });
    api.current?.show(aim.x, aim.z);
    api.current?.focus();
  };

  /** 짓기 목록에서 골랐다: 재료가 있으면 놓을 자리를 고르고, 모자라면 그것을 목표로 삼아 모은다 */
  const choose = (def: TownItemDef) => {
    if (!shortText(shortOf(shown, def))) return startPlace(def);
    setWish(def.kind);
    close();
  };

  const startMove = (it: TownItem, def: TownItemDef) => {
    setUi({ kind: "move", id: it.id });
    setNotice(null);
    setGhost({ kind: it.kind, at: { x: it.x, z: it.z, r: it.r }, aim: centerOf(footprint(def, it)) });
    api.current?.focus();
  };

  /** 지은 것을 눌러 골랐다 */
  const onItem = (id: number) => {
    const it = town.items.find((x) => x.id === id);
    const def = it ? itemDef(it.kind) : undefined;
    if (!def) return;
    setUi({ kind: "item", id, sure: false });
    setNotice(null);
  };

  /** 허물기: 한 번 더 누르면 허문다. 재료는 그대로 돌아온다 */
  const onRemove = (id: number, def: TownItemDef, sure: boolean) => {
    if (!sure) {
      setUi({ kind: "item", id, sure: true });
      return;
    }
    save(
      () => removeTownItemAction(id),
      () => {
        setBuilding((b) => without(b, id));
        close();
        speak(`${josa(def.name, "을/를")} 허물었어요. 재료(${recipeText(def)})를 돌려받았어요.`);
      }
    );
  };

  /** 키보드로 지은 것을 하나씩 넘기며 고른다 */
  const onNext = (by: number) => {
    if (town.items.length === 0) return;
    const list = [...town.items].sort((a, b) => a.x - b.x || a.z - b.z);
    const at = ui.kind === "item" ? list.findIndex((it) => it.id === ui.id) : -1;
    const it = list[at < 0 ? 0 : (at + by + list.length) % list.length];
    onItem(it.id);
    const def = itemDef(it.kind);
    const c = def ? centerOf(footprint(def, it)) : it;
    api.current?.show(c.x, c.z);
  };

  const submitName = (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizeHeroName(draft);
    startTransition(async () => {
      try {
        const res = await renameHeroAction(clean);
        if (!res.ok) {
          setNotice(res.error);
          return;
        }
        setCustomName(clean);
        close();
        speak(`이제 제 이름은 ${josa(res.name, "이에요/예요")}! 우리 마을은 ${villageNameOf(res.name)}이에요 ♥`);
        setCheer((c) => c + 1);
      } catch {
        setNotice("이름을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      }
    });
  };

  // ─── 지금의 목표와 할 일 ───

  const wished = wish ? itemDef(wish) : undefined;
  const goal = wished && canChoose(town, wished) ? wished : questGoal(shown);
  const short = goal && shortOf(shown, goal);
  const lacking = short ? recipeParts(goal).filter((p) => short[p.res] > 0) : [];
  // 이미 모으러 보낸 만큼은 다시 모으지 않는다
  const coming = (res: Resource) => Object.values(busy).filter((b) => b.res === res).length * GATHER_YIELD;
  const next = short && lacking.find((p) => short[p.res] > coming(p.res));

  /** 새 시대를 여는 과제와, 마음대로 짓는 것(집·마을·꾸미기·자연 차례) */
  const quests = questDefs(town);
  const questNote = town.era < TOWN_TIERS.length ? "새 시대를 여는 과제" : "문명을 완성하는 과제";
  const others = ui.kind === "goal" && ui.list ? BUILD_GROUPS.flatMap((g) => BUILD_ITEMS.filter((d) => d.group === g.key && canChoose(town, d) && !quests.includes(d))) : [];

  const selected = ui.kind === "item" ? town.items.find((it) => it.id === ui.id) : undefined;
  const selectedDef = selected ? itemDef(selected.kind) : undefined;
  const ghostProblem = ghost && placingDef ? spotProblem(placingDef, ghost.at) : null;

  const world: WorldView = {
    plan,
    now,
    sleepy,
    mode: placingDef ? "place" : "play",
    ghost:
      ghost && placingDef
        ? { kind: ghost.kind, look: moving ? (plan.props.find((p) => p.item === moving.id)?.look ?? 0) : 0, rect: footprint(placingDef, ghost.at), r: ghost.at.r, ok: !ghostProblem }
        : null,
    hide: moving ? itemPropId(moving.id) : null,
    selected: selected ? itemPropId(selected.id) : null,
    insets,
    talk,
    line: heroLine,
    cheer,
    busy,
    sourceTag,
  };
  const events: WorldEvents = {
    ready: () => setView("ready"),
    step: onStep,
    gathered: onGathered,
    woke: () => {
      setSleepy(false);
      speak(wakeLine(userName));
    },
    hero: onHero,
    source: onSource,
    item: onItem,
    clear: close,
    spot: onSpot,
    nudge: onNudge,
    next: onNext,
    rotate: onRotate,
    commit: () => onCommit(),
    cancel: close,
  };

  return (
    <section aria-label={`${villageName}: 문제를 맞혀 생긴 기운으로 숲에서 재료를 모아 무엇이든 짓는 마을`} className="town-page">
      <h1 className="sr-only">{villageName}</h1>
      <div ref={sceneRef} className="town-scene" data-night={plan.night ? "true" : undefined} data-season={plan.season} data-view={view}>
        {view !== "failed" && (
          <SceneGuard onFail={() => setView("failed")}>
            <TownCanvas
              view={world}
              on={events}
              api={api}
              onFail={() => setView("failed")}
              label={
                placingDef
                  ? `${villageName}: 화살표로 놓을 자리를 옮기고 R로 돌린 뒤 Enter로 놓아요. Esc는 그만두기.`
                  : `${villageName}(${plan.tier.name}): ${plan.population === 1 ? `${heroName} 혼자` : `주민 ${plan.population}명`}, 지은 것 ${town.items.length}개. 화살표로 둘러보고, 더하기와 빼기로 다가가거나 물러나고, 대괄호로 돌려 봐요. 쉼표와 마침표로 지은 것을 하나씩 골라 옮기거나 허물 수 있어요. 모으기와 짓기는 아래 단추로 해요.`
              }
            />
          </SceneGuard>
        )}

        <div ref={hudRef} className="town-hud">
          <p className="town-purse">
            <span className="sr-only">{`기운 ${shown.energy} · ${materialsText(shown.materials)}`}</span>
            <span aria-hidden="true">
              <EnergyIcon size={17} />
              {shown.energy}
            </span>
            {RESOURCES.map((r) => (
              <span key={r} aria-hidden="true">
                <ResourceIcon res={r} size={19} />
                {shown.materials[r]}
              </span>
            ))}
          </p>
          {live && <IconButton icon="frame" label="마을 한눈에 보기" onClick={() => api.current?.frameAll()} />}
        </div>

        <div className="town-mid">
          {view === "loading" && <p className="town-loading">마을을 불러오고 있어요</p>}
          {view === "failed" && (
            <>
              <p className="town-says">{heroLine.text}</p>
              <button type="button" onClick={() => onHero(false)} aria-label={heroName} className="cursor-pointer">
                <HeroSprite mood={sleepy ? "sleep" : "idle"} era={shownEra} size={112} />
              </button>
              <p className="town-loading">이 기기에서는 3D 마을을 그릴 수 없어요. 아래 단추로 모으고 지을 수 있어요.</p>
            </>
          )}
        </div>

        <div
          ref={panelRef}
          className="town-panel"
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            close();
            api.current?.focus();
          }}
        >
          {ui.kind === "goal" && (
            <>
              {ui.list && (
                <div
                  id={listId}
                  ref={shelfRef}
                  onScroll={(e) => {
                    scrolled.current = e.currentTarget.scrollTop;
                  }}
                  className="town-shelf"
                >
                  {quests.length > 0 && (
                    <>
                      <p className="town-note">{questNote}</p>
                      <Shelf label={questNote} defs={quests} have={shown} onPick={choose} />
                    </>
                  )}
                  <Shelf label="지을 것" defs={others} have={shown} onPick={choose} />
                </div>
              )}
              <div className="town-row">
                <button
                  type="button"
                  onClick={() => setUi({ kind: "goal", list: !ui.list })}
                  aria-expanded={ui.list}
                  aria-controls={ui.list ? listId : undefined}
                  aria-label={goal ? `지을 것 고르기 · ${goal.name} · ${lacking.length > 0 ? `${shortText(short!)} 더 필요해요` : "지을 수 있어요"}` : undefined}
                  className="town-goal"
                >
                  {goal && <ItemThumb kind={goal.kind} size={44} />}
                  <span className="town-text">
                    <b>{goal ? goal.name : "지을 것 고르기"}</b>
                    {goal && (lacking.length > 0 ? <Amounts of={lacking} have={shown.materials} /> : <span>지을 수 있어요</span>)}
                  </span>
                  <Icon name="chevronDown" size={16} className={ui.list ? "" : "rotate-180"} />
                </button>
                {goal && lacking.length === 0 ? (
                  <button type="button" onClick={() => startPlace(goal)} className="btn btn-primary">
                    짓기
                  </button>
                ) : lacking.length > 0 && !next ? (
                  <button type="button" disabled className="btn btn-primary">
                    모으는 중
                  </button>
                ) : next && shown.energy > 0 ? (
                  <button type="button" onClick={() => gather(next.res)} className="btn btn-primary">
                    {GO[next.res]}
                    <span className="town-cost">
                      <EnergyIcon size={13} />
                      <span className="sr-only">기운</span>−1
                    </span>
                  </button>
                ) : (
                  <Link href={props.studyHref} className="btn btn-primary">
                    문제 풀기
                    <span className="town-cost">
                      <EnergyIcon size={13} />
                      <span className="sr-only">기운</span>+{CHECK_ENERGY}
                    </span>
                  </Link>
                )}
              </div>
            </>
          )}

          {placingDef && (
            <div className="town-row">
              <p className="town-text" role="status">
                <b>{placingDef.name}</b>
                {ghostProblem || notice ? (
                  <span data-bad="true">{ghostProblem ? PLACE_PROBLEM_TEXT[ghostProblem] : notice}</span>
                ) : moving ? (
                  <span>놓을 곳을 눌러요</span>
                ) : (
                  <Amounts of={recipeParts(placingDef)} />
                )}
              </p>
              <button type="button" onClick={() => onCommit()} disabled={saving} aria-disabled={ghostProblem ? true : undefined} className="btn btn-primary">
                놓기
              </button>
              <IconButton icon="rotate" label="돌리기" onClick={onRotate} disabled={saving} />
              <IconButton icon="close" label="그만두기" onClick={close} disabled={saving} />
            </div>
          )}

          {ui.kind === "item" && selected && selectedDef && (
            <div className="town-row">
              <p className="town-text" role="status">
                <b>{selectedDef.name}</b>
                {notice ? <span data-bad="true">{notice}</span> : ui.sure && <span>재료를 모두 돌려받아요</span>}
              </p>
              {!ui.sure && (
                <button type="button" onClick={() => startMove(selected, selectedDef)} disabled={saving} className="btn btn-secondary">
                  옮기기
                </button>
              )}
              <button type="button" onClick={() => onRemove(selected.id, selectedDef, ui.sure)} disabled={saving} className={`btn ${ui.sure ? "btn-danger" : "btn-secondary"}`}>
                {ui.sure ? "정말 허물기" : "허물기"}
              </button>
              <IconButton icon="close" label="닫기" onClick={close} disabled={saving} />
            </div>
          )}

          {ui.kind === "hero" &&
            (ui.naming ? (
              <form onSubmit={submitName} className="town-row">
                <label htmlFor="hero-name" className="sr-only">
                  {`${heroName}의 새 이름`}
                </label>
                <span className="town-text">
                  <input id="hero-name" autoFocus value={draft} maxLength={HERO_NAME_MAX * 2} onChange={(e) => setDraft(e.target.value)} placeholder={DEFAULT_HERO_NAME} className="town-input" />
                  {notice && (
                    <span data-bad="true" role="alert">
                      {notice}
                    </span>
                  )}
                </span>
                <button type="submit" disabled={pending} className="btn btn-primary">
                  이름 저장
                </button>
                <IconButton icon="close" label="닫기" onClick={close} />
              </form>
            ) : (
              <div className="town-row">
                <p className="town-text">
                  <b>{villageName}</b>
                  <span>{`${plan.tier.name} · ${plan.population === 1 ? `${heroName} 혼자 지내요` : `주민 ${plan.population}명`}`}</span>
                </p>
                <IconButton
                  icon="pencil"
                  label="이름 바꾸기"
                  onClick={() => {
                    setDraft(customName);
                    setNotice(null);
                    setUi({ kind: "hero", naming: true });
                  }}
                />
                <IconButton icon="close" label="닫기" onClick={close} />
              </div>
            ))}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}
