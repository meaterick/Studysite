"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import KongPet from "./KongPet";
import { ResourceIcon } from "./PixelIcons";
import TownStrip, { type TownStripApi } from "./TownStrip";
import Icon from "@/components/Icon";
import { renameHeroAction } from "@/lib/companion/actions";
import {
  DEFAULT_HERO_NAME,
  HERO_NAME_MAX,
  POKE_COMBO,
  josa,
  pokeLine,
  sanitizeHeroName,
  villageNameOf,
  wakeLine,
  type VillageView,
} from "@/lib/companion/rules";
import { buildLabel, planTown, resourceNeeds, type TownTalkContext, type TownTrip } from "@/lib/companion/town";

export interface PixelStageProps {
  userName: string;
  village: VillageView;
  greeting: string;
  sleepy: boolean;
  affinities: { slug: string; title: string; color: string; xp: number }[];
  /** 서버가 그린 시각(마을의 계절과 밤을 서버와 브라우저가 똑같이 그리도록) */
  now: number;
  /** 사용자마다 조금씩 다른 마을(친구 이름·색·숲 모양) */
  townSeed: number;
  /** 아직 공사장에 닿지 않은 숲 일(지난번 허브에 온 뒤 받은 보상을 자원별로 나눈 것). 마을은 그만큼 덜 지어진 모습에서 시작한다 */
  jobs: TownTrip[];
  /** 여기까지 본 보상을 기억하는 쿠키(브라우저가 쓰면 다음부터는 그 뒤에 받은 보상만 모으러 간다) */
  seenCookie: string | null;
  /** 다 지은 건물을 기억하는 localStorage 이름(사용자마다 다름) */
  storageKey: string;
}

/** 공사 진행 막대 색(나뭇결빛) */
const BUILD_COLOR = "#ec8a5d";

type Lag = { xp: number; affinity: Record<string, number> };

function lagOf(jobs: TownTrip[]): Lag {
  const lag: Lag = { xp: 0, affinity: {} };
  for (const j of jobs) {
    lag.xp += j.xp;
    lag.affinity[j.field] = (lag.affinity[j.field] ?? 0) + j.xp;
  }
  return lag;
}

// 사용자 동작(누르기)과 타이머 안에서만 부른다. 렌더링 중에는 쓰지 않는다.
const roll = () => Math.random();

/**
 * 로그인 홈("내 학습 허브")의 콩 마을. 정보는 상자 하나에 모으고, 도트 마을은 배경 없이 그 상자 윗변에 선다.
 * 처음엔 숲과 동물뿐인 야생에 콩이 혼자 산다. 문제를 풀면 콩이(와 친구들)가 나무를 베고 돌을 캐고 열매를 따 와
 * 모닥불부터 별빛 로켓까지 문명을 한 단계씩 짓고, 집이 생기면 친구가 이사 온다. 상자에는 지금 짓는 건물에
 * 모은 자원(나무·돌·식량)이 보인다. 콩이는 쓰다듬을 수 있고, 한가하면 가끔 허브의 분야 카드 위로 놀러 간다(KongPet).
 */
