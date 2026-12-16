#!/usr/bin/env python3
"""
공용 도트 도구와 건축 자재 아이콘 생성기.

콩 마을 그림(generate-town.py)과 상점 그림(generate-world.py)이 이 파일의 팔레트·도형·음영·PNG 저장 함수를
그대로 가져다 쓴다(같은 외곽선·광원으로 한 세계처럼 보이게).

- 건축 자재 아이콘: public/sprites/materials.png (16×16 × 6개 = 96×16)
  벽돌 · 나무 판자 · 돌 블록 · 유리창 · 자재 수레 · 황금 망치
  (src/lib/companion/rules.ts의 REWARD_MATERIAL 순서: 확인 문제 · 출력 예측 · 코딩 실습 · 미니 프로젝트 ·
  모듈 완료 · 분야 완료). 문제를 풀면 이 자재가 마을에 도착하고, 콩 주민들이 그걸로 건물을 짓는다.

Python 표준 라이브러리(struct, zlib, math)만 사용하며 실행할 때마다 같은 결과를 만든다.
    python3 scripts/sprites/generate-sprites.py
"""
from __future__ import annotations

import math
import os
import struct
import zlib

ICON = 16

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPRITE_DIR = os.path.join(ROOT, "public", "sprites")

Color = tuple[int, int, int, int]
Mask = set[tuple[int, int]]


def hexc(h: str, a: int = 255) -> Color:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


# ─── 팔레트(밝은 화면과 어두운 화면에서 모두 또렷한 파스텔, 밝음 → 어두움) ─────────

OL = hexc("#2b2141")  # 외곽선(짙은 자두색): 순검정보다 부드럽고 밝은·어두운 화면 모두에서 또렷하다
EYE = hexc("#251c3a")
WHITE = hexc("#ffffff")
BLUSH = hexc("#ff93ab")

BEAN = [hexc("#fff7d6"), hexc("#ffe79e"), hexc("#f6cb68"), hexc("#d59f43")]  # 노란콩 주민
SPROUT = [hexc("#d6ffb0"), hexc("#9fe57a"), hexc("#5fb85a")]
MINT = [hexc("#d4fbe6"), hexc("#97ecc6"), hexc("#68d2b0"), hexc("#46a8a0")]
GOLD = [hexc("#fff4b8"), hexc("#ffd75e"), hexc("#f4b63c"), hexc("#d18f2b")]
GOLD_EDGE = hexc("#a8682a")
BERRY = [hexc("#ffb3be"), hexc("#ff5d73"), hexc("#e23b5b"), hexc("#b72a4c")]
CREAM = [hexc("#ffffff"), hexc("#fff9f2"), hexc("#f1e4da"), hexc("#dccbbf")]
SPARK = hexc("#ffd84d")
SPARK_HI = hexc("#fffbe0")

# 자재 색
CLAY = [hexc("#ffd3bd"), hexc("#f59c79"), hexc("#df7458"), hexc("#b5523f")]
TIMBER = [hexc("#f9dcae"), hexc("#e6b67c"), hexc("#c98d55"), hexc("#9c673a")]
ROCK = [hexc("#f1f2f8"), hexc("#cfd2e3"), hexc("#a5aac5"), hexc("#7b80a2")]
PANE = [hexc("#f0fbff"), hexc("#b6e6fc"), hexc("#7ccaf1"), hexc("#559fd6")]
SASH = [hexc("#fffdf7"), hexc("#f6ead8"), hexc("#dfc9a9")]
IRON = [hexc("#e9ebf5"), hexc("#b8bdd3"), hexc("#868ca9"), hexc("#5d6283")]
ROPE = [hexc("#fff1c9"), hexc("#e8cd8c")]


# ─── 캔버스 ──────────────────────────────────────────────────────


class Canvas:
    def __init__(self, w: int = ICON, h: int = ICON):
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


def block(c: Canvas, x0: int, y0: int, w: int, h: int, ramp: list[Color], rounded: bool = False):
    """외곽선을 두른 네모 덩어리: 윗줄은 밝게, 오른쪽 끝과 아랫줄은 어둡게(광원은 왼쪽 위)."""
    m = rect(x0, y0, w, h)
    if rounded:
        m -= {(x0, y0), (x0 + w - 1, y0), (x0, y0 + h - 1), (x0 + w - 1, y0 + h - 1)}
    edges = edge(m)
    for (x, y) in m:
        if (x, y) in edges:
            c.set(x, y, OL)
        elif y == y0 + 1:
            c.set(x, y, ramp[0] if x < x0 + w - 2 else ramp[1])
        elif y == y0 + h - 2 or x == x0 + w - 2:
            c.set(x, y, ramp[2])
        else:
            c.set(x, y, ramp[1])
    return m


