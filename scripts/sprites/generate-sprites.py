#!/usr/bin/env python3
"""
새싹콩(콩이) 도트 캐릭터 스프라이트 생성기.

머리에 새싹이 난 작은 콩. 마을(generate-town.py)의 콩 주민과 같은 화풍(동글한 콩 몸, 떡잎 두 장, 점 눈,
볼터치, 점 발)과 같은 픽셀 크기로 그리고, 공부 간식을 먹을수록 몸이 커지며 6단계로 자란다.
꼼지락 콩알 → 아기(떡잎) → 꼬마(목도리) → 학생(책, 공부할 땐 안경) → 박사(학사모) → 별빛(새싹 끝에 별꽃).

- 캐릭터 시트: public/sprites/characters/kongi/stage-{1..6}.png
  프레임 32×32, 가로 4프레임 × 세로 5행(idle, studying, celebrate, sleep, love) = 128×160 RGBA PNG.
  발은 29번째 줄에 닿고 그 아래 두 줄은 그림자다. 단계별 몸 크기는 src/lib/companion/catalog.ts의 body와 같다.
- 간식 아이콘: public/sprites/snacks.png (16×16 × 6개 = 96×16)
  쿠키 · 딸기 · 컵케이크 · 조각 케이크 · 꿀단지 · 3단 축하 케이크 (src/lib/companion/rules.ts의 SNACKS 순서)

Python 표준 라이브러리(struct, zlib, math)만 사용하며 실행할 때마다 같은 결과를 만든다.
    python3 scripts/sprites/generate-sprites.py
"""
from __future__ import annotations

import math
import os
import struct
import zlib

FRAME = 32
COLS = 4
MOODS = ("idle", "studying", "celebrate", "sleep", "love")
ROWS = len(MOODS)
W = FRAME * COLS
H = FRAME * ROWS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHAR_DIR = os.path.join(ROOT, "public", "sprites", "characters", "kongi")
SPRITE_DIR = os.path.join(ROOT, "public", "sprites")

Color = tuple[int, int, int, int]
Mask = set[tuple[int, int]]


def hexc(h: str, a: int = 255) -> Color:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


# ─── 팔레트(밝은 화면과 어두운 화면에서 모두 또렷한 파스텔) ─────────────────

OL = hexc("#2b2141")  # 외곽선(짙은 자두색): 순검정보다 부드럽고 밝은·어두운 화면 모두에서 또렷하다
EYE = hexc("#251c3a")
WHITE = hexc("#ffffff")
SHADOW = (43, 33, 65, 60)
SHADOW_SOFT = (43, 33, 65, 30)

# 새싹콩: 마을 노란콩 주민과 같은 색(generate-town.py가 이 값을 가져다 쓴다)
BEAN = [hexc("#fff7d6"), hexc("#ffe79e"), hexc("#f6cb68"), hexc("#d59f43")]  # 밝음 → 어두움
SPROUT = [hexc("#d6ffb0"), hexc("#9fe57a"), hexc("#5fb85a")]
STARBEAN = [hexc("#fffdf0"), hexc("#ffe98f"), hexc("#ffcf4f"), hexc("#eaa53a")]  # 별빛 단계의 황금빛 몸
PETAL = [hexc("#fffbe0"), hexc("#ffe46b")]
LENS = hexc("#d8f1ff")
BEAN_CUTS = (0.72, 0.12, -0.55)  # 어두운 끝색은 오른쪽 아래 가장자리에만

MINT = [hexc("#d4fbe6"), hexc("#97ecc6"), hexc("#68d2b0"), hexc("#46a8a0")]
SCARF = [hexc("#ffc2c2"), hexc("#ff8a8f"), hexc("#ec5f72"), hexc("#c4455e")]
BOOK = [hexc("#a9c1ff"), hexc("#6f8cf6"), hexc("#4d68d8"), hexc("#3a4fb0")]
PAGE = [hexc("#ffffff"), hexc("#fffaf0"), hexc("#efe6d6"), hexc("#d8ccbb")]
CAP = [hexc("#7b77b8"), hexc("#55518f"), hexc("#433f7a"), hexc("#332f66")]
GOLD = [hexc("#fff4b8"), hexc("#ffd75e"), hexc("#f4b63c"), hexc("#d18f2b")]
GOLD_EDGE = hexc("#a8682a")

