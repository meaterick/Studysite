#!/usr/bin/env python3
"""
콩룡 마을(내 학습 허브의 도트 월드) 스프라이트 생성기.

허브 화면 전체를 채우는 도트 마을의 배경 타일, 집·나무·게시판, 상점에서 사는 꾸미기 소품,
콩알로 사 먹이는 간식, 콩알 동전과 버튼 아이콘을 만든다. 캐릭터 시트를 만드는 generate-sprites.py의
팔레트·도형·PNG 저장 함수를 그대로 가져다 쓴다(같은 외곽선·광원으로 한 세계처럼 보이게).

- 테마별 지형: public/sprites/world/{meadow,sakura,snow}/{far,near,ground,edge,tree,bush,soil-top}.png
  far·near는 가로로 이어 붙여도 끊기지 않는 띠, ground는 가로세로로 반복하는 타일
- 고정 소품: public/sprites/world/{house,house-light,board,sun,moon,cloud-1,cloud-2,soil}.png
- 꾸미기 소품: public/sprites/world/deco/{flowers,mushrooms,fence,bench,lamp,lamp-glow,pond,swing,telescope,balloon}.png
- 간식: public/sprites/treats.png (16×16 × 6개 = 96×16, src/lib/companion/shop.ts의 TREATS 순서)
- 콩알 동전: public/sprites/coin.png (12×12)
- 버튼 아이콘: public/sprites/ui-icons.png (12×12 × 6개 = 72×12, src/lib/companion/world.ts의 UI_ICONS 순서)

크기는 src/lib/companion/world.ts의 WORLD_SPRITES와 같아야 한다(테스트가 PNG 머리글을 읽어 확인한다).
Python 표준 라이브러리만 쓰고, 난수 대신 정수 해시를 써서 언제 실행해도 같은 결과를 만든다.
    python3 scripts/sprites/generate-world.py
"""
from __future__ import annotations

import importlib.util
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("kongryong_sprites", os.path.join(HERE, "generate-sprites.py"))
assert _spec and _spec.loader
S = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(S)

Canvas = S.Canvas
hexc = S.hexc
ellipse = S.ellipse
rect = S.rect
edge = S.edge
paint = S.paint
ball = S.ball
flat = S.flat
stamp = S.stamp
Color = S.Color
Mask = S.Mask

OL = S.OL
WHITE = S.WHITE
WORLD_DIR = os.path.join(S.ROOT, "public", "sprites", "world")
SPRITE_DIR = S.SPRITE_DIR


def h32(*vals: int) -> float:
    """정수 몇 개로 [0, 1) 값을 만든다(FNV-1a + 섞기). 파이썬 판이 바뀌어도 같은 그림이 나온다."""
    x = 2166136261
    for v in vals:
        x ^= v & 0xFFFFFFFF
        x = (x * 16777619) & 0xFFFFFFFF
    x ^= x >> 13
    x = (x * 0x5BD1E995) & 0xFFFFFFFF
    x ^= x >> 15
    return x / 4294967296.0


def alpha(c: Color, a: int) -> Color:
    return (c[0], c[1], c[2], a)


# ─── 공용 팔레트(밝음 → 어두움) ──────────────────────────────────

WOOD = [hexc("#f6cf98"), hexc("#dba26a"), hexc("#b97b4b"), hexc("#8c5a38")]
WOOD_EDGE = hexc("#5e3a2c")
WALL = [hexc("#fffdf6"), hexc("#fff3de"), hexc("#f5dcc0"), hexc("#e2c1a2")]
ROOF = [hexc("#ffc9c4"), hexc("#ff9a96"), hexc("#ef6f7a"), hexc("#c9506a")]
STONE = [hexc("#f4f5fa"), hexc("#d6d9e6"), hexc("#b0b5ca"), hexc("#8a8fa8")]
GLASS = [hexc("#eaf8ff"), hexc("#bfe6ff"), hexc("#8ccaf2"), hexc("#6aa9e2")]
LIT = [hexc("#fffbe0"), hexc("#ffe68a"), hexc("#ffc94d"), hexc("#f2a53a")]
WATER = [hexc("#e2f8ff"), hexc("#a9e3fa"), hexc("#73c4ef"), hexc("#4f9fdc")]
PAPER = [hexc("#ffffff"), hexc("#fffaf0"), hexc("#efe6d6"), hexc("#d8ccbb")]
PINK = [hexc("#ffe3ee"), hexc("#ffb8cf"), hexc("#f78fb3"), hexc("#d86b98")]
LILAC = [hexc("#f3ecff"), hexc("#d9c8ff"), hexc("#b9a0f4"), hexc("#957ed8")]
SUNNY = [hexc("#fffbe0"), hexc("#ffe98a"), hexc("#ffd24a"), hexc("#efae2c")]
LEAF = [hexc("#c4f59e"), hexc("#8fdf74"), hexc("#62c15f"), hexc("#43a052")]
MINT = S.MINT
GOLD = S.GOLD
BERRY = S.BERRY
CREAM = S.CREAM
METAL = [hexc("#eef0f8"), hexc("#c4c9dc"), hexc("#9097b3"), hexc("#666c8c")]
BRASS = [hexc("#fff0c2"), hexc("#f6cf6a"), hexc("#d9a23f"), hexc("#a8742c")]
PLUM = [hexc("#8c7fb0"), hexc("#6b5f92"), hexc("#524877"), hexc("#3d355e")]

THEMES: dict[str, dict[str, list[Color]]] = {
    # 들판: 기본 테마
    "meadow": {
        "far": [hexc("#d6f2dc"), hexc("#bfe7c8"), hexc("#a9dbb6"), hexc("#97cfa6")],
        "near": [hexc("#b4ec97"), hexc("#93dc7f"), hexc("#74c76f"), hexc("#58ad60")],
        "ground": [hexc("#c2f09a"), hexc("#a3e283"), hexc("#88d071"), hexc("#6eb963")],
        "leaf": [hexc("#c4f59e"), hexc("#8fdf74"), hexc("#62c15f"), hexc("#43a052")],
        "dots": [hexc("#ffffff"), hexc("#fff19a"), hexc("#ffc2d6")],
    },
    # 벚꽃 동산
    "sakura": {
        "far": [hexc("#fbe8f1"), hexc("#f4d6e6"), hexc("#ebc4da"), hexc("#ddb2cc")],
        "near": [hexc("#ffd9e8"), hexc("#ffbdd5"), hexc("#f59ec0"), hexc("#dd82aa")],
        "ground": [hexc("#d8f2a6"), hexc("#bde58e"), hexc("#a2d47c"), hexc("#88bf6d")],
        "leaf": [hexc("#ffeaf2"), hexc("#ffc4da"), hexc("#f79abf"), hexc("#d977a1")],
        "dots": [hexc("#ffffff"), hexc("#ffc8dc"), hexc("#ff9fc2")],
    },
    # 눈 마을
    "snow": {
        "far": [hexc("#f4f8ff"), hexc("#e2ebfa"), hexc("#ccdaf2"), hexc("#b6c8ea")],
        "near": [hexc("#ffffff"), hexc("#eaf2fd"), hexc("#d3e2f6"), hexc("#b9cdea")],
        "ground": [hexc("#ffffff"), hexc("#f1f6fe"), hexc("#dfe9f8"), hexc("#c7d7ef")],
        "leaf": [hexc("#a6e8c6"), hexc("#6fcca5"), hexc("#4aa98c"), hexc("#357f72")],
        "dots": [hexc("#ffffff"), hexc("#cfe3ff"), hexc("#a9c8f2")],
    },
}


