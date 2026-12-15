import type { CSSProperties } from "react";
import { DECORATIONS, type DecorationId, type ThemeId } from "@/lib/companion/shop";
import {
  DECORATION_SPRITES,
  THEME_SPRITES,
  WORLD_SPRITES,
  YARD_DECORATIONS,
  YARD_FIXED,
  YARD_GROUND,
  YARD_SCALE,
  type DayPhase,
  type WorldSprite,
  type YardSpot,
} from "@/lib/companion/world";

// 콩룡 방을 채우는 작은 도트 마당(장식이므로 통째로 화면 읽기에서 숨긴다).
// 하늘은 한국 시간의 새벽·낮·노을·밤을 따르고, 땅과 나무는 고른 테마, 소품은 상점에서 사서 놓은 것만 그린다.
// 콩룡과 하트는 이 위에 PixelStage가 그린다(z 10). 꽃잎·눈송이는 콩룡보다 앞(z 20)에 내린다.

const S = YARD_SCALE;

/** 렌더링마다 같은 값을 내는 [0, 1) 값(렌더링 중 Math.random을 쓰지 않는다) */
function hash01(i: number, salt: number): number {
  let x = (Math.imul(i + 1, 374761393) + Math.imul(salt + 7, 668265263)) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

const STARS = Array.from({ length: 18 }, (_, i) => ({
  left: `${(4 + hash01(i, 1) * 92).toFixed(1)}%`,
  top: `${(3 + hash01(i, 2) * 40).toFixed(1)}%`,
  big: i % 5 === 0,
  delay: `${(-hash01(i, 4) * 3).toFixed(2)}s`,
}));

const CLOUDS = [
  { sprite: WORLD_SPRITES.cloudBig, top: "8%", x0: "8%", dur: "64s", delay: "-20s" },
  { sprite: WORLD_SPRITES.cloudSmall, top: "21%", x0: "58%", dur: "48s", delay: "-36s" },
  { sprite: WORLD_SPRITES.cloudSmall, top: "4%", x0: "82%", dur: "80s", delay: "-6s" },
];

const PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  left: `${(hash01(i, 11) * 100).toFixed(1)}%`,
  dur: `${(6 + hash01(i, 12) * 5).toFixed(2)}s`,
  delay: `${(-hash01(i, 13) * 10).toFixed(2)}s`,
}));

const SUN_POS: Record<DayPhase, { left: string; top: string }> = {
  dawn: { left: "12%", top: "40%" },
  day: { left: "34%", top: "7%" },
  sunset: { left: "74%", top: "30%" },
  night: { left: "52%", top: "8%" },
};

/** 마당 가운데를 기준으로 그림을 놓는 위치·크기 */
export function yardSpotStyle(sprite: WorldSprite, at: YardSpot, feetOffset = 0, z = at.z): CSSProperties {
  return {
    left: `calc(50% + ${(at.x - sprite.w / 2) * S}px)`,
    bottom: (at.feet + feetOffset) * S,
    width: sprite.w * S,
    height: sprite.h * S,
    zIndex: z,
    backgroundImage: `url(${sprite.url})`,
  };
}

function stripStyle(sprite: WorldSprite, bottom: number, repeat: "repeat-x" | "repeat" = "repeat-x", height = sprite.h): CSSProperties {
  return {
    bottom: bottom * S,
    height: height * S,
    backgroundImage: `url(${sprite.url})`,
    backgroundSize: `${sprite.w * S}px ${sprite.h * S}px`,
    backgroundRepeat: repeat,
  };
}

