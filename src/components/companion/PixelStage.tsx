"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import Link from "@/components/Link";
import KongPet from "./KongPet";
import { EnergyIcon, ItemThumb, ResourceIcon } from "./PixelIcons";
import TownStrip, { type TownGhost, type TownMode, type TownStripApi } from "./TownStrip";
import Icon from "@/components/Icon";
import { gatherTownSourceAction, moveTownItemAction, placeTownItemAction, removeTownItemAction, renameHeroAction } from "@/lib/companion/actions";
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
  LAND_HALF,
  MAX_ITEMS,
  PLACE_PROBLEM_TEXT,
  STARTER_ENERGY,
  TOWN_SPRITES,
  TOWN_TIERS,
  buildSteps,
  checkGather,
  fitProblem,
  itemDef,
  placeProblem,
  planTown,
  questDone,
  questsOf,
  recipeParts,
  recipeText,
  recipeTotal,
  shortOf,
  shortText,
  snapX,
  sourceLook,
  wordsOf,
  type BuildGroup,
  type Recipe,
  type TownItemDef,
  type TownSource,
  type TownState,
  type TownTalkContext,
} from "@/lib/companion/town";

export interface PixelStageProps {
  userName: string;
  village: VillageView;
  /** 서버가 계산한 마을(놓인 것·기운·재료·시대·다시 자라는 중인 곳) */
  town: TownState;
  /** 지난번 허브에 온 뒤 문제를 맞혀 새로 생긴 기운 */
  gained: number;
  greeting: string;
  sleepy: boolean;
  /** 서버가 그린 시각(마을의 계절과 밤을 서버와 브라우저가 똑같이 그리도록) */
  now: number;
  /** 사용자마다 조금씩 다른 마을(친구 이름·색) */
  townSeed: number;
  /** 여기까지 받은 기운을 기억하는 쿠키(다음 방문에 "기운이 N만큼 생겼어요"를 알리려고) */
  incomeCookie: string | null;
  /** 다 지은 것을 기억하는 localStorage 이름(사용자마다 다름) */
  storageKey: string;
  /** "문제 풀러 가기"가 여는 레슨(가장 최근에 공부한 분야의 다음 레슨, 처음이면 첫 분야의 첫 레슨) */
  studyHref: string | null;
  /** "키우는 법" 안내를 펼친 채로 시작하나(처음 온 날, 아직 아무것도 짓지 않았을 때) */
  guideOpen: boolean;
  /** 안내를 봤다고 기억하는 쿠키(이미 봤으면 null) */
  guideCookie: string | null;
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

const without = (busy: Busy, id: string): Busy => {
  if (!busy[id]) return busy;
  const rest = { ...busy };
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
    <span className="flex w-full items-center justify-center gap-1">
      {recipeParts(def).map((p) => (
        <span key={p.res} className={`flex items-center tabular-nums ${short[p.res] > 0 ? "text-ink-muted opacity-70" : "text-ink-secondary"}`}>
          <ResourceIcon res={p.res} className="-my-1 scale-75" />
          {p.n}
        </span>
      ))}
    </span>
  );
}

/** 상자 아래쪽에 보이는 것: 평소 · 짓기 목록 · 놓을 자리 고르기 · 옮기거나 허물 것 고르기 · 옮길 자리 고르기 */
type Ui =
  | { kind: "idle" }
  | { kind: "list" }
  | { kind: "place"; item: string; quest?: boolean }
  | { kind: "edit"; selected: number | null; confirm: boolean }
  | { kind: "move"; id: number };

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

/** "지어요" → "지어", "심어요" → "심어"(뒤에 "볼게요"·"볼까요"를 붙인다) */
const stemOf = (def: TownItemDef) => wordsOf(def).verb.replace(/요$/, "");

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

/** 모자란 재료를 어디서 모으는지: "나무를 베고 덤불에서 열매를 따요" */
function whereText(short: Recipe): string {
  const parts: string[] = RESOURCES.filter((r) => short[r] > 0).map((r) => (r === "wood" ? "나무를 베고" : r === "stone" ? "바위를 캐고" : "덤불에서 열매를 따고"));
  if (parts.length === 0) return "";
  const last = parts.length - 1;
  parts[last] = parts[last].replace(/고$/, "요");
  return parts.join(" ");
}

// 사용자 동작(누르기)과 타이머 안에서만 부른다. 렌더링 중에는 쓰지 않는다.
const roll = () => Math.random();
const wallClock = () => Date.now();