# ─── 지형 띠와 타일 ────────────────────────────────────────────────


def draw_far(theme: str) -> Canvas:
    """먼 언덕: 가로 192px마다 같은 모양이 되풀이되어 이어 붙여도 끊기지 않는다."""
    w, h = 192, 40
    c = Canvas(w, h)
    pal = THEMES[theme]["far"]
    for x in range(w):
        t = (x + 0.5) / w * 2 * math.pi
        if theme == "snow":
            # 눈 덮인 먼 산: 조금 더 뾰족하게
            y = 17 + 8 * math.sin(t * 2 + 0.4) + 5 * abs(math.sin(t * 3 + 1.0)) * -1 + 2.2 * math.sin(t * 7 + 0.5)
        else:
            y = 19 + 7 * math.sin(t + 0.6) + 4 * math.sin(t * 3 + 1.3) + 1.6 * math.sin(t * 6 + 0.2)
        top = int(round(y))
        for yy in range(max(0, top), h):
            d = yy - top
            col = pal[0] if d < 2 else pal[1] if d < 8 else pal[2] if d < 16 else pal[3]
            c.set(x, yy, col)
    return c


def draw_near(theme: str) -> Canvas:
    """가까운 언덕과 덤불 줄: 둥근 덤불을 겹쳐 놓고 위쪽 가장자리를 밝게 칠한다."""
    w, h = 128, 32
    c = Canvas(w, h)
    pal = THEMES[theme]["near"]
    bumps = [(6, 17, 9), (21, 13, 10), (37, 18, 8), (52, 11, 11), (69, 17, 9), (85, 13, 10), (101, 18, 9), (116, 14, 10)]
    mask: Mask = set()
    for (cx, cy, r) in bumps:
        for dx in (-w, 0, w):
            for (x, y) in ellipse(cx + dx + 0.5, cy + 0.5, r, r * 0.82):
                if 0 <= x < w and 0 <= y < h:
                    mask.add((x, y))
    tops = {}
    for x in range(w):
        col_ys = [y for (mx_, y) in mask if mx_ == x]
        top = min(col_ys) if col_ys else h - 6
        tops[x] = top
        for y in range(top, h):
            mask.add((x, y))
    # 덤불 하나하나의 밝은 윗면과 어두운 아랫면
    for (x, y) in mask:
        d = y - tops[x]
        col = pal[0] if d < 1 else pal[1] if d < 5 else pal[2] if d < 13 else pal[3]
        c.set(x, y, col)
    # 덤불 사이 골(어두운 선)
    for (cx, cy, r) in bumps:
        for dx in (-w, 0, w):
            bx = cx + dx - r + 1
            if 0 <= bx < w:
                for y in range(tops[bx] + 2, min(h, tops[bx] + 7)):
                    c.set(bx, y, pal[2])
    # 반짝이는 잎·꽃 점
    dots = THEMES[theme]["dots"]
    for x in range(w):
        for y in range(tops[x] + 2, h - 3):
            r = h32(x, y, 11)
            if r < 0.018:
                c.set(x, y, dots[int(h32(x, y, 12) * len(dots))])
            elif r < 0.05:
                c.set(x, y, pal[3] if y > tops[x] + 9 else pal[2])
    # 맨 아래 두 줄은 땅에 드리운 그늘
    for x in range(w):
        c.set(x, h - 1, pal[3])
        if h32(x, 3) < 0.6:
            c.set(x, h - 2, pal[3])
    return c


def draw_ground(theme: str) -> Canvas:
    """땅 타일(32×32): 가로세로 어느 쪽으로 이어 붙여도 이음매가 보이지 않는다."""
    n = 32
    c = Canvas(n, n)
    pal = THEMES[theme]["ground"]
    for y in range(n):
        for x in range(n):
            c.set(x, y, pal[1])
    # 풀 포기(작은 V자)와 밝은 점: 좌표를 n으로 감싸 타일 경계에서도 이어진다
    for y in range(n):
        for x in range(n):
            r = h32(x, y, 21)
            if r < 0.034:
                for (dx, dy) in ((0, 0), (-1, -1), (1, -1)):
                    c.set((x + dx) % n, (y + dy) % n, pal[2])
            elif r < 0.044:
                c.set(x, y, pal[0])
            elif r < 0.052:
                c.set(x, y, pal[3])
    dots = THEMES[theme]["dots"]
    if theme == "meadow":
        # 작은 들꽃
        for (x, y, col) in ((6, 9, dots[0]), (24, 23, dots[2])):
            for (dx, dy) in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                c.set((x + dx) % n, (y + dy) % n, col)
            c.set(x, y, SUNNY[2])
    elif theme == "sakura":
        # 떨어진 꽃잎
        for (x, y) in ((5, 7), (19, 3), (26, 18), (11, 24), (29, 28), (16, 14)):
            c.set(x, y, dots[1])
            c.set((x + 1) % n, y, dots[2])
            c.set(x, (y + 1) % n, dots[1])
    else:
        # 반짝이는 눈 결정
        for (x, y) in ((7, 6), (23, 12), (14, 22), (28, 27)):
            c.set(x, y, hexc("#ffffff"))
            c.set((x + 1) % n, y, dots[1])
            c.set(x, (y + 1) % n, dots[1])
    return c


def draw_edge(theme: str) -> Canvas:
    """땅 위쪽 가장자리의 풀잎(눈 테마는 눈 둔덕) 술 장식: 32×6, 가로로 이어 붙인다."""
    w, h = 32, 6
    c = Canvas(w, h)
    pal = THEMES[theme]["ground"]
    for x in range(w):
        if theme == "snow":
            blade = 1 + int(2.0 + 1.6 * math.sin((x + 0.5) / w * 4 * math.pi) + h32(x, 31) * 0.9)
        else:
            blade = 1 + int(h32(x, 30) * 4.2)
        top = h - 1 - blade
        for y in range(max(0, top), h):
            c.set(x, y, pal[1])
        if top >= 0:
            c.set(x, top, pal[0])
        if theme != "snow" and blade >= 3 and top + 1 < h:
            c.set(x, top + 1, pal[0] if h32(x, 33) < 0.5 else pal[1])
    return c