# ─── 건축 자재 아이콘(16×16) ───────────────────────────────────────


def material_brick(c: Canvas):
    """벽돌 세 장을 피라미드로 쌓았다(확인 문제)."""
    block(c, 0, 9, 8, 6, CLAY)
    block(c, 7, 9, 9, 6, CLAY)
    block(c, 3, 4, 10, 6, CLAY)
    for (x, y) in ((2, 12), (5, 11), (10, 12), (13, 11), (6, 7), (10, 6)):
        c.set(x, y, CLAY[3])
    c.set(4, 5, WHITE)


def material_plank(c: Canvas):
    """나무 판자 세 장을 끈으로 묶었다(출력 예측)."""
    for (x0, y0, w) in ((1, 2, 13), (2, 6, 14), (0, 10, 14)):
        m = rect(x0, y0, w, 5)
        edges = edge(m)
        for (x, y) in m:
            if (x, y) in edges:
                c.set(x, y, OL)
            elif y == y0 + 1:
                c.set(x, y, TIMBER[0])
            elif y == y0 + 3:
                c.set(x, y, TIMBER[2])
            else:
                c.set(x, y, TIMBER[1])
        # 나뭇결과 옹이
        for k in range(3):
            gx = x0 + 3 + (k * 4 + y0) % (w - 5)
            c.set(gx, y0 + 2, TIMBER[2])
            c.set(gx + 1, y0 + 2, TIMBER[2])
        c.set(x0 + 1, y0 + 2, TIMBER[3])
    # 끈
    for y in range(1, 15):
        c.set(9, y, OL if y in (1, 14) else ROPE[0] if y % 2 else ROPE[1])
        c.set(10, y, OL if y in (1, 14) else ROPE[1] if y % 2 else ROPE[0])
    c.set(8, 1, OL)
    c.set(11, 14, OL)


def material_stone(c: Canvas):
    """윗면이 보이는 돌 블록(코딩 실습)."""
    m = rect(1, 2, 14, 13) - {(1, 2), (14, 2), (1, 14), (14, 14)}
    edges = edge(m)
    for (x, y) in m:
        if (x, y) in edges:
            c.set(x, y, OL)
        elif y <= 5:
            c.set(x, y, ROCK[0] if y == 3 and x < 12 else ROCK[1] if x < 13 else ROCK[2])
        elif y == 6:
            c.set(x, y, ROCK[2])
        elif y >= 13 or x == 13:
            c.set(x, y, ROCK[3])
        else:
            c.set(x, y, ROCK[1] if x < 9 else ROCK[2])
    # 금 간 자국과 정 자국
    for (x, y) in ((4, 8), (5, 9), (6, 9), (7, 10), (8, 10), (9, 11), (11, 8)):
        c.set(x, y, ROCK[3])
    for (x, y) in ((3, 4), (8, 4), (11, 4)):
        c.set(x, y, ROCK[2])
    c.set(3, 3, WHITE)
    c.set(4, 3, WHITE)


def material_window(c: Canvas):
    """십자 창살 유리창과 창턱(미니 프로젝트)."""
    frame = rect(1, 1, 14, 12)
    flat(c, frame, SASH[1])
    for (x, y) in frame - edge(frame):
        c.set(x, y, SASH[0] if y == 2 or x == 2 else SASH[1])
    panes = [rect(3, 3, 4, 4), rect(9, 3, 4, 4), rect(3, 8, 4, 3), rect(9, 8, 4, 3)]
    for p in panes:
        for (x, y) in p:
            c.set(x, y, PANE[1])
        x0 = min(x for (x, _) in p)
        y0 = min(y for (_, y) in p)
        h = max(y for (_, y) in p) - y0 + 1
        for (x, y) in p:
            if y == y0 + h - 1 or x == x0 + 3:
                c.set(x, y, PANE[2])
        c.set(x0, y0, PANE[0])
        c.set(x0 + 1, y0, WHITE)
        c.set(x0, y0 + 1, WHITE)
        c.set(x0 + 2, y0 + 1, PANE[0])
    for y in range(3, 11):
        c.set(7, y, SASH[2])
        c.set(8, y, SASH[1])
    for x in range(3, 13):
        c.set(x, 7, SASH[2])
    # 창턱
    sill = rect(0, 12, 16, 3)
    flat(c, sill, TIMBER[1])
    for x in range(1, 15):
        c.set(x, 13, TIMBER[0] if x < 13 else TIMBER[2])