export default function PixelStage(props: PixelStageProps) {
  const { userName, greeting, affinities, storageKey, townSeed, seenCookie } = props;
  const xp = props.village.xp;
  const [customName, setCustomName] = useState(props.village.customName);
  /** 처음 그릴 때 받은 자원 일(모으는 동안 바뀌지 않는다) */
  const [jobs] = useState(props.jobs);
  const [lag, setLag] = useState(() => lagOf(props.jobs));
  const [sleepy, setSleepy] = useState(props.sleepy);
  // 모을 자원이 있으면 인사 대신 곧바로 "숲에 다녀올게요" 소식을 전한다
  const [heroLine, setHeroLine] = useState<{ key: number; text: string } | null>(() =>
    props.jobs.length > 0 && !props.sleepy ? null : { key: 0, text: greeting }
  );
  const [cheer, setCheer] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(props.village.customName);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [now, setNow] = useState(props.now);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const townApi = useRef<TownStripApi | null>(null);
  const lineSeq = useRef(0);
  const pokes = useRef(0);
  const heroName = sanitizeHeroName(customName) || DEFAULT_HERO_NAME;
  const villageName = villageNameOf(heroName);

  // 여기까지 본 보상을 쿠키에 적는다(다음 방문에는 그 뒤에 받은 보상만 모으러 간다).
  useEffect(() => {
    if (seenCookie) document.cookie = seenCookie;
  }, [seenCookie]);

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

  // 마을 소식(자원 모으기·완공·이사·마을 단계)은 콩이가 말한다
  const onTownNews = useCallback((text: string) => speak(text), [speak]);

  // 숲에서 모은 자원이 공사장에 닿으면 그만큼 마을을 마저 짓는다
  const onDeliver = useCallback((j: TownTrip) => {
    setLag((l) => ({
      xp: Math.max(0, l.xp - j.xp),
      affinity: { ...l.affinity, [j.field]: Math.max(0, (l.affinity[j.field] ?? 0) - j.xp) },
    }));
  }, []);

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

  const shownAffinity = useMemo(
    () => Object.fromEntries(affinities.map((a) => [a.slug, Math.max(0, a.xp - (lag.affinity[a.slug] ?? 0))])),
    [affinities, lag]
  );
  const fieldTitles = useMemo(() => Object.fromEntries(affinities.map((a) => [a.slug, a.title])), [affinities]);
  const plan = useMemo(
    () => planTown({ xp: Math.max(0, xp - lag.xp), affinity: shownAffinity, now, seed: townSeed, heroName }),
    [xp, lag, shownAffinity, now, townSeed, heroName]
  );
  const talk: TownTalkContext = useMemo(() => ({ plan, villageName, heroName, fieldTitles }), [plan, villageName, heroName, fieldTitles]);
  const progress = plan.progress;
  const people = plan.population === 1 ? `${heroName} 혼자 지내요` : `주민 ${plan.population}명`;
  const needs = resourceNeeds(progress);
  const needsText = needs.map((n) => `${n.name} ${n.have}/${n.need}`).join(", ");

  return (
    <section aria-label={`${villageName}: 공부할수록 ${josa(heroName, "와/과")} 친구들이 숲을 일궈 짓는 마을`} className="relative">
      {/* 도트 마을: 배경 없이 상자 윗변에 선다 */}
      <TownStrip
        plan={plan}
        talk={talk}
        jobs={jobs}
        onDeliver={onDeliver}
        storageKey={storageKey}
        cheer={cheer}
        onNews={onTownNews}
        focus="site"
        heroLine={heroLine}
        onHeroPoke={onHeroPoke}
        heroSleepy={props.sleepy}
        heroLabel={sleepy ? `${heroName} 깨우기` : `${heroName} 쓰다듬기`}
        apiRef={townApi}
        label={`${villageName}(${plan.tier.name}): ${plan.population === 1 ? `${heroName} 혼자` : `주민 ${plan.population}명`}, 건물 ${plan.buildings}채. ${buildLabel(progress, lag.xp > 0)}${needsText ? ` (모은 자원 ${needsText})` : ""}`}
      />

      <div data-kong-perch="home" className="glass-card relative px-4 py-3.5 sm:px-5">
        <KongPet api={townApi} heroName={heroName} onPoke={onPetPoke} />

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
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            {/* 마을 이름 · 단계 */}
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-base font-bold tracking-[-0.02em] text-ink">{villageName}</span>
              <button
                type="button"
                onClick={startEditing}
                aria-label={`${heroName} 이름 바꾸기`}
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-ink-muted transition hover:bg-[var(--surface-card-2)] hover:text-ink"
              >
                <Icon name="pencil" size={13} />
              </button>
              <span className="whitespace-nowrap text-xs font-medium text-ink-secondary">
                {plan.tier.name} · {people}
              </span>
            </div>

            {/* 지금 짓는 건물 */}
            <div className="w-full min-w-0 sm:w-auto sm:flex-1">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-ink-secondary">{buildLabel(progress, lag.xp > 0)}</span>
                {/* 지금 짓는 건물에 모은 자원 / 필요한 자원 */}
                {needs.length > 0 && (
                  <span
                    className="flex shrink-0 items-center gap-2 font-mono tabular-nums text-ink-muted"
                    title={`${progress.xpLeft.toLocaleString("ko-KR")} XP 남음`}
                  >
                    {needs.map((n) => (
                      <span key={n.res} className="flex items-center gap-0.5" data-done={n.have >= n.need ? "true" : undefined}>
                        <ResourceIcon res={n.res} />
                        <span className="sr-only">{n.name}</span>
                        <span className={n.have >= n.need ? "text-ink-secondary" : undefined}>
                          {n.have}/{n.need}
                        </span>
                      </span>
                    ))}
                  </span>
                )}
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] p-[2px]"
                role="progressbar"
                aria-valuenow={progress.pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="지금 짓는 건물의 공사 진행률"
                aria-valuetext={progress.current ? `${progress.pct}%, ${progress.xpLeft.toLocaleString("ko-KR")} XP 남음` : "문명을 다 이뤘어요"}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-700"
                  style={{
                    width: `${Math.max(6, progress.pct)}%`,
                    background: `repeating-linear-gradient(90deg, ${BUILD_COLOR} 0 6px, color-mix(in srgb, ${BUILD_COLOR} 72%, white) 6px 8px)`,
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}
