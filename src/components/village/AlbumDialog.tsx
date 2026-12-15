"use client";

import PixelDialog from "./PixelDialog";
import PixelSprite from "@/components/companion/PixelSprite";
import { CoinIcon, SnackIcon } from "@/components/companion/SnackIcon";
import { REWARD_KINDS, REWARD_LABEL, REWARD_SNACK, REWARD_XP, josa, type CompanionView } from "@/lib/companion/rules";
import { COIN_NAME, COIN_REWARD } from "@/lib/companion/shop";

export interface AlbumStage {
  stage: number;
  name: string;
  minLevel: number;
  tagline: string;
  spriteUrl: string;
}

/** 콩룡의 집을 누르면 열리는 성장 앨범과 간식·콩알 메뉴판 */
export default function AlbumDialog({
  open,
  onClose,
  album,
  view,
  nickname,
  todaySnackCount,
}: {
  open: boolean;
  onClose: () => void;
  album: AlbumStage[];
  view: CompanionView;
  nickname: string;
  todaySnackCount: number;
}) {
  const met = album.filter((s) => s.stage <= view.stage).length;
  return (
    <PixelDialog id="village-album" title="성장 앨범" open={open} onClose={onClose}>
      <p className="text-[var(--ink-soft)]">
        {nickname}의 모습 {met}/{album.length} · 오늘 받은 간식 {todaySnackCount}개
      </p>
      <ol className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {album.map((s) => {
          const seen = s.stage <= view.stage;
          const current = s.stage === view.stage;
          return (
            <li
              key={s.stage}
              title={seen ? s.tagline : `Lv.${s.minLevel}이 되면 만날 수 있어요`}
              className={`flex flex-col items-center px-1 pb-1.5 pt-1 ${current ? "px-panel bg-[#fff3c4]" : "px-item"}`}
            >
              <PixelSprite
                spriteUrl={s.spriteUrl}
                scale={2}
                mood={current ? "celebrate" : "idle"}
                paused={!current}
                silhouette={!seen}
                alt={seen ? s.name : `아직 만나지 못한 ${s.stage}단계 모습`}
              />
              <span className="mt-0.5 text-center leading-tight">{seen ? s.name : "???"}</span>
              <span className="text-[var(--ink-soft)]">Lv.{s.minLevel}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[var(--ink-soft)]">{view.tagline}</p>

      <h3 className="px-kicker mt-5">간식·{COIN_NAME} 메뉴판</h3>
      <p className="mt-1 text-[var(--ink-soft)]">자동 채점 문제를 처음 맞히면 간식(경험치)과 {josa(COIN_NAME, "을/를")} 함께 받아요.</p>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {REWARD_KINDS.map((kind) => (
          <li key={kind} className="px-item">
            <SnackIcon kind={kind} scale={2} />
            <span className="min-w-0 flex-1 leading-tight">
              {REWARD_SNACK[kind].name}
              <br />
              <span className="text-[var(--ink-soft)]">{REWARD_LABEL[kind]}</span>
            </span>
            <span className="text-right leading-tight">
              +{REWARD_XP[kind]} XP
              <br />
              <span className="inline-flex items-center gap-1">
                <CoinIcon /> +{COIN_REWARD[kind]}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[var(--ink-soft)]">
        며칠 쉬었다 와도 경험치와 {josa(COIN_NAME, "은/는")} 줄지 않아요. {josa(nickname, "은/는")} 낮잠을 자며 기다려요.
      </p>
    </PixelDialog>
  );
}