def material_cart(c: Canvas):
    """벽돌을 가득 실은 자재 수레(모듈 완료)."""
    # 짐: 벽돌 세 장
    block(c, 2, 4, 6, 4, CLAY)
    block(c, 7, 4, 6, 4, CLAY)
    block(c, 4, 1, 7, 4, CLAY)
    c.set(5, 2, WHITE)
    # 수레 몸통(아래로 살짝 좁아지는 나무 상자)
    box = {(x, y) for y in range(7, 12) for x in range((y - 7) // 2, 15 - (y - 7) // 2)}
    flat(c, box, TIMBER[1])
    for (x, y) in box - edge(box):
        c.set(x, y, TIMBER[0] if y == 8 else TIMBER[2] if y == 10 else TIMBER[1])
    for y in range(8, 11):
        c.set(5, y, TIMBER[3])
        c.set(9, y, TIMBER[3])
    # 손잡이
    c.set(15, 7, OL)
    c.set(15, 6, OL)
    # 바퀴(바퀴살이 보이는 나무 바퀴)
    for cx in (4.0, 11.0):
        wheel = ellipse(cx, 13.0, 2.9, 2.9)
        flat(c, wheel, IRON[1])
        for (x, y) in wheel - edge(wheel):
            c.set(x, y, IRON[0] if x + y < cx + 13 - 1 else IRON[2])
        c.set(int(cx), 13, OL)


def material_hammer(c: Canvas):
    """반짝이는 황금 망치(분야 완료). 손잡이는 왼쪽 아래로, 머리는 오른쪽 위에 비스듬히."""
    hx, hy = 10.6, 5.4  # 머리 가운데
    r = math.sqrt(0.5)

    def local(x: int, y: int) -> tuple[float, float]:
        dx, dy = x + 0.5 - hx, y + 0.5 - hy
        return (dx - dy) * r, (dx + dy) * r  # u: 손잡이 방향(오른쪽 위가 +), v: 머리 방향(오른쪽 아래가 +)

    handle: Mask = set()
    head: Mask = set()
    for y in range(ICON):
        for x in range(ICON):
            u, v = local(x, y)
            if -11.5 <= u <= 0 and abs(v) <= 1.3:
                handle.add((x, y))
            if abs(u) <= 2.0 and abs(v) <= 4.6:
                head.add((x, y))
    handle -= head
    he = edge(handle | head)
    for (x, y) in handle:
        u, v = local(x, y)
        if (x, y) in he:
            c.set(x, y, OL)
        elif -4.6 <= u <= -3.2:
            c.set(x, y, GOLD[2])
        else:
            c.set(x, y, TIMBER[1] if v < 0 else TIMBER[2])
    for (x, y) in head:
        u, v = local(x, y)
        if (x, y) in he:
            c.set(x, y, OL)
        elif v < -2.2:
            c.set(x, y, GOLD[0])
        elif v < 1.4:
            c.set(x, y, GOLD[1] if u > -1.0 else GOLD[2])
        else:
            c.set(x, y, GOLD[2] if u > -1.0 else GOLD[3])
    # 반짝
    for (x, y, col) in ((2, 2, SPARK), (2, 1, SPARK_HI), (1, 2, SPARK), (3, 2, SPARK), (2, 3, SPARK),
                        (14, 12, SPARK), (14, 11, SPARK_HI), (13, 12, SPARK), (15, 12, SPARK), (14, 13, SPARK)):
        if c.px[y][x] is None:
            c.set(x, y, col)


MATERIALS = [material_brick, material_plank, material_stone, material_window, material_cart, material_hammer]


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


def render_strip(fns) -> list[list[Color | None]]:
    sheet: list[list[Color | None]] = [[None] * (ICON * len(fns)) for _ in range(ICON)]
    for i, fn in enumerate(fns):
        c = Canvas(ICON, ICON)
        fn(c)
        for y in range(ICON):
            for x in range(ICON):
                sheet[y][i * ICON + x] = c.px[y][x]
    return sheet


def main():
    out = os.path.join(SPRITE_DIR, "materials.png")
    write_png(out, ICON * len(MATERIALS), ICON, render_strip(MATERIALS))
    print(f"{os.path.relpath(out, ROOT)} ({os.path.getsize(out)} bytes)")


if __name__ == "__main__":
    main()
