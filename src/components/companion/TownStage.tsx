"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useId, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import Icon from "@/components/Icon";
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
  MAX_ITEMS,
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
  type BuildGroup,
  type Recipe,
  type TownItemDef,
  type TownSource,
  type TownSpot,
  type TownState,
} from "@/lib/companion/town";
import type { TownApi } from "./town3d/TownCanvas";
import type { TownInsets, TownMode, WorldEvents, WorldView } from "./town3d/world";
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
  /** 여기까지 받은 기운을 기억하는 쿠키(다음 방문에 "기운이 N만큼 생겼어요"를 알리려고) */
  incomeCookie: string | null;
  /** 다 지은 것을 기억하는 localStorage 이름(사용자마다 다름) */
  storageKey: string;
  /** "문제 풀러 가기"가 여는 레슨(가장 최근에 공부한 분야의 다음 레슨, 처음이면 첫 분야의 첫 레슨) */
  studyHref: string | null;
  /** 처음 왔다: 둘러보는 방법을 알려 준다 */
  firstVisit: boolean;
  /** 처음 왔다고 기억하는 쿠키(이미 왔으면 null) */
  visitCookie: string | null;
}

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

/** 다음에 지어 볼 과제: 지금 재료로 지을 수 있는 남은 과제가 있으면 그것, 없으면 재료가 가장 적게 드는 것 */
function goalOf(state: TownState, era: number): TownItemDef | undefined {
  const left = questsOf(era)
    .filter((q) => !questDone(state.items, q))
    .map((q) => itemDef(q.kinds[0])!);
  return left.find((d) => !shortText(shortOf(state, d))) ?? [...left].sort((a, b) => recipeTotal(a) - recipeTotal(b))[0];
}

/** 재료 셋을 읽기 좋게: "나무 12 · 돌 3 · 열매 9" */
const materialsText = (m: Recipe) => RESOURCES.map((r) => `${RESOURCE_INFO[r].name} ${m[r]}`).join(" · ");

/** 짓기 카드의 재료: 그림과 수(모자란 재료는 흐리게) */
function RecipeLine({ def, short }: { def: TownItemDef; short: Recipe }) {
  return (
    <span className="flex items-center gap-1.5">
      {recipeParts(def).map((p) => (
        <span key={p.res} className={`flex items-center gap-0.5 whitespace-nowrap tabular-nums ${short[p.res] > 0 ? "text-ink-muted" : "font-semibold text-ink"}`}>
          <ResourceIcon res={p.res} size={14} />
          {p.n}
        </span>
      ))}
    </span>
  );
}

/** 안내 판에 보이는 것: 평소 · 짓기 목록 · 놓을 자리 고르기 · 옮기거나 허물 것 고르기 · 옮길 자리 고르기 */
type Ui =
  | { kind: "idle" }
  | { kind: "list" }
  | { kind: "place"; item: string; quest: boolean }
  | { kind: "edit"; selected: number | null; confirm: boolean }
  | { kind: "move"; id: number };

/** 지금 할 일을 바로 하는 단추: 콩이 깨우기 · 놓을 자리 고르기 · 재료 하나 모으기(기운 1) */
interface Todo {
  label: string;
  act: "wake" | "place" | Resource;
}

/** 놓을 자리의 그림자. aim은 가리킨 점(돌려도 이 점을 가운데로 둔다) */
interface Ghost {
  kind: string;
  at: TownSpot;
  aim: { x: number; z: number };
}

/** "키우는 법" 안내의 한 단계 */
function GuideStep({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span
        aria-hidden="true"
        className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--surface-card)] font-mono text-2xs font-semibold text-ink shadow-[inset_0_0_0_1px_var(--border-strong)]"
      >
        {n}
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">{children}</span>
      </span>
    </li>
  );
}

const stemOf = (def: TownItemDef) => wordsOf(def).stem;

const unitsOf = (kind: keyof typeof REWARD_XP) => Math.floor(REWARD_XP[kind] / XP_PER_UNIT);

const gainedLine = (n: number) => `문제를 맞혀서 기운이 ${n}만큼 생겼어요! 숲에서 재료를 모아 볼까요?`;

/** 남은 시간을 대충: "40분쯤" · "2시간쯤" */
const timeLeft = (ms: number) => {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  return min < 60 ? `${min}분쯤` : `${Math.ceil(min / 60)}시간쯤`;
};

/** 다시 자라는 곳의 이름표 덧말과, 눌렀을 때 콩이가 하는 말 */
const regrowWord = (src: TownSource) => (src.kind === "bush" ? "다시 열려요" : src.kind === "tree" ? "다시 자라요" : "다시 생겨요");

function sourceTagText(src: TownSource, now: number): string {
  if (src.readyAt <= now) return `${GATHER_WORDS[src.kind].when} ${RESOURCE_INFO[src.res].name} +${GATHER_YIELD}`;
  return `${timeLeft(src.readyAt - now)} 뒤 ${regrowWord(src)}`;
}

function restingLine(src: TownSource, now: number): string {
  const t = timeLeft(src.readyAt - now);
  const look = sourceLook(src.kind, src.takenAt, now);
  if (src.kind === "bush") return `열매를 다 땄어요. ${t} 뒤에 다시 열려요!`;
  if (src.kind === "tree") return `${look === "sapling" ? "어린나무" : "그루터기"}예요. ${t} 뒤에 다시 다 자라요!`;
  return `돌 부스러기예요. ${t} 뒤에 바위가 다시 생겨요!`;
}