BLUSH = hexc("#ff93ab")
MOUTH_IN = hexc("#ff7f97")
HEART = hexc("#ff6f9a")
HEART_HI = hexc("#ffc2d4")
SPARK = hexc("#ffd84d")
SPARK_HI = hexc("#fffbe0")
SPARK_ALT = hexc("#8fe8ff")
ZZZ = hexc("#8d93f0")
NOTE = hexc("#7c8cf8")


# ─── 캔버스 ──────────────────────────────────────────────────────


class Canvas:
    def __init__(self, w: int = FRAME, h: int = FRAME):
        self.w = w
        self.h = h
        self.px: list[list[Color | None]] = [[None] * w for _ in range(h)]

    def set(self, x: int, y: int, c: Color | None):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = c

    def blend(self, x: int, y: int, c: Color):
        """반투명 그림자는 비어 있는 칸에만 칠한다."""
        if 0 <= x < self.w and 0 <= y < self.h and self.px[y][x] is None:
            self.px[y][x] = c


def mx(x: float) -> float:
    """좌우 대칭 좌표(연속 좌표 기준 가운데 x=16)."""
    return 32 - x


# ─── 모양(마스크)과 음영 ───────────────────────────────────────────


def ellipse(cx: float, cy: float, rx: float, ry: float) -> Mask:
    out: Mask = set()
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            nx = (x + 0.5 - cx) / rx
            ny = (y + 0.5 - cy) / ry
            if nx * nx + ny * ny <= 1.0:
                out.add((x, y))
    return out


def egg(cx: float, cy: float, rx: float, ry_top: float, ry_bot: float) -> Mask:
    out: Mask = set()
    for y in range(int(cy - ry_top) - 1, int(cy + ry_bot) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            dy = y + 0.5 - cy
            ry = ry_top if dy < 0 else ry_bot
            rxx = rx * (1.0 - 0.12 * max(0.0, -dy / ry_top))  # 위로 갈수록 살짝 좁아지는 달걀꼴
            nx = (x + 0.5 - cx) / rxx
            ny = dy / ry
            if nx * nx + ny * ny <= 1.0:
                out.add((x, y))
    return out


def rect(x0: int, y0: int, w: int, h: int) -> Mask:
    return {(x, y) for x in range(x0, x0 + w) for y in range(y0, y0 + h)}


def shift(mask: Mask, dx: int, dy: int) -> Mask:
    return {(x + dx, y + dy) for (x, y) in mask}


def edge(mask: Mask) -> Mask:
    out: Mask = set()
    for (x, y) in mask:
        for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + ddx, y + ddy) not in mask:
                out.add((x, y))
                break
    return out


LIGHT = (-0.48, -0.62, 0.62)


def light_at(x: int, y: int, cx: float, cy: float, rx: float, ry: float) -> float:
    nx = (x + 0.5 - cx) / rx
    ny = (y + 0.5 - cy) / ry
    nz = math.sqrt(max(0.0, 1.0 - min(1.0, nx * nx + ny * ny)))
    return nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]


def paint(
    c: Canvas,
    mask: Mask,
    ramp: list[Color],
    center: tuple[float, float],
    radii: tuple[float, float],
    outline: Color | None = OL,
    cuts: tuple[float, float, float] = (0.80, 0.30, -0.05),
):
    """마스크를 공 모양 음영으로 칠하고 가장자리에 1px 외곽선을 두른다(광원은 왼쪽 위)."""
    cx, cy = center
    rx, ry = radii
    edges = edge(mask) if outline is not None else set()
    for (x, y) in mask:
        if (x, y) in edges:
            c.set(x, y, outline)
            continue
        i = light_at(x, y, cx, cy, rx, ry)
        col = ramp[0] if i > cuts[0] else ramp[1] if i > cuts[1] else ramp[2] if i > cuts[2] else ramp[3]
        c.set(x, y, col)


def ball(c: Canvas, cx: float, cy: float, rx: float, ry: float, ramp: list[Color], outline: Color | None = OL, clip: Mask | None = None):
    m = ellipse(cx, cy, rx, ry)
    if clip is not None:
        m &= clip
    paint(c, m, ramp, (cx, cy), (rx, ry), outline)
    return m


