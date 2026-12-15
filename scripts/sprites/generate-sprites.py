#!/usr/bin/env python3
"""
콩룡(Kongryong) 도트 캐릭터 스프라이트 생성기.

알에서 깨어나 공부 간식을 먹고 자라는 동글동글 아기 용 '콩룡'의 6단계 성장 스프라이트 시트와
보상 간식 아이콘을 만든다.

- 캐릭터 시트: public/sprites/characters/kongryong/stage-{1..6}.png
  프레임 32×32, 가로 4프레임 × 세로 5행(idle, studying, celebrate, sleep, love) = 128×160 RGBA PNG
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
CHAR_DIR = os.path.join(ROOT, "public", "sprites", "characters", "kongryong")
SPRITE_DIR = os.path.join(ROOT, "public", "sprites")

Color = tuple[int, int, int, int]
Mask = set[tuple[int, int]]


def hexc(h: str, a: int = 255) -> Color:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


# ─── 팔레트: 파스텔 + 색조를 옮긴 그림자(어두운 면은 푸른·보라 쪽, 밝은 면은 노란 쪽) ─────────
OL = hexc("#2b2141")  # 외곽선(짙은 자두색): 순검정보다 부드럽고 밝은·어두운 화면 모두에서 또렷하다
EYE = hexc("#251c3a")
EYE_GLOW = hexc("#5f5498")
WHITE = hexc("#ffffff")
SHADOW = (43, 33, 65, 60)
SHADOW_SOFT = (43, 33, 65, 30)

MINT = [hexc("#d4fbe6"), hexc("#97ecc6"), hexc("#68d2b0"), hexc("#46a8a0")]  # 밝음 → 어두움
BELLY = [hexc("#fffbea"), hexc("#ffefc6"), hexc("#f7d9a6"), hexc("#e6bd8c")]
SHELL = [hexc("#ffffff"), hexc("#fbf5ea"), hexc("#ece1d3"), hexc("#d3c6bd")]
SPOT = hexc("#86e0bd")
HORN = [hexc("#fff1dc"), hexc("#ffd3a8"), hexc("#f5ad83"), hexc("#d98a6a")]
WING = [hexc("#f1e6ff"), hexc("#d6c3ff"), hexc("#b49cf6"), hexc("#8f78dc")]
SCARF = [hexc("#ffc2c2"), hexc("#ff8a8f"), hexc("#ec5f72"), hexc("#c4455e")]
BOOK = [hexc("#a9c1ff"), hexc("#6f8cf6"), hexc("#4d68d8"), hexc("#3a4fb0")]
PAGE = [hexc("#ffffff"), hexc("#fffaf0"), hexc("#efe6d6"), hexc("#d8ccbb")]
CAP = [hexc("#7b77b8"), hexc("#55518f"), hexc("#433f7a"), hexc("#332f66")]
GOLD = [hexc("#fff4b8"), hexc("#ffd75e"), hexc("#f4b63c"), hexc("#d18f2b")]
HORN_EDGE = hexc("#b8674f")
GOLD_EDGE = hexc("#a8682a")
SKY = [hexc("#f2fbff"), hexc("#c4eaff"), hexc("#93d0f6"), hexc("#6aa9e2")]
STAR = [hexc("#fdf8ff"), hexc("#e9dcff"), hexc("#cdb6fb"), hexc("#a58ee6")]
STAR_BELLY = [hexc("#ffffff"), hexc("#fff6d6"), hexc("#ffe7a8"), hexc("#f2cf86")]
PENCIL = [hexc("#fff0a8"), hexc("#ffd24a"), hexc("#efae2c"), hexc("#c98a24")]
GLASS = hexc("#c9ecff")

BLUSH = hexc("#ff93ab")
MOUTH_IN = hexc("#ff7f97")
HEART = hexc("#ff6f9a")
HEART_HI = hexc("#ffc2d4")
SPARK = hexc("#ffd84d")
SPARK_HI = hexc("#fffbe0")
SPARK_ALT = hexc("#8fe8ff")
ZZZ = hexc("#8d93f0")
BUBBLE = hexc("#c8ecff")
BUBBLE_EDGE = hexc("#86bfec")
NOTE = hexc("#7c8cf8")
GRAY = hexc("#7d879c")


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


def ground_shadow(c: Canvas, cx: float, y: int, rx: float, lift: int = 0):
    """점프하거나 떠오르면 그림자가 작아진다."""
    r = max(3.0, rx - lift * 1.1)
    for x in range(int(cx - r) - 1, int(cx + r) + 2):
        d = abs(x + 0.5 - cx) / r
        if d <= 1.0:
            c.blend(x, y, SHADOW if d < 0.72 else SHADOW_SOFT)
            if d < 0.5:
                c.blend(x, y + 1, SHADOW_SOFT)


# ─── 효과 ────────────────────────────────────────────────────────

HEART_5 = ["HH.HH", "HwHHH", "HHHHH", ".HHH.", "..H.."]
HEART_3 = ["H.H", "HHH", ".H."]
SPARK_5 = ["..y..", "..y..", "yywyy", "..y..", "..y.."]
SPARK_3 = [".y.", "ywy", ".y."]
Z_4 = ["zzzz", "..z.", ".z..", "zzzz"]
Z_3 = ["zzz", "..z", ".z.", "zzz"]
NOTE_5 = ["..nnn", "..n.n", "..n.n", "nnn.n", "nn..."]
BULB = [".yyy.", "yWyyy", "yyyyy", ".yyy.", ".ggg.", "..g.."]
EXCLAIM = ["y", "y", "y", ".", "y"]
FX = {"H": HEART, "w": HEART_HI, "y": SPARK, "W": WHITE, "z": ZZZ, "n": NOTE, "g": GRAY}
SPARK_MAP = {"y": SPARK, "w": SPARK_HI}
SPARK_MAP_ALT = {"y": SPARK_ALT, "w": WHITE}


def sparkles(c: Canvas, f: int, spots: list[tuple[int, int]]):
    """축하 반짝이: 프레임마다 크기가 번갈아 깜빡인다."""
    for k, (x, y) in enumerate(spots):
        phase = (f + k) % 4
        cmap = SPARK_MAP if k % 2 == 0 else SPARK_MAP_ALT
        if phase == 0:
            stamp(c, x - 2, y - 2, SPARK_5, cmap)
        elif phase in (1, 3):
            stamp(c, x - 1, y - 1, SPARK_3, cmap)
        else:
            c.set(x, y, cmap["w"])


def hearts(c: Canvas, f: int, base: list[tuple[int, int]]):
    """하트가 번갈아 떠오른다."""
    for k, (x, y) in enumerate(base):
        rise = (f + k * 2) % 4
        yy = y - rise * 2
        if rise == 3:
            stamp(c, x - 1, yy + 1, HEART_3, FX)
        else:
            stamp(c, x - 2, yy, HEART_5, FX)


def zzz(c: Canvas, f: int, x: int, y: int):
    stamp(c, x, y + 1 - (f % 2), Z_3, FX)
    if f >= 1:
        stamp(c, x + 4, y - 4 - (f % 2), Z_4, FX)


def nose_bubble(c: Canvas, f: int, x: float, y: float):
    """코풍선: 숨 쉴 때마다 커졌다 작아진다."""
    r = (1.3, 2.0, 2.7, 1.7)[f]
    m = ellipse(x, y, r, r)
    flat(c, m, BUBBLE, BUBBLE_EDGE)
    if len(m) > 9:
        top = min(m, key=lambda p: (p[1], p[0]))
        c.set(top[0], top[1] + 1, WHITE)


# ─── 얼굴 ────────────────────────────────────────────────────────


def eyes(c: Canvas, lx: int, rx: int, y: int, kind: str = "open", look: int = 0):
    """3×3 눈. lx, rx: 왼눈·오른눈의 왼쪽 열, y: 눈 맨 윗줄."""
    for ex in (lx + look, rx + look):
        if kind == "open":
            for dy in range(3):
                for dx in range(3):
                    c.set(ex + dx, y + dy, EYE)
            c.set(ex, y, WHITE)
            c.set(ex + 2, y + 2, EYE_GLOW)
        elif kind == "sparkle":  # 반짝반짝 큰 눈
            for dy in range(3):
                for dx in range(3):
                    c.set(ex + dx, y + dy, EYE)
            c.set(ex, y, WHITE)
            c.set(ex + 1, y + 1, WHITE)
            c.set(ex + 2, y + 2, EYE_GLOW)
        elif kind == "star":  # 별빛 눈
            for dy in range(3):
                for dx in range(3):
                    c.set(ex + dx, y + dy, EYE)
            c.set(ex + 1, y, SPARK)
            c.set(ex, y + 1, SPARK)
            c.set(ex + 1, y + 1, WHITE)
            c.set(ex + 2, y + 1, SPARK)
            c.set(ex + 1, y + 2, SPARK)
        elif kind == "down":  # 책을 내려다보는 눈
            for dx in range(3):
                c.set(ex + dx, y + 1, EYE)
                c.set(ex + dx, y + 2, EYE)
            c.set(ex, y + 1, EYE_GLOW)
            c.set(ex + 1, y + 2, WHITE) if False else None
        elif kind == "blink":
            for dx in range(3):
                c.set(ex + dx, y + 2, EYE)
        elif kind == "happy":  # ^ ^
            c.set(ex, y + 2, EYE)
            c.set(ex + 1, y + 1, EYE)
            c.set(ex + 2, y + 2, EYE)
        elif kind == "sleep":  # ◡ ◡
            c.set(ex, y + 1, EYE)
            c.set(ex + 1, y + 2, EYE)
            c.set(ex + 2, y + 1, EYE)


def blush(c: Canvas, lx: int, rx: int, y: int, wide: bool = False):
    for bx in (lx, rx):
        c.set(bx, y, BLUSH)
        c.set(bx + 1, y, BLUSH)
    if wide:
        c.set(lx - 1, y, BLUSH)
        c.set(rx + 2, y, BLUSH)


def mouth(c: Canvas, y: int, kind: str = "smile", fang: bool = True):
    """입은 가운데(x=15.5 축)에 그린다."""
    if kind == "smile":  # ‿ + 덧니
        c.set(14, y, EYE)
        c.set(15, y + 1, EYE)
        c.set(16, y + 1, EYE)
        c.set(17, y, EYE)
        if fang:
            c.set(15, y + 2, WHITE)
    elif kind == "small":
        c.set(15, y, EYE)
        c.set(16, y, EYE)
    elif kind == "o":
        c.set(15, y, EYE)
        c.set(16, y, EYE)
        c.set(15, y + 1, EYE)
        c.set(16, y + 1, EYE)
    elif kind == "open":  # 활짝 웃는 입
        for xx in range(14, 18):
            c.set(xx, y, EYE)
        c.set(14, y + 1, EYE)
        c.set(15, y + 1, MOUTH_IN)
        c.set(16, y + 1, MOUTH_IN)
        c.set(17, y + 1, EYE)
        c.set(15, y + 2, EYE)
        c.set(16, y + 2, EYE)
    elif kind == "munch":  # 냠냠
        c.set(14, y, EYE)
        c.set(15, y + 1, EYE)
        c.set(16, y, EYE)
        c.set(17, y + 1, EYE)


# ─── 소품 ────────────────────────────────────────────────────────


def book_front(c: Canvas, x0: int, y0: int, w: int, h: int, f: int, ramp: list[Color] = BOOK):
    """정면에서 본 책(표지가 보이고 위로 종이가 살짝 보인다)."""
    flat(c, rect(x0, y0, w, h), ramp[1])
    for y in range(y0 + 1, y0 + h - 1):
        c.set(x0 + 1, y, ramp[0])
    for x in range(x0 + 2, x0 + w - 1):
        c.set(x, y0 + h - 2, ramp[2])
    for x in range(x0 + 1, x0 + w - 1):
        c.set(x, y0, PAGE[1] if (x + f) % 3 else PAGE[2])
    sx, sy = x0 + w // 2, y0 + h // 2
    c.set(sx, sy, GOLD[1])
    if w >= 7:
        c.set(sx - 1, sy, GOLD[2])
        c.set(sx + 1, sy, GOLD[2])
    if h >= 5:
        c.set(sx, sy - 1, GOLD[0])
        c.set(sx, sy + 1, GOLD[2])


def book_side(c: Canvas, x0: int, y0: int, w: int, h: int):
    """옆구리에 낀 책(책등이 보인다)."""
    flat(c, rect(x0, y0, w, h), BOOK[2])
    for y in range(y0 + 1, y0 + h - 1):
        c.set(x0 + w - 2, y, PAGE[1])
    c.set(x0 + 1, y0 + 2, GOLD[1])


def pencil(c: Canvas, x: int, y: int, up: int):
    """오른손에 쥔 연필(대각선). up이 클수록 연필 끝이 올라간다."""
    pts = [(x, y), (x + 1, y - 1), (x + 2, y - 2), (x + 3, y - 3)]
    for i, (px, py) in enumerate(pts):
        py -= up if i > 0 else 0
        c.set(px, py, PENCIL[1])
        c.set(px + 1, py, OL)
        c.set(px - 1, py, OL)
    ex, ey = pts[-1]
    ey -= up
    c.set(ex + 1, ey - 1, hexc("#ff9fb5"))
    c.set(ex + 2, ey - 1, OL)
    c.set(ex + 1, ey - 2, OL)
    c.set(x - 1, y + 1, OL)  # 연필심


SCROLL = [
    ".oooooo.",
    "ohhhrhho",
    "obbbrbbo",
    ".oooroo.",
    "....o.r.",
]


def scroll(c: Canvas, x0: int, y0: int):
    """돌돌 만 졸업장(가운데 빨간 리본)."""
    stamp(c, x0, y0, SCROLL, {"o": OL, "h": PAGE[0], "b": PAGE[2], "r": SCARF[2]})


def glasses(c: Canvas, lx: int, rx: int, y: int):
    """동그란 안경: 3×3 눈을 5×5 테두리가 감싼다. lx, rx는 눈의 왼쪽 열."""
    ring = [".ooo.", "o...o", "o...o", "o...o", ".ooo."]
    for ex in (lx, rx):
        for j, row in enumerate(ring):
            for i, ch in enumerate(row):
                if ch == "o":
                    c.set(ex - 1 + i, y - 1 + j, OL)
        c.set(ex + 2, y - 1 + 1, GLASS) if False else None
    for x in range(lx + 4, rx - 1):
        c.set(x, y, OL)
    # 렌즈 반사광
    c.set(lx + 2, y, GLASS)
    c.set(rx + 2, y, GLASS)


def bowtie(c: Canvas, y: int, ramp: list[Color] = SCARF):
    rows = ["hh..hh", "hbmmbh", "hh..hh"]
    cmap = {"h": ramp[1], "b": ramp[2], "m": ramp[3]}
    stamp(c, 13, y, rows, cmap)


def grad_cap(c: Canvas, top: int, f: int, swing: int):
    """학사모: 납작한 판 + 머리에 쓰는 띠 + 흔들리는 금색 술."""
    band = rect(10, top + 3, 12, 3)
    flat(c, band, CAP[2])
    for x in range(11, 21):
        c.set(x, top + 4, CAP[1])
    board: Mask = set()
    for y in range(top - 1, top + 4):
        half = 9 - abs(y - (top + 1)) * 2
        for x in range(16 - half, 16 + half):
            board.add((x, y))
    flat(c, board, CAP[1])
    for (x, y) in board - edge(board):
        if y <= top + 0:
            c.set(x, y, CAP[0])
    c.set(15, top + 1, GOLD[1])
    c.set(16, top + 1, GOLD[1])
    # 술
    tx = 22 + swing
    for x in range(17, tx):
        c.set(x, top + 1 + (1 if x > 19 else 0), GOLD[2])
    for yy in range(top + 2, top + 7):
        c.set(tx, yy, GOLD[2])
    c.set(tx - 1, top + 7, GOLD[1])
    c.set(tx, top + 7, GOLD[1])
    c.set(tx + 1, top + 7, GOLD[1])
    c.set(tx, top + 8, GOLD[3])


STAR_7 = ["...o...", "..oyo..", "ooyyyoo", "oyyWyyo", ".oyyyo.", ".oyoyo.", "oo...oo"]


def star_crown(c: Canvas, y: int, f: int):
    """머리 위에 떠 있는 별 왕관."""
    stamp(c, 13, y, STAR_7 if True else [], {"o": OL, "y": GOLD[1], "W": WHITE})
    orbit = [(9, y + 3), (22, y + 2), (11, y + 1), (21, y + 4)]
    ox, oy = orbit[f]
    c.set(ox, oy, SPARK_HI)


# ─── 콩룡 몸 그리기(3~6단계 공통 뼈대) ─────────────────────────────────


def bob_for(mood: str, f: int) -> int:
    return {
        "idle": (0, 0, 1, 0),
        "studying": (0, 1, 0, 1),
        "celebrate": (1, -3, -5, -2),
        "sleep": (1, 1, 1, 1),
        "love": (0, -1, 0, -1),
    }[mood][f]


SPEC = {
    3: dict(head=(9.0, 7.4), head_cy=14.8, body=(6.3, 4.9), body_cy=24.4, feet=2.3, wing=1, horn=1, scarf=True),
    4: dict(head=(9.5, 7.6), head_cy=14.5, body=(6.8, 5.1), body_cy=24.2, feet=2.5, wing=2, horn=2, glasses=True, bowtie=True),
    5: dict(head=(9.7, 7.7), head_cy=14.8, body=(7.0, 5.1), body_cy=24.3, feet=2.6, wing=3, horn=2, glasses=True, cap=True),
    6: dict(head=(9.7, 7.7), head_cy=15.0, body=(7.0, 5.0), body_cy=24.2, feet=2.4, wing=4, horn=3, crown=True, float=True),
}


WING_STAMPS = {
    1: [
        "oo....",
        "ohoo..",
        "obbboo",
        ".obmbo",
        "..omoo",
        "...oo.",
    ],
    2: [
        "oo......",
        "ohoo....",
        "obbboo..",
        "obbbbboo",
        ".obmbbbo",
        ".omomoso",
        "..o.o.oo",
    ],
    3: [
        "oo.......",
        "ohoo.....",
        "obbboo...",
        "obbbbboo.",
        "obbbbbbbo",
        ".obmbmbso",
        ".omomomso",
        "..o.o.ooo",
    ],
    4: [
        ".o........",
        "owoo......",
        "ohbboo....",
        "obbbbboo..",
        "obbbbbbboo",
        "obmbbmbbso",
        ".obmbmbmso",
        ".omomomsso",
        "..o.o.oooo",
    ],
}

HORN_STAMPS = {
    1: [
        ".s.",
        "shs",
        "sbs",
        "sbs",
    ],
    2: [
        "s...",
        "shs.",
        ".hbs",
        ".bbs",
        ".bms",
    ],
    3: [
        "w...",
        "shs.",
        ".hbs",
        ".bbs",
        ".bms",
        ".bms",
    ],
}


def mirror_rows(rows: list[str]) -> list[str]:
    width = max(len(r) for r in rows)
    return [r.ljust(width, ".")[::-1] for r in rows]


def ramp_map(ramp: list[Color], soft: Color | None = None) -> dict[str, Color]:
    return {"o": OL, "h": ramp[0], "b": ramp[1], "m": ramp[2], "s": soft or ramp[3], "w": WHITE}


def stamp_pair(c: Canvas, rows: list[str], x_left: int, y: int, cmap: dict[str, Color]):
    """왼쪽 도장을 (x_left, y)에, 좌우를 뒤집은 도장을 대칭 위치에 찍는다."""
    width = max(len(r) for r in rows)
    stamp(c, x_left, y, rows, cmap)
    stamp(c, 32 - x_left - width, y, mirror_rows(rows), cmap)


def draw_wings(c: Canvas, cy: float, level: int, f: int, mood: str, ramp: list[Color]):
    """박쥐 날개: 어깨 뒤에서 바깥 위로 뻗는다. 파닥일 때 한 칸 들린다."""
    flap = 0
    if mood == "celebrate":
        flap = (0, 2, 2, 1)[f]
    elif mood in ("idle", "love"):
        flap = (0, 1, 1, 0)[f]
    elif mood == "sleep":
        flap = -1
    rows = WING_STAMPS[level]
    width = max(len(r) for r in rows)
    x_left = 10 - width + (1 if level == 1 else 2)
    y = int(round(cy)) - len(rows) - flap + (1 if level <= 2 else 2)
    stamp_pair(c, rows, x_left, y, ramp_map(ramp))


def draw_horns(c: Canvas, head_top: float, level: int, ramp: list[Color]):
    rows = HORN_STAMPS[level]
    width = max(len(r) for r in rows)
    y = int(round(head_top)) - len(rows) + 2
    stamp_pair(c, rows, 13 - width, y, ramp_map(ramp, soft=HORN_EDGE if ramp is HORN else GOLD_EDGE))


def draw_tail(c: Canvas, cy: float, f: int, mood: str, ramp: list[Color], tip: list[Color]):
    wag = 0
    if mood in ("love", "celebrate"):
        wag = (0, -1, 0, 1)[f]
    elif mood == "idle":
        wag = (0, 0, -1, 0)[f]
    ball(c, 22.8, cy + 2.6, 2.3, 2.0, ramp)
    ball(c, 25.2, cy + 1.2 + wag * 0.5, 1.9, 1.7, ramp)
    ball(c, 27.0, cy - 0.6 + wag, 1.4, 1.4, tip)


def draw_dragon(c: Canvas, mood: str, f: int, stage: int):
    sp = SPEC[stage]
    star = stage == 6
    body_ramp = STAR if star else MINT
    belly_ramp = STAR_BELLY if star else BELLY
    horn_ramp = GOLD if star else HORN

    b = bob_for(mood, f)
    if sp.get("float"):
        b += (-2, -3, -3, -2)[f] if mood != "celebrate" else -1
        if mood == "sleep":
            b = -1
    squash = 1 if (mood == "celebrate" and f == 0) else 0
    lift = max(0, -b)
    ground_shadow(c, 16, 30, 8.0, lift=lift)

    hrx, hry = sp["head"]
    brx, bry = sp["body"]
    hcy = sp["head_cy"] + b + (1 if mood == "sleep" else 0) + squash
    bcy = sp["body_cy"] + b

    draw_tail(c, bcy, f, mood, body_ramp, horn_ramp)
    draw_wings(c, bcy, sp["wing"], f, mood, SKY if star else WING)

    # 발(떠 있는 별빛 단계는 동동 떠서 발끝을 모은다)
    foot_y = bcy + bry - 0.6
    if not sp.get("float"):
        foot_y = min(foot_y, 28.6) if b >= 0 else foot_y
    for fx in (12.6, mx(12.6)):
        ball(c, fx, foot_y, sp["feet"], 1.7, body_ramp)

    body = ball(c, 16, bcy, brx + squash, bry - squash * 0.5, body_ramp)
    ball(c, 16, bcy + 0.9, brx * 0.56, bry * 0.62, belly_ramp, outline=None, clip=body - edge(body))

    head_top = hcy - hry
    draw_horns(c, head_top, sp["horn"], horn_ramp)
    head = ball(c, 16, hcy, hrx + squash * 0.6, hry - squash * 0.6, body_ramp)
    _ = head

    # 목 장식
    chin = int(round(hcy + hry)) - 1
    if sp.get("scarf"):
        flap = (0, 1, 0, -1)[f] if mood in ("idle", "celebrate", "love") else 0
        band = rect(11, chin, 10, 3)
        flat(c, band, SCARF[1])
        for x in range(12, 20):
            c.set(x, chin + 1, SCARF[0] if x < 15 else SCARF[1])
        knot = rect(18, chin, 4, 3)
        flat(c, knot, SCARF[2])
        tail_m = {(20, chin + 3), (21, chin + 3), (21, chin + 4), (22, chin + 4 + max(0, flap)), (22, chin + 5 + max(0, flap))}
        if flap < 0:
            tail_m = {(20, chin + 3), (21, chin + 3), (22, chin + 3), (23, chin + 4)}
        flat(c, tail_m | {(x + 1, y) for (x, y) in tail_m}, SCARF[2])
    if sp.get("bowtie"):
        bowtie(c, chin - 0)

    # 얼굴
    ey = int(round(hcy)) - 1
    lx, rx = 10, 19
    by = ey + 3

    arm_y = bcy - 0.6
    arms = [(9.4, arm_y), (mx(9.4), arm_y)]
    held = None
    if mood == "celebrate" and f in (1, 2):
        arms = [(8.0, bcy - 4.0), (mx(8.0), bcy - 4.0)]
    elif mood == "love":
        arms = [(9.8, arm_y - 1 - (f % 2)), (mx(9.8), arm_y - 1 - ((f + 1) % 2))]
    elif mood == "sleep":
        arms = [(10.0, arm_y + 0.6), (mx(10.0), arm_y + 0.6)]
    elif mood == "studying":
        held = "book"

    if mood == "idle" and stage == 4:
        held = "book_side"
    if mood == "idle" and stage == 5:
        held = "scroll"

    if mood == "sleep":
        eyes(c, lx, rx, ey, "sleep")
        mouth(c, ey + 4, "small")
        blush(c, 8, 22, by)
        nose_bubble(c, f, 21.5, ey + 4.5)
    elif mood == "love":
        eyes(c, lx, rx, ey, "happy")
        mouth(c, ey + 3, "smile")
        blush(c, 8, 22, by, wide=True)
    elif mood == "celebrate":
        eyes(c, lx, rx, ey, "happy" if f in (1, 2) else "sparkle")
        mouth(c, ey + 3, "open")
        blush(c, 8, 22, by)
    elif mood == "studying":
        nod = 1 if f in (1, 3) else 0
        eyes(c, lx, rx, ey + nod, "down")
        mouth(c, ey + 4 + nod, "o" if f == 2 else "small")
        blush(c, 8, 22, by + nod)
    else:
        kind = "blink" if f == 3 else ("sparkle" if star else "open")
        eyes(c, lx, rx, ey, kind, look=(0, 0, 0, 0)[f])
        mouth(c, ey + 3, "smile")
        blush(c, 8, 22, by)

    if sp.get("glasses") and mood == "studying":
        glasses(c, lx, rx, ey + (1 if f in (1, 3) else 0))

    # 손과 소품
    if held == "book":
        nod = 1 if f in (1, 3) else 0
        bw = 12 if stage >= 5 else 10
        bx0 = 16 - bw // 2
        cover = {3: SCARF, 4: BOOK, 5: CAP, 6: WING}[stage]
        if stage == 6:
            # 마법처럼 떠 있는 책: 두 손을 들어 책을 띄운다
            hover = (0, -1, -1, 0)[f]
            book_front(c, bx0, int(bcy) - 4 + hover, bw, 7, f, cover)
            ball(c, 7.6, bcy - 1.6, 1.8, 2.0, body_ramp)
            ball(c, mx(7.6), bcy - 1.6, 1.8, 2.0, body_ramp)
        else:
            book_front(c, bx0, int(bcy) - 3 + nod, bw, 7, f, cover)
            ball(c, bx0 - 0.4, bcy + 0.2 + nod, 1.8, 1.9, body_ramp)
            ball(c, bx0 + bw + 0.4, bcy + 0.2 + nod, 1.8, 1.9, body_ramp)
        if stage == 3 and f == 3:
            stamp(c, 25, 5, NOTE_5, FX)
        if stage == 4 and f == 3:
            stamp(c, 24, 3, BULB, {"y": SPARK, "W": WHITE, "g": GRAY})
        if stage == 5 and f in (2, 3):
            sparkles(c, f, [(25, 5), (6, 6)])
        if stage == 6:
            sparkles(c, f, [(26, 6), (5, 8)])
    elif held == "pencil":
        nod = 1 if f in (1, 3) else 0
        # 왼손에 작은 공책, 오른손에 연필
        flat(c, rect(10, int(bcy) - 1, 8, 5), PAGE[1])
        for x in range(11, 17):
            c.set(x, int(bcy) + 1, PAGE[2] if (x + f) % 2 else PAGE[1])
        ball(c, 9.6, bcy + 1.2, 1.8, 1.9, body_ramp)
        pencil(c, 18, int(bcy) + 1, (0, 1, 0, 1)[f])
        ball(c, 20.6, bcy + 1.4 - nod * 0.0, 1.8, 1.9, body_ramp)
        if f == 3:
            stamp(c, 25, 4, NOTE_5, FX)
    else:
        if held == "book_side":
            book_side(c, 21, int(bcy) - 3, 5, 7)
        if held == "scroll":
            scroll(c, 4, int(bcy) - 2)
        for (ax, ay) in arms:
            ball(c, ax, ay, 1.8, 2.1, body_ramp)

    if sp.get("cap"):
        swing = (0, 1, 0, -1)[f] if mood in ("idle", "love", "celebrate", "studying") else 0
        grad_cap(c, int(round(head_top)) - 2, f, swing)
    if sp.get("crown"):
        star_crown(c, int(round(head_top)) - 7, f)

    # 감정 효과
    if mood == "sleep":
        zzz(c, f, 24, 6)
    elif mood == "love":
        hearts(c, f, [(5, 12), (27, 10)])
    elif mood == "celebrate":
        sparkles(c, f, [(4, 8), (28, 6), (16, 1)] if not sp.get("cap") else [(4, 8), (28, 9), (25, 2)])


# ─── 1단계: 꼼지락 알 ───────────────────────────────────────────────


def draw_egg(c: Canvas, mood: str, f: int):
    lift = {
        "idle": (0, 2, 4, 4),
        "studying": (3, 3, 3, 3),
        "celebrate": (0, 2, 5, 2),
        "sleep": (0, 0, 0, 0),
        "love": (5, 5, 5, 5),
    }[mood][f]
    b = {
        "idle": (0, 0, 0, 0),
        "studying": (0, 0, 0, 0),
        "celebrate": (1, -3, -5, -1),
        "sleep": (0, 0, 0, 0),
        "love": (0, -1, 0, -1),
    }[mood][f]
    tilt = {"studying": (-1, 0, 1, 0), "love": (0, 1, 0, -1)}.get(mood, (0, 0, 0, 0))[f]
    squash = 1 if (mood == "celebrate" and f == 0) else 0
    breathe = 1 if (mood == "sleep" and f in (1, 2)) else 0
    ground_shadow(c, 16, 30, 7.5, lift=max(0, -b))

    tmp = Canvas()
    cx, cy = 16.0, 19.6 + b + squash
    shell = egg(cx, cy, 8.3 + squash + breathe * 0.4, 10.4 - squash - breathe * 0.4, 8.6)
    crack_base = int(cy) - 3

    def crack(x: int) -> int:
        """금 간 자리: 대체로 곧고 세 군데가 톱니처럼 내려간다(눈이 보이는 자리는 평평하게)."""
        return crack_base + (1 if x in (9, 10, 15, 16, 21, 22) else 0)

    bottom = {(x, y) for (x, y) in shell if y > crack(x)}
    lid = {(x, y) for (x, y) in shell if y <= crack(x)}
    # 껍질 틈으로 보이는 아기 얼굴(뚜껑이 들린 만큼 보인다)
    if lift > 0:
        xs = [x for (x, y) in shell if y == crack_base]
        x0, x1 = min(xs), max(xs)
        for x in range(x0, x1 + 1):
            for y in range(crack(x) - lift + 1, crack(x) + 1):
                col = MINT[0] if y == crack(x) - lift + 1 and lift >= 3 else MINT[1]
                if x in (x0, x1):
                    col = OL
                elif x in (x0 + 1, x1 - 1):
                    col = MINT[2]
                tmp.set(x, y, col)
        ey = crack_base - 3
        if lift >= 4:
            if mood == "love" or (mood == "celebrate" and lift >= 5):
                eyes(tmp, 11, 18, ey, "happy")
                if lift >= 5 or mood == "love":
                    for bx in (9, 21):
                        tmp.set(bx, crack_base, BLUSH)
                        tmp.set(bx + 1, crack_base, BLUSH)
            elif mood == "idle" and f == 3:
                eyes(tmp, 11, 18, ey, "blink")
            else:
                eyes(tmp, 11, 18, ey, "open")
        elif lift == 3:
            eyes(tmp, 11, 18, crack_base - 3, "down")
        elif lift == 2:
            for x in (11, 12, 13, 18, 19, 20):
                tmp.set(x, crack_base, EYE)

    paint(tmp, bottom, SHELL, (cx - 1, cy - 2), (8.3, 10.0))
    lid_up = shift(lid, 0, -lift)
    paint(tmp, lid_up, SHELL, (cx - 1, cy - 2 - lift), (8.3, 10.0))
    # 민트 점박이 무늬
    for (sx, sy, r, part, dy) in (
        (11.2, cy + 3.6, 1.6, bottom, 0),
        (20.2, cy + 5.2, 1.4, bottom, 0),
        (17.0, cy + 1.8, 1.0, bottom, 0),
        (19.4, cy - 7.0, 1.4, lid, -lift),
        (12.6, cy - 5.4, 1.1, lid, -lift),
    ):
        inner = shift(part - edge(part), 0, dy)
        flat(tmp, ellipse(sx, sy + dy, r, r * 0.9) & inner, SPOT, outline=None)

    # 기울이기(공부할 때 꼼지락, 좋아할 때 갸웃)
    for y in range(FRAME):
        dx = 0
        if tilt and y < cy:
            dx = tilt if y < cy - 5 else 0
        for x in range(FRAME):
            col = tmp.px[y][x]
            if col is not None:
                c.set(x + dx, y, col)

    if mood == "sleep":
        zzz(c, f, 23, 6)
    elif mood == "love":
        hearts(c, f, [(5, 12), (27, 11)])
    elif mood == "celebrate":
        sparkles(c, f, [(4, 9), (28, 8), (16, 1)])
    elif mood == "studying" and f == 3:
        stamp(c, 25, 6, NOTE_5, FX)
    elif mood == "idle" and f == 1:
        c.set(25, 12, SPARK)
        c.set(6, 15, SPARK_HI)


# ─── 2단계: 아기 콩룡(알껍질 모자) ───────────────────────────────────────


def draw_baby(c: Canvas, mood: str, f: int):
    b = bob_for(mood, f)
    squash = 1 if (mood == "celebrate" and f == 0) else 0
    ground_shadow(c, 16, 30, 8, lift=max(0, -b))

    cy = 21.0 + b + (0.5 if mood == "sleep" else 0)
    wag = (0, -1, 0, 1)[f] if mood in ("love", "celebrate") else 0
    ball(c, 24.0, cy + 5.0, 2.6, 2.1, MINT)
    ball(c, 26.6, cy + 3.0 + wag * 0.5, 1.9, 1.8, MINT)
    ball(c, 27.8, cy + 1.2 + wag, 1.4, 1.4, HORN)
    foot_y = 28.4 + (b if b < 0 else 0)
    for fx in (12.0, 20.0):
        ball(c, fx, foot_y, 2.7, 1.9, MINT)
    rx, ry = 9.0 + squash, 8.1 - squash
    body = ball(c, 16, cy + squash * 0.6, rx, ry, MINT)
    ball(c, 16, cy + 5.0, 4.4, 2.9, BELLY, outline=None, clip=body - edge(body))

    # 알껍질 모자: 지그재그로 깨진 가장자리
    top = cy - 8.6
    hat: Mask = set()
    for (x, y) in egg(16, top + 6.5, 8.6, 6.4, 6.0):
        zig = (0, 1, 2, 1)[(x + 1) % 4]
        if y <= top + 4 + zig:
            hat.add((x, y))
    paint(c, hat, SHELL, (14.0, top + 2.0), (8.6, 5.0))
    for (sx, sy, r) in ((12.0, top + 2.2, 1.4), (19.4, top + 3.6, 1.2), (17.0, top + 0.6, 0.9)):
        flat(c, ellipse(sx, sy, r, r * 0.9) & (hat - edge(hat)), SPOT, outline=None)

    ey = int(round(cy - 2.0))
    lx, rx_ = 10, 19
    arms = [(7.9, cy + 2.4), (mx(7.9), cy + 2.4)]
    if mood == "celebrate" and f in (1, 2):
        arms = [(7.2, cy - 1.6), (mx(7.2), cy - 1.6)]
    elif mood == "love":
        arms = [(8.6, cy + 1.6 - (f % 2)), (mx(8.6), cy + 1.6 - ((f + 1) % 2))]

    if mood == "studying":
        nod = 1 if f in (1, 3) else 0
        eyes(c, lx, rx_, ey + nod, "down")
        mouth(c, ey + 4 + nod, "o" if f == 2 else "small")
        blush(c, 8, 22, ey + 3 + nod)
        book_front(c, 11, int(cy) + 2, 10, 6, f)
        ball(c, 10.6, cy + 4.6, 1.8, 1.9, MINT)
        ball(c, 21.4, cy + 4.6, 1.8, 1.9, MINT)
        if f == 3:
            stamp(c, 25, 7, NOTE_5, FX)
        return

    for (ax, ay) in arms:
        ball(c, ax, ay, 1.9, 2.1, MINT)

    if mood == "sleep":
        eyes(c, lx, rx_, ey + 1, "sleep")
        mouth(c, ey + 4, "small")
        blush(c, 8, 22, ey + 3)
        nose_bubble(c, f, 21.5, ey + 5.0)
        zzz(c, f, 24, 7)
    elif mood == "love":
        eyes(c, lx, rx_, ey, "happy")
        mouth(c, ey + 3, "smile")
        blush(c, 8, 22, ey + 3, wide=True)
        hearts(c, f, [(5, 12), (27, 10)])
    elif mood == "celebrate":
        eyes(c, lx, rx_, ey, "happy" if f in (1, 2) else "sparkle")
        mouth(c, ey + 3, "open")
        blush(c, 8, 22, ey + 3)
        sparkles(c, f, [(4, 9), (28, 7), (16, 2)])
    else:
        eyes(c, lx, rx_, ey, "blink" if f == 3 else "open")
        mouth(c, ey + 3, "smile")
        blush(c, 8, 22, ey + 3)


STAGES = {
    1: draw_egg,
    2: draw_baby,
    3: lambda c, m, f: draw_dragon(c, m, f, 3),
    4: lambda c, m, f: draw_dragon(c, m, f, 4),
    5: lambda c, m, f: draw_dragon(c, m, f, 5),
    6: lambda c, m, f: draw_dragon(c, m, f, 6),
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