/** 모자란 재료를 어디서 모으는지. 언어마다 잇는 방법이 달라 문장을 통째로 적는다. */
const WHERE: Record<string, string> = {
  wood: "나무를 베요",
  stone: "바위를 캐요",
  food: "덤불에서 열매를 따요",
  "wood stone": "나무를 베고 바위를 캐요",
  "wood food": "나무를 베고 덤불에서 열매를 따요",
  "stone food": "바위를 캐고 덤불에서 열매를 따요",
  "wood stone food": "나무를 베고 바위를 캐고 덤불에서 열매를 따요",
};
const whereText = (short: Recipe) => WHERE[RESOURCES.filter((r) => short[r] > 0).join(" ")] ?? "";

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
 * 콩 마을 화면(/town). 바다에 둘러싸인 3D 섬이 화면을 채우고, 그 위에 마을 이름·재료·지금 할 일을 얹는다.
 * 처음엔 야생 숲 빈터에 맨몸의 콩이 혼자다. 문제를 맞히면 기운이 생기고, 숲의 나무·바위·덤불을 누르면
 * 콩이가(친구가 생기면 친구들도) 기운 1을 써서 나무·돌·열매를 3개씩 모아 온다. 모은 재료로 짓기 목록에서 무엇이든 골라
 * 풀밭 어디에나 놓으면 뚝딱뚝딱 짓는다. 놓은 것은 언제든 돌리고 옮기고 허물 수 있고, 허물면 재료가 그대로 돌아온다.
 * 벤 나무·캔 바위·딴 덤불은 시간이 지나면 다시 자란다. 시대의 과제를 모두 지으면 다음 시대가 열려 콩이의 옷차림이 바뀌고
 * 지을 수 있는 것이 늘어난다. 무엇을 배우는지(분야)와는 상관없이, 맞힌 문제만큼 기운이 생길 뿐이다.
 *
 * 3D를 그릴 수 없는 기기에서도 모든 일을 단추로 할 수 있다(모으기는 가까운 곳부터, 놓기는 빈자리에).
 */
