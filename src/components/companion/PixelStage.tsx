"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import KongPet from "./KongPet";
import { ItemThumb, ResourceMark } from "./PixelIcons";
import TownStrip, { type TownGhost, type TownMode, type TownStripApi } from "./TownStrip";
import Icon from "@/components/Icon";
import { moveTownItemAction, placeTownItemAction, removeTownItemAction, renameHeroAction } from "@/lib/companion/actions";
import {
  DEFAULT_HERO_NAME,
  HERO_NAME_MAX,
  POKE_COMBO,
  REWARD_XP,
  XP_PER_UNIT,
  josa,
  pokeLine,
  sanitizeHeroName,
  villageNameOf,
  wakeLine,
  type VillageView,
} from "@/lib/companion/rules";
import {
  BUILD_GROUPS,
  BUILD_ITEMS,
  LAND_HALF,
  MAX_ITEMS,
  PLACE_PROBLEM_TEXT,
  STARTER_RESOURCES,
  TOWN_SPRITES,
  TOWN_TIERS,
  buildSteps,
  fitProblem,
  itemDef,
  nextTierOf,
  placeProblem,
  planTown,
  snapX,
  wordsOf,
  type BuildGroup,
  type TownItemDef,
  type TownState,
  type TownTalkContext,
} from "@/lib/companion/town";

