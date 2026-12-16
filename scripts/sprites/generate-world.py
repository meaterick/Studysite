#!/usr/bin/env python3
"""
상점의 간식·콩알 동전 스프라이트 생성기. 마을 그림(generate-town.py)이 함께 쓰는 공용 팔레트도 여기에 있다.

마을 건물·주민·꾸미기 소품은 generate-town.py가 만든다. 캐릭터 시트를 만드는 generate-sprites.py의
팔레트·도형·PNG 저장 함수를 그대로 가져다 쓴다(같은 외곽선·광원으로 한 세계처럼 보이게).

- 간식: public/sprites/treats.png (16×16 × 6개 = 96×16, src/lib/companion/shop.ts의 TREATS 순서)
- 콩알 동전: public/sprites/coin.png (12×12)

크기는 src/lib/companion/shop.ts의 TREAT_SPRITE·COIN_SPRITE와 같아야 한다(테스트가 PNG 머리글을 읽어 확인한다).
Python 표준 라이브러리만 쓰고, 난수 대신 정수 해시를 써서 언제 실행해도 같은 결과를 만든다.
    python3 scripts/sprites/generate-world.py
"""
from __future__ import annotations

import importlib.util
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
