#!/usr/bin/env python3
"""
콩룡 마을의 배경(먼 언덕·가까운 언덕·해·달·구름)과 상점의 간식·콩알 동전 스프라이트 생성기.

마을 건물·주민·꾸미기 소품은 generate-town.py가 만든다. 캐릭터 시트를 만드는 generate-sprites.py의
팔레트·도형·PNG 저장 함수를 그대로 가져다 쓴다(같은 외곽선·광원으로 한 세계처럼 보이게).

- 계절 언덕: public/sprites/world/{sakura,meadow,autumn,snow}/{far,near}.png (봄·여름·가을·겨울)
  가로로 이어 붙여도 끊기지 않는 띠
- 하늘: public/sprites/world/{sun,moon,cloud-1,cloud-2}.png
- 간식: public/sprites/treats.png (16×16 × 6개 = 96×16, src/lib/companion/shop.ts의 TREATS 순서)
- 콩알 동전: public/sprites/coin.png (12×12)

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
    # 가을(사계절 들판의 가을)
    "autumn": {
        "far": [hexc("#fbead6"), hexc("#f3d6b8"), hexc("#e8c19c"), hexc("#d9ab84")],
        "near": [hexc("#ffd59a"), hexc("#f7b26b"), hexc("#e48d52"), hexc("#c46c43")],
        "ground": [hexc("#f0e2a0"), hexc("#dcc982"), hexc("#c2ab68"), hexc("#a38c53")],
        "leaf": [hexc("#ffe7a6"), hexc("#ffbd63"), hexc("#f28a45"), hexc("#c9603c")],
        "dots": [hexc("#fff0b0"), hexc("#ff8f5c"), hexc("#d9583f")],
    },
    # 눈꽃 동산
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


# ─── 콩알 동전 ──────────────────────────────────────────────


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


def main():
    outputs: list[str] = []
    for theme in THEMES:
        outputs.append(save(f"world/{theme}/far.png", draw_far(theme)))
        outputs.append(save(f"world/{theme}/near.png", draw_near(theme)))
    outputs.append(save("world/sun.png", draw_sun()))
    outputs.append(save("world/moon.png", draw_moon()))
    outputs.append(save("world/cloud-1.png", draw_cloud(True)))
    outputs.append(save("world/cloud-2.png", draw_cloud(False)))
    outputs.append(save("treats.png", strip(TREATS, 16)))
    outputs.append(save("coin.png", draw_coin()))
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