def flat(c: Canvas, mask: Mask, col: Color, outline: Color | None = OL):
    edges = edge(mask) if outline is not None else set()
    for (x, y) in mask:
        c.set(x, y, outline if (x, y) in edges else col)


def stamp(c: Canvas, x: int, y: int, rows: list[str], cmap: dict[str, Color]):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch in ". ":
                continue
            c.set(x + i, y + j, cmap[ch])


# ─── 효과 ────────────────────────────────────────────────────────

HEART_5 = ["HH.HH", "HwHHH", "HHHHH", ".HHH.", "..H.."]
SPARK_3 = [".y.", "yWy", ".y."]
Z_3 = ["zzz", "..z", ".z.", "zzz"]
NOTE_4 = ["..nn", "..n.", "nnn.", "nn.."]
FX = {"H": HEART, "w": HEART_HI, "y": SPARK, "W": SPARK_HI, "z": ZZZ, "n": NOTE}


def effects(c: Canvas, mood: str, f: int, top: int, cx: int):
    """표정마다 머리 둘레에 뜨는 효과(잠 zZ, 하트, 반짝이, 음표). top은 머리 꼭대기 줄."""
    if mood == "sleep":
        zx, zy = cx + 6, top - 2
        for (x, y) in [[(zx, zy)], [(zx, zy), (zx + 2, zy - 3)], [(zx + 1, zy - 1), (zx + 3, zy - 4)], [(zx + 2, zy - 3)]][f]:
            stamp(c, x, y, Z_3, FX)
    elif mood == "love":
        spots = [[(cx - 11, top)], [(cx - 11, top - 2), (cx + 7, top - 3)], [(cx + 7, top - 5)], [(cx - 10, top - 4), (cx + 8, top - 1)]][f]
        for (x, y) in spots:
            stamp(c, x, y, HEART_5, FX)
    elif mood == "celebrate":
        spots = [[(cx - 9, top + 1)], [(cx - 10, top - 2), (cx + 9, top)], [(cx + 10, top - 3), (cx - 1, top - 7)], [(cx - 8, top - 1)]][f]
        for (x, y) in spots:
            stamp(c, x - 1, y - 1, SPARK_3, FX)
    elif mood == "studying" and f == 3:
        stamp(c, cx + 7, top - 2, NOTE_4, FX)


def ground_shadow(c: Canvas, cx: float, rx: float, lift: int = 0):
    """발밑 그림자(30·31번째 줄). 뛰어오르면 작아진다."""
    r = max(2.5, rx - lift * 0.9)
    for x in range(int(cx - r) - 1, int(cx + r) + 2):
        d = abs(x + 0.5 - cx) / r
        if d <= 1.0:
            c.blend(x, 30, SHADOW if d < 0.7 else SHADOW_SOFT)
            if d < 0.45:
                c.blend(x, 31, SHADOW_SOFT)


# ─── 새싹콩 ──────────────────────────────────────────────────────

FOOT_Y = 29  # 발이 닿는 줄(그 아래 두 줄은 그림자)
CX = 16

# 단계별 몸 크기(가로·세로 반지름)와 눈 사이 반폭. 단계마다 조금씩 커진다(1단계 콩알은 draw_seed가 따로 그린다).
BODY = {
    2: dict(rx=4.9, ry=4.4, d=2),
    3: dict(rx=5.9, ry=5.2, d=2),
    4: dict(rx=6.8, ry=6.0, d=3),
    5: dict(rx=7.3, ry=6.4, d=3),
    6: dict(rx=7.6, ry=6.6, d=3),
}
# 머리 위 새싹 크기: 1 마을 주민과 같은 떡잎 두 장, 2 잎이 자란다, 3 가운데 새 잎이 하나 더
SPROUT_SIZE = {2: 1, 3: 2, 4: 3, 5: 3, 6: 3}


def bob_for(mood: str, f: int) -> int:
    return {
        "idle": (0, 0, -1, 0),
        "studying": (0, 0, 0, 0),
        "celebrate": (0, -2, -4, -1),
        "sleep": (0, 0, 0, 0),
        "love": (0, -1, 0, -1),
    }[mood][f]


def body_mask(cx: float, bottom: int, rx: float, ry: float) -> tuple[Mask, float]:
    """아래 끝이 bottom 줄에 오도록 맞춘 콩 몸(가로가 조금 더 긴 동그라미)과 그 가운데 y."""
    cy = bottom + 0.5 - ry
    m = ellipse(cx, cy, rx, ry)
    lo = max(y for (_, y) in m)
    if lo != bottom:
        m = shift(m, 0, bottom - lo)
        cy += bottom - lo
    return m, cy


