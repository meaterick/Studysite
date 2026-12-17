#!/usr/bin/env python3
"""
공용 도트 도구와 숲 자원 아이콘 생성기.

콩 마을 그림(generate-town.py)이 이 파일의 팔레트·도형·음영·PNG 저장 함수를 그대로 가져다 쓴다
(같은 외곽선·광원으로 한 세계처럼 보이게).

- 자원 아이콘: public/sprites/resources.png (16×16 × 6개 = 96×16)
  나뭇가지 · 돌멩이 · 통나무 · 큰 돌 · 열매 바구니 · 반짝 수정
  (src/lib/companion/rules.ts의 REWARD_RESOURCE 순서: 확인 문제 · 출력 예측 · 코딩 실습 · 미니 프로젝트 ·
  모듈 완료 · 분야 완료). 문제를 풀면 콩이와 친구들이 숲에서 이 자원을 모아 와 마을을 짓는다.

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

# 공사장·자원 색
TIMBER = [hexc("#f9dcae"), hexc("#e6b67c"), hexc("#c98d55"), hexc("#9c673a")]
ROCK = [hexc("#f1f2f8"), hexc("#cfd2e3"), hexc("#a5aac5"), hexc("#7b80a2")]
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


# ─── 숲에서 모으는 자원 아이콘(16×16) ─────────────────────────────

LEAFY = [hexc("#d6ffb0"), hexc("#9fe57a"), hexc("#5fb85a"), hexc("#3f8a4c")]
CRYSTAL = [hexc("#f2fffb"), hexc("#b8f5e4"), hexc("#7fdcc8"), hexc("#4fb3a6")]
CRYSTAL_LILAC = [hexc("#faf4ff"), hexc("#dccbff"), hexc("#b79cf2"), hexc("#8f75d1")]
MOSS = [hexc("#d9f5a6"), hexc("#a8dc78"), hexc("#7bbd5c")]


def ring(mask: Mask) -> Mask:
    """마스크 바깥을 1px 두르는 테두리(상하좌우)."""
    out: Mask = set()
    for (x, y) in mask:
        for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + ddx, y + ddy)
            if q not in mask:
                out.add(q)
    return out


def outline_around(c: Canvas, core: Mask):
    for (x, y) in ring(core):
        if c.px[y][x] is None if 0 <= x < c.w and 0 <= y < c.h else False:
            c.set(x, y, OL)


def resource_twig(c: Canvas):
    """잎 두 장이 달린 갈래 나뭇가지(확인 문제)."""
    main = {(2 + i, 13 - i) for i in range(11)} | {(3 + i, 13 - i) for i in range(11)}
    fork = {(8 + i, 8 - i) for i in range(1, 4)} | {(9 + i, 8 - i) for i in range(1, 4)}
    stick = main | fork
    for (x, y) in stick:
        c.set(x, y, TIMBER[1] if (x - y) % 2 else TIMBER[2])
    leaves: Mask = set()
    for (cx_, cy_, rx, ry) in ((4.6, 5.6, 3.0, 2.1), (12.4, 11.4, 2.8, 2.0)):
        leaf = ellipse(cx_, cy_, rx, ry)
        leaves |= leaf
        for (x, y) in leaf:
            i = light_at(x, y, cx_, cy_, rx, ry)
            c.set(x, y, LEAFY[0] if i > 0.8 else LEAFY[1] if i > 0.25 else LEAFY[2])
    outline_around(c, stick | leaves)
    c.set(13, 1, OL)


def resource_pebble(c: Canvas):
    """동글동글 돌멩이 세 개(출력 예측)."""
    ball(c, 5.0, 10.5, 4.2, 3.4, ROCK)
    ball(c, 11.2, 11.5, 3.6, 2.9, ROCK)
    ball(c, 8.4, 6.0, 3.4, 2.8, ROCK)
    c.set(4, 9, WHITE)
    c.set(7, 5, WHITE)
    c.set(10, 10, WHITE)


def resource_log(c: Canvas):
    """옆으로 누운 통나무: 오른쪽 끝에 나이테(코딩 실습)."""
    body = rect(1, 5, 11, 8) - {(1, 5), (1, 12)}
    flat(c, body, TIMBER[2])
    for (x, y) in body - edge(body):
        c.set(x, y, TIMBER[1] if y <= 7 else TIMBER[2] if y <= 10 else TIMBER[3])
    for x in (3, 6, 9):
        c.set(x, 8, TIMBER[3])
        c.set(x + 1, 9, TIMBER[3])
    end = ellipse(12.0, 8.5, 3.4, 4.2)
    flat(c, end, TIMBER[0])
    inner = end - edge(end)
    for (x, y) in inner:
        d = ((x + 0.5 - 12.0) / 3.4) ** 2 + ((y + 0.5 - 8.5) / 4.2) ** 2
        c.set(x, y, TIMBER[0] if d > 0.45 else TIMBER[1])
    c.set(12, 8, TIMBER[2])
    # 잔가지와 잎 한 장
    c.set(5, 4, TIMBER[2])
    c.set(5, 3, TIMBER[2])
    leaf = ellipse(3.6, 2.6, 1.9, 1.3)
    paint(c, leaf, LEAFY, (3.6, 2.6), (1.9, 1.3))


def resource_bigstone(c: Canvas):
    """이끼가 낀 큰 돌(미니 프로젝트)."""
    m = ellipse(8.0, 9.0, 7.4, 6.4)
    m = {(x, y) for (x, y) in m if y <= 14}
    paint(c, m, ROCK, (8.0, 9.0), (7.4, 6.4))
    for (x, y) in ((5, 9), (6, 10), (7, 10), (8, 11), (11, 8), (12, 9)):
        if (x, y) in m and (x, y) not in edge(m):
            c.set(x, y, ROCK[3])
    for (x, y) in ((6, 4), (7, 3), (8, 3), (9, 3), (10, 4), (7, 4), (8, 4)):
        if (x, y) in m and (x, y) not in edge(m):
            c.set(x, y, MOSS[1] if (x + y) % 2 else MOSS[0])
    c.set(4, 6, WHITE)
    c.set(5, 5, WHITE)


def resource_basket(c: Canvas):
    """빨간 열매가 소복한 바구니(모듈 완료)."""
    # 손잡이
    for (x, y) in ((2, 6), (2, 5), (3, 4), (4, 3), (5, 2), (6, 2), (7, 2), (8, 2), (9, 2), (10, 2), (11, 3), (12, 4), (13, 5), (13, 6)):
        c.set(x, y, TIMBER[2])
    # 열매(뒤에서 앞으로)
    berries: Mask = set()
    for (x0, y0) in ((3, 6), (9, 6), (6, 5), (4, 8), (8, 8)):
        core = rect(x0, y0, 3, 3) - {(x0, y0), (x0 + 2, y0 + 2)}
        for (x, y) in rect(x0, y0, 3, 3):
            if (x, y) in core or (x, y) == (x0 + 2, y0 + 2):
                c.set(x, y, BERRY[1] if (x, y) != (x0 + 2, y0 + 2) else BERRY[3])
        c.set(x0, y0, BERRY[0])
        c.set(x0 + 1, y0, WHITE)
        berries |= rect(x0, y0, 3, 3)
    outline_around(c, berries)
    c.set(7, 4, LEAFY[1])
    c.set(8, 4, LEAFY[2])
    # 바구니(엮은 무늬)
    box = {(x, y) for y in range(10, 15) for x in range(1 + (y - 10) // 2, 15 - (y - 10) // 2)}
    flat(c, box, TIMBER[1])
    for (x, y) in box - edge(box):
        c.set(x, y, TIMBER[0] if (x + y) % 2 else TIMBER[2])
    for x in range(2, 14):
        c.set(x, 11, TIMBER[0] if x % 2 else TIMBER[1])


def resource_crystal(c: Canvas):
    """반짝이는 수정 덩어리(분야 완료): 끝이 뾰족한 육각 기둥 셋."""
    shards: Mask = set()

    def shard(mid: int, top: int, half: int, base: int, ramp: list[Color]):
        nonlocal shards
        for y in range(top, base + 1):
            k = y - top
            hw = min(half, k)  # 맨 위는 한 칸, 아래로 갈수록 넓어진다
            for x in range(mid - hw, mid + hw + 1):
                if k == 0 and x != mid:
                    continue
                col = ramp[0] if x < mid else ramp[1] if x == mid else ramp[2]
                if y >= base - 1 and x != mid:
                    col = ramp[1] if x < mid else ramp[3]
                c.set(x, y, col)
                shards.add((x, y))

    shard(3, 7, 1, 14, CRYSTAL_LILAC)
    shard(13, 5, 1, 14, CRYSTAL_LILAC)
    shard(8, 1, 2, 14, CRYSTAL)
    outline_around(c, shards)
    c.set(7, 4, WHITE)
    c.set(7, 5, WHITE)
    c.set(2, 9, WHITE)
    c.set(12, 7, WHITE)
    for (x, y, col) in ((13, 1, SPARK), (13, 0, SPARK_HI), (12, 1, SPARK), (14, 1, SPARK), (13, 2, SPARK), (2, 3, SPARK_HI)):
        if c.px[y][x] is None:
            c.set(x, y, col)


RESOURCES = [resource_twig, resource_pebble, resource_log, resource_bigstone, resource_basket, resource_crystal]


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
    out = os.path.join(SPRITE_DIR, "resources.png")
    write_png(out, ICON * len(RESOURCES), ICON, render_strip(RESOURCES))
    print(f"{os.path.relpath(out, ROOT)} ({os.path.getsize(out)} bytes)")


if __name__ == "__main__":
    main()