def draw_tree(theme: str) -> Canvas:
    """동글동글한 나무(눈 테마는 눈 쌓인 전나무)."""
    w, h = 44, 60
    c = Canvas(w, h)
    leaf = THEMES[theme]["leaf"]
    # 줄기와 뿌리
    trunk: Mask = rect(19, 36, 7, 22) | rect(17, 55, 11, 3) | {(16, 57), (28, 57)}
    flat(c, trunk, WOOD[2])
    for (x, y) in trunk - edge(trunk):
        if x <= 20:
            c.set(x, y, WOOD[1])
        elif x >= 24:
            c.set(x, y, WOOD[3])
    c.set(22, 44, WOOD[3])
    c.set(22, 45, WOOD[3])
    if theme == "snow":
        tiers = [(22, 40, 18, 9), (22, 30, 15, 8), (22, 21, 12, 7), (22, 13, 8, 6)]
        canopy: Mask = set()
        for (cx, cy, rw, rh) in tiers:
            tier: Mask = set()
            for y in range(cy - rh, cy + 1):
                half = rw * (y - (cy - rh)) / rh
                for x in range(int(cx - half), int(cx + half) + 1):
                    tier.add((x, y))
            canopy |= tier
        paint(c, canopy, leaf, (22, 26), (16, 20))
        # 가지 끝의 눈
        for (cx, cy, rw, rh) in tiers:
            for x in range(int(cx - rw) + 1, int(cx + rw)):
                y0 = cy - rh + int(rh * abs(x - cx) / rw)
                if (x, y0) in canopy and (x, y0) not in edge(canopy):
                    c.set(x, y0, WHITE)
                    if abs(x - cx) < rw * 0.6:
                        c.set(x, y0 + 1, hexc("#e8f1fd"))
            for x in range(int(cx - rw) + 2, int(cx + rw) - 1):
                if (x, cy) in canopy and h32(x, cy, 40) < 0.5:
                    c.set(x, cy - 1, hexc("#eef5ff"))
        star = ["..y..", ".yWy.", "yWWWy", ".yWy.", "..y.."]
        stamp(c, 20, 3, star, {"y": SUNNY[2], "W": SUNNY[0]})
        return c
    blobs = [(22, 24, 17, 14), (11, 30, 9, 8), (33, 30, 9, 8), (22, 12, 11, 9), (14, 19, 8, 7), (30, 19, 8, 7)]
    canopy = set()
    for (cx, cy, rx, ry) in blobs:
        canopy |= ellipse(cx, cy, rx, ry)
    paint(c, canopy, leaf, (20, 18), (18, 18), cuts=(0.72, 0.28, -0.12))
    # 잎 뭉치의 둥근 그림자 줄(아래쪽 반원)
    for (cx, cy, rx, ry) in blobs[1:]:
        for x in range(int(cx - rx * 0.7), int(cx + rx * 0.7) + 1):
            y = int(cy + ry * 0.62)
            if (x, y) in canopy and (x, y) not in edge(canopy):
                c.set(x, y, leaf[3] if theme == "meadow" else leaf[2])
    if theme == "meadow":
        # 빨간 열매(외곽선 없이 2×2 + 반짝임)
        for (x, y) in ((12, 27), (29, 24), (19, 34), (33, 31), (24, 15)):
            for (dx, dy) in ((0, 0), (1, 0), (0, 1), (1, 1)):
                c.set(x + dx, y + dy, S.BERRY[1] if dy == 0 else S.BERRY[2])
            c.set(x, y, hexc("#ffd0d4"))
    else:
        for (x, y) in ((10, 26), (27, 14), (32, 29), (18, 33), (21, 20), (15, 14)):
            stamp(c, x - 1, y - 1, [".w.", "wpw", ".w."], {"w": WHITE, "p": hexc("#ff9fc2")})
    return c


def draw_bush(theme: str) -> Canvas:
    w, h = 24, 14
    c = Canvas(w, h)
    leaf = THEMES[theme]["leaf"] if theme != "snow" else THEMES["snow"]["near"]
    m = ellipse(8, 8.5, 7.5, 5.8) | ellipse(15.5, 8, 7.8, 6.2) | ellipse(12, 5.5, 6, 4.6)
    m = {(x, y) for (x, y) in m if y <= 13}
    paint(c, m, leaf, (11, 6), (11, 7), cuts=(0.7, 0.25, -0.1))
    if theme == "meadow":
        for (x, y) in ((6, 7), (16, 5), (18, 10)):
            c.set(x, y, hexc("#ffffff"))
            c.set(x + 1, y, SUNNY[1])
    elif theme == "sakura":
        for (x, y) in ((7, 6), (14, 4), (17, 9), (10, 10)):
            c.set(x, y, hexc("#ffffff"))
    return c


DIRT = [hexc("#b98a62"), hexc("#9c6f4d"), hexc("#82593e"), hexc("#694633")]


def draw_soil() -> Canvas:
    """퀘스트 게시판 뒤의 흙 단면(32×32): 자갈과 잔뿌리가 박힌 흙. 가로세로로 이어 붙인다."""
    n = 32
    c = Canvas(n, n)
    for y in range(n):
        for x in range(n):
            r = h32(x, y, 60)
            c.set(x, y, DIRT[2] if r < 0.12 else DIRT[1])
    # 지층 물결(가로로 이어지게 sin 주기를 32에 맞춘다)
    for x in range(n):
        y0 = int(round(9 + 2 * math.sin((x + 0.5) / n * 2 * math.pi)))
        y1 = int(round(24 + 1.5 * math.sin((x + 0.5) / n * 4 * math.pi + 1.0)))
        c.set(x, y0, DIRT[2])
        c.set(x, y1, DIRT[3])
    # 자갈
    for (x, y, rx, ry) in ((6, 4, 2.2, 1.6), (21, 15, 2.6, 1.8), (12, 29, 1.8, 1.3), (28, 27, 1.6, 1.2)):
        m = ellipse(x, y, rx, ry)
        for (px_, py_) in m:
            c.set(px_ % n, py_ % n, STONE[2])
        for (px_, py_) in edge(m):
            if py_ >= y:
                c.set(px_ % n, py_ % n, STONE[3])
        c.set(int(x - 1) % n, int(y - 1) % n, STONE[0])
    # 잔뿌리
    for (x, y) in ((15, 2), (16, 3), (16, 4), (17, 5), (3, 17), (4, 18), (4, 19), (25, 7), (26, 8)):
        c.set(x, y, hexc("#d9b98a"))
    return c


def draw_soil_top(theme: str) -> Canvas:
    """마을 땅이 흙 단면으로 넘어가는 띠(32×12): 위는 땅 색, 아래로 물결치며 흙이 드러난다."""
    w, h = 32, 12
    c = Canvas(w, h)
    pal = THEMES[theme]["ground"]
    for x in range(w):
        cut = int(round(6 + 1.6 * math.sin((x + 0.5) / w * 2 * math.pi) + 0.9 * math.sin((x + 0.5) / w * 6 * math.pi)))
        for y in range(h):
            if y < cut:
                c.set(x, y, pal[1])
            elif y == cut:
                c.set(x, y, pal[3])
            elif y == cut + 1:
                c.set(x, y, DIRT[3])
            else:
                c.set(x, y, DIRT[1] if h32(x, y, 61) > 0.12 else DIRT[2])
        if cut > 1 and h32(x, 62) < 0.3:
            c.set(x, cut - 1, pal[2])
    return c