def draw_sprout(c: Canvas, x: int, top: int, size: int, f: int, mood: str) -> int:
    """머리 위 새싹(줄기와 잎). 잎이 붙은 줄을 돌려준다."""
    sway = {"idle": (0, 0, 1, 0), "love": (0, 1, 0, -1), "celebrate": (0, 1, 1, 0)}.get(mood, (0, 0, 0, 0))[f]
    g = SPROUT
    stem = 1 if size <= 1 else 2
    for k in range(stem):
        c.set(x, top - 1 - k, g[2])
    ty = top - 1 - stem
    if size <= 1:
        # 마을 주민과 같은 모양
        for (dx, col) in ((1, g[1]), (2, g[0]), (-1, g[1]), (0, g[2])):
            c.set(x + dx + sway, ty, col)
        return ty
    if mood == "sleep":
        # 잘 때는 잎이 살짝 처진다
        for (dx, dy, col) in ((1, 0, g[1]), (2, 1, g[0]), (-1, 0, g[1]), (-2, 1, g[1]), (0, 0, g[2])):
            c.set(x + dx, ty + dy, col)
        return ty
    leaves = [(1, 0, g[1]), (2, 0, g[1]), (3, -1, g[0]), (2, -1, g[0]), (-1, 0, g[1]), (-2, 0, g[1]), (-3, -1, g[0]), (-2, -1, g[1])]
    if size >= 3:
        leaves += [(4, -1, g[0]), (3, 0, g[1]), (-4, -1, g[1]), (-3, 0, g[1])]
    for (dx, dy, col) in leaves:
        c.set(x + dx + sway, ty + dy, col)
    c.set(x + sway, ty, g[2])
    if size >= 3:
        # 가운데에서 새 잎 한 장이 위로
        for (dx, dy, col) in ((0, -1, g[2]), (0, -2, g[1]), (1, -2, g[0])):
            c.set(x + dx + sway, ty + dy, col)
    return ty


def star_flower(c: Canvas, x: int, y: int, f: int):
    """별빛 단계: 새싹 끝에 핀 노란 별꽃과 그 둘레의 반짝임."""
    for (dx, dy) in ((0, -2), (-2, -1), (2, -1), (-1, 1), (1, 1), (0, -1), (-1, 0), (1, 0)):
        c.set(x + dx, y + dy, PETAL[1])
    c.set(x, y, WHITE)
    c.set(*[(x - 4, y - 3), (x + 4, y - 4), (x + 5, y), (x - 5, y + 1)][f], SPARK_HI)


def face(c: Canvas, ey: int, d: int, mood: str, f: int, blink: Color, tall: bool):
    """점 눈과 볼터치. 3단계부터는 눈이 두 칸으로 길어진다."""
    lx, rx = CX - d, CX + d - 1
    if mood == "sleep":
        for (a, b) in ((lx - 1, lx), (rx, rx + 1)):
            c.set(a, ey + 1, EYE)
            c.set(b, ey + 1, EYE)
    elif mood == "love" or (mood == "celebrate" and f in (1, 2)):
        for x in (lx, rx):
            c.set(x - 1, ey + 1, EYE)
            c.set(x, ey, EYE)
            c.set(x + 1, ey + 1, EYE)
    elif mood == "idle" and f == 3:
        for x in (lx, rx):
            c.set(x, ey + 1, blink)
    else:
        down = 1 if mood == "studying" else 0
        for x in (lx, rx):
            c.set(x, ey + down, EYE)
            if tall:
                c.set(x, ey + down + 1, EYE)
    by = ey + (2 if tall else 1)
    for x in (lx - 2, rx + 2):
        c.set(x, by, BLUSH)
        if mood == "love":
            c.set(x + (1 if x < CX else -1), by, BLUSH)
    if mood == "celebrate" and f in (1, 2):
        for x in (CX - 1, CX):
            c.set(x, by, EYE)
            c.set(x, by + 1, MOUTH_IN)