export default function PixelYard({
  phase,
  theme,
  placed,
  fresh,
}: {
  phase: DayPhase;
  theme: ThemeId;
  placed: Record<DecorationId, boolean>;
  /** 방금 놓은 소품(톡 튀어나오며 나타난다) */
  fresh: DecorationId | null;
}) {
  const t = THEME_SPRITES[theme];
  const night = phase === "night";
  const sun = night ? WORLD_SPRITES.moon : WORLD_SPRITES.sun;
  const particle = theme === "sakura" ? "#ffc4da" : theme === "snow" ? "#ffffff" : null;

  return (
    <span aria-hidden="true" className="yard" data-phase={phase}>
      {/* 해 질 녘·밤에 땅과 소품을 물들이는 색 필터 */}
      <svg width="0" height="0" className="absolute">
        <filter id="yard-tint-dawn" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.93 0 0 0 0  0 0.88 0 0 0  0 0 1 0 0  0 0 0 1 0" />
        </filter>
        <filter id="yard-tint-sunset" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 0.84 0 0 0  0 0 0.76 0 0  0 0 0 1 0" />
        </filter>
        <filter id="yard-tint-night" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.46 0 0 0 0  0 0.5 0 0 0  0 0 0.8 0 0  0 0 0 1 0" />
        </filter>
      </svg>

      <span className="yard-sky" />
      {(night || phase === "dawn") &&
        STARS.map((s, i) => (
          <span
            key={i}
            className="yard-star"
            data-big={s.big}
            style={{ left: s.left, top: s.top, opacity: night ? 1 : 0.45, animationDelay: s.delay }}
          />
        ))}
      <span
        className="yard-sprite"
        style={{ ...SUN_POS[phase], width: sun.w * S, height: sun.h * S, backgroundImage: `url(${sun.url})`, zIndex: 1 }}
      />
      {CLOUDS.map((c, i) => (
        <span
          key={i}
          className="yard-sprite yard-cloud"
          style={
            {
              top: c.top,
              width: c.sprite.w * S,
              height: c.sprite.h * S,
              backgroundImage: `url(${c.sprite.url})`,
              opacity: night ? 0.5 : 0.95,
              "--x0": c.x0,
              "--dur": c.dur,
              "--delay": c.delay,
            } as CSSProperties
          }
        />
      ))}

      {/* 땅과 소품(해 질 녘·밤에는 함께 어두워진다) */}
      <span className="yard-land">
        <span className="yard-strip" style={stripStyle(t.far, YARD_GROUND + 8)} />
        <span className="yard-strip" style={stripStyle(t.near, YARD_GROUND - 4)} />
        <span className="yard-strip" style={stripStyle(t.ground, 0, "repeat", YARD_GROUND)} />
        <span className="yard-strip" style={stripStyle(t.edge, YARD_GROUND - 3)} />

        <span className="yard-sprite" style={yardSpotStyle(t.tree, YARD_FIXED.treeFarLeft)} />
        <span className="yard-sprite" style={yardSpotStyle(t.tree, YARD_FIXED.treeLeft)} />
        <span className="yard-sprite" style={yardSpotStyle(WORLD_SPRITES.house, YARD_FIXED.house)} />
        <span className="yard-sprite" style={yardSpotStyle(t.bush, YARD_FIXED.bush)} />
        <span className="yard-sprite" style={yardSpotStyle(t.tree, YARD_FIXED.treeRight)} />
        <span className="yard-sprite" style={yardSpotStyle(t.tree, YARD_FIXED.treeFarRight)} />

        {DECORATIONS.map((d) =>
          placed[d.id] ? (
            <span
              key={d.id}
              className={`yard-sprite ${fresh === d.id ? "yard-pop" : ""}`}
              style={yardSpotStyle(DECORATION_SPRITES[d.id], YARD_DECORATIONS[d.id])}
            />
          ) : null
        )}
      </span>

      {/* 불빛: 어둠 필터 위에 밝게 그린다 */}
      {night && <span className="yard-sprite yard-light" style={yardSpotStyle(WORLD_SPRITES.houseLight, YARD_FIXED.house, 0, 4)} />}
      {phase !== "day" && placed.lamp && (
        <span className="yard-sprite yard-light yard-glow" style={yardSpotStyle(WORLD_SPRITES.lampGlow, YARD_DECORATIONS.lamp, 22, 4)} />
      )}

      {particle &&
        PARTICLES.map((p, i) => (
          <span
            key={i}
            className="yard-particle"
            data-kind={theme}
            style={{ left: p.left, background: particle, animationDuration: p.dur, animationDelay: p.delay }}
          />
        ))}
    </span>
  );
}