# ─── 하늘 ────────────────────────────────────────────────────────


def draw_sun() -> Canvas:
    c = Canvas(24, 24)
    # 바깥 햇무리(반투명 계단)
    for (x, y) in ellipse(12, 12, 11.6, 11.6):
        c.set(x, y, alpha(SUNNY[0], 110))
    for (x, y) in ellipse(12, 12, 9.4, 9.4):
        c.set(x, y, alpha(SUNNY[1], 200))
    m = ellipse(12, 12, 7.2, 7.2)
    paint(c, m, [SUNNY[0], SUNNY[1], SUNNY[2], SUNNY[3]], (12, 12), (7.2, 7.2), outline=hexc("#f0a43a"))
    # 웃는 얼굴(작게)
    for (x, y) in ((9, 11), (14, 11)):
        c.set(x, y, hexc("#c77a2a"))
    for (x, y) in ((10, 14), (11, 15), (12, 15), (13, 14)):
        c.set(x, y, hexc("#c77a2a"))
    c.set(8, 13, hexc("#ffad8a"))
    c.set(15, 13, hexc("#ffad8a"))
    return c


def draw_moon() -> Canvas:
    c = Canvas(20, 20)
    for (x, y) in ellipse(10, 10, 9.6, 9.6):
        c.set(x, y, alpha(hexc("#fff6c8"), 70))
    m = ellipse(10, 10, 7, 7) - ellipse(13.4, 7.6, 6.2, 6.2)
    paint(c, m, [hexc("#fffdf0"), hexc("#fff3b8"), hexc("#f7df8a"), hexc("#e3c26a")], (8, 9), (7, 7), outline=hexc("#c9a653"))
    c.set(6, 12, hexc("#ecd27c"))
    c.set(5, 9, hexc("#ecd27c"))
    return c


def draw_cloud(big: bool) -> Canvas:
    w, h = (44, 18) if big else (30, 13)
    c = Canvas(w, h)
    if big:
        blobs = [(10, 11, 8, 6), (20, 8, 9, 7.5), (31, 10, 8.5, 6.5), (37, 13, 6, 4.5), (5, 14, 4.5, 3.5)]
    else:
        blobs = [(8, 8, 6.5, 4.8), (16, 6, 7, 5.5), (23, 8.5, 6, 4.2)]
    m: Mask = set()
    for (cx, cy, rx, ry) in blobs:
        m |= ellipse(cx, cy, rx, ry)
    m = {(x, y) for (x, y) in m if 0 <= y < h - 1}
    base = max(y for (_, y) in m)
    edges = edge(m)
    for (x, y) in m:
        if (x, y) in edges:
            col = hexc("#d9e6fb") if y > base - 3 else hexc("#eef4ff")
        elif y > base - 3:
            col = hexc("#e4eefc")
        elif y > base - 5:
            col = hexc("#f5f9ff")
        else:
            col = WHITE
        c.set(x, y, col)
    return c


# ─── 집과 게시판 ──────────────────────────────────────────────────