def glasses(c: Canvas, ey: int, d: int):
    """동그란 안경: 4×4 테 안에 눈과 렌즈 반사, 가운데 다리로 잇는다(4·5단계가 공부할 때)."""
    lx, rx = CX - d, CX + d - 1
    for x0 in (lx, rx):
        stamp(c, x0 - 1, ey - 1, [".oo.", "o..o", "o..o", ".oo."], {"o": OL})
        c.set(x0 + 1, ey, LENS)
    for x in range(lx + 3, rx - 1):
        c.set(x, ey, OL)


def book(c: Canvas, x0: int, y0: int, w: int, f: int, cover: list[Color]):
    """앞으로 펼쳐 든 작은 책과 양손."""
    flat(c, rect(x0, y0, w, 4), cover[1])
    for x in range(x0 + 1, x0 + w - 1):
        c.set(x, y0 + 1, PAGE[0])
        c.set(x, y0 + 2, PAGE[1] if (x + f) % 3 else PAGE[2])
    c.set(CX - 1, y0 + 1, cover[3])
    c.set(CX, y0 + 1, cover[3])
    c.set(x0 - 1, y0 + 2, OL)
    c.set(x0 + w, y0 + 2, OL)


def draw_seed(c: Canvas, mood: str, f: int):
    """1단계 꼼지락 콩알: 아직 발이 없는 작은 콩. 꼼지락거리고, 머리에서 새싹 눈이 빼꼼 돋는다."""
    b = {"celebrate": (0, -1, -3, -1), "love": (0, -1, 0, 0)}.get(mood, (0, 0, 0, 0))[f]
    tilt = {"idle": (0, 0, 1, 0), "studying": (0, 1, 0, 1)}.get(mood, (0, 0, 0, 0))[f]
    ground_shadow(c, CX, 5.2, lift=-b)
    m, cy = body_mask(CX + tilt * 0.4, FOOT_Y + b, 4.6, 3.6)
    paint(c, m, BEAN, (CX - 0.8, cy - 0.8), (5.0, 4.0), cuts=BEAN_CUTS)
    top = min(y for (_, y) in m)
    if mood != "sleep":
        c.set(CX + tilt, top - 1, SPROUT[2])
        c.set(CX + 1 + tilt, top - 2, SPROUT[1])
        if mood in ("celebrate", "love") or (mood == "idle" and f == 2):
            c.set(CX - 1 + tilt, top - 2, SPROUT[1])
    ey = int(round(cy)) - 1
    lx, rx = CX - 2 + tilt, CX + 1 + tilt
    if mood == "sleep":
        for (a, b2) in ((lx - 1, lx), (rx, rx + 1)):
            c.set(a, ey + 1, BEAN[3])
            c.set(b2, ey + 1, BEAN[3])
    elif mood == "love" or (mood == "celebrate" and f in (1, 2)):
        for x in (lx, rx):
            c.set(x - 1, ey + 1, EYE)
            c.set(x, ey, EYE)
            c.set(x + 1, ey + 1, EYE)
    elif mood == "idle" and f == 3:
        for x in (lx, rx):
            c.set(x, ey + 1, BEAN[3])
    else:
        for x in (lx, rx):
            c.set(x, ey + (1 if mood == "studying" else 0), EYE)
    c.set(lx - 2, ey + 1, BLUSH)
    c.set(rx + 2, ey + 1, BLUSH)
    effects(c, mood, f, top, CX)