export interface PixelStageProps {
  userName: string;
  village: VillageView;
  /** 서버가 계산한 마을(놓인 것·자원·시대) */
  town: TownState;
  /** 지난번 허브에 온 뒤 문제를 맞혀 새로 생긴 자원 */
  gained: number;
  greeting: string;
  sleepy: boolean;
  /** 서버가 그린 시각(마을의 계절과 밤을 서버와 브라우저가 똑같이 그리도록) */
  now: number;
  /** 사용자마다 조금씩 다른 마을(친구 이름·색) */
  townSeed: number;
  /** 여기까지 받은 자원을 기억하는 쿠키(다음 방문에 "자원 +N개가 생겼어요"를 알리려고) */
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

/** 상자 아래쪽에 보이는 것: 평소 · 짓기 목록 · 놓을 자리 고르기 · 옮기거나 허물 것 고르기 · 옮길 자리 고르기 */
type Ui =
  | { kind: "idle" }
  | { kind: "list" }
  | { kind: "place"; item: string }
  | { kind: "edit"; selected: number | null; confirm: boolean }
  | { kind: "move"; id: number };

/** "키우는 법" 안내의 한 단계 */
function GuideStep({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span
        aria-hidden="true"
        className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--surface-card)] font-mono text-[11px] font-semibold text-ink shadow-[inset_0_0_0_1px_var(--border-strong)]"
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

/** 시대 진행 막대 색(나뭇결빛) */
const ERA_COLOR = "#ec8a5d";

/** "지어요" → "지어", "심어요" → "심어"(뒤에 "볼게요"·"볼까요"를 붙인다) */
const stemOf = (def: TownItemDef) => wordsOf(def).verb.replace(/요$/, "");

const unitsOf = (kind: keyof typeof REWARD_XP) => Math.floor(REWARD_XP[kind] / XP_PER_UNIT);

const gainedLine = (n: number) => `문제를 맞혀서 자원 ${n}개가 생겼어요! 무엇을 지을까요?`;

// 사용자 동작(누르기)과 타이머 안에서만 부른다. 렌더링 중에는 쓰지 않는다.
const roll = () => Math.random();

/**
 * 로그인 홈("내 학습 허브")의 콩 마을. 정보는 상자 하나에 모으고, 도트 마을은 배경 없이 그 상자 윗변에 선다.
 * 처음엔 텅 빈 들판에 콩이와 토끼 한 마리뿐이다. 문제를 맞혀 생긴 자원으로 짓기 목록에서 무엇이든 골라
 * 들판 아무 데나 놓으면, 콩이(와 친구들)가 달려와 뚝딱뚝딱 짓는다. 놓은 것은 언제든 옮기거나 허물 수 있고,
 * 허물면 자원이 그대로 돌아온다. 많이 지을수록 새 시대가 열려 지을 수 있는 것이 늘어난다.
 * 무엇을 배우는지(분야)와는 상관없이, 맞힌 문제만큼 자원이 생길 뿐이다.
 */
export default function PixelStage(props: PixelStageProps) {
  const { userName, greeting, storageKey, townSeed, incomeCookie, studyHref, guideCookie, gained } = props;
  const [customName, setCustomName] = useState(props.village.customName);
  // 서버가 준 마을에서 시작하고, 그다음부터는 놓기·옮기기·허물기 결과(서버의 마을 전체)로 바꾼다
  const [town, setTown] = useState(props.town);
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

  // 여기까지 받은 자원을 쿠키에 적는다(다음 방문에는 그 뒤에 생긴 자원만 알린다).
  useEffect(() => {
    if (incomeCookie) document.cookie = incomeCookie;
  }, [incomeCookie]);

  // "키우는 법" 안내는 처음 온 날에만 펼쳐 둔다(다음부터는 접혀 있고, 버튼으로 다시 연다)
  useEffect(() => {
    if (guideCookie) document.cookie = guideCookie;
  }, [guideCookie]);

  // 새로 생긴 자원(+N)은 잠깐만 반짝인다
  useEffect(() => {
    if (!fresh) return;
    const id = window.setTimeout(() => setFresh(false), 6000);
    return () => window.clearTimeout(id);
  }, [fresh]);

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

  const plan = useMemo(
    () => planTown({ items: town.items, building, era: town.era, now, seed: townSeed, heroName }),
    [town.items, building, town.era, now, townSeed, heroName]
  );
  const talk: TownTalkContext = useMemo(() => ({ plan, villageName, heroName }), [plan, villageName, heroName]);
  const next = nextTierOf(town.peak);
  const people = plan.population === 1 ? `${heroName} 혼자 지내요` : `주민 ${plan.population}명`;

  // ─── 짓기 ───
  /** 짓기 목록에서 고를 수 없는 까닭(짧게). 고를 수 있으면 null */
  const listProblem = (def: TownItemDef): string | null => {
    if (def.era > town.era) return `${TOWN_TIERS[def.era - 1].name}에 열려요`;
    if (def.unique && town.items.some((it) => it.kind === def.kind)) return "이미 지었어요";
    if (town.items.length >= MAX_ITEMS) return "자리가 꽉 찼어요";
    if (def.cost > town.balance) return `자원 ${def.cost - town.balance}개 더 필요해요`;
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

  /** x(왼쪽 끝)에 놓을 수 없는 까닭(놓을 수 있으면 null) */
  const spotProblem = (state: TownState, def: TownItemDef, x: number, ignore?: number) =>
    ignore === undefined ? placeProblem(state, def.kind, x) : fitProblem(state.items, def.kind, x, ignore);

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

  /** 서버에 한 번에 하나씩만 보낸다 */
  const save = (run: () => Promise<void>) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    run()
      .catch(() => setNotice("저장하지 못했어요. 잠시 뒤 다시 해 주세요."))
      .finally(() => {
        savingRef.current = false;
        setSaving(false);
      });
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
      const after = res.town;
      if (!def.unique && after.balance >= def.cost && after.items.length < MAX_ITEMS) {
        // 하나 더 놓을 수 있으면 계속 놓는다(그림자는 방금 놓은 것 옆 빈자리로)
        const nx = snapX(after.items, def.kind, x);
        setGhost({ kind: def.kind, x: nx ?? x, ok: nx !== null && !placeProblem(after, def.kind, nx) });
        setNotice(`${josa(def.name, "을/를")} 놓았어요! 다른 곳을 눌러 하나 더 놓거나, ‘다 놓았어요’를 눌러요.`);
        return;
      }
      setUi({ kind: "list" });
      setGhost(null);
      setNotice(`${josa(def.name, "을/를")} 놓았어요! 남은 자원은 ${after.balance}개예요.`);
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
      const text = `${josa(def.name, "을/를")} 허물었어요. 자원 ${def.cost}개를 돌려받았어요.`;
      setNotice(text);
      setAnnounce(text);
    });
  };

  /** 짓기 목록에서 하나를 골랐다: 놓을 자리 고르기로 */
  const startPlace = (def: TownItemDef) => {
    const why = listProblem(def);
    if (why) {
      setNotice(def.era > town.era ? `${def.name}: ${why}. 많이 지을수록 새 시대가 열려요.` : `${def.name}: ${why}.`);
      return;
    }
    setUi({ kind: "place", item: def.kind });
    setNotice(null);
    const center = townApi.current?.viewCenter() ?? 0;
    const raw = leftOf(def, center);
    const x = snapX(town.items, def.kind, raw) ?? raw;
    setGhost({ kind: def.kind, x, ok: !placeProblem(town, def.kind, x) });
    townApi.current?.focus();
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
    if (ui.kind === "place") openList();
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
  // 이번 시대에 새로 열렸고 아직 짓지 않은 것 가운데 지금 자원으로 지을 수 있는 가장 큰 것
  const suggestion = BUILD_ITEMS.filter((d) => d.era === town.era && d.cost <= town.balance && !town.items.some((it) => it.kind === d.kind)).sort(
    (a, b) => b.cost - a.cost
  )[0];
  let step: string;
  if (sleepy) step = `${josa(heroName, "이/가")} 낮잠 자요. ${josa(heroName, "을/를")} 눌러 깨워 주세요!`;
  else if (firstSite && firstSiteDef) step = `${josa(firstSite.name, "을/를")} ${wordsOf(firstSiteDef).doing} 중이에요. 뚝딱뚝딱!`;
  else if (town.items.length === 0 && town.balance > 0) step = `자원 ${town.balance}개로 무엇이든 지을 수 있어요. 짓기를 누르고 들판 아무 데나 놓아요!`;
  else if (town.balance === 0) step = town.income > STARTER_RESOURCES ? "자원을 다 썼어요. 문제를 맞히면 자원이 또 생겨요!" : "문제를 맞히면 자원이 생겨요!";
  else if (suggestion) step = `${josa(suggestion.name, "을/를")} ${stemOf(suggestion)} 볼까요? 자원이 ${town.balance}개 있어요.`;
  else step = `자원이 ${town.balance}개 있어요. 짓기를 눌러 마을을 꾸며요!`;
  const cta = props.village.xp === 0 ? "첫 문제 풀러 가기" : "문제 풀러 가기";
  const eraPct = next ? Math.round(((town.peak - (TOWN_TIERS[next.tier.tier - 2]?.at ?? 0)) / Math.max(1, next.tier.at - (TOWN_TIERS[next.tier.tier - 2]?.at ?? 0))) * 100) : 100;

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
    <section aria-label={`${villageName}: 문제를 맞혀 생긴 자원으로 무엇이든 원하는 곳에 짓는 마을`} className="relative">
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
        label={
          mode === "place"
            ? `${villageName}: 놓을 곳을 누르거나 왼쪽·오른쪽 화살표로 옮긴 뒤 Enter로 놓아요. Esc는 그만두기.`
            : mode === "edit"
              ? `${villageName}: 옮기거나 허물 것을 누르거나 왼쪽·오른쪽 화살표로 골라요. Esc는 그만두기.`
              : `${villageName}(${plan.tier.name}): ${plan.population === 1 ? `${heroName} 혼자` : `주민 ${plan.population}명`}, 지은 것 ${town.items.length}개, 쓸 수 있는 자원 ${town.balance}개`
        }
      />

      <div data-kong-perch="home" className="glass-card relative px-4 py-3.5 sm:px-5">
        <KongPet api={townApi} heroName={heroName} onPoke={onPetPoke} recall={recall} />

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
            <p className={`text-[11px] ${renameError ? "text-[var(--status-bad)]" : "text-ink-muted"}`} role={renameError ? "alert" : undefined}>
              {renameError ?? `마을 이름은 ‘이름네 마을’이 돼요. 비워 두면 ‘${DEFAULT_HERO_NAME}’로 돌아가요.`}
            </p>
          </form>
        ) : (
          <>
            {/* 마을 이름 · 시대 · 주민 / 쓸 수 있는 자원 · 짓기 */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-base font-bold tracking-[-0.02em] text-ink">{villageName}</span>
                <button
                  type="button"
                  onClick={startEditing}
                  aria-label={`${heroName} 이름 바꾸기`}
                  title={`${heroName} 이름 바꾸기`}
                  className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink"
                >
                  <Icon name="pencil" size={13} />
                </button>
                <span className="whitespace-nowrap text-xs font-medium text-ink-secondary">
                  {plan.tier.name} · {people}
                </span>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <span
                  className="town-wallet relative flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] py-1 pl-2 pr-3 text-xs text-ink-secondary"
                  title="문제를 처음 맞힐 때마다 자원이 생겨요"
                >
                  <ResourceMark />
                  자원
                  <span className="font-mono text-sm font-bold tabular-nums text-ink">{town.balance}</span>
                  {fresh && (
                    <span aria-hidden="true" className="town-wallet-fresh">
                      +{gained}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={ui.kind === "list" ? closeAll : openList}
                  aria-expanded={ui.kind !== "idle"}
                  aria-controls={panelId}
                  className={`btn btn-sm ${ui.kind === "list" ? "btn-secondary" : "btn-primary"}`}
                >
                  {ui.kind === "list" ? "닫기" : "짓기"}
                </button>
              </div>
            </div>

            {/* 다음 시대: 지은 것에 든 자원(마을 규모)이 늘면 열린다. 허물어도 열린 시대는 그대로다 */}
            <div className="mt-3">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs">
                <span className="text-ink-secondary">{next ? `다음 시대 · ${next.tier.name}` : "모든 시대를 열었어요!"}</span>
                {next && <span className="text-ink-muted">자원 {next.left}개만큼 더 지으면 열려요</span>}
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] p-[2px]"
                role="progressbar"
                aria-valuenow={Math.max(0, Math.min(100, eraPct))}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="다음 시대까지"
                aria-valuetext={next ? `${next.tier.name}까지 자원 ${next.left}개만큼 더 지으면 열려요` : "모든 시대를 열었어요"}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-700"
                  style={{
                    width: eraPct > 0 ? `${Math.max(4, Math.min(100, eraPct))}%` : "0%",
                    background: `repeating-linear-gradient(90deg, ${ERA_COLOR} 0 6px, color-mix(in srgb, ${ERA_COLOR} 72%, white) 6px 8px)`,
                  }}
                />
              </div>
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
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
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
                            aria-label={`${d.name}, 자원 ${d.cost}개${why ? `, ${why}` : ""}`}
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
                            <span className="block w-full truncate text-[11px] font-semibold text-ink">{d.name}</span>
                            <span className={`block w-full truncate text-[10px] ${why ? "text-ink-muted" : "text-ink-secondary"}`}>
                              {locked ? why : `자원 ${d.cost}`}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <p className="min-w-0 text-xs text-ink-muted" role="status">
                      {notice ?? `확인 문제 하나를 맞히면 자원 ${unitsOf("check_pass")}개, 코딩 실습은 ${unitsOf("lab_pass")}개가 생겨요.`}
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
                        {ui.kind === "place" && <span className="ml-1.5 text-xs font-medium text-ink-muted">자원 {placingDef.cost}</span>}
                      </span>
                      <span className="block text-xs text-ink-muted" role="status">
                        {notice ?? (ui.kind === "place" ? "마을에서 놓을 곳을 눌러요" : "마을에서 옮길 곳을 눌러요")}
                        <span className="hidden sm:inline"> · ←→ 옮기기, Enter 놓기</span>
                      </span>
                    </span>
                  </span>
                  <div className="ml-auto flex items-center gap-2">
                    <button type="button" onClick={onCancel} disabled={saving} className="btn btn-secondary btn-sm">
                      {ui.kind === "place" ? "다 놓았어요" : "취소"}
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
                            {ui.confirm ? `정말 허물까요? 자원 ${selectedDef.cost}개를 돌려받아요.` : (notice ?? "옮기거나 허물 수 있어요")}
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
                <ol className="mt-2 grid gap-3 sm:grid-cols-3">
                  <GuideStep n={1} title="문제를 맞히면 자원이 생겨요">
                    <span className="mr-1 inline-flex translate-y-[3px]">
                      <ResourceMark />
                    </span>
                    확인 문제 하나면 {unitsOf("check_pass")}개, 코딩 실습이면 {unitsOf("lab_pass")}개
                  </GuideStep>
                  <GuideStep n={2} title="짓기에서 골라 원하는 곳에 놓아요">
                    집·가게·꽃·나무 무엇이든, 들판 어디든 좋아요
                  </GuideStep>
                  <GuideStep n={3} title={`${josa(heroName, "와/과")} 친구들이 뚝딱뚝딱 지어요`}>
                    집을 지으면 친구가 이사 오고, 많이 지을수록 새 시대가 열려요
                  </GuideStep>
                </ol>
                <p className="mt-3.5 text-xs font-semibold text-ink-secondary">마을에서 해 볼 수 있어요</p>
                <ul className="mt-1.5 grid gap-x-6 gap-y-1 text-xs text-ink-muted sm:grid-cols-2">
                  <li>
                    <span className="font-semibold text-ink">옮기기·허물기</span> · 짓기에서 골라요. 허물면 자원이 그대로 돌아와요
                  </li>
                  <li>
                    <span className="font-semibold text-ink">눌러 보기</span> · {heroName}·나무·동물·집을 콕 눌러요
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