def draw_house() -> Canvas:
    """콩룡의 집: 크림색 벽, 산딸기색 지붕, 동그란 창, 아치 문."""
    w, h = 60, 58
    c = Canvas(w, h)
    # 굴뚝(지붕보다 먼저)
    chim = rect(40, 8, 7, 14)
    flat(c, chim, hexc("#e9a0a0"))
    for (x, y) in chim - edge(chim):
        c.set(x, y, hexc("#f4b8b2") if x < 43 else hexc("#d98a8e"))
    flat(c, rect(39, 6, 9, 3), hexc("#c97c86"))
    # 벽
    body = rect(9, 30, 42, 24)
    flat(c, body, WALL[1])
    inner = body - edge(body)
    for (x, y) in inner:
        if x <= 12:
            c.set(x, y, WALL[0])
        elif x >= 46:
            c.set(x, y, WALL[2])
        if y == 31:
            c.set(x, y, WALL[3])  # 처마 그림자
    # 아래 돌 기초
    base = rect(8, 52, 44, 4)
    flat(c, base, STONE[2])
    for x in range(9, 51):
        c.set(x, 53, STONE[1] if (x // 4) % 2 == 0 else STONE[0])
        c.set(x, 54, STONE[2] if (x // 4) % 2 == 0 else STONE[1])
        if x % 4 == 0:
            c.set(x, 53, STONE[3])
            c.set(x + 2, 54, STONE[3])
    # 지붕(박공 + 둥근 처마 장식)
    roof: Mask = set()
    for y in range(6, 33):
        half = 3 + (y - 6) * 1.03
        for x in range(int(round(30 - half)), int(round(30 + half))):
            roof.add((x, y))
    paint(c, roof, ROOF, (22, 14), (26, 22), cuts=(0.85, 0.42, 0.02))
    # 기와 줄무늬
    for y in range(12, 32, 5):
        for x in range(0, w):
            if (x, y) in roof and (x, y) not in edge(roof):
                c.set(x, y, ROOF[3] if (x + y) % 2 else ROOF[2])
    # 처마 끝 물결
    for x in range(4, 56):
        if (x, 32) in roof and x % 4 in (0, 1):
            c.set(x, 33, OL)
            if x % 4 == 0:
                c.set(x, 32, ROOF[2])
    # 지붕 꼭대기 하트 장식
    stamp(c, 27, 2, ["HH.HH"[:5], "HHHHH", ".HHH.", "..H.."], {"H": hexc("#ff6f9a")})
    c.set(28, 2, hexc("#ffc2d4"))
    # 동그란 창 두 개
    for wx in (17, 43):
        frame = ellipse(wx, 39.5, 5.2, 5.2)
        flat(c, frame, WOOD[1])
        glass = ellipse(wx, 39.5, 3.6, 3.6)
        for (x, y) in glass:
            c.set(x, y, GLASS[1] if (x - wx) + (y - 39) < 0 else GLASS[2])
        for d in range(-3, 4):
            c.set(wx + d - 1 if d < 0 else wx + d - 1, 39, WOOD[3]) if False else None
        for y in range(36, 43):
            c.set(wx - 1, y, WOOD[2])
        for x in range(wx - 4, wx + 3):
            c.set(x, 39, WOOD[2])
        c.set(wx - 3, 37, WHITE)
        # 꽃 화분
        box = rect(wx - 5, 45, 9, 3)
        flat(c, box, WOOD[2])
        for (x, y, col) in ((wx - 4, 44, S.BERRY[1]), (wx - 1, 43, SUNNY[2]), (wx + 2, 44, PINK[2])):
            c.set(x, y, col)
            c.set(x, y + 1, LEAF[2])
    # 아치 문
    door = rect(25, 40, 10, 14) | ellipse(30, 40.5, 5, 4.5)
    door = {(x, y) for (x, y) in door if y <= 53}
    flat(c, door, WOOD[1])
    for (x, y) in door - edge(door):
        if x in (28, 31):
            c.set(x, y, WOOD[2])
        if x <= 27:
            c.set(x, y, WOOD[0] if y < 44 else WOOD[1])
    c.set(32, 47, GOLD[1])
    c.set(32, 48, GOLD[3])
    # 문 위 작은 간판(콩 모양 점 세 개)
    plate = rect(25, 33, 10, 4)
    flat(c, plate, WOOD[0])
    for x in (27, 29, 31):
        c.set(x, 35, MINT[2])
    # 계단 돌
    flat(c, rect(23, 54, 14, 3), STONE[1])
    return c


def draw_house_light() -> Canvas:
    """밤에만 켜는 창문·문틈 불빛(어둠 덧칠 위에 얹는다)."""
    c = Canvas(60, 58)
    for wx in (17, 43):
        for (x, y) in ellipse(wx, 39.5, 3.6, 3.6):
            c.set(x, y, LIT[1] if (x - wx) + (y - 39) < 0 else LIT[2])
        for y in range(36, 43):
            c.set(wx - 1, y, WOOD[2])
        for x in range(wx - 4, wx + 3):
            c.set(x, 39, WOOD[2])
        c.set(wx - 3, 37, LIT[0])
    # 문틈
    for y in range(42, 53):
        c.set(30, y, alpha(LIT[1], 200))
    return c


def draw_board() -> Canvas:
    """퀘스트 게시판: 작은 지붕을 얹은 나무 알림판에 쪽지가 붙어 있다."""
    w, h = 40, 40
    c = Canvas(w, h)
    for px_ in (7, 30):
        post = rect(px_, 14, 4, 25)
        flat(c, post, WOOD[2])
        for y in range(15, 38):
            c.set(px_ + 1, y, WOOD[1])
    board = rect(3, 12, 34, 20)
    flat(c, board, WOOD[1])
    for (x, y) in board - edge(board):
        if y % 5 == 1:
            c.set(x, y, WOOD[2])
        elif x <= 5:
            c.set(x, y, WOOD[0])
    # 지붕
    roof: Mask = set()
    for y in range(4, 12):
        half = 8 + (y - 4) * 1.6
        for x in range(int(20 - half), int(20 + half)):
            roof.add((x, y))
    paint(c, roof, MINT, (14, 6), (16, 6))
    # 쪽지 세 장
    notes = [(6, 15, 9, 10, PAPER[1]), (17, 14, 8, 9, SUNNY[0]), (27, 16, 8, 10, PINK[0])]
    for (x0, y0, nw, nh, col) in notes:
        m = rect(x0, y0, nw, nh)
        flat(c, m, col, outline=hexc("#b7a58f"))
        for yy in range(y0 + 3, y0 + nh - 1, 2):
            for xx in range(x0 + 2, x0 + nw - 2):
                c.set(xx, yy, hexc("#c9bba8") if (xx + yy) % 5 else hexc("#e2d6c4"))
        c.set(x0 + nw // 2, y0, S.BERRY[2])
    # 별 스티커
    stamp(c, 19, 20, [".y.", "yyy", ".y."], {"y": SUNNY[2]})
    return c


# ─── 꾸미기 소품 ──────────────────────────────────────────────────


def draw_flowers() -> Canvas:
    w, h = 28, 14
    c = Canvas(w, h)
    soil = ellipse(14, 12.5, 13, 2.2)
    flat(c, soil, hexc("#7fcf6c"), outline=hexc("#5aa65a"))
    heads = [(4, 7, PINK), (9, 4, SUNNY), (14, 6, LILAC), (19, 3, PINK), (24, 7, SUNNY)]
    for (x, y, pal) in heads:
        for yy in range(y + 2, 12):
            c.set(x, yy, LEAF[3])
        c.set(x + 1, y + 5, LEAF[1])
        c.set(x + 2, y + 4, LEAF[2])
        tulip = [".o.o.", "oaoao", "oaaao", ".obo."]
        stamp(c, x - 2, y - 1, tulip, {"o": OL, "a": pal[1], "b": pal[3]})
        c.set(x - 1, y, pal[0])
    return c


def draw_mushrooms() -> Canvas:
    w, h = 22, 18
    c = Canvas(w, h)
    # 큰 버섯
    stem = rect(5, 9, 6, 8)
    flat(c, stem, CREAM[0] if False else hexc("#fff4e4"))
    for y in range(10, 16):
        c.set(9, y, hexc("#efd9bf"))
    cap = ellipse(8, 8, 7.6, 6.2)
    cap = {(x, y) for (x, y) in cap if y <= 9}
    paint(c, cap, [hexc("#ffb1a8"), hexc("#ff7f86"), hexc("#ec5f72"), hexc("#c4455e")], (6, 4), (7.6, 6))
    for (x, y) in ((5, 5), (9, 3), (11, 7), (4, 8), (8, 7)):
        if (x, y) in cap and (x, y) not in edge(cap):
            c.set(x, y, WHITE)
            if (x + 1, y) in cap and (x + 1, y) not in edge(cap):
                c.set(x + 1, y, WHITE)
    # 작은 버섯
    stem2 = rect(16, 12, 3, 5)
    flat(c, stem2, hexc("#fff4e4"))
    cap2 = ellipse(17.5, 11.5, 4.2, 3.6)
    cap2 = {(x, y) for (x, y) in cap2 if y <= 12}
    paint(c, cap2, [hexc("#fff0c2"), hexc("#ffd75e"), hexc("#f4b63c"), hexc("#d18f2b")], (16.5, 10), (4.2, 3.6))
    c.set(16, 10, WHITE)
    # 풀
    for (x, y) in ((2, 16), (3, 15), (13, 16), (20, 16), (21, 15)):
        c.set(x, y, LEAF[2])
    return c


def draw_fence() -> Canvas:
    w, h = 44, 18
    c = Canvas(w, h)
    for y0 in (6, 12):
        rail = rect(0, y0, 44, 3)
        flat(c, rail, WOOD[2])
        for x in range(1, 43):
            c.set(x, y0 + 1, WOOD[1])
    for x0 in range(1, 44, 9):
        picket = rect(x0, 3, 6, 15) | ellipse(x0 + 3, 3.5, 3, 2.6)
        picket = {(x, y) for (x, y) in picket if y <= 17}
        flat(c, picket, WALL[1])
        for (x, y) in picket - edge(picket):
            if x == x0 + 4:
                c.set(x, y, WALL[2])
            elif x == x0 + 1:
                c.set(x, y, WALL[0])
    return c


def draw_bench() -> Canvas:
    w, h = 34, 20
    c = Canvas(w, h)
    for x0 in (4, 26):
        leg = rect(x0, 11, 4, 9)
        flat(c, leg, WOOD[3])
    for y0 in (1, 5):
        back = rect(2, y0, 30, 3)
        flat(c, back, WOOD[1])
        for x in range(3, 31):
            c.set(x, y0 + 1, WOOD[0] if x < 8 else WOOD[1])
    for x0 in (6, 26):
        flat(c, rect(x0, 1, 2, 11), WOOD[2], outline=WOOD_EDGE)
    seat = rect(0, 10, 34, 4)
    flat(c, seat, WOOD[1])
    for x in range(1, 33):
        c.set(x, 11, WOOD[0])
        c.set(x, 12, WOOD[2])
    # 방석 하트
    stamp(c, 15, 7, ["H.H", "HHH", ".H."], {"H": hexc("#ff8fb0")})
    return c


def draw_lamp() -> Canvas:
    w, h = 14, 44
    c = Canvas(w, h)
    pole = rect(6, 12, 3, 30)
    flat(c, pole, PLUM[1])
    for y in range(13, 41):
        c.set(7, y, PLUM[0])
    base = rect(3, 40, 9, 4)
    flat(c, base, PLUM[2])
    # 등
    head = rect(3, 4, 9, 9)
    flat(c, head, LIT[1])
    for (x, y) in head - edge(head):
        c.set(x, y, LIT[0] if x < 6 else LIT[1] if x < 9 else LIT[2])
    cap: Mask = set()
    for y in range(0, 5):
        half = 1 + y * 1.3
        for x in range(int(7.5 - half), int(7.5 + half)):
            cap.add((x, y))
    flat(c, cap, PLUM[1])
    flat(c, rect(2, 12, 11, 2), PLUM[2])
    return c


def draw_lamp_glow() -> Canvas:
    c = Canvas(32, 32)
    for (r, a) in ((15.5, 40), (12, 70), (8.5, 110), (5.5, 150)):
        for (x, y) in ellipse(16, 16, r, r):
            c.set(x, y, alpha(LIT[1], a))
    return c


def draw_pond() -> Canvas:
    w, h = 48, 16
    c = Canvas(w, h)
    rim = ellipse(24, 8.5, 23.5, 7.4)
    flat(c, rim, STONE[1], outline=STONE[3])
    for (x, y) in rim - edge(rim):
        if h32(x, y, 50) < 0.25:
            c.set(x, y, STONE[0] if y < 8 else STONE[2])
    water = ellipse(24, 8.8, 20.5, 5.4)
    for (x, y) in water:
        d = y - 8.8
        col = WATER[2] if d < -2.5 else WATER[1] if d < 1.5 else WATER[2]
        c.set(x, y, col)
    for (x, y) in edge(water):
        if y < 9:
            c.set(x, y, WATER[3])
    # 물결 반짝임
    for (x, y) in ((14, 8), (15, 8), (31, 10), (32, 10), (22, 11)):
        c.set(x, y, WATER[0])
    # 연잎과 꽃
    pad = ellipse(33, 7.5, 4.6, 2.4) - {(34, 6), (35, 6), (34, 7)}
    flat(c, pad, LEAF[1], outline=LEAF[3])
    stamp(c, 31, 5, [".p.", "pwp"], {"p": PINK[2], "w": PINK[0]})
    pad2 = ellipse(13, 10.5, 3.4, 1.7)
    flat(c, pad2, LEAF[1], outline=LEAF[3])
    return c


def draw_swing() -> Canvas:
    w, h = 36, 38
    c = Canvas(w, h)
    # A자 기둥
    for x0, dirn in ((3, 1), (31, -1)):
        for y in range(4, 37):
            x = x0 + dirn * (y - 4) // 9
            for k in range(3):
                c.set(x + k * dirn * 0 + k - (1 if dirn < 0 else 0), 37 - (y - 4), WOOD[2])
    beam = rect(1, 2, 34, 4)
    flat(c, beam, WOOD[1])
    for x in range(2, 34):
        c.set(x, 3, WOOD[0])
    # 다리
    for (x0, x1) in ((2, 6), (30, 34)):
        leg: Mask = set()
        for y in range(6, 37):
            t = (y - 6) / 30
            lx = int(round(x0 + (-2 if x0 < 10 else 2) * t))
            for k in range(3):
                leg.add((lx + k, y))
        flat(c, leg, WOOD[2], outline=WOOD_EDGE)
    # 밧줄과 의자
    for x in (12, 23):
        for y in range(6, 27):
            c.set(x, y, hexc("#e8d2b0") if y % 2 else hexc("#c9ad86"))
    seat = rect(9, 26, 18, 3)
    flat(c, seat, ROOF[1])
    for x in range(10, 26):
        c.set(x, 27, ROOF[0])
    return c


def draw_telescope() -> Canvas:
    w, h = 26, 30
    c = Canvas(w, h)
    # 삼각대
    for (sx, ex) in ((12, 4), (13, 13), (14, 22)):
        for y in range(16, 30):
            t = (y - 16) / 13
            x = int(round(sx + (ex - sx) * t))
            c.set(x, y, PLUM[1])
            c.set(x + 1, y, PLUM[2])
    # 경통(기울어진 원통)
    tube: Mask = set()
    for i in range(0, 20):
        cx = 5 + i * 0.8
        cy = 16 - i * 0.55
        r = 2.2 + i * 0.07
        tube |= ellipse(cx, cy, r, r)
    paint(c, tube, BRASS, (8, 9), (10, 6))
    for (x, y) in ellipse(20.5, 5.2, 3.4, 3.4):
        if (x, y) in tube:
            c.set(x, y, BRASS[2])
    lens = ellipse(21.6, 4.6, 1.9, 1.9)
    for (x, y) in lens:
        c.set(x, y, GLASS[1])
    c.set(21, 4, WHITE)
    flat(c, rect(11, 13, 4, 4), PLUM[2])
    return c


def draw_balloon() -> Canvas:
    w, h = 28, 40
    c = Canvas(w, h)
    env = ellipse(14, 13, 12.5, 12.6) | {(x, y) for (x, y) in ellipse(14, 19, 8, 7.5) if y > 20}
    stripes = [MINT, PINK, SUNNY, PINK, MINT]
    edges = edge(env)
    for (x, y) in env:
        if (x, y) in edges:
            c.set(x, y, OL)
            continue
        band = min(4, max(0, int((x - 1.5) / 5.1)))
        pal = stripes[band]
        nx = (x + 0.5 - 14) / 12.5
        ny = (y + 0.5 - 13) / 12.6
        lit = -0.5 * nx - 0.6 * ny + 0.6 * math.sqrt(max(0.0, 1 - min(1.0, nx * nx + ny * ny)))
        col = pal[0] if lit > 0.75 else pal[1] if lit > 0.25 else pal[2]
        c.set(x, y, col)
    c.set(8, 6, WHITE)
    c.set(9, 5, WHITE)
    # 밧줄
    for (x0, x1) in ((9, 11), (19, 17)):
        for y in range(25, 32):
            t = (y - 25) / 6
            c.set(int(round(x0 + (x1 - x0) * t)), y, WOOD[3])
    basket = rect(10, 31, 9, 7)
    flat(c, basket, WOOD[1])
    for (x, y) in basket - edge(basket):
        if (x + y) % 2 == 0:
            c.set(x, y, WOOD[2])
    flat(c, rect(9, 31, 11, 2), WOOD[2])
    return c


# ─── 간식(상점에서 콩알로 산다) ────────────────────────────────────


def treat_apple(c: Canvas):
    m = ellipse(6.4, 9.4, 5.4, 5.6) | ellipse(10.0, 9.4, 5.4, 5.6)
    m = {(x, y) for (x, y) in m if y >= 4}
    paint(c, m, [hexc("#ffb3a8"), hexc("#ff6b73"), hexc("#e2475f"), hexc("#b8304d")], (6, 7), (8, 6))
    c.set(5, 6, WHITE)
    c.set(4, 7, WHITE)
    for y in range(1, 5):
        c.set(8, y, WOOD[3])
    leaf = ellipse(11, 2.6, 2.8, 1.6)
    flat(c, leaf, LEAF[1], outline=LEAF[3])


def treat_milk(c: Canvas):
    body = rect(3, 5, 10, 11)
    flat(c, body, WHITE)
    for (x, y) in body - edge(body):
        c.set(x, y, PAPER[0] if x < 9 else PAPER[2])
    roofm: Mask = set()
    for y in range(1, 6):
        half = 1 + (y - 1) * 1.1
        for x in range(int(8 - half), int(8 + half)):
            roofm.add((x, y))
    flat(c, roofm, PAPER[1])
    flat(c, rect(6, 0, 4, 2), PAPER[2])
    label = rect(4, 9, 8, 5)
    flat(c, label, hexc("#8ccaf2"), outline=None)
    for x in range(4, 12):
        c.set(x, 9, hexc("#6aa9e2"))
    stamp(c, 6, 10, ["H.H", "HHH", ".H."], {"H": WHITE})


def treat_donut(c: Canvas):
    ring = ellipse(8, 8.5, 7.2, 6.6) - ellipse(8, 8.2, 2.3, 2.0)
    paint(c, ring, [hexc("#f7d29e"), hexc("#e8b277"), hexc("#cf8f55"), hexc("#a96d3c")], (6, 6), (7.2, 6.6))
    icing = (ellipse(8, 7.6, 6.2, 5.2) - ellipse(8, 8.2, 3.0, 2.6))
    for (x, y) in icing:
        if (x, y) in ring and (x, y) not in edge(ring):
            c.set(x, y, PINK[1] if (x + y * 2) % 7 else PINK[0])
    for (x, y) in edge(ellipse(8, 8.2, 2.3, 2.0)):
        c.set(x, y, OL)
    for (x, y, col) in ((4, 6, SUNNY[2]), (11, 5, MINT[2]), (12, 9, WHITE), (5, 10, LILAC[2]), (8, 4, MINT[2]), (10, 11, SUNNY[2])):
        c.set(x, y, col)


def treat_pudding(c: Canvas):
    plate = ellipse(8, 14, 7.6, 1.8)
    flat(c, plate, PAPER[1], outline=hexc("#b7c4dc"))
    body: Mask = set()
    for y in range(5, 14):
        half = 4.4 + (y - 5) * 0.3
        for x in range(int(round(8 - half)), int(round(8 + half))):
            body.add((x, y))
    paint(c, body, [hexc("#fff2b8"), hexc("#ffdf7a"), hexc("#f3c057"), hexc("#d9a03f")], (6, 8), (6, 6))
    # 캐러멜 윗면
    for (x, y) in body:
        if y <= 6 and (x, y) not in edge(body):
            c.set(x, y, hexc("#b56a35"))
    for x in (5, 10):
        c.set(x, 7, hexc("#b56a35"))
    c.set(7, 7, hexc("#b56a35"))
    # 크림과 체리
    cream = ellipse(8, 4.0, 2.8, 1.8)
    flat(c, cream, WHITE, outline=hexc("#cfd6e6"))
    ball(c, 8.5, 2.0, 1.6, 1.6, S.BERRY)
    c.set(8, 1, WHITE)


def treat_icecream(c: Canvas):
    cone: Mask = set()
    for y in range(8, 16):
        half = 4.2 - (y - 8) * 0.52
        for x in range(int(round(8 - half)), int(round(8 + half))):
            cone.add((x, y))
    flat(c, cone, hexc("#f2c37e"))
    for (x, y) in cone - edge(cone):
        if (x + y) % 3 == 0 or (x - y) % 3 == 0:
            c.set(x, y, hexc("#d89a52"))
    ball(c, 8, 8.2, 4.8, 3.2, [hexc("#ffe3ee"), hexc("#ffb8cf"), hexc("#f78fb3"), hexc("#d86b98")])
    ball(c, 8, 4.6, 4.0, 3.4, [hexc("#e2fff1"), hexc("#a7efcf"), hexc("#72d6b1"), hexc("#4fb093")])
    for (x, y) in ((6, 4), (9, 3), (10, 5)):
        c.set(x, y, hexc("#6b4a3a"))
    c.set(6, 3, WHITE)


def treat_starcandy(c: Canvas):
    jar = ellipse(8, 9.6, 6.4, 5.8) | rect(4, 4, 8, 4)
    jar = {(x, y) for (x, y) in jar if y >= 3}
    edges = edge(jar)
    for (x, y) in jar:
        c.set(x, y, hexc("#8fb6e0") if (x, y) in edges else hexc("#e8f4ff"))
    lid = rect(4, 1, 8, 3)
    flat(c, lid, hexc("#ff9fc2"))
    for x in range(5, 11):
        c.set(x, 2, hexc("#ffc8dc"))
    for (x, y, pal) in ((6, 9, SUNNY), (10, 8, PINK), (8, 12, MINT), (5, 12, LILAC), (11, 11, SUNNY), (8, 6, LILAC)):
        c.set(x, y, pal[2])
        for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (x + dx, y + dy) in jar and (x + dx, y + dy) not in edges:
                c.set(x + dx, y + dy, pal[1])
        c.set(x, y, pal[0])
    c.set(5, 6, WHITE)
    c.set(5, 7, WHITE)


TREATS = [treat_apple, treat_milk, treat_donut, treat_pudding, treat_icecream, treat_starcandy]


# ─── 콩알 동전과 버튼 아이콘 ──────────────────────────────────────


def draw_coin() -> Canvas:
    c = Canvas(12, 12)
    m = ellipse(6, 6, 5.6, 5.6)
    paint(c, m, GOLD, (6, 6), (5.6, 5.6), outline=S.GOLD_EDGE)
    # 콩 모양 각인
    bean = ellipse(5.4, 6.6, 2.2, 1.6) | ellipse(7.0, 5.4, 2.0, 1.5)
    for (x, y) in bean:
        if (x, y) in m and (x, y) not in edge(m):
            c.set(x, y, GOLD[2])
    c.set(5, 6, GOLD[3])
    c.set(3, 3, WHITE)
    c.set(4, 2, GOLD[0])
    return c


def icon_hand(c: Canvas, ox: int):
    heart = ["HH.HH", "HwHHH", "HHHHH", ".HHH.", "..H.."]
    stamp(c, ox + 1, 1, ["oo.oo.", "oHHoHHo"[:0]], {"o": OL})
    m: Mask = set()
    for j, row in enumerate(heart):
        for i, ch in enumerate(row):
            if ch != ".":
                for (dx, dy) in ((0, 0), (1, 0), (0, 1), (1, 1)):
                    m.add((ox + 1 + i * 2 + dx - 0, 1 + j * 2 + dy))
    m = {(x, y) for (x, y) in m if x < ox + 12 and y < 12}
    flat(c, m, hexc("#ff6f9a"))
    c.set(ox + 3, 3, WHITE)
    c.set(ox + 4, 3, hexc("#ffc2d4"))


def icon_book(c: Canvas, ox: int):
    cover = rect(ox + 1, 1, 10, 10)
    flat(c, cover, S.BOOK[1])
    for y in range(2, 10):
        c.set(ox + 2, y, S.BOOK[0])
        c.set(ox + 3, y, S.BOOK[3])
    stamp(c, ox + 5, 4, ["y.y", "yyy", ".y."], {"y": SUNNY[1]})
    for x in range(ox + 4, ox + 10):
        c.set(x, 10, PAPER[1])


def icon_pencil(c: Canvas, ox: int):
    rows = [
        "........ooo.",
        ".......orrro",
        "......oyyroo",
        ".....oyyyo..",
        "....oyyyo...",
        "...oyyyo....",
        "..oyyyo.....",
        ".owyyo......",
        ".owwo.......",
        "oddo........",
        "ooo.........",
    ]
    stamp(c, ox, 0, rows, {"o": OL, "r": ROOF[1], "y": SUNNY[2], "w": hexc("#f6d9b0"), "d": hexc("#5b4a6e")})


def icon_bag(c: Canvas, ox: int):
    body = rect(ox + 1, 4, 10, 8)
    flat(c, body, MINT[1])
    for (x, y) in body - edge(body):
        if x <= ox + 3:
            c.set(x, y, MINT[0])
    for (x, y) in ((ox + 4, 3), (ox + 4, 2), (ox + 5, 1), (ox + 6, 1), (ox + 7, 2), (ox + 7, 3)):
        c.set(x, y, OL)
    stamp(c, ox + 4, 6, [".oo.", "o..o", ".oo."], {"o": GOLD[2]})


def icon_brush(c: Canvas, ox: int):
    rows = [
        "........oo..",
        ".......owwo.",
        "......owwwo.",
        ".....owwo...",
        "....obbo....",
        "...obbo.....",
        "..oppo......",
        ".oppo.......",
        "oppo........",
        "opo.........",
        "oo..........",
    ]
    stamp(c, ox, 0, rows, {"o": OL, "w": WOOD[1], "b": METAL[1], "p": PINK[2]})


def icon_sparkle(c: Canvas, ox: int):
    rows = [
        ".....o......",
        "....oyo.....",
        "....oyo.....",
        "..ooyWyoo...",
        ".oyyWWWyyo..",
        "..ooyWyoo...",
        "....oyo...o.",
        "....oyo..oyo",
        ".....o....o.",
    ]
    stamp(c, ox, 1, rows, {"o": OL, "y": SUNNY[2], "W": SUNNY[0]})


UI_ICONS = [icon_hand, icon_book, icon_pencil, icon_bag, icon_brush, icon_sparkle]


# ─── 저장 ────────────────────────────────────────────────────────


def save(rel: str, c: Canvas) -> str:
    path = os.path.join(SPRITE_DIR, rel)
    S.write_png(path, c.w, c.h, c.px)
    return path


def strip(fns, size: int) -> Canvas:
    sheet = Canvas(size * len(fns), size)
    for i, fn in enumerate(fns):
        tile = Canvas(size, size)
        fn(tile)
        for y in range(size):
            for x in range(size):
                if tile.px[y][x] is not None:
                    sheet.px[y][i * size + x] = tile.px[y][x]
    return sheet


def icon_strip() -> Canvas:
    sheet = Canvas(12 * len(UI_ICONS), 12)
    for i, fn in enumerate(UI_ICONS):
        fn(sheet, i * 12)
    return sheet


def main():
    outputs: list[str] = []
    for theme in THEMES:
        outputs.append(save(f"world/{theme}/far.png", draw_far(theme)))
        outputs.append(save(f"world/{theme}/near.png", draw_near(theme)))
        outputs.append(save(f"world/{theme}/ground.png", draw_ground(theme)))
        outputs.append(save(f"world/{theme}/edge.png", draw_edge(theme)))
        outputs.append(save(f"world/{theme}/tree.png", draw_tree(theme)))
        outputs.append(save(f"world/{theme}/bush.png", draw_bush(theme)))
        outputs.append(save(f"world/{theme}/soil-top.png", draw_soil_top(theme)))
    outputs.append(save("world/soil.png", draw_soil()))
    outputs.append(save("world/house.png", draw_house()))
    outputs.append(save("world/house-light.png", draw_house_light()))
    outputs.append(save("world/board.png", draw_board()))
    outputs.append(save("world/sun.png", draw_sun()))
    outputs.append(save("world/moon.png", draw_moon()))
    outputs.append(save("world/cloud-1.png", draw_cloud(True)))
    outputs.append(save("world/cloud-2.png", draw_cloud(False)))
    for name, fn in (
        ("flowers", draw_flowers),
        ("mushrooms", draw_mushrooms),
        ("fence", draw_fence),
        ("bench", draw_bench),
        ("lamp", draw_lamp),
        ("lamp-glow", draw_lamp_glow),
        ("pond", draw_pond),
        ("swing", draw_swing),
        ("telescope", draw_telescope),
        ("balloon", draw_balloon),
    ):
        outputs.append(save(f"world/deco/{name}.png", fn()))
    outputs.append(save("treats.png", strip(TREATS, 16)))
    outputs.append(save("coin.png", draw_coin()))
    outputs.append(save("ui-icons.png", icon_strip()))
    total = 0
    for out in outputs:
        size = os.path.getsize(out)
        total += size
        c_w, c_h = S_png_size(out)
        print(f"{os.path.relpath(out, S.ROOT)} {c_w}x{c_h} ({size} bytes)")
    print(f"total {total} bytes ({total / 1024:.1f} KB)")


def S_png_size(path: str) -> tuple[int, int]:
    import struct

    with open(path, "rb") as fp:
        head = fp.read(24)
    return struct.unpack(">II", head[16:24])


if __name__ == "__main__":
    main()