def draw_bean(c: Canvas, mood: str, f: int, stage: int):
    """2~6단계 새싹콩."""
    sp = BODY[stage]
    rx, ry, d = sp["rx"], sp["ry"], sp["d"]
    star = stage == 6
    body_ramp = STARBEAN if star else BEAN
    b = bob_for(mood, f)
    if star and mood not in ("celebrate", "sleep"):
        b += (-1, -2, -2, -1)[f]  # 별빛 단계는 살짝 떠 있다
    squash = 1 if (mood == "celebrate" and f == 0) else 0
    breathe = 1 if (mood == "sleep" and f in (1, 2)) else 0
    ground_shadow(c, CX, rx * 0.9, lift=-b)
    bottom = FOOT_Y - 1 + b
    m, cy = body_mask(CX, bottom, rx + squash * 0.6 + breathe * 0.3, ry - squash * 0.6 - breathe * 0.3)
    paint(c, m, body_ramp, (CX - rx * 0.2, cy - ry * 0.25), (rx * 1.1, ry * 1.1), cuts=BEAN_CUTS)
    top = min(y for (_, y) in m)
    inner = m - edge(m)

    # 발: 마을 주민처럼 점 두 개(4단계부터 두 칸)
    for k in range(1 if stage <= 3 else 2):
        c.set(CX - d - 1 - k, bottom + 1, OL)
        c.set(CX + d + k, bottom + 1, OL)

    tall = stage >= 3
    ey = int(round(cy - ry * 0.18)) - (1 if tall else 0)
    if stage == 3:
        # 꼬마: 몸 아래쪽을 감고 옆으로 묶은 목도리
        sy = ey + 4
        for (yy, col) in ((sy, SCARF[1]), (sy + 1, SCARF[2])):
            for x in range(FRAME):
                if (x, yy) in inner:
                    c.set(x, yy, col)
        kx = CX + 3
        for (x, y) in ((kx, sy), (kx + 1, sy), (kx, sy + 1), (kx + 1, sy + 1)):
            c.set(x, y, SCARF[3])
        flap = (0, 1, 0, -1)[f] if mood in ("idle", "celebrate", "love") else 0
        tail = [(kx + 2, sy + 1), (kx + 3, sy + 2)] if flap < 0 else [(kx + 1, sy + 2), (kx + 2, sy + 2 + max(0, flap)), (kx + 2, sy + 3 + max(0, flap))]
        for (x, y) in tail:
            c.set(x, min(y, FOOT_Y), SCARF[2])  # 꼬리 끝이 발 아래 그림자 줄로 내려가지 않게

    face(c, ey, d, mood, f, body_ramp[3], tall)

    if mood == "studying":
        if stage in (4, 5):
            glasses(c, ey + 1, d)
        bw = 6 if stage <= 3 else 8
        cover = {2: BOOK, 3: SCARF, 4: BOOK, 5: CAP, 6: GOLD}[stage]
        by = min(ey + (3 if tall else 2) + (1 if f in (1, 3) else 0), FOOT_Y - 3)  # 책 아래가 발보다 내려가지 않게
        book(c, CX - bw // 2, by, bw, f, cover)
    elif mood == "celebrate" and f in (1, 2):
        # 두 팔 번쩍
        for side in (-1, 1):
            x = int(CX + side * rx) + side
            c.set(x, int(cy) - 2, OL)
            c.set(x + side, int(cy) - 3, OL)
    elif mood == "idle" and stage == 4:
        # 학생: 옆구리에 낀 작은 책
        bx, by = int(CX + rx) - 1, int(round(cy)) - 1
        flat(c, rect(bx, by, 3, 6), BOOK[1])
        for yy in range(by + 1, by + 5):
            c.set(bx + 1, yy, BOOK[0] if yy < by + 3 else BOOK[1])
        c.set(bx - 1, by + 3, OL)

    size = SPROUT_SIZE[stage]
    if stage == 5:
        # 박사: 학사모. 새싹이 모자 가운데로 쏙 올라온다
        cap_y = top - 1
        flat(c, rect(CX - 4, cap_y, 8, 2), CAP[2])
        board: Mask = set()
        for (y, half) in ((cap_y - 3, 4), (cap_y - 2, 7), (cap_y - 1, 4)):
            board |= {(x, y) for x in range(CX - half, CX + half)}
        flat(c, board, CAP[1])
        for (x, y) in board - edge(board):
            c.set(x, y, CAP[0])
        for x in range(CX + 1, CX + 5):
            c.set(x, cap_y - 2, GOLD[1] if x == CX + 1 else GOLD[2])
        tx = CX + 5 + ((0, 1, 0, -1)[f] if mood in ("idle", "love", "celebrate") else 0)
        for yy in range(cap_y - 1, cap_y + 3):
            c.set(tx, yy, GOLD[2])
        c.set(tx, cap_y + 3, GOLD[1])
        draw_sprout(c, CX, cap_y - 3, size, f, mood)
    else:
        ty = draw_sprout(c, CX, top, size, f, mood)
        if star:
            star_flower(c, CX, ty - 3, f)
    effects(c, mood, f, top - (3 if stage >= 5 else 2), CX)


STAGES = {
    1: draw_seed,
    2: lambda c, m, f: draw_bean(c, m, f, 2),
    3: lambda c, m, f: draw_bean(c, m, f, 3),
    4: lambda c, m, f: draw_bean(c, m, f, 4),
    5: lambda c, m, f: draw_bean(c, m, f, 5),
    6: lambda c, m, f: draw_bean(c, m, f, 6),
}


# ─── 간식 아이콘(16×16) ─────────────────────────────────────────────

COOKIE = [hexc("#fde5b4"), hexc("#f2c27e"), hexc("#d99a55"), hexc("#b5763c")]
CHOCO = hexc("#6b3f2a")
BERRY = [hexc("#ffb3be"), hexc("#ff5d73"), hexc("#e23b5b"), hexc("#b72a4c")]
LEAF = [hexc("#c4f2a2"), hexc("#7fd46b"), hexc("#4fae55"), hexc("#357f46")]
FROST = [hexc("#ffe3ef"), hexc("#ffb8d4"), hexc("#f58fb8"), hexc("#d86c9c")]
WRAP = [hexc("#bfe3ff"), hexc("#8cc8f5"), hexc("#64a6e0"), hexc("#4b84c2")]
SPONGE = [hexc("#fff3c4"), hexc("#ffe08a"), hexc("#f3c25c"), hexc("#d9a03f")]
CREAM = [hexc("#ffffff"), hexc("#fff9f2"), hexc("#f1e4da"), hexc("#dccbbf")]
HONEY = [hexc("#ffe9a3"), hexc("#ffc94a"), hexc("#f0a52b"), hexc("#c97d1c")]
POT = [hexc("#f6c9a0"), hexc("#dc9a6a"), hexc("#bd7749"), hexc("#97583a")]


def snack_cookie(c: Canvas):
    ball(c, 8, 8.5, 6.6, 6.2, COOKIE)
    for (x, y) in ((5, 6), (9, 5), (11, 9), (6, 10), (9, 12), (12, 7)):
        c.set(x, y, CHOCO)
        c.set(x + 1, y, CHOCO)
        c.set(x, y + 1, CHOCO)
    c.set(5, 4, WHITE)


def snack_strawberry(c: Canvas):
    m: Mask = set()
    for y in range(3, 16):
        for x in range(0, 16):
            dy = (y + 0.5 - 8.0)
            rr = 6.2 if dy < 0 else 6.2 * (1 - (dy / 8.2) ** 1.6)
            if dy < 0:
                rr = math.sqrt(max(0.0, 6.2 ** 2 - (dy * 1.25) ** 2))
            if abs(x + 0.5 - 8) <= rr and dy <= 7.4:
                m.add((x, y))
    paint(c, m, BERRY, (7.0, 7.5), (6.2, 7.0))
    for (x, y) in ((5, 7), (9, 6), (11, 9), (7, 10), (9, 12), (4, 10), (12, 6)):
        if (x, y) in m and (x, y) not in edge(m):
            c.set(x, y, SPARK_HI)
    for (lx_, ly, r) in ((5.4, 3.4, 2.0), (10.6, 3.4, 2.0), (8.0, 2.6, 1.8)):
        ball(c, lx_, ly, r, 1.3, LEAF)
    c.set(8, 0, OL)
    c.set(8, 1, LEAF[2])


def snack_cupcake(c: Canvas):
    wrap: Mask = set()
    for y in range(9, 16):
        inset = (y - 9) // 3
        for x in range(3 + inset, 13 - inset):
            wrap.add((x, y))
    flat(c, wrap, WRAP[1])
    for (x, y) in wrap - edge(wrap):
        if x % 2 == 0:
            c.set(x, y, WRAP[2])
    ball(c, 8, 8.4, 6.4, 3.4, FROST)
    ball(c, 8, 5.6, 4.6, 2.8, FROST)
    ball(c, 8, 3.0, 1.9, 1.9, BERRY)
    c.set(7, 2, WHITE)
    for (x, y) in ((5, 8), (10, 6), (11, 9), (6, 5)):
        c.set(x, y, SPARK_ALT if (x + y) % 2 else SPARK)


CAKE_SLICE = [
    "................",
    "..........oo....",
    ".........oRRo...",
    ".........oRwRo..",
    ".......ooogRRo..",
    "....ooocccoooo..",
    ".oooccccccccco..",
    "occcccccccccccoo",
    "oYYYYYYYYYYYYYso",
    "oYYYYYYYYYYYYYso",
    "oCCRCCCCRCCCCCso",
    "oYYYYYYYYYYYYYso",
    "oyyyyyyyyyyyyyso",
    ".oooooooooooooo.",
    "................",
    "................",
]

HONEY_POT = [
    "................",
    "....oooooooo....",
    "...oRWRRWRRWo...",
    "..oRRWRRWRRWRo..",
    "..oooooooooooo..",
    "....oHHHHHHo....",
    "...oHhHHHHHHo...",
    "..oHhHHHHHHHHo..",
    ".oHhHHoooooHHHo.",
    ".oHHHoLpLpLoHHo.",
    ".oHHHoLpppLoHHo.",
    ".oHHHHoLpLoHHSo.",
    "..oHHHHoLoHHSo..",
    "...oHHHHHHHSo...",
    "....oooooooo....",
    "................",
]

TIER_CAKE = [
    ".......y........",
    "......yWy.......",
    ".......y........",
    "......oto.......",
    ".....oooooo.....",
    ".....oPpPPo.....",
    "...oooPoooooo...",
    "...oWWwWWWWWo...",
    "...oWWWWWWWWo...",
    ".oooWoooWoooooo.",
    ".oMMmMMMMMMMMMo.",
    ".oMMMMMRMMMMMMo.",
    ".oMMMMMMMMMRMMo.",
    "oooooooooooooooo",
    "oGGGGGGGGGGGGGGo",
    ".oooooooooooooo.",
]


def snack_cake(c: Canvas):
    stamp(c, 0, 0, CAKE_SLICE, {
        "o": OL, "R": BERRY[1], "w": WHITE, "g": LEAF[1], "c": CREAM[1],
        "Y": SPONGE[1], "y": SPONGE[2], "C": CREAM[0], "s": SPONGE[3],
    })


def snack_honey(c: Canvas):
    stamp(c, 0, 0, HONEY_POT, {
        "o": OL, "R": SCARF[2], "W": WHITE, "H": HONEY[1], "h": HONEY[0], "S": HONEY[3],
        "L": PAGE[1], "p": HEART,
    })


def snack_tiercake(c: Canvas):
    stamp(c, 0, 0, TIER_CAKE, {
        "o": OL, "y": SPARK, "W": WHITE, "t": GOLD[2], "P": FROST[1], "p": FROST[0],
        "w": CREAM[0], "M": MINT[1], "m": MINT[0], "R": BERRY[1], "G": PAGE[2],
    })


SNACKS = [snack_cookie, snack_strawberry, snack_cupcake, snack_cake, snack_honey, snack_tiercake]


# ─── PNG 저장 ────────────────────────────────────────────────────


def write_png(path: str, width: int, height: int, pixels: list[list[Color | None]]):
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    raw = bytearray()
    for row in pixels:
        raw.append(0)
        for px in row:
            raw.extend(px if px is not None else (0, 0, 0, 0))
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as fp:
        fp.write(png)


def render_sheet(draw_fn) -> list[list[Color | None]]:
    sheet: list[list[Color | None]] = [[None] * W for _ in range(H)]
    for r, mood in enumerate(MOODS):
        for col in range(COLS):
            c = Canvas()
            draw_fn(c, mood, col)
            for y in range(FRAME):
                for x in range(FRAME):
                    sheet[r * FRAME + y][col * FRAME + x] = c.px[y][x]
    return sheet


def render_snacks() -> list[list[Color | None]]:
    sheet: list[list[Color | None]] = [[None] * (16 * len(SNACKS)) for _ in range(16)]
    for i, fn in enumerate(SNACKS):
        c = Canvas(16, 16)
        fn(c)
        for y in range(16):
            for x in range(16):
                sheet[y][i * 16 + x] = c.px[y][x]
    return sheet


def main():
    total = 0
    outputs = []
    for stage, fn in sorted(STAGES.items()):
        out = os.path.join(CHAR_DIR, f"stage-{stage}.png")
        write_png(out, W, H, render_sheet(fn))
        outputs.append(out)
    snacks = os.path.join(SPRITE_DIR, "snacks.png")
    write_png(snacks, 16 * len(SNACKS), 16, render_snacks())
    outputs.append(snacks)
    for out in outputs:
        size = os.path.getsize(out)
        total += size
        print(f"{os.path.relpath(out, ROOT)} ({size} bytes)")
    print(f"total {total} bytes ({total / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