export default function TownStage(props: TownStageProps) {
  const { userName, greeting, storageKey, townSeed, incomeCookie, studyHref, visitCookie, gained } = props;
  const [customName, setCustomName] = useState(props.village.customName);
  // 서버가 준 마을에서 시작하고, 그다음부터는 모으기·놓기·옮기기·허물기 결과(서버의 마을 전체)로 바꾼다
  const [town, setTown] = useState(props.town);
  const [busy, setBusy] = useState<Busy>({});
  // 모으기 결과를 기다리는 동안에도 최신 값을 읽을 수 있게 같은 값을 들고 있는다(누르기·서버 응답 안에서만 읽는다)
  const busyRef = useRef<Busy>({});
  /** 방금 모은 재료(지갑에서 잠깐 반짝인다) */
  const [got, setGot] = useState<{ res: Resource; key: number } | null>(null);
  const gotSeq = useRef(0);
  /** 서버에는 한 번에 하나씩 차례로 보낸다(모으기를 여러 번 눌러도 순서대로) */
  const chain = useRef<Promise<void>>(Promise.resolve());
  /** 이번에 놓아서 짓는 중인 것: TownItem id → 마친 망치질 수 */
  const [building, setBuilding] = useState<Record<string, number>>({});
  const [ui, setUi] = useState<Ui>({ kind: "idle" });
  const [group, setGroup] = useState<BuildGroup>("home");
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [sleepy, setSleepy] = useState(props.sleepy);
  const [heroLine, setHeroLine] = useState<{ key: number; text: string } | null>(() => ({
    key: 0,
    text: gained > 0 && !props.sleepy ? gainedLine(gained) : greeting,
  }));
  const [fresh, setFresh] = useState(gained > 0);
  const [cheer, setCheer] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(props.village.customName);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [now, setNow] = useState(props.now);
  const [guide, setGuide] = useState(false);
  const [hint, setHint] = useState(props.firstVisit);
  /** 3D 장면: 불러오는 중 · 보인다 · 이 기기에서는 그릴 수 없다 */
  const [view, setView] = useState<"loading" | "ready" | "failed">("loading");
  const [insets, setInsets] = useState<TownInsets>({ top: 64, bottom: 220, left: 0, right: 0 });
  const guideId = useId();
  const panelId = useId();
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const api = useRef<TownApi | null>(null);
  const lineSeq = useRef(0);
  const pokes = useRef(0);
  const heroName = sanitizeHeroName(customName) || DEFAULT_HERO_NAME;
  const villageName = villageNameOf(heroName);
  const live = view === "ready";

  // 여기까지 받은 기운과, 처음 온 날을 쿠키에 적는다(다음 방문에는 그 뒤에 생긴 기운만 알린다).
  useEffect(() => {
    if (incomeCookie) document.cookie = incomeCookie;
    if (visitCookie) document.cookie = visitCookie;
  }, [incomeCookie, visitCookie]);

  // 새로 생긴 기운(+N)은 잠깐만 반짝인다
  useEffect(() => {
    if (!fresh) return;
    const id = window.setTimeout(() => setFresh(false), 6000);
    return () => window.clearTimeout(id);
  }, [fresh]);

  // 방금 모은 재료(+3)도 잠깐만
  useEffect(() => {
    if (!got) return;
    const id = window.setTimeout(() => setGot(null), 1400);
    return () => window.clearTimeout(id);
  }, [got]);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  // 마을의 밤은 한국 시간을 따른다. 페이지를 오래 열어 두면 1분마다 시각을 다시 읽는다.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // 안내 판에 가려진 만큼 마을을 비켜 그린다
  useEffect(() => {
    const [scene, hud, panel] = [sceneRef.current, hudRef.current, panelRef.current];
    if (!scene || !hud || !panel) return;
    const measure = () => {
      const box = scene.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      // 가로로 눕힌 휴대폰에서는 안내 판이 옆에 선다
      const beside = p.width < box.width * 0.6 && p.height > box.height * 0.6;
      const next = {
        top: Math.round(hud.getBoundingClientRect().bottom - box.top),
        bottom: beside ? 0 : Math.round(Math.max(0, box.bottom - p.top)),
        left: 0,
        right: beside ? Math.round(box.right - p.left) : 0,
      };
      setInsets((old) => (old.top === next.top && old.bottom === next.bottom && old.right === next.right ? old : next));
    };
    const ro = new ResizeObserver(measure);
    for (const el of [scene, hud, panel]) ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** 콩이 말풍선. 화면 읽기 프로그램에도 알린다 */
  const speak = useCallback((text: string) => {
    setHeroLine({ key: ++lineSeq.current, text });
    setAnnounce(text);
  }, []);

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
  // 화면에 보이는 시대(옷차림·과제 목록). 과제를 짓는 동안에는 그대로 두었다가 다 지으면 올린다
  const [shownEra, setShownEra] = useState(props.town.era);
  const plan: TownPlan = useMemo(
    () => planTown({ items: town.items, building: view === "failed" ? {} : building, era: shownEra, now, seed: townSeed, heroName, taken }),
    [town.items, building, view, shownEra, now, townSeed, heroName, taken]
  );
  if (plan.sites.length === 0 && shownEra !== town.era) setShownEra(town.era);
  const shown = useMemo(() => displayOf(town, busy), [town, busy]);

  useTownNews(plan, storageKey, heroName, (news) => {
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

  /** 다 모았다(나무가 넘어갔다): 지갑의 재료가 늘고, 그곳은 다시 자라는 중으로 그린다 */
  const onGathered = (id: string) => {
    const g = busyRef.current[id];
    if (!g) return;
    updateBusy((b) => without(b, id));
    setGot({ res: g.res, key: ++gotSeq.current });
    setAnnounce(`${RESOURCE_INFO[g.res].name} ${GATHER_YIELD}개를 모았어요.`);
  };

  const noEnergy = town.income > STARTER_ENERGY ? "기운을 다 썼어요. 문제를 맞히면 기운이 또 생겨요!" : "문제를 맞히면 기운이 생겨요!";

  /** 숲의 나무·바위·덤불을 눌렀다: 기운이 있고 다 자랐으면 콩이(손이 빈 주민)를 보낸다 */
  const onSource = (id: string): boolean => {
    if (busyRef.current[id]) return true;
    const at = wallClock();
    const energy = displayOf(town, busyRef.current).energy;
    const check = checkGather({ items: town.items, taken: town.taken, energy }, townSeed, id, at);
    if (!check.ok) {
      const src = plan.sources.find((x) => x.id === id);
      if (check.problem === "resting" && src) speak(restingLine(src, at));
      else if (check.problem === "energy") speak(noEnergy);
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
  const onQuick = (res: Resource) => {
    const c = api.current?.centre() ?? plan.heart;
    const at = wallClock();
    const far = (s: TownSource) => Math.hypot(s.x - c.x, s.z - c.z) + (s.id.startsWith("item-") ? 40 : 0);
    const src = plan.sources.filter((s) => s.res === res && s.readyAt <= at && !busyRef.current[s.id]).sort((a, b) => far(a) - far(b))[0];
    if (src) onSource(src.id);
    else speak(GATHER_PROBLEM_TEXT.resting);
  };

  /** 이름표에 덧붙일 말: 모을 수 있으면 "베면 나무 +3", 다시 자라는 중이면 "2시간쯤 뒤 다시 자라요" */
  const sourceTag = useCallback((src: TownSource) => sourceTagText(src, wallClock()), []);
  const talk: TownTalkContext = useMemo(() => ({ plan, villageName, heroName }), [plan, villageName, heroName]);
  const people = plan.population === 1 ? `${heroName} 혼자 지내요` : `주민 ${plan.population}명`;

  // ─── 짓기 ───

  /** 짓기 목록에서 고를 수 없는 까닭(짧게). 고를 수 있으면 null */
  const listProblem = (def: TownItemDef): string | null => {
    if (def.era > shownEra) return `${TOWN_TIERS[def.era - 1].name}에 열려요`;
    if (def.unique && town.items.some((it) => it.kind === def.kind)) return "이미 지었어요";
    if (town.items.length >= MAX_ITEMS) return "자리가 꽉 찼어요";
    const short = shortText(shortOf(shown, def));
    if (short) return `${short} 더 필요해요`;
    return null;
  };

  /** 지금 놓거나 옮기는 것: 종류와 옮기는 것의 번호 */
  const placing = ui.kind === "place" ? { def: itemDef(ui.item)!, ignore: undefined } : ui.kind === "move" ? { def: itemDef(town.items.find((x) => x.id === ui.id)?.kind ?? ""), ignore: ui.id } : null;
  const placingDef = placing?.def;

  /** 그 자리에 놓을 수 없는 까닭(놓을 수 있으면 null). 재료는 화면에 보이는 만큼으로 본다 */
  const spotProblem = (state: TownState, def: TownItemDef, at: TownSpot, ignore?: number) =>
    ignore === undefined ? placeProblem(displayOf(state, busy), def.kind, at) : fitProblem(state.items, def.kind, at, ignore);

  /** 그림자를 가리킨 점 둘레의 빈자리에 둔다 */
  const aimAt = (def: TownItemDef, x: number, z: number, r: number, ignore?: number): Ghost => {
    const at = nearestSpot(town.items, def.kind, x, z, r, ignore) ?? spotAround(def, x, z, r);
    const next = { kind: def.kind, at, aim: { x, z } };
    setGhost((old) => (old && old.kind === next.kind && old.at.x === at.x && old.at.z === at.z && old.at.r === at.r ? { ...old, aim: next.aim } : next));
    return next;
  };

  const onSpot = (x: number, z: number, commit: boolean) => {
    if (!placingDef) return;
    setNotice(null);
    const g = aimAt(placingDef, x, z, ghost?.at.r ?? 0, placing?.ignore);
    if (commit) onCommit(g);
  };

  const onRotate = () => {
    if (!ghost || !placingDef) return;
    setNotice(null);
    aimAt(placingDef, ghost.aim.x, ghost.aim.z, (ghost.at.r + 1) % 4, placing?.ignore);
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

  /** 여기에 놓는다 */
  const onCommit = (g = ghost) => {
    if (!g || !placingDef) return;
    const why = spotProblem(town, placingDef, g.at, placing?.ignore);
    if (why) {
      setNotice(PLACE_PROBLEM_TEXT[why]);
      return;
    }
    if (ui.kind === "place") commitPlace(placingDef, g, ui.quest);
    else if (ui.kind === "move") commitMove(ui.id, placingDef, g.at);
  };

  /** 짓기·옮기기·허물기는 한 번에 하나씩만(모으기와 함께 차례로 서버에 보낸다) */
  const save = (run: () => Promise<void>) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    enqueue(() =>
      run()
        .catch(() => setNotice("저장하지 못했어요. 잠시 뒤 다시 해 주세요."))
        .finally(() => {
          savingRef.current = false;
          setSaving(false);
        })
    );
  };

  const commitPlace = (def: TownItemDef, g: Ghost, quest: boolean) =>
    save(async () => {
      const res = await placeTownItemAction(def.kind, g.at);
      if (res.town) setTown(res.town);
      if (!res.ok) {
        setNotice(res.error);
        return;
      }
      const id = res.itemId;
      if (id !== null && live) setBuilding((b) => ({ ...b, [id]: 0 }));
      speak(`좋아요! ${josa(def.name, "을/를")} ${stemOf(def)} 볼게요!`);
      const after = displayOf(res.town, busyRef.current);
      // 과제를 눌러 놓았으면 그걸로 끝이다: 목록을 펴지 않고 과제 화면으로 돌아간다
      if (quest) {
        closeAll();
        return;
      }
      const next = def.unique || shortText(shortOf(after, def)) || after.items.length >= MAX_ITEMS ? null : nearestSpot(after.items, def.kind, g.aim.x, g.aim.z, g.at.r, undefined, Infinity);
      if (next) {
        // 하나 더 놓을 수 있으면 계속 놓는다(그림자는 방금 놓은 것 옆 빈자리로)
        setGhost({ kind: def.kind, at: next, aim: centerOf(footprint(def, next)) });
        setNotice(`${josa(def.name, "을/를")} 놓았어요! 하나 더 놓거나 ‘다 놓았어요’를 눌러요.`);
        return;
      }
      setUi({ kind: "list" });
      setGhost(null);
      setNotice(`${josa(def.name, "을/를")} 놓았어요! 남은 재료는 ${josa(materialsText(after.materials), "이에요/예요")}.`);
    });

  const commitMove = (id: number, def: TownItemDef, at: TownSpot) =>
    save(async () => {
      const res = await moveTownItemAction(id, at);
      if (res.town) setTown(res.town);
      if (!res.ok) {
        setNotice(res.error);
        return;
      }
      setUi({ kind: "edit", selected: id, confirm: false });
      setGhost(null);
      setNotice(`${josa(def.name, "을/를")} 옮겼어요!`);
    });

  const commitRemove = (id: number) => {
    const it = town.items.find((x) => x.id === id);
    const def = it ? itemDef(it.kind) : undefined;
    if (!def) return;
    save(async () => {
      const res = await removeTownItemAction(id);
      if (res.town) setTown(res.town);
      setUi({ kind: "edit", selected: null, confirm: false });
      if (!res.ok) {
        setNotice(res.error);
        return;
      }
      setBuilding((b) => without(b, id));
      const text = `${josa(def.name, "을/를")} 허물었어요. 재료(${recipeText(def)})를 돌려받았어요.`;
      setNotice(text);
      setAnnounce(text);
    });
  };

  /** 짓기 목록에서 하나를 골랐다: 놓을 자리 고르기로 */
  const startPlace = (def: TownItemDef, quest = false) => {
    const why = listProblem(def);
    if (why) {
      setNotice(def.era > shownEra ? `${def.name}: ${why}. 시대 과제를 모두 지으면 새 시대가 열려요.` : `${def.name}: ${why}. 숲에서 모아 와요!`);
      return;
    }
    // 보는 곳에서 가장 가까운 빈자리에 먼저 놓아 본다
    const c = api.current?.centre() ?? plan.heart;
    const at = nearestSpot(town.items, def.kind, c.x, c.z, 0, undefined, Infinity);
    if (!at) {
      const text = `${def.name} 놓을 빈자리가 없어요. ‘옮기기·허물기’로 자리를 만들어 주세요(재료는 그대로 돌아와요).`;
      if (ui.kind === "list") setNotice(text);
      else speak(text);
      return;
    }
    const aim = centerOf(footprint(def, at));
    setUi({ kind: "place", item: def.kind, quest });
    setNotice(null);
    setGhost({ kind: def.kind, at, aim });
    api.current?.show(aim.x, aim.z);
    api.current?.focus();
  };

  /** 과제를 눌렀다: 지을 수 있으면 놓을 자리를 고르고, 아직이면 콩이가 무엇이 모자란지 말한다 */
  const pickQuest = (def: TownItemDef) => {
    if (!listProblem(def)) {
      startPlace(def, true);
      return;
    }
    const short = shortOf(shown, def);
    const need = shortText(short);
    if (!need) speak(listProblem(def)!);
    else if (shown.energy > 0) speak(`${josa(def.name, "을/를")} ${stemOf(def)} 보려면 ${josa(need, "이/가")} 더 필요해요. 숲에서 ${whereText(short)}!`);
    else speak(noEnergy);
  };

  const startMove = (id: number): boolean => {
    const it = town.items.find((x) => x.id === id);
    const def = it ? itemDef(it.kind) : undefined;
    if (!it || !def || savingRef.current) return false;
    setUi({ kind: "move", id });
    setNotice(null);
    setGhost({ kind: it.kind, at: { x: it.x, z: it.z, r: it.r }, aim: centerOf(footprint(def, it)) });
    api.current?.focus();
    return true;
  };

  const startEdit = (selected: number | null = null) => {
    setUi({ kind: "edit", selected, confirm: false });
    setGhost(null);
    setNotice(null);
    setGuide(false);
    api.current?.focus();
  };

  const openList = () => {
    setUi({ kind: "list" });
    setGhost(null);
    setNotice(null);
  };

  const closeAll = () => {
    setUi({ kind: "idle" });
    setGhost(null);
    setNotice(null);
  };

  /** Esc·취소: 한 단계 뒤로 */
  const onCancel = () => {
    if (ui.kind === "place" && !ui.quest) openList();
    else if (ui.kind === "move") startEdit(ui.id);
    else closeAll();
  };

  /** 지은 것을 골랐다(평소에는 꾹 눌러서, 옮기기·허물기에서는 콕 눌러서) */
  const onItem = (id: number | null) => {
    if (ui.kind === "edit") {
      setUi({ kind: "edit", selected: id, confirm: false });
      setNotice(null);
    } else if (id !== null && !editing && (ui.kind === "idle" || ui.kind === "list")) startEdit(id);
  };

  /** 키보드로 고를 것을 하나씩 넘긴다 */
  const onNext = (by: number) => {
    if (ui.kind !== "edit" || town.items.length === 0) return;
    const list = [...town.items].sort((a, b) => a.x - b.x || a.z - b.z);
    const at = list.findIndex((it) => it.id === ui.selected);
    const it = list[at < 0 ? 0 : (at + by + list.length) % list.length];
    const def = itemDef(it.kind);
    if (!def) return;
    onItem(it.id);
    setAnnounce(def.name);
    const c = centerOf(footprint(def, it));
    api.current?.show(c.x, c.z);
  };

  const startEditing = () => {
    setDraft(customName);
    setRenameError(null);
    setEditing(true);
  };

  const submitRename = (e: FormEvent) => {
    e.preventDefault();
    const clean = sanitizeHeroName(draft);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof renameHeroAction>>;
      try {
        res = await renameHeroAction(clean);
      } catch {
        setRenameError("이름을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
        return;
      }
      if (!res.ok) {
        setRenameError(res.error);
        return;
      }
      setCustomName(clean);
      setEditing(false);
      setRenameError(null);
      speak(`이제 제 이름은 ${josa(res.name, "이에요/예요")}! 우리 마을은 ${villageNameOf(res.name)}이에요 ♥`);
      setCheer((c) => c + 1);
    });
  };

  // ─── 안내 판의 글과 단추 ───
  const firstSite = plan.sites[0];
  const firstSiteDef = firstSite ? itemDef(town.items.find((it) => it.id === firstSite.item)?.kind ?? "") : undefined;
  const goal = goalOf(shown, shownEra);
  const goalShort = goal ? shortOf(shown, goal) : undefined;
  const goalNeed = goalShort ? shortText(goalShort) : "";
  const quests = questsOf(shownEra);
  const questsLeft = quests.filter((q) => !questDone(town.items, q)).length;
  const nextEra = TOWN_TIERS[shownEra];
  // 지금 할 일 한 문장과, 그 일을 바로 하는 단추
  let step: string;
  let todo: Todo | null = null;
  if (sleepy) {
    step = `${josa(heroName, "이/가")} 낮잠 자요. ${josa(heroName, "을/를")} 눌러 깨워 주세요!`;
    todo = { label: `${heroName} 깨우기`, act: "wake" };
  } else if (firstSite && firstSiteDef) step = `${josa(firstSite.name, "을/를")} ${wordsOf(firstSiteDef).doing} 중이에요. 뚝딱뚝딱!`;
  else if (plan.civDone) step = shown.energy > 0 ? "문명을 다 이뤘어요! 남은 기운으로 마을을 더 꾸며 보세요." : "문명을 다 이뤘어요! 정말 대단해요.";
  else if (goal && goalShort) {
    if (!goalNeed) {
      step = `${josa(goal.name, "을/를")} ${stemOf(goal)} 볼 재료가 다 모였어요!`;
      todo = { label: "놓을 자리 고르기", act: "place" };
    } else if (shown.energy > 0) {
      const res = RESOURCES.find((r) => goalShort[r] > 0)!;
      step = `${josa(goal.name, "을/를")} ${stemOf(goal)} 보려면 ${josa(goalNeed, "이/가")} 더 필요해요. 숲에서 ${whereText(goalShort)}!`;
      todo = { label: GO[res], act: res };
    } else step = noEnergy;
  } else step = shown.energy > 0 ? `기운이 ${shown.energy} 남았어요. 숲에서 재료를 모아 마을을 꾸며요!` : noEnergy;
  const onTodo = (act: Todo["act"]) => {
    if (act === "wake") {
      if (live) api.current?.pokeFirst();
      else onHero(true);
    } else if (act === "place") {
      if (goal) startPlace(goal, true);
    } else onQuick(act);
  };
  const cta = props.village.xp === 0 ? "첫 문제 풀러 가기" : "문제 풀러 가기";
  const studyFirst = !todo && shown.energy === 0;

  const mode: TownMode = ui.kind === "place" || ui.kind === "move" ? "place" : ui.kind === "edit" ? "edit" : "play";
  const selectedItem = ui.kind === "edit" && ui.selected !== null ? town.items.find((it) => it.id === ui.selected) : undefined;
  const selectedDef = selectedItem ? itemDef(selectedItem.kind) : undefined;
  const ghostProblem = ghost && placingDef ? spotProblem(town, placingDef, ghost.at, placing?.ignore) : null;
  const ghostLook = ui.kind === "move" ? (plan.props.find((p) => p.item === ui.id)?.look ?? 0) : 0;
  const ghostDef = mode === "place" && ghost ? itemDef(ghost.kind) : undefined;

  const world: WorldView = {
    plan,
    now,
    sleepy,
    mode,
    ghost: ghost && ghostDef ? { kind: ghost.kind, look: ghostLook, rect: footprint(ghostDef, ghost.at), r: ghost.at.r, ok: !ghostProblem } : null,
    hide: ui.kind === "move" ? itemPropId(ui.id) : null,
    selected: ui.kind === "edit" && ui.selected !== null ? itemPropId(ui.selected) : null,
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
    spot: onSpot,
    drag: () => ui.kind === "edit" && ui.selected !== null && startMove(ui.selected),
    nudge: onNudge,
    next: onNext,
    rotate: onRotate,
    commit: () => onCommit(),
    cancel: onCancel,
    moved: () => setHint(false),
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
                mode === "place"
                  ? `${villageName}: 화살표로 놓을 자리를 옮기고 R로 돌린 뒤 Enter로 놓아요. Esc는 그만두기.`
                  : mode === "edit"
                    ? `${villageName}: 왼쪽·오른쪽 화살표로 옮기거나 허물 것을 골라요. Esc는 그만두기.`
                    : `${villageName}(${plan.tier.name}): ${plan.population === 1 ? `${heroName} 혼자` : `주민 ${plan.population}명`}, 지은 것 ${town.items.length}개, 기운 ${shown.energy}, ${materialsText(shown.materials)}. 화살표로 둘러보고, 더하기와 빼기로 다가가거나 물러나고, 대괄호로 돌려 봐요. 모으기와 짓기는 아래 단추로 할 수 있어요.`
              }
            />
          </SceneGuard>
        )}
        {/* 화면 위: 마을 이름과 시대 / 기운과 재료 */}
        <div ref={hudRef} className="town-hud">
          <div className="town-chip town-name">
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold leading-tight">{villageName}</span>
              <span className="block whitespace-normal text-xs leading-tight text-ink-muted">
                {plan.tier.name} · {people}
              </span>
            </span>
            <button
              type="button"
              onClick={startEditing}
              aria-label={`${heroName} 이름 바꾸기`}
              title={`${heroName} 이름 바꾸기`}
              className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted transition hover:text-ink pointer-coarse:-my-1 pointer-coarse:h-10 pointer-coarse:w-10"
            >
              <Icon name="pencil" size={14} />
            </button>
          </div>
          <span className="town-chip" title="문제를 처음 맞힐 때마다 기운이 생겨요. 숲에서 한 번 모을 때 기운 1이 들어요">
            <EnergyIcon size={16} />
            <span className="text-xs text-ink-secondary">기운</span>
            <span className="font-mono text-sm font-bold tabular-nums">{shown.energy}</span>
            {fresh && (
              <span aria-hidden="true" className="town-fresh">
                +{gained}
              </span>
            )}
          </span>
          {/* 재료: 누르면 가까운 곳에서 하나 모아 온다 */}
          <span className="town-chip town-stocks" role="group" aria-label="숲에서 모은 재료">
            {RESOURCES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onQuick(r)}
                aria-label={`${RESOURCE_INFO[r].name} ${shown.materials[r]} · ${GO[r]}`}
                title={`${GO[r]} (기운 1)`}
                className="town-stock"
                data-got={got?.res === r ? "true" : undefined}
              >
                <ResourceIcon res={r} size={22} />
                <span className="font-mono text-sm font-bold tabular-nums">{shown.materials[r]}</span>
                {got?.res === r && (
                  <span key={got.key} aria-hidden="true" className="town-fresh">
                    +{GATHER_YIELD}
                  </span>
                )}
              </button>
            ))}
          </span>
        </div>

        <div className="town-mid">
          {view === "loading" && (
            <div className="town-cover">
              <p className="town-loading">마을을 불러오고 있어요</p>
            </div>
          )}
          {view === "failed" && (
            <div className="town-cover">
              <p className="town-says">{heroLine?.text}</p>
              <HeroSprite mood={sleepy ? "sleep" : "idle"} era={shownEra} size={112} />
              <p className="town-loading">이 기기에서는 3D 마을을 그릴 수 없어요. 아래 단추로 모으고 지을 수 있어요.</p>
            </div>
          )}
          {live && (
            <div className="town-tools" role="group" aria-label="마을 둘러보기">
              <button type="button" onClick={() => api.current?.turn(1)} aria-label="돌려 보기" title="돌려 보기">
                <Icon name="rotate" size={18} />
              </button>
              <button type="button" onClick={() => api.current?.zoom(0.72)} aria-label="다가가기" title="다가가기">
                <Icon name="plus" size={18} />
              </button>
              <button type="button" onClick={() => api.current?.zoom(1.38)} aria-label="물러나기" title="물러나기">
                <Icon name="minus" size={18} />
              </button>
              <button type="button" onClick={() => api.current?.frameAll()} aria-label="마을 한눈에 보기" title="마을 한눈에 보기">
                <Icon name="frame" size={18} />
              </button>
            </div>
          )}
          {live && hint && mode === "play" && (
            <p className="town-hint">
              <span className="pointer-coarse:hidden">끌어서 둘러보고 휠로 다가가요</span>
              <span className="hidden pointer-coarse:inline">끌어서 둘러보고 두 손가락으로 벌려 다가가요</span>
            </p>
          )}
        </div>

        <div ref={panelRef} className="town-panel" data-kind={editing ? "name" : ui.kind}>
          {editing ? (
            <form onSubmit={submitRename} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <label htmlFor="hero-name" className="sr-only">
                  {heroName}의 새 이름
                </label>
                <input
                  id="hero-name"
                  ref={inputRef}
                  value={draft}
                  maxLength={HERO_NAME_MAX * 2}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditing(false);
                  }}
                  placeholder={`최대 ${HERO_NAME_MAX}자`}
                  className="min-w-0 max-w-56 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 py-1.5 text-sm text-ink"
                />
                <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
                  {pending ? "저장 중" : "저장"}
                </button>
                <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary btn-sm">
                  취소
                </button>
              </div>
              <p className={`text-2xs ${renameError ? "text-[var(--status-bad)]" : "text-ink-muted"}`} role={renameError ? "alert" : undefined}>
                {renameError ?? `마을 이름은 ‘이름네 마을’이 돼요. 비워 두면 ‘${DEFAULT_HERO_NAME}’로 돌아가요.`}
              </p>
            </form>
          ) : (
            <div id={panelId}>
              {ui.kind === "idle" && (
                <>
                  <div className="flex items-center justify-between gap-x-3 text-xs">
                    <span className="flex min-w-0 flex-wrap gap-x-2 text-ink-secondary">
                      <span>{plan.civDone ? "문명 완성" : nextEra ? `다음 시대 · ${nextEra.name}` : "마지막 과제"}</span>
                      <span className="text-ink-muted">{plan.civDone ? `${TOWN_TIERS.length}개 시대를 모두 지났어요` : `과제 ${quests.length - questsLeft}/${quests.length}`}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setGuide((g) => !g)}
                      aria-expanded={guide}
                      aria-controls={guideId}
                      className="-my-2 flex shrink-0 cursor-pointer items-center gap-1 py-2 font-medium text-ink-secondary hover:text-ink pointer-coarse:min-h-10"
                    >
                      키우는 법
                      <Icon name="chevronDown" size={13} className={`transition-transform ${guide ? "rotate-180" : ""}`} />
                    </button>
                  </div>

                  {/* 키우는 법: 마을이 어떻게 자라는지, 마을에서 해 볼 수 있는 것 */}
                  {guide && (
                    <div id={guideId} className="town-guide">
                      <p className="text-xs font-semibold text-ink-secondary">이렇게 키워요</p>
                      <ol className="mt-2 grid gap-3 sm:grid-cols-2">
                        <GuideStep n={1} title="문제를 맞히면 기운이 생겨요">
                          <span className="mr-1 inline-flex translate-y-[2px]">
                            <EnergyIcon size={13} />
                          </span>
                          확인 문제 하나면 {unitsOf("check_pass")}, 코딩 실습이면 {unitsOf("lab_pass")}
                        </GuideStep>
                        <GuideStep n={2} title="숲에서 재료를 모아요">
                          나무·바위·덤불을 누르면 {josa(heroName, "이/가")} 기운 1로 나무·돌·열매를 {GATHER_YIELD}개씩 모아 와요
                        </GuideStep>
                        <GuideStep n={3} title="시대 과제를 지어요">
                          모두 지으면 새 시대가 열리고 {josa(heroName, "이/가")} 옷을 갈아입어요. 첫 집 다음부터는 친구가 이사 와요
                        </GuideStep>
                        <GuideStep n={4} title="숲은 다시 자라요">
                          벤 나무는 그루터기가 됐다가 몇 시간 뒤 다시 자라요. 숲은 줄어들지 않아요
                        </GuideStep>
                      </ol>
                      <p className="mt-3.5 text-xs font-semibold text-ink-secondary">마을에서 해 볼 수 있어요</p>
                      <ul className="mt-1.5 grid gap-x-6 gap-y-1 text-xs text-ink-muted sm:grid-cols-2">
                        <li>
                          <span className="font-semibold text-ink">둘러보기</span> · 끌어서 옮기고, 벌려서 다가가고, 비틀어 돌려요
                        </li>
                        <li>
                          <span className="font-semibold text-ink">옮기기·허물기</span> · 지은 것을 꾹 눌러요. 허물면 재료가 그대로 돌아와요
                        </li>
                        <li>
                          <span className="font-semibold text-ink">눌러 보기</span> · {heroName}·나무·집을 콕 눌러요
                        </li>
                        <li>
                          <span className="font-semibold text-ink">들어 올리기</span> · {plan.population === 1 ? josa(heroName, "을/를") : "주민을"} 누른 채 끌어요
                        </li>
                        <li>
                          <span className="font-semibold text-ink">이름 짓기</span> · 이름 옆 연필을 눌러요
                        </li>
                      </ul>
                    </div>
                  )}

                  {/* 다음 시대의 과제: 모두 지으면 열리고, 열린 시대는 허물어도 그대로다. 누르면 놓을 자리를 고른다 */}
                  {!plan.civDone && !guide && (
                    <ul className="town-quests" aria-label={`${nextEra ? `${nextEra.name}를 여는` : "마지막"} 과제`}>
                      {quests.map((q) => {
                        const def = itemDef(q.kinds[0])!;
                        const done = questDone(town.items, q);
                        const short = shortOf(shown, def);
                        return (
                          <li key={q.name}>
                            <button
                              type="button"
                              onClick={() => pickQuest(def)}
                              disabled={done}
                              aria-label={done ? `${q.name}, 지었어요` : `${q.name}, ${recipeText(def)}${shortText(short) ? `, ${shortText(short)} 더 필요해요` : ", 지을 수 있어요"}`}
                              data-state={done ? "done" : shortText(short) ? "open" : "ok"}
                              className="town-quest"
                            >
                              <ItemThumb kind={def.kind} size={40} />
                              <span className="flex flex-col items-start gap-0.5 text-2xs leading-tight">
                                <span className="text-xs font-semibold text-ink">{q.name}</span>
                                {done ? (
                                  <span className="flex items-center gap-0.5 text-ink-muted">
                                    <Icon name="check" size={11} />
                                    지었어요
                                  </span>
                                ) : (
                                  <RecipeLine def={def} short={short} />
                                )}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="town-now">
                    <p className="min-w-0 flex-1 text-sm font-medium text-ink max-sm:text-[15px]">{step}</p>
                    {/* 지금 할 일을 진한 단추로 둔다. 짓기와 문제 풀러 가기는 언제나 있다 */}
                    <div className="town-acts">
                      {todo && (
                        <button type="button" onClick={() => onTodo(todo.act)} className="btn btn-primary">
                          {todo.label}
                          {todo.act !== "wake" && todo.act !== "place" && (
                            <span className="ml-1 inline-flex items-center gap-0.5 font-mono text-xs font-bold tabular-nums opacity-85">
                              <EnergyIcon size={13} />
                              <span className="sr-only">기운</span>1
                            </span>
                          )}
                        </button>
                      )}
                      <button type="button" onClick={openList} aria-expanded={false} aria-controls={panelId} className={`btn ${todo || studyFirst ? "btn-secondary" : "btn-primary"}`}>
                        짓기
                      </button>
                      {studyHref && (
                        <Link href={studyHref} className={`btn whitespace-nowrap ${studyFirst ? "btn-primary order-first" : "btn-secondary"}`}>
                          {cta}
                        </Link>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* 짓기 목록: 묶음(집·마을·꾸미기·자연)마다 고를 수 있는 것 */}
              {ui.kind === "list" && (
                <div
                  onKeyDown={(e) => {
                    if (e.key === "Escape") closeAll();
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="town-groups" role="group" aria-label="짓기 묶음">
                      {BUILD_GROUPS.map((g) => (
                        <button
                          key={g.key}
                          type="button"
                          aria-pressed={group === g.key}
                          onClick={() => setGroup(g.key)}
                          className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition pointer-coarse:min-h-10 pointer-coarse:text-[13px] ${
                            group === g.key
                              ? "bg-[var(--text-primary)] text-[var(--surface-card)]"
                              : "text-ink-secondary hover:bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] hover:text-ink"
                          }`}
                        >
                          {g.name}
                        </button>
                      ))}
                    </div>
                    <button type="button" onClick={closeAll} aria-label="짓기 목록 닫기" title="닫기" className="btn btn-secondary btn-sm shrink-0 px-2.5">
                      <Icon name="close" size={16} />
                    </button>
                  </div>
                  {/* 휴대폰에서는 옆으로 넘기는 한 줄이라, 고르는 동안에도 마을이 보인다. */}
                  <ul key={group} className="town-shelf">
                    {BUILD_ITEMS.filter((d) => d.group === group).map((d) => {
                      const why = listProblem(d);
                      const locked = d.era > shownEra;
                      return (
                        <li key={d.kind}>
                          <button
                            type="button"
                            onClick={() => startPlace(d)}
                            aria-disabled={why ? true : undefined}
                            aria-label={`${d.name} · ${recipeText(d)}${why ? ` · ${why}` : ""}`}
                            data-state={locked ? "locked" : why ? "short" : "ok"}
                            className="town-card"
                          >
                            <span className="relative">
                              <ItemThumb kind={d.kind} size={64} />
                              {locked && (
                                <span className="town-card-lock">
                                  <Icon name="lock" size={14} />
                                </span>
                              )}
                            </span>
                            <span className="line-clamp-3 w-full text-xs font-semibold leading-tight text-ink">{d.name}</span>
                            <span className={`mt-auto flex w-full justify-center text-2xs leading-tight ${why ? "text-ink-muted" : "text-ink-secondary"}`}>
                              {locked ? why : <RecipeLine def={d} short={shortOf(shown, d)} />}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-2.5 flex items-center justify-between gap-x-4">
                    <p className="min-w-0 text-xs text-ink-muted" role="status">
                      {notice ?? `재료는 숲에서 모아요(기운 1로 3개). 확인 문제 하나를 맞히면 기운 ${unitsOf("check_pass")}, 코딩 실습은 ${josa(String(unitsOf("lab_pass")), "이/가")} 생겨요.`}
                    </p>
                    <button type="button" onClick={() => startEdit()} disabled={town.items.length === 0} className="btn btn-secondary btn-sm shrink-0">
                      옮기기·허물기
                    </button>
                  </div>
                </div>
              )}

              {/* 놓을(옮길) 자리 고르기 */}
              {(ui.kind === "place" || ui.kind === "move") && placingDef && (
                <div className="town-place">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <ItemThumb kind={placingDef.kind} size={48} />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-baseline gap-x-1.5 text-sm font-semibold text-ink">
                        {placingDef.name}
                        {ui.kind === "place" && <span className="text-xs font-medium text-ink-muted">{recipeText(placingDef)}</span>}
                      </span>
                      <span className={`block text-xs ${ghostProblem ? "font-medium text-[var(--status-serious)]" : "text-ink-muted"}`} role="status">
                        {ghostProblem ? PLACE_PROBLEM_TEXT[ghostProblem] : (notice ?? (ui.kind === "place" ? "마을에서 놓을 곳을 눌러요" : "마을에서 옮길 곳을 눌러요"))}
                      </span>
                    </span>
                  </span>
                  <div className="town-acts">
                    <button type="button" onClick={() => onCommit()} disabled={saving} aria-disabled={ghostProblem ? true : undefined} className="btn btn-primary">
                      {ui.kind === "place" ? "여기에 놓기" : "여기로 옮기기"}
                    </button>
                    <button type="button" onClick={onRotate} disabled={saving} className="btn btn-secondary">
                      <Icon name="rotate" size={16} />
                      돌리기
                    </button>
                    <button type="button" onClick={onCancel} disabled={saving} className="btn btn-secondary">
                      {ui.kind === "place" && !ui.quest ? "다 놓았어요" : "취소"}
                    </button>
                  </div>
                </div>
              )}

              {/* 옮기거나 허물 것 고르기 */}
              {ui.kind === "edit" &&
                (selectedItem && selectedDef ? (
                  <div className="town-place">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <ItemThumb kind={selectedDef.kind} size={48} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-ink">{selectedDef.name}</span>
                        <span className="block text-xs text-ink-muted" role="status">
                          {ui.confirm ? `정말 허물까요? 재료(${recipeText(selectedDef)})를 모두 돌려받아요.` : (notice ?? "옮기거나 허물 수 있어요")}
                        </span>
                      </span>
                    </span>
                    <div className="town-acts">
                      {ui.confirm ? (
                        <>
                          <button type="button" onClick={() => commitRemove(selectedItem.id)} disabled={saving} className="btn btn-primary">
                            허물기
                          </button>
                          <button type="button" onClick={() => setUi({ kind: "edit", selected: selectedItem.id, confirm: false })} className="btn btn-secondary">
                            아니요
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={() => startMove(selectedItem.id)} disabled={saving} className="btn btn-primary">
                            옮기기
                          </button>
                          <button type="button" onClick={() => setUi({ kind: "edit", selected: selectedItem.id, confirm: true })} disabled={saving} className="btn btn-secondary">
                            허물기
                          </button>
                          <button type="button" onClick={closeAll} className="btn btn-secondary">
                            끝내기
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="town-place">
                    <p className="min-w-0 text-sm text-ink" role="status">
                      {notice ?? "옮기거나 허물 것을 마을에서 눌러요"}
                    </p>
                    <div className="town-acts">
                      <button type="button" onClick={openList} className="btn btn-secondary">
                        짓기 목록
                      </button>
                      <button type="button" onClick={closeAll} className="btn btn-secondary">
                        끝내기
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}