/**
 * 로그인 홈("내 학습 허브")의 콩 마을. 정보는 상자 하나에 모으고, 도트 마을은 배경 없이 그 상자 윗변에 선다.
 * 처음엔 야생 숲 빈터에 맨몸의 콩이 혼자다. 문제를 맞히면 기운이 생기고, 숲의 나무·바위·덤불을 누르면
 * 콩이(친구가 생기면 친구들도)가 기운 1을 써서 나무·돌·열매를 3개씩 모아 온다. 모은 재료로 짓기 목록에서 무엇이든 골라
 * 아무 데나 놓으면 뚝딱뚝딱 짓는다. 놓은 것은 언제든 옮기거나 허물 수 있고, 허물면 재료가 그대로 돌아온다.
 * 벤 나무·캔 바위·딴 덤불은 시간이 지나면 다시 자란다. 시대의 과제를 모두 지으면 다음 시대가 열려 콩이의 옷차림이 바뀌고
 * 지을 수 있는 것이 늘어난다.
 * 무엇을 배우는지(분야)와는 상관없이, 맞힌 문제만큼 기운이 생길 뿐이다.
 */
export default function PixelStage(props: PixelStageProps) {
  const { userName, greeting, storageKey, townSeed, incomeCookie, studyHref, guideCookie, gained } = props;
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
  const [building, setBuilding] = useState<Record<number, number>>({});
  const [ui, setUi] = useState<Ui>({ kind: "idle" });
  const [group, setGroup] = useState<BuildGroup>("home");
  const [ghost, setGhost] = useState<TownGhost | null>(null);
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
  const [recall, setRecall] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(props.village.customName);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [now, setNow] = useState(props.now);
  const [guide, setGuide] = useState(props.guideOpen);
  const guideId = useId();
  const panelId = useId();
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const townApi = useRef<TownStripApi | null>(null);
  const lineSeq = useRef(0);
  const pokes = useRef(0);
  const heroName = sanitizeHeroName(customName) || DEFAULT_HERO_NAME;
  const villageName = villageNameOf(heroName);

  // 여기까지 받은 기운을 쿠키에 적는다(다음 방문에는 그 뒤에 생긴 기운만 알린다).
  useEffect(() => {
    if (incomeCookie) document.cookie = incomeCookie;
  }, [incomeCookie]);

  // "키우는 법" 안내는 처음 온 날에만 펼쳐 둔다(다음부터는 접혀 있고, 버튼으로 다시 연다)
  useEffect(() => {
    if (guideCookie) document.cookie = guideCookie;
  }, [guideCookie]);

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

  /** 콩이 말풍선. 화면 읽기 프로그램에도 알린다 */
  const speak = useCallback((text: string) => {
    setHeroLine({ key: ++lineSeq.current, text });
    setAnnounce(text);
  }, []);

  /** 콩이를 쓰다듬었다(낮잠 중이었으면 깨운다). 다섯 번 연달아 쓰다듬으면 다 같이 만세 */
  const onHeroPoke = useCallback(
    (napping: boolean) => {
      if (napping) {
        setSleepy(false);
        speak(wakeLine(userName));
        return;
      }
      const n = ++pokes.current;
      speak(pokeLine(n, roll()));
      if (n % POKE_COMBO === 0) setCheer((c) => c + 1);
    },
    [userName, speak]
  );
  const onPetPoke = useCallback(() => onHeroPoke(false), [onHeroPoke]);

  // 마을 소식(완공·이사·새 시대)은 콩이가 말한다
  const onTownNews = useCallback((text: string) => speak(text), [speak]);

  // 주민이 망치질을 한 번 마칠 때마다 그만큼 올라간 공사장을 그린다
  const onBuildStep = useCallback(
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
  const plan = useMemo(
    () => planTown({ items: town.items, building, era: shownEra, now, seed: townSeed, heroName, taken }),
    [town.items, building, shownEra, now, townSeed, heroName, taken]
  );
  if (plan.sites.length === 0 && shownEra !== town.era) setShownEra(town.era);
  const shown = useMemo(() => displayOf(town, busy), [town, busy]);

  const updateBusy = (fn: (b: Busy) => Busy) => {
    busyRef.current = fn(busyRef.current);
    setBusy(busyRef.current);
  };

  /** 서버에 차례로 보낸다 */
  const enqueue = (job: () => Promise<void>) => {
    chain.current = chain.current.then(job).catch(() => {});
  };

  // ─── 숲에서 모으기 ───
  /** 숲의 나무·바위·덤불을 눌렀다: 기운이 있고 다 자랐으면 콩이(손이 빈 주민)를 보낸다 */
  const onSource = (id: string) => {
    if (busyRef.current[id] || sleepy) {
      if (sleepy) speak(`쿨쿨… (${josa(heroName, "을/를")} 눌러 깨워 주세요)`);
      return;
    }
    const at = wallClock();
    const view = displayOf(town, busyRef.current);
    const check = checkGather({ items: town.items, taken: town.taken, energy: view.energy }, townSeed, id, at);
    if (!check.ok) {
      const src = plan.sources.find((x) => x.id === id);
      if (check.problem === "resting" && src) speak(restingLine(src, at));
      else if (check.problem === "energy") speak(town.income > STARTER_ENERGY ? "기운을 다 썼어요. 문제를 맞히면 기운이 또 생겨요!" : GATHER_PROBLEM_TEXT.energy);
      else speak(GATHER_PROBLEM_TEXT[check.problem]);
      return;
    }
    if (!townApi.current?.gather(id)) return;
    const res = check.source.res;
    updateBusy((b) => ({ ...b, [id]: { res, ok: false } }));
    enqueue(async () => {
      try {
        const r = await gatherTownSourceAction(id);
        if (r.ok) {
          setTown(r.town);
          updateBusy((b) => (b[id] ? { ...b, [id]: { ...b[id], ok: true } } : b));
          townApi.current?.confirmGather(id);
          return;
        }
        if (r.town) setTown(r.town);
        updateBusy((b) => without(b, id));
        townApi.current?.cancelGather(id);
        speak(r.error);
      } catch {
        updateBusy((b) => without(b, id));
        townApi.current?.cancelGather(id);
        speak("저장하지 못했어요. 잠시 뒤 다시 해 주세요.");
      }
    });
  };

  /** 다 모았다(나무가 넘어갔다): 지갑의 재료가 늘고, 그곳은 다시 자라는 중으로 그린다 */
  const onGathered = (id: string) => {
    const g = busyRef.current[id];
    if (!g) return;
    updateBusy((b) => without(b, id));
    setGot({ res: g.res, key: ++gotSeq.current });
    setAnnounce(`${RESOURCE_INFO[g.res].name} ${GATHER_YIELD}개를 모았어요.`);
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

  const leftOf = (def: TownItemDef, center: number) => {
    const w = TOWN_SPRITES[def.sprite].w;
    return Math.max(-LAND_HALF, Math.min(LAND_HALF - w, Math.round(center - w / 2)));
  };

  /** 지금 놓거나 옮기는 것: 종류와 옮기는 것의 번호 */
  const target = (): { def: TownItemDef; ignore?: number } | null => {
    if (ui.kind === "place") {
      const def = itemDef(ui.item);
      return def ? { def } : null;
    }
    if (ui.kind === "move") {
      const it = town.items.find((x) => x.id === ui.id);
      const def = it ? itemDef(it.kind) : undefined;
      return def ? { def, ignore: ui.id } : null;
    }
    return null;
  };

  /** x(왼쪽 끝)에 놓을 수 없는 까닭(놓을 수 있으면 null). 재료는 화면에 보이는 만큼으로 본다 */
  const spotProblem = (state: TownState, def: TownItemDef, x: number, ignore?: number) =>
    ignore === undefined ? placeProblem(displayOf(state, busyRef.current), def.kind, x) : fitProblem(state.items, def.kind, x, ignore);

  /** 그림자를 center(가운데) 근처에 둔다. 마우스로 가리키면 가까운 빈자리에 착 붙고, 키보드로 옮기면 그 자리 그대로 */
  const aimGhost = (center: number, exact: boolean): TownGhost | null => {
    const t = target();
    if (!t) return null;
    const raw = leftOf(t.def, center);
    const x = exact ? raw : (snapX(town.items, t.def.kind, raw, t.ignore) ?? raw);
    const g = { kind: t.def.kind, x, ok: !spotProblem(town, t.def, x, t.ignore) };
    setGhost(g);
    return g;
  };

  const onAim = (center: number, key: boolean) => {
    aimGhost(center, key);
  };

  /** 놓을 곳을 눌렀다(키보드는 Enter) */
  const onSpot = (center: number, key: boolean) => {
    const t = target();
    const g = aimGhost(center, key);
    if (!t || !g) return;
    const why = spotProblem(town, t.def, g.x, t.ignore);
    if (why) {
      setNotice(PLACE_PROBLEM_TEXT[why]);
      return;
    }
    if (ui.kind === "place") commitPlace(t.def, g.x);
    else if (ui.kind === "move") commitMove(ui.id, t.def, g.x);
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

  const commitPlace = (def: TownItemDef, x: number) =>
    save(async () => {
      const res = await placeTownItemAction(def.kind, x);
      if (res.town) setTown(res.town);
      if (!res.ok) {
        setNotice(res.error);
        return;
      }
      const id = res.itemId;
      if (id !== null) setBuilding((b) => ({ ...b, [id]: 0 }));
      speak(`좋아요! ${josa(def.name, "을/를")} ${stemOf(def)} 볼게요!`);
      const after = displayOf(res.town, busyRef.current);
      // 과제를 눌러 놓았으면 그걸로 끝이다: 목록을 펴지 않고 과제 화면으로 돌아간다
      if (ui.kind === "place" && ui.quest) {
        closeAll();
        return;
      }
      if (!def.unique && !shortText(shortOf(after, def)) && after.items.length < MAX_ITEMS) {
        // 하나 더 놓을 수 있으면 계속 놓는다(그림자는 방금 놓은 것 옆 빈자리로)
        const nx = snapX(after.items, def.kind, x);
        setGhost({ kind: def.kind, x: nx ?? x, ok: nx !== null && !placeProblem(after, def.kind, nx) });
        setNotice(`${josa(def.name, "을/를")} 놓았어요! 다른 곳을 눌러 하나 더 놓거나, ‘다 놓았어요’를 눌러요.`);
        return;
      }
      setUi({ kind: "list" });
      setGhost(null);
      setNotice(`${josa(def.name, "을/를")} 놓았어요! 남은 재료는 ${josa(materialsText(after.materials), "이에요/예요")}.`);
    });

  const commitMove = (id: number, def: TownItemDef, x: number) =>
    save(async () => {
      const res = await moveTownItemAction(id, x);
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
      if (!res.ok) {
        setNotice(res.error);
        setUi({ kind: "edit", selected: null, confirm: false });
        return;
      }
      setBuilding((b) => {
        if (b[id] === undefined) return b;
        const rest = { ...b };
        delete rest[id];
        return rest;
      });
      setUi({ kind: "edit", selected: null, confirm: false });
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
    // 보는 곳 가까이에 빈자리가 없으면 가장 가까운 빈자리로 데려간다
    const center = townApi.current?.viewCenter() ?? 0;
    const x = snapX(town.items, def.kind, leftOf(def, center), undefined, Infinity);
    if (x === null) {
      const text = `${def.name} 놓을 빈자리가 없어요. ‘옮기기·허물기’로 자리를 만들어 주세요(재료는 그대로 돌아와요).`;
      if (ui.kind === "list") setNotice(text);
      else {
        setRecall((r) => r + 1);
        speak(text);
      }
      return;
    }
    setUi({ kind: "place", item: def.kind, quest });
    setNotice(null);
    townApi.current?.follow();
    setGhost({ kind: def.kind, x, ok: !placeProblem(shown, def.kind, x) });
    townApi.current?.focus();
  };

  /** 과제를 눌렀다: 지을 수 있으면 놓을 자리를 고르고, 아직이면 콩이가 무엇이 모자란지 말한다 */
  const pickQuest = (def: TownItemDef) => {
    if (!listProblem(def)) {
      startPlace(def, true);
      return;
    }
    setRecall((r) => r + 1);
    const short = shortOf(shown, def);
    const need = shortText(short);
    if (!need) speak(listProblem(def)!);
    else if (shown.energy > 0) speak(`${josa(def.name, "을/를")} ${stemOf(def)} 보려면 ${josa(need, "이/가")} 더 필요해요. 숲에서 ${whereText(short)}!`);
    else speak(out);
  };

  const startMove = (id: number) => {
    const it = town.items.find((x) => x.id === id);
    if (!it) return;
    setUi({ kind: "move", id });
    setNotice(null);
    setGhost({ kind: it.kind, x: it.x, ok: true });
    townApi.current?.focus();
  };

  const startEdit = () => {
    setUi({ kind: "edit", selected: null, confirm: false });
    setGhost(null);
    setNotice(null);
    townApi.current?.focus();
  };

  const openList = () => {
    setUi({ kind: "list" });
    setGhost(null);
    setNotice(null);
    setRecall((r) => r + 1);
  };

  const closeAll = () => {
    setUi({ kind: "idle" });
    setGhost(null);
    setNotice(null);
  };

  /** Esc·취소: 한 단계 뒤로 */
  const onCancel = () => {
    if (ui.kind === "place" && !ui.quest) openList();
    else if (ui.kind === "move") {
      setUi({ kind: "edit", selected: ui.id, confirm: false });
      setGhost(null);
      setNotice(null);
    } else closeAll();
  };

  const onPickItem = (id: number | null) => {
    if (ui.kind !== "edit") return;
    setUi({ kind: "edit", selected: id, confirm: false });
    setNotice(null);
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

  // ─── 상자에 보이는 글 ───
  const firstSite = plan.sites[0];
  const firstSiteDef = firstSite ? itemDef(town.items.find((it) => it.id === firstSite.item)?.kind ?? "") : undefined;
  const goal = goalOf(shown, shownEra);
  const out = town.income > STARTER_ENERGY ? "기운을 다 썼어요. 문제를 맞히면 기운이 또 생겨요!" : "문제를 맞히면 기운이 생겨요!";
  const quests = questsOf(shownEra);
  const questsLeft = quests.filter((q) => !questDone(town.items, q)).length;
  const nextEra = TOWN_TIERS[shownEra];
  let step: string;
  if (sleepy) step = `${josa(heroName, "이/가")} 낮잠 자요. ${josa(heroName, "을/를")} 눌러 깨워 주세요!`;
  else if (firstSite && firstSiteDef) step = `${josa(firstSite.name, "을/를")} ${wordsOf(firstSiteDef).doing} 중이에요. 뚝딱뚝딱!`;
  else if (plan.civDone) step = shown.energy > 0 ? "문명을 다 이뤘어요! 남은 기운으로 마을을 더 꾸며 보세요." : "문명을 다 이뤘어요! 정말 대단해요.";
  else if (goal) {
    const short = shortOf(shown, goal);
    const need = shortText(short);
    if (!need) step = `${josa(goal.name, "을/를")} ${stemOf(goal)} 볼 재료가 다 모였어요! 과제를 눌러 원하는 곳에 놓아요.`;
    else if (shown.energy > 0) step = `${josa(goal.name, "을/를")} ${stemOf(goal)} 보려면 ${josa(need, "이/가")} 더 필요해요. 숲에서 ${whereText(short)}!`;
    else step = out;
  } else step = shown.energy > 0 ? `기운이 ${shown.energy} 남았어요. 숲에서 재료를 모아 마을을 꾸며요!` : out;
  const cta = props.village.xp === 0 ? "첫 문제 풀러 가기" : "문제 풀러 가기";

  const mode: TownMode = ui.kind === "place" || ui.kind === "move" ? "place" : ui.kind === "edit" ? "edit" : "play";
  const selectedItem = ui.kind === "edit" && ui.selected !== null ? town.items.find((it) => it.id === ui.selected) : undefined;
  const selectedDef = selectedItem ? itemDef(selectedItem.kind) : undefined;
  const placingDef = ui.kind === "place" ? itemDef(ui.item) : ui.kind === "move" ? itemDef(town.items.find((it) => it.id === ui.id)?.kind ?? "") : undefined;
  const studyLink = studyHref && (
    <Link href={studyHref} className="btn btn-primary btn-sm flex-1 justify-center sm:flex-none">
      {cta}
      <Icon name="arrowRight" size={13} />
    </Link>
  );

  return (
    <section aria-label={`${villageName}: 문제를 맞혀 생긴 기운으로 숲에서 재료를 모아 무엇이든 짓는 마을`} className="relative">
      {/* 도트 마을: 배경 없이 상자 윗변에 선다 */}
      <TownStrip
        plan={plan}
        talk={talk}
        onBuildStep={onBuildStep}
        storageKey={storageKey}
        cheer={cheer}
        onNews={onTownNews}
        heroLine={heroLine}
        onHeroPoke={onHeroPoke}
        heroSleepy={props.sleepy}
        heroLabel={sleepy ? `${heroName} 깨우기` : `${heroName} 쓰다듬기`}
        apiRef={townApi}
        mode={mode}
        ghost={mode === "place" ? ghost : null}
        moving={ui.kind === "move" ? ui.id : null}
        selected={ui.kind === "edit" ? ui.selected : null}
        onAim={onAim}
        onSpot={onSpot}
        onPickItem={onPickItem}
        onCancel={onCancel}
        onSource={onSource}
        onGathered={onGathered}
        sourceTag={sourceTag}
        label={
          mode === "place"
            ? `${villageName}: 놓을 곳을 누르거나 왼쪽·오른쪽 화살표로 옮긴 뒤 Enter로 놓아요. Esc는 그만두기.`
            : mode === "edit"
              ? `${villageName}: 옮기거나 허물 것을 누르거나 왼쪽·오른쪽 화살표로 골라요. Esc는 그만두기.`
              : `${villageName}(${plan.tier.name}): ${plan.population === 1 ? `${heroName} 혼자` : `주민 ${plan.population}명`}, 지은 것 ${town.items.length}개, 기운 ${shown.energy}, ${materialsText(shown.materials)}. 숲의 나무·바위·덤불을 누르거나 왼쪽·오른쪽 화살표로 고른 뒤 Enter를 누르면 ${josa(heroName, "이/가")} 모아 와요.`
        }
      />

      <div data-kong-perch="home" className="glass-card relative px-4 py-3.5 sm:px-5">
        <KongPet api={townApi} heroName={heroName} era={shownEra} onPoke={onPetPoke} recall={recall} />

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
          <>
            {/* 마을 이름 · 시대 · 주민 / 기운 · 재료 · 짓기 */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-base font-bold tracking-[-0.02em] text-ink">{villageName}</span>
                <button
                  type="button"
                  onClick={startEditing}
                  aria-label={`${heroName} 이름 바꾸기`}
                  title={`${heroName} 이름 바꾸기`}
                  className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink pointer-coarse:-my-1.5 pointer-coarse:h-10 pointer-coarse:w-10"
                >
                  <Icon name="pencil" size={13} />
                </button>
                <span className="whitespace-nowrap text-xs font-medium text-ink-secondary">
                  {plan.tier.name} · {people}
                </span>
              </div>
              <div className="ml-auto flex items-center gap-2 max-sm:ml-0 max-sm:w-full max-sm:flex-wrap">
                <span
                  className="town-wallet relative flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] py-1 pl-2.5 pr-3 text-xs text-ink-secondary"
                  title="문제를 처음 맞힐 때마다 기운이 생겨요. 숲에서 한 번 모을 때 기운 1이 들어요"
                >
                  <EnergyIcon />
                  <span className="max-[22.5rem]:sr-only">기운</span>
                  <span className="font-mono text-sm font-bold tabular-nums text-ink">{shown.energy}</span>
                  {fresh && (
                    <span aria-hidden="true" className="town-wallet-fresh">
                      +{gained}
                    </span>
                  )}
                </span>
                <span
                  className="town-wallet relative flex items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] py-1 pl-1.5 pr-3 text-xs text-ink-secondary"
                  title={`숲에서 모은 재료: ${materialsText(shown.materials)}`}
                >
                  {RESOURCES.map((r) => (
                    <span key={r} className="town-stock relative flex items-center gap-0.5" data-got={got?.res === r ? "true" : undefined}>
                      <ResourceIcon res={r} />
                      <span className="sr-only">{RESOURCE_INFO[r].name}</span>
                      <span className="font-mono text-sm font-bold tabular-nums text-ink">{shown.materials[r]}</span>
                      {got?.res === r && (
                        <span key={got.key} aria-hidden="true" className="town-wallet-fresh">
                          +{GATHER_YIELD}
                        </span>
                      )}
                    </span>
                  ))}
                </span>
                <button
                  type="button"
                  onClick={ui.kind === "list" ? closeAll : openList}
                  aria-expanded={ui.kind !== "idle"}
                  aria-controls={panelId}
                  className={`btn btn-sm max-sm:ml-auto ${ui.kind === "list" ? "btn-secondary" : "btn-primary"}`}
                >
                  {ui.kind === "list" ? "닫기" : "짓기"}
                </button>
              </div>
            </div>

            {/* 다음 시대의 과제: 모두 지으면 열리고, 열린 시대는 허물어도 그대로다. 누르면 놓을 자리를 고른다 */}
            <div className="mt-3">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs">
                <span className="text-ink-secondary">{plan.civDone ? "문명 완성" : nextEra ? `다음 시대 · ${nextEra.name}` : "마지막 과제"}</span>
                <span className="text-ink-muted">{plan.civDone ? `${TOWN_TIERS.length}개 시대를 모두 지났어요` : `과제 ${quests.length - questsLeft}/${quests.length}`}</span>
              </div>
              {!plan.civDone && (
                <ul className="flex flex-wrap gap-2" aria-label={`${nextEra ? `${nextEra.name}를 여는` : "마지막"} 과제`}>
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
                          data-state={done ? "done" : "open"}
                          className="town-quest"
                        >
                          <span className="town-card-art town-card-art-sm">
                            <ItemThumb def={def} box={28} />
                          </span>
                          <span className="flex flex-col items-start gap-0.5 leading-tight">
                            <span className="text-xs font-semibold text-ink">{q.name}</span>
                            {done ? (
                              <span className="flex items-center gap-0.5 text-[10px] max-md:text-2xs text-ink-muted">
                                <Icon name="check" size={11} />
                                지었어요
                              </span>
                            ) : (
                              <span className="text-[10px] max-md:text-2xs">
                                <RecipeLine def={def} short={short} />
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div id={panelId} className="mt-3 border-t border-[var(--border-hairline)] pt-3">
              {ui.kind === "idle" && (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                  <p className="min-w-0 text-sm font-medium text-ink">{step}</p>
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <button type="button" onClick={() => setGuide((g) => !g)} aria-expanded={guide} aria-controls={guideId} className="btn btn-secondary btn-sm">
                      키우는 법
                      <Icon name="chevronDown" size={13} className={`transition-transform ${guide ? "rotate-180" : ""}`} />
                    </button>
                    {studyLink}
                  </div>
                </div>
              )}

              {/* 짓기 목록: 묶음(집·마을·꾸미기·자연)마다 고를 수 있는 것 */}
              {ui.kind === "list" && (
                <div
                  onKeyDown={(e) => {
                    if (e.key === "Escape") closeAll();
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1" role="group" aria-label="짓기 묶음">
                      {BUILD_GROUPS.map((g) => (
                        <button
                          key={g.key}
                          type="button"
                          aria-pressed={group === g.key}
                          onClick={() => setGroup(g.key)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition pointer-coarse:min-h-10 pointer-coarse:px-3.5 pointer-coarse:text-[13px] ${
                            group === g.key
                              ? "bg-[var(--text-primary)] text-[var(--surface-card)]"
                              : "text-ink-secondary hover:bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] hover:text-ink"
                          }`}
                        >
                          {g.name}
                        </button>
                      ))}
                    </div>
                    <button type="button" onClick={startEdit} disabled={town.items.length === 0} className="btn btn-secondary btn-sm">
                      옮기기·허물기
                    </button>
                  </div>
                  <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
                    {BUILD_ITEMS.filter((d) => d.group === group).map((d) => {
                      const why = listProblem(d);
                      const locked = d.era > town.era;
                      return (
                        <li key={d.kind}>
                          <button
                            type="button"
                            onClick={() => startPlace(d)}
                            aria-disabled={why ? true : undefined}
                            aria-label={`${d.name}, ${recipeText(d)}${why ? `, ${why}` : ""}`}
                            data-state={locked ? "locked" : why ? "short" : "ok"}
                            className="town-card"
                          >
                            <span className="town-card-art">
                              <ItemThumb def={d} />
                              {locked && (
                                <span className="town-card-lock">
                                  <Icon name="lock" size={12} />
                                </span>
                              )}
                            </span>
                            <span className="block w-full truncate text-2xs font-semibold text-ink">{d.name}</span>
                            <span className={`block w-full truncate text-[10px] max-md:text-2xs ${why ? "text-ink-muted" : "text-ink-secondary"}`}>
                              {locked ? why : <RecipeLine def={d} short={shortOf(shown, d)} />}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <p className="min-w-0 text-xs text-ink-muted" role="status">
                      {notice ?? `재료는 숲에서 모아요(기운 1로 3개). 확인 문제 하나를 맞히면 기운 ${unitsOf("check_pass")}, 코딩 실습은 ${josa(String(unitsOf("lab_pass")), "이/가")} 생겨요.`}
                    </p>
                    {studyHref && (
                      <Link href={studyHref} className="text-xs font-medium text-[var(--accent)] hover:underline">
                        {cta} →
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* 놓을(옮길) 자리 고르기 */}
              {(ui.kind === "place" || ui.kind === "move") && placingDef && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="town-card-art town-card-art-sm">
                      <ItemThumb def={placingDef} box={28} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {placingDef.name}
                        {ui.kind === "place" && <span className="ml-1.5 text-xs font-medium text-ink-muted">{recipeText(placingDef)}</span>}
                      </span>
                      <span className="block text-xs text-ink-muted" role="status">
                        {notice ?? (ui.kind === "place" ? "마을에서 놓을 곳을 눌러요" : "마을에서 옮길 곳을 눌러요")}
                        <span className="hidden sm:inline"> · ←→ 옮기기, Enter 놓기</span>
                      </span>
                    </span>
                  </span>
                  <div className="ml-auto flex items-center gap-2">
                    <button type="button" onClick={onCancel} disabled={saving} className="btn btn-secondary btn-sm">
                      {ui.kind === "place" && !ui.quest ? "다 놓았어요" : "취소"}
                    </button>
                  </div>
                </div>
              )}

              {/* 옮기거나 허물 것 고르기 */}
              {ui.kind === "edit" && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                  {selectedItem && selectedDef ? (
                    <>
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="town-card-art town-card-art-sm">
                          <ItemThumb def={selectedDef} box={28} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ink">{selectedDef.name}</span>
                          <span className="block text-xs text-ink-muted" role="status">
                            {ui.confirm ? `정말 허물까요? 재료(${recipeText(selectedDef)})를 모두 돌려받아요.` : (notice ?? "옮기거나 허물 수 있어요")}
                          </span>
                        </span>
                      </span>
                      <div className="ml-auto flex flex-wrap items-center gap-2">
                        {ui.confirm ? (
                          <>
                            <button type="button" onClick={() => commitRemove(selectedItem.id)} disabled={saving} className="btn btn-primary btn-sm">
                              허물기
                            </button>
                            <button type="button" onClick={() => setUi({ kind: "edit", selected: selectedItem.id, confirm: false })} className="btn btn-secondary btn-sm">
                              아니요
                            </button>
                          </>
                        ) : (
                          <>
                            <button type="button" onClick={() => startMove(selectedItem.id)} disabled={saving} className="btn btn-secondary btn-sm">
                              옮기기
                            </button>
                            <button type="button" onClick={() => setUi({ kind: "edit", selected: selectedItem.id, confirm: true })} disabled={saving} className="btn btn-secondary btn-sm">
                              허물기
                            </button>
                            <button type="button" onClick={closeAll} className="btn btn-secondary btn-sm">
                              끝내기
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="min-w-0 text-sm text-ink" role="status">
                        {notice ?? "옮기거나 허물 것을 마을에서 눌러요"}
                        <span className="hidden text-xs text-ink-muted sm:inline"> · ←→로 고르기</span>
                      </p>
                      <div className="ml-auto flex items-center gap-2">
                        <button type="button" onClick={openList} className="btn btn-secondary btn-sm">
                          짓기 목록
                        </button>
                        <button type="button" onClick={closeAll} className="btn btn-secondary btn-sm">
                          끝내기
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* 키우는 법: 마을이 어떻게 자라는지, 마을에서 해 볼 수 있는 것 */}
            {guide && ui.kind === "idle" && (
              <div id={guideId} className="mt-3 rounded-xl bg-[color-mix(in_srgb,var(--text-primary)_4%,transparent)] px-4 py-3.5">
                <p className="text-xs font-semibold text-ink-secondary">이렇게 키워요</p>
                <ol className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                    <span className="font-semibold text-ink">옮기기·허물기</span> · 짓기에서 골라요. 허물면 재료가 그대로 돌아와요
                  </li>
                  <li>
                    <span className="font-semibold text-ink">눌러 보기</span> · {heroName}·나무·집을 콕 눌러요
                  </li>
                  <li>
                    <span className="font-semibold text-ink">들어 올리기</span> · {plan.population === 1 ? josa(heroName, "을/를") : "주민을"} 꾹 누른 채 끌어요
                  </li>
                  <li>
                    <span className="font-semibold text-ink">이름 짓기</span> · 이름 옆 연필을 눌러요
                  </li>
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}
