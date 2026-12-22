#!/usr/bin/env python3
"""
콩 마을(내 학습 허브 정보 상자 윗변에 배경 없이 서는 가로로 긴 도트 마을) 스프라이트 생성기.

마을은 야생 숲에서 시작한다. 숲 한가운데 빈터에 콩이의 큰 나무(콩이의 집)가 있고, 둘레는 나무·바위·열매 덤불·풀·들꽃과
동물들이다. 학습자가 숲의 나무를 누르면 콩이가 베어 나무를, 바위를 누르면 캐어 돌을, 덤불을 누르면 열매를 모아 오고,
모은 재료로 무엇이든 골라 원하는 자리에 짓는다. 벤 나무는 그루터기 → 어린나무 → 다시 나무로 자라고,
캔 바위 자리에는 돌 부스러기가 남았다가 다시 바위가 되고, 딴 덤불에는 열매가 다시 열린다.
공용 도트 도구가 있는 generate-sprites.py의 팔레트·도형·PNG 저장 함수를 그대로 가져다 써서 한 세계처럼 보이게 한다.

- 건물: public/sprites/town/<id>.png  가로로 [기본, 눈 덮임, 불빛] 세 칸
  (불빛 칸은 창문 불빛만 있어 밤에 위에 겹쳐 그린다)
- 주민: public/sprites/town/villagers.png  9×12 칸 × 12동작, 콩 다섯 가지 줄 + 주인공 콩이(빨간 목도리) 줄
- 나무·덤불·풀·들꽃: 가로로 [봄, 여름, 가을, 겨울] 네 칸
- 야생 바위: rock.png(작은 바위), boulder.png(큰 바위), crystal.png(숲을 꾸미는 수정 바위. 불빛 칸은 밤에 빛나는 수정)
- 공사장: scaffold.png(이어 붙이는 비계 무늬), site-piles.png(12×7 세 가지: 모아 온 나무·돌·식량 더미)
- 콩이의 큰 나무: bigtree.png [봄, 여름, 가을, 겨울, 밤 불빛] 다섯 칸
- 모은 뒤 남는 자리: stump.png(그루터기), sapling.png(다시 자라는 어린나무, 네 계절),
  rubble.png(캔 바위 자리의 돌 부스러기), berries.png(덤불에 다시 열리는 열매, 덤불 위에 겹쳐 그림)
- 나르는 재료: goods.png(7×7 세 가지: 나무·돌·열매)
- 숲의 동물: rabbit.png(10×9 × 다섯 동작, 흰·갈색 두 줄), bird.png(7×6 × 네 동작, 파랑새·울새 두 줄),
  butterfly.png(5×4 × 두 동작, 노랑·분홍 두 줄)
- 문화·기계·우주 시대: library, observatory, station, tower, lab, launchpad, rocket(건물 세 칸),
  flame.png(로켓 불꽃 두 칸), rails.png(철길 무늬), train.png(기차 두 칸)

크기는 src/lib/companion/town.ts의 TOWN_SPRITES와 같아야 한다(테스트가 PNG 머리글을 읽어 확인한다).
Python 표준 라이브러리만 쓰고, 난수 대신 정수 해시를 써서 언제 실행해도 같은 결과를 만든다.
    python3 scripts/sprites/generate-town.py
"""
from __future__ import annotations

import importlib.util
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


S = _load("kong_sprites", "generate-sprites.py")

Canvas = S.Canvas
Color = S.Color
Mask = S.Mask
hexc = S.hexc
ellipse = S.ellipse
rect = S.rect
edge = S.edge
paint = S.paint
flat = S.flat
stamp = S.stamp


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


OL = S.OL
WHITE = S.WHITE
EYE = S.EYE
BLUSH = S.BLUSH

TOWN_DIR = os.path.join(S.SPRITE_DIR, "town")

# ─── 팔레트(밝음 → 어두움) ───────────────────────────────────────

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
METAL = [hexc("#eef0f8"), hexc("#c4c9dc"), hexc("#9097b3"), hexc("#666c8c")]
BRASS = [hexc("#fff0c2"), hexc("#f6cf6a"), hexc("#d9a23f"), hexc("#a8742c")]
MINT = S.MINT
GOLD = S.GOLD

STRAW = [hexc("#fff3c2"), hexc("#f6da86"), hexc("#ddb45a"), hexc("#b78d42")]
SKYROOF = [hexc("#dbeaff"), hexc("#a9c9f7"), hexc("#7ea4e6"), hexc("#5d7fc6")]
MINTROOF = [hexc("#d8fbe9"), hexc("#9fe8c5"), hexc("#6fcca7"), hexc("#4ea38c")]
LILACROOF = [hexc("#efe6ff"), hexc("#cdb8fb"), hexc("#a990ea"), hexc("#8670c9")]
CHOCO = [hexc("#f1d2b8"), hexc("#d3a07c"), hexc("#ad7553"), hexc("#83553b")]
PEACH = [hexc("#fff4ea"), hexc("#ffe3cc"), hexc("#f9c9a6"), hexc("#e3a985")]
MINTWALL = [hexc("#f4fff9"), hexc("#e0f7ec"), hexc("#c5ead9"), hexc("#a5d4c0")]
LILACWALL = [hexc("#fbf8ff"), hexc("#efe7ff"), hexc("#dccff7"), hexc("#c0b0e6")]
BRICK = [hexc("#ffd2c4"), hexc("#f2a48f"), hexc("#d9806e"), hexc("#b35f55")]
DIRT = [hexc("#e6c49c"), hexc("#cfa47a"), hexc("#b0845d"), hexc("#8c6446")]
SNOW = [hexc("#ffffff"), hexc("#eef4ff"), hexc("#d7e3f7"), hexc("#b9c9e6")]
FIRE = [hexc("#fffbe0"), hexc("#ffe46b"), hexc("#ffad3b"), hexc("#f2683a"), hexc("#d64545")]
LIT_GLOW = [hexc("#fff8d2"), hexc("#ffe58a"), hexc("#ffcc5a")]

# 콩 주민 다섯 가지: 완두콩, 노란콩, 팥, 검은콩, 강낭콩(점박이)
BEANS: list[list[Color]] = [
    [hexc("#ecfcc2"), hexc("#c3ef8c"), hexc("#8fd468"), hexc("#64ad52")],
    S.BEAN,  # 노란콩
    [hexc("#ffd0c9"), hexc("#f39b90"), hexc("#d4686c"), hexc("#a24a58")],
    [hexc("#b3b7d9"), hexc("#7d83b2"), hexc("#5a5f8d"), hexc("#3f4369")],
    [hexc("#ffe6f0"), hexc("#ffbfd6"), hexc("#f591b6"), hexc("#cf6a92")],
]
SPROUT = S.SPROUT

# ─── 계절 ────────────────────────────────────────────────────────

SEASONS = ("spring", "summer", "autumn", "winter")

CANOPY = {
    "spring": [hexc("#fff0f6"), hexc("#ffc9dd"), hexc("#f6a0c2"), hexc("#d97ba3")],
    "summer": [hexc("#d6f9a8"), hexc("#9fe27c"), hexc("#6cc463"), hexc("#4a9f55")],
    "autumn": [hexc("#ffe7a6"), hexc("#ffbd63"), hexc("#f28a45"), hexc("#c9603c")],
    "winter": [hexc("#ffffff"), hexc("#e9f0fc"), hexc("#cbd9f0"), hexc("#a8bbdc")],
}
PINE = {
    "spring": [hexc("#c8f2b2"), hexc("#8fd58c"), hexc("#5eae72"), hexc("#3f8a62")],
    "summer": [hexc("#b8eaa2"), hexc("#7fcb80"), hexc("#52a56b"), hexc("#37805c")],
    "autumn": [hexc("#c9e3a0"), hexc("#94c27f"), hexc("#669c68"), hexc("#477c58")],
    "winter": [hexc("#b3e3c6"), hexc("#78c2a0"), hexc("#4f9c83"), hexc("#387a6c")],
}
ROAD = {
    "spring": [hexc("#fbebd0"), hexc("#f0d8b4"), hexc("#ddc09a"), hexc("#c3a27d")],
    "summer": [hexc("#fbe9cc"), hexc("#eed4ad"), hexc("#dbbb93"), hexc("#c09d77")],
    "autumn": [hexc("#f6e0c2"), hexc("#e7c9a2"), hexc("#d1ad86"), hexc("#b38e6b")],
    "winter": [hexc("#f4f7fd"), hexc("#e3eaf6"), hexc("#ccd7ea"), hexc("#b0bfd9")],
}

# ─── 공용 도구 ────────────────────────────────────────────────────


def frames_to_sheet(frames: list[Canvas]) -> Canvas:
    """같은 크기의 칸들을 가로로 이어 붙인다."""
    w, h = frames[0].w, frames[0].h
    sheet = Canvas(w * len(frames), h)
    for i, f in enumerate(frames):
        assert f.w == w and f.h == h
        for y in range(h):
            for x in range(w):
                if f.px[y][x] is not None:
                    sheet.px[y][i * w + x] = f.px[y][x]
    return sheet


def copy(c: Canvas) -> Canvas:
    out = Canvas(c.w, c.h)
    out.px = [row[:] for row in c.px]
    return out


def opaque(c: Canvas, x: int, y: int) -> bool:
    return 0 <= x < c.w and 0 <= y < c.h and c.px[y][x] is not None and c.px[y][x][3] > 200


def snowify(c: Canvas, keep: Mask | None = None) -> Canvas:
    """맨 위 표면(지붕·담장·가지)에 눈을 얹은 그림을 만든다. keep 칸(창문 등)은 건드리지 않는다."""
    out = copy(c)
    keep = keep or set()
    for x in range(c.w):
        tops = [y for y in range(c.h) if opaque(c, x, y) and (y == 0 or not opaque(c, x, y - 1))]
        for y0 in tops:
            # 위가 비어 있는 표면마다: 외곽선은 남기고 바로 아래 두 칸을 눈으로 덮는다
            depth = 2 if h32(x, y0, 501) < 0.7 else 3
            for d in range(1, depth + 1):
                y = y0 + d
                if not opaque(c, x, y) or (x, y) in keep:
                    break
                if c.px[y][x] == OL:
                    break
                out.px[y][x] = SNOW[0] if d == 1 else SNOW[1] if d == 2 else SNOW[2]
            # 외곽선 자리는 눈 그늘색으로 바꿔 소복하게 보이게 한다
            if c.px[y0][x] == OL and y0 + 1 < c.h and opaque(c, x, y0 + 1):
                out.px[y0][x] = SNOW[3]
            if y0 - 1 >= 0 and h32(x, y0, 502) < 0.35 and not opaque(c, x, y0 - 1):
                out.px[y0 - 1][x] = SNOW[3]
                if y0 - 2 >= 0:
                    pass
    return out


class Building:
    """건물 한 채: 기본 그림, 창문 불빛(밤에 겹쳐 그림), 눈을 얹을 때 건드리지 않을 칸."""

    def __init__(self, w: int, h: int):
        self.c = Canvas(w, h)
        self.lights = Canvas(w, h)
        self.keep: Mask = set()
        # 주민이 드나드는 문(가운데 x)과 연기가 오르는 굴뚝(가운데 x, 맨 위 y). --meta로 뽑아 town.ts에 적는다.
        self.doors: list[float] = []
        self.chimneys: list[tuple[float, int]] = []

    @property
    def w(self) -> int:
        return self.c.w

    @property
    def h(self) -> int:
        return self.c.h

    def frames(self, snow: bool = True) -> list[Canvas]:
        base = self.c
        snowy = snowify(base, self.keep) if snow else copy(base)
        return [base, snowy, self.lights]

    # 벽: 왼쪽 한 줄은 밝게, 오른쪽 한 줄은 어둡게, 지붕 아래 한 줄은 그늘
    def wall(self, x0: int, y0: int, w: int, h: int, ramp: list[Color], shade_top: bool = True):
        m = rect(x0, y0, w, h)
        flat(self.c, m, ramp[1])
        for y in range(y0 + 1, y0 + h - 1):
            self.c.set(x0 + 1, y, ramp[0])
            self.c.set(x0 + w - 2, y, ramp[2])
        if shade_top:
            for x in range(x0 + 1, x0 + w - 1):
                self.c.set(x, y0 + 1, ramp[2])
        for x in range(x0 + 1, x0 + w - 1):
            self.c.set(x, y0 + h - 2, ramp[2] if h32(x, y0, 7) < 0.5 else ramp[1])
        return m

    def beams(self, x0: int, y0: int, w: int, h: int, col: Color = WOOD[2]):
        """반목조 벽의 나무 기둥(양 끝과 가로 띠)."""
        for y in range(y0 + 1, y0 + h - 1):
            self.c.set(x0 + 1, y, col)
            self.c.set(x0 + w - 2, y, col)
        for x in range(x0 + 1, x0 + w - 1):
            self.c.set(x, y0 + 1, col)

    def gable(self, cx: float, base_y: int, half: float, h: int, ramp: list[Color], shingles: bool = True):
        """세모 지붕: 왼쪽 면은 밝게, 오른쪽 면은 어둡게."""
        m: Mask = set()
        for j in range(h + 1):
            y = base_y - j
            hw = half * (1 - j / (h + 0.6))
            for x in range(int(math.floor(cx - hw)), int(math.ceil(cx + hw))):
                m.add((x, y))
        edges = edge(m)
        for (x, y) in m:
            if (x, y) in edges:
                self.c.set(x, y, OL)
            else:
                left = x + 0.5 < cx
                col = ramp[1] if left else ramp[2]
                if shingles and (base_y - y) % 3 == 1:
                    col = ramp[2] if left else ramp[3]
                if left and (x + 0.5) < cx - half * 0.55 and (base_y - y) % 3 != 1:
                    col = ramp[0]
                self.c.set(x, y, col)
        return m

    def slab(self, x0: int, y0: int, w: int, h: int, ramp: list[Color], stripes: bool = False):
        """평지붕·처마 같은 납작한 판."""
        m = rect(x0, y0, w, h)
        flat(self.c, m, ramp[1])
        for x in range(x0 + 1, x0 + w - 1):
            self.c.set(x, y0 + 1, ramp[0])
            if h > 3:
                self.c.set(x, y0 + h - 2, ramp[2])
            if stripes and (x - x0) % 4 < 2:
                for y in range(y0 + 1, y0 + h - 1):
                    self.c.set(x, y, ramp[2] if y > y0 + 1 else ramp[1])
        return m

    def window(self, x0: int, y0: int, w: int = 3, h: int = 3, cross: bool = True, frame: Color = OL):
        m = rect(x0, y0, w, h)
        flat(self.c, m, GLASS[1], outline=frame)
        inner = m - edge(m)
        for (x, y) in inner:
            self.c.set(x, y, GLASS[1] if (x + y) % 2 else GLASS[0])
            self.lights.set(x, y, LIT[1] if (x + y) % 2 else LIT[0])
            self.keep.add((x, y))
        if cross and w >= 5:
            mx_ = x0 + w // 2
            for y in range(y0 + 1, y0 + h - 1):
                self.c.set(mx_, y, frame)
                self.lights.set(mx_, y, LIT[2])
        if cross and h >= 5:
            my = y0 + h // 2
            for x in range(x0 + 1, x0 + w - 1):
                self.c.set(x, my, frame)
                self.lights.set(x, my, LIT[2])
        for (x, y) in edge(m):
            self.keep.add((x, y))
        return m

    def door(self, x0: int, y0: int, w: int, h: int, ramp: list[Color] = WOOD, round_top: bool = False, lit: bool = False):
        self.doors.append(x0 + w / 2)
        m = rect(x0, y0, w, h)
        if round_top and w >= 4:
            m -= {(x0, y0), (x0 + w - 1, y0)}
        flat(self.c, m, ramp[2])
        for y in range(y0 + 1, y0 + h):
            self.c.set(x0 + 1, y, ramp[1])
        if w >= 4:
            self.c.set(x0 + w - 2, y0 + h // 2 + 1, BRASS[1])
        if lit:
            for (x, y) in m - edge(m):
                self.lights.set(x, y, LIT[2] if y > y0 + 1 else LIT[1])
        return m

    def chimney(self, x0: int, y0: int, w: int, h: int, ramp: list[Color] = BRICK):
        self.chimneys.append((x0 + w / 2, y0))
        m = rect(x0, y0, w, h)
        flat(self.c, m, ramp[1])
        for x in range(x0, x0 + w):
            self.c.set(x, y0, OL)
        for y in range(y0 + 1, y0 + h):
            self.c.set(x0 + 1, y, ramp[0])
        self.c.set(x0 + w - 2, y0 + 2, ramp[2])
        return m

    def step(self, x0: int, y0: int, w: int):
        for x in range(x0, x0 + w):
            self.c.set(x, y0, STONE[2] if x % 2 else STONE[1])
            self.c.set(x, y0 + 1, STONE[3])


def ramp_shift(ramp: list[Color], k: int) -> list[Color]:
    return ramp[k:] + [ramp[-1]] * k


# ─── 콩 주민 ──────────────────────────────────────────────────────

VW, VH = 9, 12
VILLAGER_FRAMES = (
    "idle", "blink", "walk-a", "walk-b", "carry-a", "carry-b", "work-a", "work-b", "held", "sit", "cheer", "sleep",
)
# 주인공 콩이: 노란콩에 빨간 목도리를 둘렀다(야생에서 혼자 마을을 짓기 시작한 첫 주민)
HERO = S.BEAN
SCARF = [hexc("#ff9aa2"), hexc("#f2646f"), hexc("#c9435a")]


def draw_villager(c: Canvas, ox: int, ramp: list[Color], frame: str, speckle: bool, scarf: bool = False):
    """콩 주민 한 칸(9×12). 동그란 콩 몸통, 머리 위 새싹, 점 눈과 볼터치. scarf면 빨간 목도리를 두른 주인공 콩이."""
    lift = {"walk-b": 1, "carry-b": 1, "held": 1, "sit": -1, "sleep": -1, "cheer": 2}.get(frame, 0)
    cy = 7.6 - lift
    body = ellipse(ox + 4.5, cy, 3.55, 3.5)
    paint(c, body, ramp, (ox + 4.5, cy), (3.55, 3.5))
    top = min(y for (_, y) in body)
    # 새싹: 줄기와 잎 두 장
    stem_x = ox + 4
    c.set(stem_x, top - 1, SPROUT[2])
    if frame == "held":
        c.set(stem_x - 1, top - 2, SPROUT[1])
        c.set(stem_x - 2, top - 2, SPROUT[0])
        c.set(stem_x + 1, top - 2, SPROUT[1])
    elif frame == "sleep":
        # 잘 때는 잎이 축 처진다
        c.set(stem_x - 1, top - 1, SPROUT[1])
        c.set(stem_x + 1, top - 1, SPROUT[1])
        c.set(stem_x + 2, top - 1, SPROUT[0])
    else:
        c.set(stem_x + 1, top - 2, SPROUT[1])
        c.set(stem_x + 2, top - 2, SPROUT[0])
        c.set(stem_x - 1, top - 2, SPROUT[1])
        c.set(stem_x, top - 2, SPROUT[2])
    # 점박이 강낭콩
    if speckle:
        for (x, y) in ((ox + 2, int(cy) + 2), (ox + 6, int(cy) - 1), (ox + 5, int(cy) + 2)):
            if (x, y) in body and (x, y) not in edge(body):
                c.set(x, y, ramp[3])
    # 눈·볼
    ey = int(round(cy - 0.2))
    if frame in ("blink", "sleep"):
        c.set(ox + 3, ey, ramp[3])
        c.set(ox + 5, ey, ramp[3])
    else:
        c.set(ox + 3, ey, EYE)
        c.set(ox + 5, ey, EYE)
        if frame == "held":
            c.set(ox + 4, ey + 2, EYE)
        elif frame == "cheer":
            c.set(ox + 4, ey + 1, EYE)
    c.set(ox + 2, ey + 1, BLUSH)
    c.set(ox + 6, ey + 1, BLUSH)
    # 주인공의 빨간 목도리: 볼 아래 한 줄을 두르고, 오른쪽으로 매듭 끝이 살랑 나온다
    if scarf:
        sy = ey + 2
        rim = edge(body)
        xs = sorted(x for (x, y) in body if y == sy)
        if xs:
            for x in xs:
                c.set(x, sy, SCARF[2] if (x, sy) in rim else SCARF[0] if x == xs[0] + 1 else SCARF[1])
            tail = xs[-1] + 1
            c.set(tail, sy, SCARF[1])
            c.set(tail, sy + 1, SCARF[2])
            c.set(tail - 1, sy + 1, OL)
    # 발
    bottom = max(y for (_, y) in body)
    fy = bottom + 1
    feet = {
        "idle": (3, 5), "blink": (3, 5), "walk-a": (2, 6), "walk-b": (4,), "carry-a": (2, 6), "carry-b": (4,),
        "work-a": (3, 5), "work-b": (3, 5), "held": (3, 5), "sit": (2, 6), "cheer": (3, 5), "sleep": (2, 6),
    }[frame]
    for fx in feet:
        c.set(ox + fx, fy if fy < VH else VH - 1, OL)
        if frame == "held":
            c.set(ox + fx, min(VH - 1, fy), OL)
    # 팔: 꾸러미를 들 때와 들어 올려졌을 때는 위로
    if frame in ("carry-a", "carry-b", "held"):
        c.set(ox + 1, top + 1, OL)
        c.set(ox + 7, top + 1, OL)
        c.set(ox + 0, top, OL)
        c.set(ox + 8, top, OL)
    elif frame == "cheer":
        # 만세!
        c.set(ox + 1, top + 1, OL)
        c.set(ox + 7, top + 1, OL)
        c.set(ox + 0, top, OL)
        c.set(ox + 8, top, OL)
        c.set(ox + 0, top - 1, OL)
        c.set(ox + 8, top - 1, OL)
    elif frame in ("work-a", "work-b"):
        c.set(ox + 1, int(cy) + 1, OL)
    # 일할 때 드는 작은 망치
    if frame == "work-a":
        c.set(ox + 7, int(cy), WOOD[2])
        c.set(ox + 8, int(cy) - 1, WOOD[2])
        c.set(ox + 8, int(cy) - 2, METAL[2])
        c.set(ox + 7, int(cy) - 2, METAL[1])
    elif frame == "work-b":
        c.set(ox + 7, int(cy) + 1, WOOD[2])
        c.set(ox + 8, int(cy) + 1, WOOD[2])
        c.set(ox + 8, int(cy) + 2, METAL[2])
        c.set(ox + 8, int(cy), METAL[1])


def villager_sheet() -> Canvas:
    rows = [(ramp, row == 4, False) for row, ramp in enumerate(BEANS)] + [(HERO, False, True)]
    sheet = Canvas(VW * len(VILLAGER_FRAMES), VH * len(rows))
    for row, (ramp, speckle, scarf) in enumerate(rows):
        for i, frame in enumerate(VILLAGER_FRAMES):
            cell = Canvas(VW, VH)
            draw_villager(cell, 0, ramp, frame, speckle=speckle, scarf=scarf)
            for y in range(VH):
                for x in range(VW):
                    if cell.px[y][x] is not None:
                        sheet.px[row * VH + y][i * VW + x] = cell.px[y][x]
    return sheet


# ─── 원시 시대(모닥불·천막·통나무 의자) ───────────────────────────


def draw_campfire(f: int) -> Canvas:
    """모닥불(14×14) 세 칸: 장작 두 개를 엇갈려 놓고 불꽃이 일렁인다."""
    c = Canvas(14, 14)
    # 둥근 돌 테(밝은 돌을 한 줄로 늘어놓는다)
    for x in range(1, 13):
        c.set(x, 13, STONE[3])
        c.set(x, 12, STONE[1] if (x // 2) % 2 == 0 else STONE[2])
    c.set(0, 13, OL)
    c.set(13, 13, OL)
    for x in (1, 5, 9):
        c.set(x, 12, STONE[0])
    # 장작
    for i in range(9):
        c.set(3 + i, 11 - i // 4, WOOD[2])
        c.set(10 - i, 11 - i // 4, WOOD[3])
    c.set(3, 11, WOOD[1])
    c.set(10, 11, WOOD[1])
    # 불꽃(칸마다 모양이 조금씩 다르다)
    sway = [0, 1, -1][f]
    flame: Mask = set()
    for j in range(9):
        y = 10 - j
        hw = 3.6 * (1 - j / 9.5) ** 0.8
        cx = 7 + sway * (j / 9)
        for x in range(int(math.floor(cx - hw)), int(math.ceil(cx + hw))):
            flame.add((x, y))
    tip = (int(round(7 + sway)), 1 + (f == 2))
    flame.add(tip)
    for (x, y) in flame:
        dx = abs(x + 0.5 - (7 + sway * ((10 - y) / 9)))
        t = (10 - y) / 9
        if dx < 1.0 and t < 0.6:
            col = FIRE[0]
        elif dx < 1.8 and t < 0.75:
            col = FIRE[1]
        elif dx < 2.6:
            col = FIRE[2]
        else:
            col = FIRE[3]
        c.set(x, y, col)
    for (x, y) in edge(flame):
        if c.px[y][x] in (FIRE[2], FIRE[1]) and y < 8:
            c.set(x, y, FIRE[3])
    # 불티
    for (x, y) in [((3, 3), (11, 2)), ((11, 4), (2, 1)), ((4, 1), (10, 5))][f]:
        c.set(x, y, FIRE[1])
    return c


def draw_tent() -> Building:
    """천막(18×13): 민트 줄무늬 천, 열린 입구."""
    b = Building(18, 13)
    m: Mask = set()
    for j in range(12):
        y = 12 - j
        hw = 8.6 * (1 - j / 12.5)
        for x in range(int(math.floor(9 - hw)), int(math.ceil(9 + hw))):
            m.add((x, y))
    flat(b.c, m, MINT[1])
    for (x, y) in m - edge(m):
        col = MINT[0] if x < 9 else MINT[2]
        if (x // 3) % 2 == 0:
            col = PAPER[1] if x < 9 else PAPER[2]
        b.c.set(x, y, col)
    # 입구
    for j in range(7):
        y = 12 - j
        hw = 2.6 * (1 - j / 7.5)
        for x in range(int(math.floor(9.5 - hw)), int(math.ceil(9.5 + hw))):
            b.c.set(x, y, PLUM_DARK if j < 5 else MINT[3])
    b.c.set(9, 1, OL)
    b.c.set(9, 0, OL)
    b.c.set(10, 0, ROOF[2])
    b.c.set(11, 0, ROOF[2])
    for x in range(1, 17):
        b.c.set(x, 12, OL)
    return b


PLUM_DARK = hexc("#4a3f66")


def draw_log_seat() -> Building:
    """통나무 의자(12×5)."""
    b = Building(12, 5)
    m = rect(0, 1, 12, 4)
    flat(b.c, m, WOOD[2])
    for x in range(1, 11):
        b.c.set(x, 2, WOOD[1])
        b.c.set(x, 3, WOOD[2] if x % 4 else WOOD[3])
    flat(b.c, rect(0, 1, 3, 4), CHOCO[0])
    b.c.set(1, 2, WOOD[2])
    return b


def draw_signpost() -> Building:
    """갈림길 표지판(9×12)."""
    b = Building(9, 12)
    for y in range(3, 12):
        b.c.set(4, y, WOOD[3])
        b.c.set(3, y, WOOD[2] if y > 3 else WOOD[3])
    arrow = ["ooooooo.", "owwwwwwo", "owwwwwwo", "ooooooo."]
    stamp(b.c, 0, 1, arrow, {"o": OL, "w": WOOD[0]})
    b.c.set(2, 2, WOOD[2])
    b.c.set(4, 2, WOOD[2])
    stamp(b.c, 1, 6, ["oooooo.", ".wwwwwo", "oooooo."], {"o": OL, "w": PINK[1]})
    return b


# ─── 농경·마을 시대(오두막·콩밭·우물·빵집) ─────────────────────────


def draw_hut(variant: str) -> Building:
    """초가 오두막(20×18): 둥근 짚 지붕, 둥근 문. variant a/b는 벽 색과 창 자리가 다르다."""
    b = Building(20, 18)
    wall = PEACH if variant == "a" else LILACWALL
    b.wall(3, 9, 14, 9, wall)
    # 짚 지붕: 둥근 지붕에 세로 결
    roof = {(x, y) for (x, y) in ellipse(10, 10.5, 9.6, 8.6) if y <= 10}
    flat(b.c, roof, STRAW[1])
    for (x, y) in roof - edge(roof):
        col = STRAW[1]
        if x < 7:
            col = STRAW[0]
        if (x + (y // 3)) % 3 == 0:
            col = STRAW[2]
        if y == 10:
            col = STRAW[3] if x % 2 else STRAW[2]
        b.c.set(x, y, col)
    b.c.set(10, 1, STRAW[3])
    b.c.set(10, 0, OL)
    # 문과 창
    dx = 8 if variant == "a" else 5
    b.door(dx, 12, 4, 6, round_top=True)
    wx = 4 if variant == "a" else 12
    b.window(wx, 12, 3, 3, cross=False)
    return b


def draw_well() -> Building:
    """우물(12×15): 돌 우물 위에 작은 지붕과 두레박."""
    b = Building(12, 15)
    # 지붕
    b.gable(6, 3, 6.5, 3, ROOF)
    # 기둥
    for y in range(4, 10):
        b.c.set(1, y, WOOD[3])
        b.c.set(10, y, WOOD[3])
    # 도르래와 줄, 두레박
    b.c.set(5, 4, WOOD[2])
    b.c.set(6, 4, WOOD[2])
    for y in range(5, 8):
        b.c.set(6, y, PAPER[3])
    flat(b.c, rect(5, 7, 3, 2), METAL[1])
    # 돌 우물
    m = rect(0, 9, 12, 6)
    flat(b.c, m, STONE[1])
    for (x, y) in m - edge(m):
        col = STONE[1] if (x + (y % 2) * 2) % 4 else STONE[2]
        if y == 10:
            col = STONE[0]
        b.c.set(x, y, col)
    for x in range(1, 11):
        b.c.set(x, 9, OL if x in (1, 10) else STONE[3])
    return b


def draw_beanfield() -> Building:
    """콩밭(22×7): 두둑마다 콩 덩굴이 자란다."""
    b = Building(22, 7)
    for x in range(22):
        b.c.set(x, 6, DIRT[3])
        b.c.set(x, 5, DIRT[2] if x % 4 else DIRT[3])
        b.c.set(x, 4, DIRT[1] if x % 4 not in (0,) else DIRT[2])
    for i, x in enumerate(range(2, 21, 4)):
        h = 3 + (i % 2)
        for y in range(4 - h + 1, 4):
            b.c.set(x, y, LEAF[2])
        b.c.set(x - 1, 4 - h + 1, LEAF[1])
        b.c.set(x + 1, 4 - h + 2, LEAF[1])
        b.c.set(x + 1, 4 - h, LEAF[0])
        b.c.set(x - 1, 3, LEAF[3])
    b.c.set(0, 4, OL)
    b.c.set(21, 4, OL)
    return b


def draw_woodpile() -> Building:
    """장작더미와 도끼가 꽂힌 그루터기(15×9)."""
    b = Building(15, 9)
    # 통나무 마구리(동그라미) 다섯 개를 쌓는다
    for (cx, cy) in ((2.5, 6.5), (5.5, 6.5), (8.5, 6.5), (4, 3.6), (7, 3.6)):
        m = ellipse(cx, cy, 1.9, 1.9)
        flat(b.c, m, WOOD[0])
        b.c.set(int(cx), int(cy), WOOD[2])
    # 그루터기와 도끼
    flat(b.c, rect(11, 5, 4, 4), WOOD[2])
    b.c.set(12, 6, WOOD[1])
    b.c.set(13, 6, WOOD[1])
    for y in range(1, 5):
        b.c.set(12, y, WOOD[3])
    b.c.set(13, 1, METAL[1])
    b.c.set(13, 2, METAL[2])
    b.c.set(14, 1, METAL[2])
    return b


def draw_cottage(variant: str) -> Building:
    """작은 집(22×24): 박공지붕·굴뚝·창 둘. a는 분홍 지붕, b는 하늘 지붕."""
    b = Building(22, 24)
    wall = PEACH if variant == "a" else LILACWALL
    roof = ROOF if variant == "a" else SKYROOF
    if variant == "a":
        b.chimney(15, 3, 3, 7)
    else:
        b.chimney(4, 4, 3, 6, STONE)
    b.wall(2, 13, 18, 11, wall)
    b.gable(11, 13, 11.2, 10, roof)
    if variant == "a":
        b.door(9, 17, 4, 7)
        b.window(4, 16, 4, 4)
        b.window(15, 16, 4, 4)
    else:
        b.door(4, 17, 4, 7, ramp=CHOCO)
        b.window(10, 16, 4, 4)
        b.window(15, 16, 4, 4)
    b.window(10, 7, 3, 3, cross=False)
    return b


def draw_bakery() -> Building:
    """빵집(24×24): 초콜릿색 지붕, 큰 진열창, 빵 간판."""
    b = Building(24, 24)
    b.chimney(17, 2, 3, 8)
    b.wall(2, 12, 20, 12, WALL)
    b.gable(12, 12, 12.2, 9, CHOCO)
    # 차양
    aw = rect(2, 12, 20, 3)
    flat(b.c, aw, PINK[1])
    for x in range(3, 21):
        b.c.set(x, 13, PINK[1] if (x // 2) % 2 else PAPER[1])
    # 진열창(빵이 보인다)
    b.window(4, 16, 9, 5, cross=False)
    for (x, y, col) in ((6, 18, WOOD[1]), (7, 18, WOOD[1]), (9, 18, SUNNY[2]), (10, 18, SUNNY[2]), (8, 19, WOOD[2])):
        b.c.set(x, y, col)
    b.door(15, 16, 5, 8, lit=True)
    # 빵 간판
    stamp(b.c, 8, 6, [".ooo.", "owwwo", "owwwo", ".ooo."], {"o": OL, "w": SUNNY[1]})
    b.c.set(10, 7, WOOD[2])
    return b


def draw_noticeboard() -> Building:
    """게시판(10×13): 쪽지가 붙은 나무판."""
    b = Building(10, 13)
    for y in range(6, 13):
        b.c.set(1, y, WOOD[3])
        b.c.set(8, y, WOOD[3])
    m = rect(0, 2, 10, 7)
    flat(b.c, m, WOOD[1])
    b.gable(5, 2, 6, 2, MINTROOF, shingles=False)
    for (x, y, col) in ((2, 4, PAPER[0]), (3, 4, PAPER[0]), (2, 5, PAPER[1]), (3, 5, PAPER[1]), (5, 4, SUNNY[0]), (6, 4, SUNNY[0]),
                        (5, 5, SUNNY[1]), (7, 6, PINK[0]), (6, 6, PINK[0]), (6, 7, PINK[1])):
        b.c.set(x, y, col)
    return b


def draw_stall(variant: str) -> Building:
    """장터 가판대(18×15): 줄무늬 차양 아래 과일과 채소."""
    b = Building(18, 15)
    stripe = ROOF if variant == "a" else SKYROOF
    for y in range(4, 15):
        b.c.set(1, y, WOOD[3])
        b.c.set(16, y, WOOD[3])
    # 차양(둥근 끝)
    aw = rect(0, 2, 18, 4)
    flat(b.c, aw, stripe[1])
    for x in range(1, 17):
        on = (x // 3) % 2 == 0
        b.c.set(x, 3, stripe[0] if on else PAPER[0])
        b.c.set(x, 4, stripe[1] if on else PAPER[1])
    for x in range(0, 18, 3):
        b.c.set(x, 6, stripe[2])
        b.c.set(x + 1, 6, stripe[2])
    b.c.set(8, 1, OL)
    b.c.set(9, 1, OL)
    b.c.set(9, 0, SUNNY[2])
    # 판매대와 물건
    counter = rect(1, 10, 16, 5)
    flat(b.c, counter, WOOD[1])
    for x in range(2, 16):
        b.c.set(x, 11, WOOD[0])
        b.c.set(x, 13, WOOD[2] if x % 3 else WOOD[3])
    goods = [ROOF[2], LEAF[2], SUNNY[2], PINK[2], ROOF[1], LEAF[1]]
    for i, x in enumerate(range(3, 15, 2)):
        b.c.set(x, 9, goods[i % len(goods)])
        b.c.set(x + 1, 9, goods[(i + 2) % len(goods)])
        if i % 2 == 0:
            b.c.set(x, 8, goods[(i + 1) % len(goods)])
    return b


# ─── 읍내·왕국 시대(이층집·여관·다리·성) ───────────────────────────


def draw_house2(variant: str) -> Building:
    """이층집(24×30): 아래층은 돌, 위층은 나무 기둥 벽(조금 튀어나옴)."""
    b = Building(24, 30)
    roof = CHOCO if variant == "a" else MINTROOF
    upper = WALL if variant == "a" else MINTWALL
    b.chimney(16, 1, 3, 9, BRICK if variant == "a" else STONE)
    # 아래층(돌)
    lo = rect(2, 20, 20, 10)
    flat(b.c, lo, STONE[1])
    for (x, y) in lo - edge(lo):
        b.c.set(x, y, STONE[1] if ((x + (y // 2) * 3) % 5) else STONE[2])
    # 위층
    b.wall(1, 11, 22, 10, upper)
    b.beams(1, 11, 22, 10)
    for y in range(12, 20):
        b.c.set(12, y, WOOD[2])
    b.gable(12, 11, 12.4, 10, roof)
    b.window(4, 14, 5, 4)
    b.window(15, 14, 5, 4)
    if variant == "b":
        for x in range(4, 9):
            b.c.set(x, 18, PINK[2] if x % 2 else LEAF[2])
        for x in range(15, 20):
            b.c.set(x, 18, SUNNY[2] if x % 2 else LEAF[2])
    b.window(4, 23, 4, 4)
    b.door(14, 22, 5, 8, ramp=CHOCO if variant == "a" else WOOD)
    b.window(10, 5, 4, 4, cross=False)
    return b


def draw_inn() -> Building:
    """여관(30×28): 넓은 이층, 달 모양 간판, 등불."""
    b = Building(30, 28)
    b.chimney(5, 2, 3, 8)
    b.wall(1, 11, 28, 17, PEACH)
    b.beams(1, 11, 28, 9)
    for x in range(2, 28):
        b.c.set(x, 19, WOOD[2])
    b.gable(15, 11, 15.4, 10, LILACROOF)
    for wx in (4, 11, 19):
        b.window(wx, 13, 5, 4)
    b.window(4, 21, 5, 4)
    b.window(21, 21, 5, 4)
    b.door(12, 21, 6, 7, lit=True)
    # 달 간판
    for y in range(19, 21):
        b.c.set(9, y, OL)
    stamp(b.c, 7, 21, [".ooo.", "oyyyo", "oyyoo", ".ooo."], {"o": OL, "y": SUNNY[1]})
    b.c.set(9, 22, SUNNY[0])
    # 등불
    for (lx, ly) in ((10, 20), (19, 20)):
        b.c.set(lx, ly, ROOF[2])
        b.lights.set(lx, ly, LIT[0])
    return b


def draw_bridge() -> Building:
    """돌다리(40×18): 시냇물 위 아치 다리. 길 띠 위에 그대로 덮어 그린다."""
    b = Building(40, 18)
    # 물(아래 7줄)
    for y in range(11, 18):
        for x in range(40):
            col = WATER[1] if y < 13 else WATER[2] if y < 16 else WATER[3]
            if (x + y * 3) % 9 == 0 and y < 15:
                col = WATER[0]
            b.c.set(x, y, col)
    # 다리 몸체와 아치 두 개
    body = rect(2, 6, 36, 8)
    for (cx_) in (12, 28):
        body -= ellipse(cx_, 14.5, 5.2, 5.0)
    flat(b.c, body, STONE[1])
    for (x, y) in body - edge(body):
        b.c.set(x, y, STONE[1] if ((x + (y % 2) * 2) % 4) else STONE[2])
    # 상판(길이 이어진다)
    for x in range(0, 40):
        b.c.set(x, 6, STONE[3])
        b.c.set(x, 7, ROAD["summer"][1])
        b.c.set(x, 8, ROAD["summer"][2])
    # 난간
    for x in range(2, 38):
        b.c.set(x, 2, OL)
        b.c.set(x, 3, STONE[0])
    for x in range(2, 38, 5):
        for y in range(2, 6):
            b.c.set(x, y, STONE[2] if y > 2 else OL)
    for x in (1, 38):
        for y in range(1, 8):
            b.c.set(x, y, OL)
        b.c.set(x, 0, OL)
    return b


def draw_wall() -> Building:
    """성벽 한 칸(24×18): 톱니 모양 성가퀴와 돌 줄눈. 가로로 이어 붙인다."""
    b = Building(24, 18)
    m = rect(0, 4, 24, 14)
    for x in range(24):
        if (x // 4) % 2 == 0:
            m |= {(x, 1), (x, 2), (x, 3)}
    for (x, y) in m:
        col = STONE[1] if ((x + (y // 3) * 4) % 8) else STONE[2]
        if y % 3 == 0:
            col = STONE[2]
        b.c.set(x, y, col)
    for x in range(24):
        top = 1 if (x // 4) % 2 == 0 else 4
        b.c.set(x, top, OL)
        b.c.set(x, top + 1, STONE[0])
    for x in range(24):
        b.c.set(x, 17, STONE[3])
    return b


def draw_gate() -> Building:
    """성문(26×36): 원뿔 지붕 망루 둘 사이로 아치 문."""
    b = Building(26, 36)
    # 문 사이 벽
    mid = rect(6, 12, 14, 24)
    flat(b.c, mid, STONE[1])
    for (x, y) in mid - edge(mid):
        b.c.set(x, y, STONE[1] if ((x + (y // 3) * 3) % 6) else STONE[2])
    for x in range(6, 20):
        if (x // 2) % 2 == 0:
            b.c.set(x, 11, OL)
            b.c.set(x, 10, OL)
    arch = rect(9, 22, 8, 14) - {(9, 22), (16, 22), (9, 23), (16, 23)}
    flat(b.c, arch, PLUM_DARK)
    for x in range(10, 16, 2):
        for y in range(24, 36):
            b.c.set(x, y, WOOD[3])
    for y in range(26, 36, 3):
        for x in range(10, 16):
            b.c.set(x, y, WOOD[3])
    # 망루
    for tx in (0, 18):
        t = rect(tx, 10, 8, 26)
        flat(b.c, t, STONE[1])
        for (x, y) in t - edge(t):
            col = STONE[0] if x == tx + 1 else STONE[1] if ((x + (y // 3) * 3) % 6) else STONE[2]
            b.c.set(x, y, col)
        b.gable(tx + 4, 10, 4.8, 9, SKYROOF, shingles=False)
        b.window(tx + 3, 15, 2, 3, cross=False)
        b.window(tx + 3, 24, 2, 3, cross=False)
    # 깃발
    for y in range(0, 3):
        b.c.set(4, y, OL)
        b.c.set(22, y, OL)
    b.c.set(5, 0, PINK[2])
    b.c.set(6, 0, PINK[2])
    b.c.set(23, 0, PINK[2])
    b.c.set(24, 0, PINK[2])
    return b


def draw_castle() -> Building:
    """별빛 성(60×60): 가운데 큰 탑 꼭대기에 별, 양옆 원뿔 지붕 탑, 분홍 깃발."""
    b = Building(60, 60)
    # 양옆 탑
    for tx in (4, 45):
        t = rect(tx, 26, 11, 34)
        flat(b.c, t, LILACWALL[1])
        for (x, y) in t - edge(t):
            col = LILACWALL[0] if x == tx + 1 else LILACWALL[1] if ((x + (y // 3) * 3) % 7) else LILACWALL[2]
            b.c.set(x, y, col)
        b.gable(tx + 5.5, 26, 7.2, 13, SKYROOF)
        b.window(tx + 4, 31, 3, 4, cross=False)
        b.window(tx + 4, 42, 3, 4, cross=False)
        for y in range(9, 13):
            b.c.set(int(tx + 5), y, OL)
        b.c.set(int(tx + 6), 9, PINK[2])
        b.c.set(int(tx + 7), 9, PINK[2])
        b.c.set(int(tx + 6), 10, PINK[1])
    # 가운데 성채
    keep = rect(14, 30, 32, 30)
    flat(b.c, keep, LILACWALL[1])
    for (x, y) in keep - edge(keep):
        col = LILACWALL[0] if x == 15 else LILACWALL[1] if ((x + (y // 3) * 4) % 9) else LILACWALL[2]
        b.c.set(x, y, col)
    for x in range(14, 46):
        if (x // 3) % 2 == 0:
            for y in range(27, 30):
                b.c.set(x, y, LILACWALL[1] if y > 27 else OL)
            b.c.set(x, 28, LILACWALL[0])
    # 큰 탑
    tower = rect(23, 14, 14, 18)
    flat(b.c, tower, LILACWALL[1])
    for (x, y) in tower - edge(tower):
        b.c.set(x, y, LILACWALL[0] if x == 24 else LILACWALL[1])
    b.gable(30, 14, 9.2, 11, LILACROOF)
    b.window(28, 19, 4, 5, cross=False)
    # 꼭대기 별
    stamp(b.c, 27, 0, ["...o...", "..oyo..", "ooyyyoo", ".oyyyo.", "oyo.oyo", "oo...oo"],
          {"o": OL, "y": SUNNY[1]})
    for y in range(4, 5):
        b.c.set(30, y, SUNNY[2])
    # 정문과 창
    door = rect(25, 44, 10, 16) - {(25, 44), (34, 44), (25, 45), (34, 45)}
    flat(b.c, door, CHOCO[2])
    for y in range(46, 60):
        b.c.set(26, y, CHOCO[1])
        b.c.set(30, y, CHOCO[3])
    for (x, y) in door - edge(door):
        b.lights.set(x, y, LIT[2] if y > 47 else LIT[1])
    for wx in (17, 40):
        b.window(wx, 35, 4, 5, cross=False)
    b.window(18, 46, 4, 5, cross=False)
    b.window(39, 46, 4, 5, cross=False)
    # 분홍 휘장
    for (bx, by) in ((20, 31), (38, 31)):
        flat(b.c, rect(bx, by, 3, 6), PINK[1])
        b.c.set(bx + 1, by + 5, PINK[2])
    return b


# ─── 분야 건물(공부한 분야마다 하나씩 세워진다) ─────────────────────

SKYWALL = [hexc("#f6fbff"), hexc("#e3f1ff"), hexc("#c9e1fb"), hexc("#a9c9ef")]
PY_BLUE = hexc("#5b8fe0")
PY_YELLOW = hexc("#ffd24a")


def draw_school() -> Building:
    """파이썬 학당(26×32): 종탑이 있는 학교, 파랑·노랑 깃발."""
    b = Building(26, 32)
    # 종탑
    tower = rect(9, 6, 8, 12)
    flat(b.c, tower, WALL[1])
    for y in range(7, 17):
        b.c.set(10, y, WALL[0])
        b.c.set(15, y, WALL[2])
    opening = rect(11, 9, 4, 5)
    flat(b.c, opening, PLUM_DARK, outline=None)
    stamp(b.c, 11, 10, [".gg.", "gGGg", "gGGg"], {"g": GOLD[2], "G": GOLD[1]})
    b.c.set(12, 13, GOLD[3])
    b.gable(13, 6, 5.4, 5, SKYROOF, shingles=False)
    for y in range(0, 3):
        b.c.set(13, y, OL)
    b.c.set(14, 0, PY_BLUE)
    b.c.set(15, 0, PY_BLUE)
    b.c.set(14, 1, PY_YELLOW)
    b.c.set(15, 1, PY_YELLOW)
    # 본관
    b.wall(1, 18, 24, 14, WALL)
    b.gable(13, 18, 13.2, 7, SKYROOF)
    b.window(3, 21, 5, 5)
    b.window(18, 21, 5, 5)
    b.door(10, 23, 6, 9, ramp=CHOCO, round_top=True, lit=True)
    for x in range(9, 17):
        b.c.set(x, 22, PY_YELLOW if x % 2 else PY_BLUE)
    return b


def draw_clocktower() -> Building:
    """수학 시계탑(16×40): 둥근 시계판이 달린 높은 탑."""
    b = Building(16, 40)
    shaft = rect(3, 16, 10, 24)
    flat(b.c, shaft, STONE[1])
    for (x, y) in shaft - edge(shaft):
        col = STONE[0] if x == 4 else STONE[1] if ((x + (y // 3) * 3) % 6) else STONE[2]
        b.c.set(x, y, col)
    room = rect(2, 8, 12, 9)
    flat(b.c, room, LILACWALL[1])
    for y in range(9, 16):
        b.c.set(3, y, LILACWALL[0])
        b.c.set(12, y, LILACWALL[2])
    face = ellipse(8, 12.5, 3.6, 3.6)
    flat(b.c, face, PAPER[0])
    for (x, y) in ((8, 10), (8, 11), (8, 12), (9, 12), (10, 12)):
        b.c.set(x, y, OL)
    b.c.set(8, 15, PAPER[3])
    b.c.set(5, 12, PAPER[3])
    b.c.set(11, 12, PAPER[3])
    b.gable(8, 8, 7.6, 8, SKYROOF)
    b.c.set(8, 0, SUNNY[2])
    b.window(7, 20, 2, 4, cross=False)
    b.window(7, 27, 2, 4, cross=False)
    b.door(6, 34, 4, 6, round_top=True)
    return b


def draw_forge() -> Building:
    """도구 대장간(28×22): 빨갛게 빛나는 화덕, 높은 굴뚝, 바깥의 모루."""
    b = Building(28, 22)
    b.chimney(15, 0, 4, 10, STONE)
    base = rect(0, 9, 21, 13)
    flat(b.c, base, STONE[1])
    for (x, y) in base - edge(base):
        b.c.set(x, y, STONE[1] if ((x + (y // 2) * 3) % 5) else STONE[2])
    b.slab(0, 7, 22, 3, CHOCO)
    # 열린 작업장과 화덕
    shop = rect(3, 12, 10, 10) - {(3, 12), (12, 12)}
    flat(b.c, shop, PLUM_DARK)
    fire = rect(5, 16, 6, 4)
    flat(b.c, fire, STONE[3])
    for (x, y, col) in ((6, 17, FIRE[2]), (7, 17, FIRE[1]), (8, 17, FIRE[1]), (9, 17, FIRE[2]), (7, 18, FIRE[3]), (8, 18, FIRE[2])):
        b.c.set(x, y, col)
        b.lights.set(x, y, FIRE[1])
    for (x, y) in ((6, 13), (7, 14), (9, 13)):
        b.lights.set(x, y, alpha(FIRE[2], 150))
    # 렌치 간판
    stamp(b.c, 14, 12, ["o.o", "ooo", ".o.", ".o.", ".o."], {"o": METAL[3]})
    # 모루
    stamp(b.c, 21, 15, ["ooooooo", "ommmmmo", ".ommmo.", "..omo..", ".ooooo.", ".ommmo.", ".ooooo."],
          {"o": OL, "m": METAL[2]})
    b.c.set(22, 16, METAL[1])
    b.c.set(23, 16, METAL[1])
    return b


def draw_archive() -> Building:
    """데이터 기록관(30×28): 기둥 네 개, 책장, 막대그래프가 새겨진 박공."""
    b = Building(30, 28)
    # 안쪽 벽과 책장
    inner = rect(2, 13, 26, 13)
    flat(b.c, inner, LILACWALL[2])
    spines = [PINK[2], SKYROOF[2], MINTROOF[2], SUNNY[2], LILACROOF[2], ROOF[2]]
    for row in (15, 19):
        for x in range(4, 27):
            if x % 7 in (3, 4, 5):
                continue
            b.c.set(x, row, spines[(x + row) % len(spines)])
            b.c.set(x, row + 1, spines[(x + row) % len(spines)])
            b.c.set(x, row + 2, WOOD[2])
            b.lights.set(x, row, alpha(LIT[1], 210))
            b.lights.set(x, row + 1, alpha(LIT[2], 210))
    # 기둥
    for cx_ in (3, 10, 17, 24):
        col = rect(cx_, 12, 4, 14)
        flat(b.c, col, STONE[0])
        for y in range(13, 25):
            b.c.set(cx_ + 1, y, PAPER[0])
            b.c.set(cx_ + 2, y, STONE[1])
    # 들보와 박공
    b.slab(0, 10, 30, 3, STONE)
    b.gable(15, 10, 15.5, 7, STONE, shingles=False)
    for (x, h, col) in ((12, 2, MINTROOF[2]), (14, 3, SKYROOF[2]), (16, 4, PINK[2])):
        for y in range(9 - h, 9):
            b.c.set(x, y, col)
            b.c.set(x + 1, y, col)
    # 계단
    for x in range(0, 30):
        b.c.set(x, 26, STONE[1] if x % 3 else STONE[2])
        b.c.set(x, 27, STONE[3])
    return b


def draw_greenhouse() -> Building:
    """머신러닝 온실(30×20): 둥근 유리 지붕 아래 새싹이 자란다."""
    b = Building(30, 20)
    shape = rect(1, 8, 28, 12) | {(x, y) for (x, y) in ellipse(15, 9.5, 14, 8.6) if y <= 9}
    flat(b.c, shape, GLASS[1])
    for (x, y) in shape - edge(shape):
        col = GLASS[0] if (x + y) % 5 == 0 else GLASS[1]
        if x < 8 and y < 10:
            col = GLASS[0]
        b.c.set(x, y, col)
        b.keep.add((x, y))
    # 유리틀
    for (x, y) in shape - edge(shape):
        if (x - 1) % 5 == 0 or (y > 9 and (y - 10) % 4 == 0):
            b.c.set(x, y, METAL[2])
    # 안쪽 화분과 새싹(층층이 자라는 모델)
    for i, x in enumerate(range(4, 27, 4)):
        h = 2 + (i % 3)
        for y in range(18 - h, 18):
            b.c.set(x, y, LEAF[2])
        b.c.set(x - 1, 18 - h, LEAF[1])
        b.c.set(x + 1, 18 - h + 1, LEAF[0])
        b.c.set(x, 18, WOOD[2])
        b.c.set(x + 1, 18, WOOD[2])
        b.lights.set(x - 1, 18 - h - 1, alpha(LIT[1], 160))
    b.door(13, 13, 4, 7, ramp=METAL)
    for y in range(14, 19):
        b.c.set(14, y, GLASS[1])
        b.c.set(15, y, GLASS[0])
    return b


def draw_pagoda() -> Building:
    """딥러닝 층층탑(22×40): 네 층이 차곡차곡 쌓인 탑."""
    b = Building(22, 40)
    tiers = [(18, 9, ROOF), (15, 8, LILACROOF), (12, 8, ROOF), (9, 7, LILACROOF)]
    y = 40
    for i, (w, h, roof) in enumerate(tiers):
        x0 = 11 - w // 2
        body = rect(x0 + 1, y - h + 2, w - 2, h - 2)
        flat(b.c, body, PEACH[1])
        for yy in range(y - h + 3, y - 1):
            b.c.set(x0 + 2, yy, PEACH[0])
            b.c.set(x0 + w - 3, yy, PEACH[2])
        if i == 0:
            b.door(9, y - 6, 4, 6, ramp=CHOCO, lit=True)
        else:
            b.window(9, y - h + 4, 4, 3, cross=False)
        # 처마(양 끝이 살짝 들린다)
        eave = rect(x0 - 1, y - h, w + 2, 3)
        flat(b.c, eave, roof[1])
        for x in range(x0, x0 + w + 1):
            b.c.set(x, y - h + 1, roof[0] if x < 11 else roof[2])
        b.c.set(x0 - 2, y - h - 1, OL)
        b.c.set(x0 + w + 1, y - h - 1, OL)
        y -= h
    # 꼭대기 첨탑과 별
    for yy in range(y - 6, y):
        b.c.set(10, yy, GOLD[2])
        b.c.set(11, yy, GOLD[3])
    stamp(b.c, 8, y - 10, ["..o..", ".oyo.", "oyyyo", ".oyo.", "..o.."], {"o": OL, "y": SUNNY[1]})
    return b


def draw_postoffice() -> Building:
    """말씨 우체국(26×26): 말풍선 간판과 빨간 우체통."""
    b = Building(26, 26)
    b.wall(1, 12, 21, 14, SKYWALL)
    b.gable(11.5, 12, 12, 8, ROOF)
    # 말풍선 간판(점 세 개)
    stamp(b.c, 6, 4, [".ooooooooo.", "owwwwwwwwwo", "owbwwbwwbwo", "owwwwwwwwwo", ".oooo.oooo.", "....oo....."],
          {"o": OL, "w": PAPER[0], "b": SKYROOF[2]})
    b.window(3, 15, 5, 4)
    b.door(10, 16, 5, 10, lit=True)
    b.window(16, 15, 4, 4, cross=False)
    # 편지 봉투 그림
    stamp(b.c, 16, 21, ["ooooo", "oPPPo", "ooPoo", "ooooo"], {"o": OL, "P": PAPER[1]})
    # 우체통
    box = rect(22, 16, 4, 6)
    flat(b.c, box, ROOF[2])
    b.c.set(23, 17, ROOF[1])
    b.c.set(23, 18, OL)
    b.c.set(24, 18, OL)
    for y in range(22, 26):
        b.c.set(23, y, WOOD[3])
    return b


def draw_windmill() -> Building:
    """전기 풍차(22×34): 번개 무늬가 그려진 풍차 몸통. 날개는 따로 돈다."""
    b = Building(22, 34)
    body: Mask = set()
    for y in range(10, 34):
        t = (y - 10) / 24
        hw = 4 + 3 * t
        for x in range(int(math.floor(11 - hw)), int(math.ceil(11 + hw))):
            body.add((x, y))
    flat(b.c, body, WALL[1])
    for (x, y) in body - edge(body):
        t = (y - 10) / 24
        lx = 11 - (4 + 3 * t)
        col = WALL[0] if x < lx + 2 else WALL[2] if x > 11 + (4 + 3 * t) - 3 else WALL[1]
        b.c.set(x, y, col)
    b.gable(11, 11, 6.2, 6, SKYROOF, shingles=False)
    # 번개 무늬
    stamp(b.c, 9, 15, ["..oo", ".oyo", "oyo.", "oyyo", ".oyo", "..o."], {"o": OL, "y": PY_YELLOW})
    for (x, y) in ((10, 16), (10, 18), (11, 18), (11, 19)):
        b.lights.set(x, y, alpha(SUNNY[1], 220))
    b.window(9, 23, 3, 3, cross=False)
    b.door(9, 28, 4, 6, round_top=True)
    # 날개 축
    flat(b.c, rect(10, 8, 3, 3), WOOD[2])
    return b


def draw_windmill_blades(f: int) -> Canvas:
    """풍차 날개(30×30) 두 칸: 십자(+)와 엑스(×)."""
    c = Canvas(30, 30)
    cx, cy = 14.5, 14.5
    angles = [0, 90, 180, 270] if f == 0 else [45, 135, 225, 315]
    for a in angles:
        r = math.radians(a)
        dx, dy = math.cos(r), math.sin(r)
        px_, py_ = -dy, dx
        for t in range(2, 15):
            for s in range(-2, 3):
                x = int(round(cx + dx * t + px_ * s * 0.9))
                y = int(round(cy + dy * t + py_ * s * 0.9))
                if s == 0:
                    c.set(x, y, WOOD[3])
                elif t > 4:
                    c.set(x, y, PAPER[1] if (t + s) % 3 else PAPER[3])
    m = ellipse(cx + 0.5, cy + 0.5, 2, 2)
    flat(c, m, WOOD[2])
    # 날개 테두리를 또렷하게
    filled = {(x, y) for y in range(30) for x in range(30) if c.px[y][x] is not None}
    for (x, y) in edge(filled):
        if c.px[y][x] != WOOD[3]:
            c.set(x, y, OL)
    return c


def draw_workshop() -> Building:
    """임베디드 공방(26×26): 톱니바퀴 문장, 칩 모양 창, 깜빡이는 안테나."""
    b = Building(26, 26)
    b.wall(1, 11, 24, 15, METAL)
    # 톱니 지붕 두 칸
    for sx in (1, 13):
        tri = {(x, y) for x in range(sx, sx + 12) for y in range(5, 11) if (x - sx) >= (10 - y) * 2}
        flat(b.c, tri, MINTROOF[1])
        for (x, y) in tri - edge(tri):
            b.c.set(x, y, MINTROOF[0] if y < 8 else MINTROOF[2])
        # 톱니 지붕의 세로 유리면
        for y in range(7, 10):
            b.c.set(sx + 10, y, GLASS[1])
            b.keep.add((sx + 10, y))
    # 안테나와 불빛
    for y in range(0, 6):
        b.c.set(21, y, METAL[3])
    b.c.set(20, 0, ROOF[2])
    b.lights.set(20, 0, hexc("#ff6f6f"))
    # 톱니바퀴 문장
    gear = ellipse(7.5, 17.5, 3.4, 3.4)
    flat(b.c, gear, BRASS[1])
    for (x, y) in ((7, 13), (7, 21), (3, 17), (11, 17), (4, 14), (10, 14), (4, 20), (10, 20)):
        b.c.set(x, y, BRASS[2])
    b.c.set(7, 17, OL)
    b.c.set(8, 17, OL)
    # 칩 모양 창(다리 달린 사각형)
    b.window(15, 15, 6, 5, cross=False)
    for x in range(16, 20, 2):
        b.c.set(x, 14, METAL[3])
        b.c.set(x, 20, METAL[3])
    b.door(11, 19, 4, 7, ramp=METAL)
    return b


# ─── 마을 꾸미기(마을이 커지면 하나씩 생기는 소품) ─────────────────────


def draw_flowers() -> Building:
    """꽃밭(14×6): 나무 화단에 핀 꽃."""
    b = Building(14, 6)
    box = rect(0, 3, 14, 3)
    flat(b.c, box, WOOD[1])
    for x in range(1, 13):
        b.c.set(x, 4, WOOD[2])
    cols = [PINK[1], SUNNY[1], LILAC[1], PINK[2], SUNNY[2], ROOF[1]]
    for i, x in enumerate(range(1, 14, 2)):
        b.c.set(x, 2, LEAF[2])
        b.c.set(x, 1, cols[i % len(cols)])
        b.c.set(x + 1, 1 if i % 2 else 2, LEAF[1])
        if i % 2 == 0:
            b.c.set(x, 0, cols[(i + 2) % len(cols)])
    return b


def draw_mushroom() -> Building:
    """버섯 친구(14×13): 빨간 큰 버섯과 작은 갈색 버섯."""
    b = Building(14, 13)
    cap = {(x, y) for (x, y) in ellipse(6, 5.5, 5.8, 4.6) if y <= 5}
    flat(b.c, cap, ROOF[2])
    for (x, y) in cap - edge(cap):
        b.c.set(x, y, ROOF[1] if x < 5 else ROOF[2])
    for (x, y) in ((3, 3), (7, 2), (8, 4), (4, 5)):
        b.c.set(x, y, PAPER[0])
    stem = rect(4, 6, 5, 7)
    flat(b.c, stem, PAPER[1])
    for y in range(7, 12):
        b.c.set(5, y, PAPER[0])
    b.c.set(5, 8, OL)
    b.c.set(7, 8, OL)
    small = {(x, y) for (x, y) in ellipse(11.5, 8.5, 2.6, 2.2) if y <= 8}
    flat(b.c, small, CHOCO[1])
    flat(b.c, rect(10, 9, 3, 4), PAPER[1])
    return b


def draw_fence() -> Building:
    """나무 울타리(16×7): 하얀 말뚝 울타리."""
    b = Building(16, 7)
    for x in range(0, 16, 3):
        post = rect(x, 1, 3, 6)
        flat(b.c, post, PAPER[1])
        b.c.set(x + 1, 0, OL)
        b.c.set(x + 1, 1, PAPER[0])
    for x in range(16):
        if b.c.px[3][x] in (None, OL) or x % 3 == 0:
            b.c.set(x, 3, PAPER[2])
            b.c.set(x, 4, OL if x % 3 == 0 else PAPER[3])
    return b


def draw_bench() -> Building:
    """벤치(12×7)."""
    b = Building(12, 7)
    flat(b.c, rect(0, 0, 12, 3), WOOD[1])
    for x in range(1, 11):
        b.c.set(x, 1, WOOD[0])
    flat(b.c, rect(0, 3, 12, 2), WOOD[2])
    for y in range(5, 7):
        b.c.set(1, y, WOOD[3])
        b.c.set(10, y, WOOD[3])
    return b


def draw_lamp() -> Building:
    """가로등(5×17): 밤이면 불이 켜진다."""
    b = Building(5, 17)
    for y in range(5, 17):
        b.c.set(2, y, PLUM_DARK)
    b.c.set(1, 16, PLUM_DARK)
    b.c.set(3, 16, PLUM_DARK)
    head = rect(0, 1, 5, 5)
    flat(b.c, head, PLUM_DARK)
    for (x, y) in ((1, 2), (2, 2), (3, 2), (1, 3), (2, 3), (3, 3), (1, 4), (2, 4), (3, 4)):
        b.c.set(x, y, LIT[1] if y > 2 else LIT[0])
        b.lights.set(x, y, LIT[0])
        b.keep.add((x, y))
    b.c.set(2, 0, OL)
    return b


def draw_pond() -> Building:
    """작은 연못(28×8): 연잎과 부들, 물가의 낚싯대."""
    b = Building(28, 8)
    water = ellipse(15, 5.2, 12.5, 2.9)
    flat(b.c, water, WATER[1], outline=STONE[3])
    for (x, y) in water - edge(water):
        b.c.set(x, y, WATER[0] if y < 4 else WATER[1] if y < 6 else WATER[2])
    for (x, y) in ((10, 5), (11, 5), (19, 4), (20, 4), (20, 5)):
        b.c.set(x, y, LEAF[1])
    b.c.set(11, 4, PINK[1])
    for (x, h) in ((25, 5), (26, 4), (24, 3)):
        for y in range(6 - h, 6):
            b.c.set(x, y, LEAF[3])
        b.c.set(x, 5 - h, CHOCO[2])
    # 낚싯대와 낚싯줄
    for i in range(7):
        b.c.set(1 + i, 3 - i // 3, WOOD[3])
    for y in range(2, 5):
        b.c.set(8, y, PAPER[3])
    return b


def draw_swing(f: int) -> Canvas:
    """그네(16×18) 두 칸: 콩 주민이 앞뒤로 그네를 탄다."""
    c = Canvas(16, 18)
    for i in range(17):
        c.set(1 + i // 6, 17 - i, WOOD[3])
        c.set(14 - i // 6, 17 - i, WOOD[3])
    for x in range(2, 14):
        c.set(x, 1, WOOD[2])
        c.set(x, 0, OL)
    sx = 6 if f == 0 else 9
    for y in range(2, 13):
        lx = 6 + (sx - 6) * (y - 2) / 10
        c.set(int(round(lx)), y, PAPER[3])
        c.set(int(round(lx)) + 3, y, PAPER[3])
    flat(c, rect(sx - 1, 13, 6, 2), WOOD[1])
    # 탄 주민(노란콩)
    cell = Canvas(VW, VH)
    draw_villager(cell, 0, BEANS[1], "sit" if f == 0 else "held", speckle=False)
    for y in range(VH):
        for x in range(VW):
            if cell.px[y][x] is not None and 0 <= y + 3 < 18:
                c.set(sx - 2 + x, y + 2, cell.px[y][x])
    return c


def draw_telescope() -> Building:
    """망원경(12×13): 삼발이 위 놋쇠 망원경."""
    b = Building(12, 13)
    for i in range(8):
        b.c.set(5 - i // 2, 6 + i, WOOD[3])
        b.c.set(6 + i // 2, 6 + i, WOOD[3])
        b.c.set(6, 6 + i, WOOD[2])
    tube = [(1, 5), (2, 4), (3, 4), (4, 3), (5, 3), (6, 2), (7, 2), (8, 1), (9, 1), (10, 0)]
    for (x, y) in tube:
        b.c.set(x, y, BRASS[1])
        b.c.set(x, y + 1, BRASS[2])
    b.c.set(10, 0, OL)
    b.c.set(11, 0, OL)
    b.c.set(11, 1, OL)
    b.c.set(1, 6, OL)
    b.c.set(0, 5, OL)
    return b


def draw_balloon() -> Canvas:
    """열기구(16×24): 줄무늬 풍선 아래 바구니에 콩 주민."""
    c = Canvas(16, 24)
    env = ellipse(8, 8, 7.4, 7.6) | {(x, y) for x in range(5, 11) for y in range(14, 17) if abs(x + 0.5 - 8) < 3.6 - (y - 14) * 0.6}
    flat(c, env, PINK[1])
    stripes = [PINK[1], SUNNY[1], MINTROOF[1], SKYROOF[1]]
    for (x, y) in env - edge(env):
        i = int((x - 0.5) / 3.2) % len(stripes)
        col = stripes[i]
        if x < 6 and y < 9:
            col = PAPER[0] if (x + y) % 4 == 0 else col
        c.set(x, y, col)
    for y in range(17, 19):
        c.set(6, y, WOOD[3])
        c.set(9, y, WOOD[3])
    basket = rect(5, 19, 6, 5)
    flat(c, basket, WOOD[1])
    for x in range(6, 10):
        c.set(x, 21, WOOD[2])
    c.set(7, 18, BEANS[0][1])
    c.set(8, 18, BEANS[0][1])
    c.set(7, 17, BEANS[0][2])
    c.set(8, 17, EYE)
    return c


# ─── 계절 나무·덤불·길 ──────────────────────────────────────────


def draw_round_tree(season: str) -> Canvas:
    """둥근 나무(16×22). 봄 꽃, 여름 초록, 가을 단풍, 겨울 눈."""
    c = Canvas(16, 22)
    trunk = rect(6, 13, 4, 9)
    flat(c, trunk, WOOD[2])
    for y in range(14, 21):
        c.set(7, y, WOOD[1])
    pal = CANOPY[season]
    blobs = [(8, 8, 7.2, 6.6), (4.5, 10, 4, 3.6), (11.5, 10, 4, 3.6), (8, 4, 5, 4)]
    m: Mask = set()
    for (cx_, cy_, rx, ry) in blobs:
        m |= ellipse(cx_, cy_, rx, ry)
    m = {(x, y) for (x, y) in m if 0 <= x < 16 and 0 <= y < 22}
    paint(c, m, pal, (7, 6), (8, 7.5))
    dots = {"spring": [PAPER[0], PINK[0]], "summer": [LEAF[0], ROOF[1]], "autumn": [SUNNY[1], ROOF[2]], "winter": [WHITE, SNOW[2]]}[season]
    for (x, y) in m - edge(m):
        r = h32(x, y, 41)
        if r < 0.09:
            c.set(x, y, dots[0])
        elif r < 0.14:
            c.set(x, y, dots[1])
    return c


def draw_pine(season: str) -> Canvas:
    """뾰족 나무(13×24): 세 겹 잎. 겨울엔 눈이 얹힌다."""
    c = Canvas(13, 24)
    flat(c, rect(5, 19, 3, 5), WOOD[2])
    pal = PINE[season]
    layers = [(6.5, 18, 6.4, 7), (6.5, 13, 5.2, 7), (6.5, 8, 3.9, 7)]
    for (cx_, base, half, h) in layers:
        m: Mask = set()
        for j in range(h):
            y = base - j
            hw = half * (1 - j / (h + 0.4))
            for x in range(int(math.floor(cx_ - hw)), int(math.ceil(cx_ + hw))):
                m.add((x, y))
        flat(c, m, pal[1])
        for (x, y) in m - edge(m):
            c.set(x, y, pal[0] if x < cx_ - 1 else pal[1] if x < cx_ + 1.5 else pal[2])
        for x in range(int(cx_ - half) + 1, int(cx_ + half)):
            if c.px[base][x] is not None and c.px[base][x] != OL:
                c.set(x, base, pal[3])
    c.set(6, 0, OL)
    if season == "winter":
        return snowify(c)
    return c


def draw_bush(season: str) -> Canvas:
    """덤불(11×7)."""
    c = Canvas(11, 7)
    m = (ellipse(3.5, 4, 3.4, 3) | ellipse(7.5, 4.2, 3.4, 2.8) | ellipse(5.5, 2.8, 3, 2.6))
    m = {(x, y) for (x, y) in m if 0 <= y < 7 and 0 <= x < 11}
    pal = CANOPY[season] if season != "summer" else LEAF
    if season == "autumn":
        pal = [hexc("#ffe0a0"), hexc("#f6b25e"), hexc("#dd8a48"), hexc("#b86a3d")]
    paint(c, m, pal, (5, 3), (5.5, 3.5))
    if season == "spring":
        c.set(4, 2, PINK[2])
        c.set(7, 3, PAPER[0])
    return c


# ─── 야생: 콩이의 큰 나무, 바위, 큰 바위, 수정 바위, 풀, 들꽃 ───────────


ROCKY = S.ROCK
MOSS = [hexc("#d9f5a6"), hexc("#a8dc78"), hexc("#7bbd5c"), hexc("#5b9a4e")]
CRYSTAL = [hexc("#f2fffb"), hexc("#b8f5e4"), hexc("#7fdcc8"), hexc("#4fb3a6")]
CRYSTAL_LILAC = [hexc("#faf4ff"), hexc("#dccbff"), hexc("#b79cf2"), hexc("#8f75d1")]
BARK = [hexc("#e2b483"), hexc("#c48b5c"), hexc("#9e6942"), hexc("#734a31")]
HOLLOW = hexc("#4a3226")

BIGTREE_W, BIGTREE_H = 34, 42


def draw_bigtree(season: str | None) -> Canvas:
    """콩이의 큰 나무(34×42): 뭉게뭉게 잎 아래 굵은 줄기, 뿌리 사이에 동그란 나무 구멍 집.
    season이 None이면 밤 불빛 칸(구멍 집이 따뜻하게 빛난다)."""
    c = Canvas(BIGTREE_W, BIGTREE_H)
    door = {(x, y) for y in range(33, 41) for x in range(14, 20)} - {(14, 33), (19, 33), (14, 34), (19, 34)}
    if season is None:
        for (x, y) in door - edge(door):
            c.set(x, y, LIT_GLOW[1] if y > 36 else LIT_GLOW[0])
        return c
    # 줄기와 뿌리
    trunk: Mask = set()
    for y in range(18, 42):
        spread = max(0, y - 35)
        for x in range(12 - spread - (1 if y == 41 else 0), 22 + spread + (1 if y == 41 else 0)):
            trunk.add((x, y))
    flat(c, trunk, BARK[2])
    for y in range(18, 42):
        xs = sorted(x for (x, yy) in trunk if yy == y)
        w = len(xs)
        for i, x in enumerate(xs):
            if (x, y) in edge(trunk):
                continue
            c.set(x, y, BARK[0] if i <= 1 else BARK[1] if i < w * 0.5 else BARK[2] if i < w - 2 else BARK[3])
    for (x, y) in ((14, 28), (14, 29), (19, 31), (19, 32), (20, 26), (13, 35)):
        c.set(x, y, BARK[3])
    # 나무 구멍 문(둥근 아치)
    flat(c, door, HOLLOW)
    for (x, y) in door - edge(door):
        c.set(x, y, hexc("#5c4030") if y < 36 else HOLLOW)
    c.set(18, 38, BRASS[1])
    # 잎 뭉치(계절): 아래로 늘어진 뭉게구름 모양
    pal = CANOPY[season]
    blobs = [
        (17, 11, 13.6, 9.2), (6.2, 16.5, 5.8, 5.2), (27.8, 16.5, 5.8, 5.2),
        (10.5, 20.5, 5.6, 4.2), (23.5, 20.5, 5.6, 4.2), (17, 4.8, 8.6, 4.8), (9, 7.5, 6, 5), (25, 7.5, 6, 5),
    ]
    m: Mask = set()
    for (cx_, cy_, rx, ry) in blobs:
        m |= ellipse(cx_, cy_, rx, ry)
    m = {(x, y) for (x, y) in m if 0 <= x < BIGTREE_W and 0 <= y < 26}
    paint(c, m, pal, (13, 8), (16, 12))
    dots = {"spring": [PAPER[0], PINK[0]], "summer": [LEAF[0], ROOF[1]], "autumn": [SUNNY[1], ROOF[2]], "winter": [WHITE, SNOW[2]]}[season]
    for (x, y) in m - edge(m):
        r = h32(x, y, 77)
        if r < 0.06:
            c.set(x, y, dots[0])
        elif r < 0.1:
            c.set(x, y, dots[1])
    # 잎 사이로 보이는 가지 끝
    for (x, y) in ((16, 22), (17, 23), (18, 22)):
        if (x, y) in m and (x, y) not in edge(m):
            c.set(x, y, BARK[2])
    if season == "winter":
        # 뿌리 위에 쌓인 눈
        for x in range(5, 30):
            if 13 <= x <= 20:
                continue
            ys = [y for y in range(36, 42) if opaque(c, x, y)]
            if ys and h32(x, 3, 9) < 0.8:
                c.set(x, ys[0], SNOW[1])
    return c



def draw_rock() -> Building:
    """작은 바위(12×7): 돌을 캐는 곳."""
    b = Building(12, 7)
    m = ellipse(6, 6.2, 5.8, 5.4)
    m = {(x, y) for (x, y) in m if 0 <= y < 7}
    paint(b.c, m, ROCKY, (6, 6.2), (5.8, 5.4))
    b.c.set(4, 2, WHITE)
    b.c.set(8, 4, ROCKY[3])
    b.c.set(9, 4, ROCKY[3])
    for x in (5, 6, 7):
        if opaque(b.c, x, 1) and b.c.px[1][x] != OL:
            b.c.set(x, 1, MOSS[1])
    return b


def draw_boulder() -> Building:
    """큰 바위(20×13): 돌을 캐는 곳. 이끼가 덮였고 금이 갔다."""
    b = Building(20, 13)
    m = ellipse(10, 12.4, 9.8, 11.6) | ellipse(15.5, 11.5, 4.5, 5)
    m = {(x, y) for (x, y) in m if 0 <= y < 13 and 0 <= x < 20}
    paint(b.c, m, ROCKY, (9, 11), (10, 11.5))
    for (x, y) in ((7, 6), (8, 7), (8, 8), (9, 9), (10, 9), (13, 5), (14, 6)):
        b.c.set(x, y, ROCKY[3])
    rim = edge(m)
    for (x, y) in m - rim:
        top = min(yy for (xx, yy) in m if xx == x)
        if y <= top + 1 and 5 <= x <= 14:
            b.c.set(x, y, MOSS[0] if (x + y) % 3 == 0 else MOSS[1])
    b.c.set(4, 5, WHITE)
    b.c.set(5, 4, WHITE)
    return b


def draw_crystal_rock() -> Building:
    """수정 바위(16×16): 숲을 꾸미는 바위(캐지 않는다). 밤에는 수정이 은은하게 빛난다."""
    b = Building(16, 16)
    base = ellipse(8, 15.5, 8, 5.5)
    base = {(x, y) for (x, y) in base if 0 <= y < 16 and 0 <= x < 16}
    paint(b.c, base, ROCKY, (7, 15), (8, 6))
    shards: Mask = set()

    def shard(mid: int, top: int, half: int, bottom: int, ramp: list[Color]):
        for y in range(top, bottom + 1):
            k = y - top
            hw = min(half, k)
            for x in range(mid - hw, mid + hw + 1):
                if k == 0 and x != mid:
                    continue
                b.c.set(x, y, ramp[0] if x < mid else ramp[1] if x == mid else ramp[2])
                b.lights.set(x, y, ramp[0] if x <= mid else ramp[1])
                b.keep.add((x, y))
                shards.add((x, y))

    shard(4, 6, 1, 11, CRYSTAL_LILAC)
    shard(12, 4, 1, 11, CRYSTAL)
    shard(8, 0, 2, 11, CRYSTAL)
    for (x, y) in ring_of(shards):
        if 0 <= x < 16 and 0 <= y < 16 and (x, y) not in base - edge(base):
            b.c.set(x, y, OL)
    b.c.set(7, 3, WHITE)
    b.c.set(7, 4, WHITE)
    b.lights.set(7, 3, WHITE)
    return b


def ring_of(mask: Mask) -> Mask:
    out: Mask = set()
    for (x, y) in mask:
        for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + ddx, y + ddy)
            if q not in mask:
                out.add(q)
    return out


GRASS = {
    "spring": [hexc("#d6f7b0"), hexc("#9fdc7c"), hexc("#6fbf62")],
    "summer": [hexc("#c6f29a"), hexc("#8fd46a"), hexc("#5eae55")],
    "autumn": [hexc("#f6e3a0"), hexc("#ddc072"), hexc("#b99a52")],
    "winter": [hexc("#ffffff"), hexc("#dfe9f7"), hexc("#9fc4a8")],
}


def draw_grass(season: str) -> Canvas:
    """풀 포기(9×5)."""
    c = Canvas(9, 5)
    pal = GRASS[season]
    blades = [(1, 2), (2, 0), (3, 1), (4, 3), (5, 0), (6, 2), (7, 1)]
    for (x, top) in blades:
        for y in range(top, 5):
            c.set(x, y, pal[0] if y == top else pal[1] if y < 3 else pal[2])
    if season == "spring":
        c.set(5, 0, PINK[1])
    return c


FLOWER_COLORS = {
    "spring": [PINK[1], PAPER[0], PINK[2]],
    "summer": [SUNNY[2], LILAC[2], WHITE],
    "autumn": [ROOF[2], SUNNY[2], ROOF[1]],
}


def draw_wildflowers(season: str) -> Canvas:
    """들꽃 무더기(11×7). 겨울엔 꽃이 지고 눈 쌓인 풀만 남는다."""
    c = Canvas(11, 7)
    pal = GRASS[season]
    for (x, top) in ((1, 4), (3, 2), (4, 4), (6, 3), (7, 1), (9, 3), (10, 5)):
        for y in range(top, 7):
            c.set(x, y, pal[1] if y < 5 else pal[2])
    if season == "winter":
        for x in (1, 3, 4, 6, 7, 9):
            ys = [y for y in range(7) if c.px[y][x] is not None]
            if ys:
                c.set(x, ys[0], WHITE)
        return c
    cols = FLOWER_COLORS[season]
    for i, (x, y) in enumerate(((3, 1), (7, 0), (9, 2), (1, 3))):
        col = cols[i % len(cols)]
        for (dx, dy) in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)):
            if 0 <= x + dx < 11 and 0 <= y + dy < 7:
                c.set(x + dx, y + dy, col)
        c.set(x, y, SUNNY[1] if col != SUNNY[2] else WHITE)
    return c


def draw_scaffold() -> Canvas:
    """공사장 비계 무늬(8×8): 위 두 줄은 발판, 왼쪽 한 줄은 기둥. 가로·세로로 이어 붙여 쓴다."""
    c = Canvas(8, 8)
    for x in range(8):
        c.set(x, 0, WOOD[1])
        c.set(x, 1, WOOD[3])
    for y in range(2, 8):
        c.set(0, y, WOOD[2])
    c.set(0, 1, WOOD_EDGE)
    return c


def draw_sparkle(f: int) -> Canvas:
    c = Canvas(5, 5)
    rows = ["..y..", "..y..", "yywyy", "..y..", "..y.."] if f == 0 else ["y...y", ".y.y.", "..w..", ".y.y.", "y...y"]
    stamp(c, 0, 0, rows, {"y": SUNNY[1], "w": WHITE})
    return c


# ─── 숲 동물(토끼·새·나비): 칸마다 속 칠한 칸을 정하고 바깥에 1px 외곽선을 두른다 ─────


FUR = [
    [WHITE, hexc("#f6f2fb"), hexc("#ddd6ea"), hexc("#b8afcf")],  # 흰 토끼
    [hexc("#fbe8d2"), hexc("#e9c39a"), hexc("#cf9c6e"), hexc("#a8774f")],  # 갈색 토끼
]
PLUME = [
    [hexc("#dcefff"), hexc("#97cbf5"), hexc("#669ddd"), hexc("#4775b8")],  # 파랑새
    [hexc("#ffe3d8"), hexc("#ffa58f"), hexc("#ec705f"), hexc("#bd4f48")],  # 울새
]
WING = [
    [hexc("#fff6c2"), hexc("#ffdc5c"), hexc("#e9a92c")],  # 노랑나비
    [hexc("#ffeaf3"), hexc("#ffb6d3"), hexc("#e982ab")],  # 분홍나비
]


def outlined(c: Canvas, ox: int, oy: int, cells: dict[tuple[int, int], Color], w: int, h: int):
    """속 칠한 칸들을 칸(ox, oy) 안에 그리고, 바깥 테두리를 외곽선으로 두른다(칸 밖으로는 넘치지 않는다)."""
    for (x, y), col in cells.items():
        if 0 <= x < w and 0 <= y < h:
            c.set(ox + x, oy + y, col)
    for (x, y) in ring_of(set(cells)):
        if 0 <= x < w and 0 <= y < h and (x, y) not in cells:
            c.set(ox + x, oy + y, OL)


def shaded(mask: Mask, ramp: list[Color], cx: float, cy: float, rx: float, ry: float) -> dict[tuple[int, int], Color]:
    out: dict[tuple[int, int], Color] = {}
    for (x, y) in mask:
        i = S.light_at(x, y, cx, cy, rx, ry)
        out[(x, y)] = ramp[0] if i > 0.7 else ramp[1] if i > 0.2 else ramp[2]
    return out


def draw_rabbit(c: Canvas, ox: int, oy: int, fur: list[Color], frame: str):
    """토끼 한 칸(10×9, 오른쪽을 본다): sit · blink · hop-a(웅크림) · hop-b(뛰어오름) · eat(풀 오물오물)."""
    stamp(c, ox, oy, RABBIT_ROWS[frame], {
        "o": OL, "a": fur[0], "b": fur[1], "c": fur[2], "p": PINK[1], "e": EYE, "n": BLUSH, "t": WHITE,
        "g": LEAF[2], "G": LEAF[1],
    })


RABBIT_ROWS = {
    "sit": [
        "......o.o.",
        ".....oaoao",
        ".....opopo",
        "....oaaaao",
        "..ooaaaeao",
        ".oaaaaaaan",
        "otabaaaao.",
        "oabbbbbco.",
        ".oooooooo.",
    ],
    "blink": [
        "......o.o.",
        ".....oaoao",
        ".....opopo",
        "....oaaaao",
        "..ooaaacao",
        ".oaaaaaaan",
        "otabaaaao.",
        "oabbbbbco.",
        ".oooooooo.",
    ],
    "hop-a": [
        "..........",
        "....oo....",
        "...opaoo..",
        "....ooaao.",
        "..ooaaaeao",
        ".oaaaaaaan",
        "otabaaaao.",
        "oabbbbbco.",
        ".oooooooo.",
    ],
    "hop-b": [
        "...oo.....",
        "..opaoo...",
        "...ooaaao.",
        "..ooaaaeao",
        ".oaaaaaaan",
        "otaaaaaao.",
        ".obbbbbo..",
        "obo...obo.",
        "oo.....oo.",
    ],
    "eat": [
        "..........",
        "..........",
        "..ooo.....",
        ".oaapoo...",
        "otaaaaaoo.",
        "oaaaaaaaao",
        "oabbaaaeao",
        ".obbbbaaan",
        "..ooooooGg",
    ],
}


RABBIT_FRAMES = ("sit", "blink", "hop-a", "hop-b", "eat")


def rabbit_sheet() -> Canvas:
    W, H = 10, 9
    c = Canvas(W * len(RABBIT_FRAMES), H * len(FUR))
    for row, fur in enumerate(FUR):
        for i, f in enumerate(RABBIT_FRAMES):
            draw_rabbit(c, i * W, row * H, fur, f)
    return c


def draw_bird(c: Canvas, ox: int, oy: int, plume: list[Color], frame: str):
    """작은 새 한 칸(7×6, 오른쪽을 본다): perch · peck(콕콕) · fly-a(날개 위) · fly-b(날개 아래)."""
    stamp(c, ox, oy, BIRD_ROWS[frame], {
        "o": OL, "p": plume[0], "P": plume[1], "C": plume[2], "W": CREAM_BELLY, "e": EYE, "k": SUNNY[2],
    })


BIRD_ROWS = {
    "perch": [
        "..ooo..",
        ".oPPPo.",
        "oPPPeok",
        "oCPWWo.",
        ".oCWo..",
        "..k.k..",
    ],
    "peck": [
        ".......",
        ".ooo...",
        "oPPPoo.",
        "oCPPPeo",
        ".oCWWPk",
        "..k.oo.",
    ],
    "fly-a": [
        "..oo...",
        ".oPpo..",
        "oCPPoo.",
        "oCPPPeo",
        ".oCWWok",
        "..ooo..",
    ],
    "fly-b": [
        ".......",
        "...oo..",
        "ooPPPoo",
        "oCPPPek",
        ".oCWWo.",
        ".oCo...",
    ],
}


CREAM_BELLY = hexc("#fff6e6")
BIRD_FRAMES = ("perch", "peck", "fly-a", "fly-b")


def bird_sheet() -> Canvas:
    W, H = 7, 6
    c = Canvas(W * len(BIRD_FRAMES), H * len(PLUME))
    for row, plume in enumerate(PLUME):
        for i, f in enumerate(BIRD_FRAMES):
            draw_bird(c, i * W, row * H, plume, f)
    return c


def butterfly_sheet() -> Canvas:
    """나비(5×4) 두 칸: 날개를 편 칸, 접은 칸. 줄마다 색이 다르다(외곽선 없이 짙은 몸통)."""
    W, H = 5, 4
    c = Canvas(W * 2, H * len(WING))
    open_rows = ["ab.ba", "bBoBb", ".bob.", "..o.."]
    shut_rows = [".a.a.", ".BoB.", "..o..", "..o.."]
    for row, wing in enumerate(WING):
        cmap = {"a": wing[0], "b": wing[1], "B": wing[2], "o": OL}
        stamp(c, 0, row * H, open_rows, cmap)
        stamp(c, W, row * H, shut_rows, cmap)
    return c


# ─── 그루터기·어린나무·열매 ─────────────────────────────────────────


def draw_stump() -> Building:
    """그루터기(10×6): 베어 낸 나무 밑동. 잘린 면에 나이테가 보이고 뿌리가 땅을 붙잡는다."""
    b = Building(10, 6)
    rows = [
        "..oooooo..",
        ".oawwrwao.",
        ".obaaaabo.",
        ".ocbdbbdo.",
        ".ocbdbbdo.",
        "ocoodbodoo",
    ]
    stamp(b.c, 0, 0, rows, {"o": OL, "a": S.TIMBER[0], "w": S.TIMBER[1], "r": S.TIMBER[2], "b": BARK[1], "c": BARK[0], "d": BARK[2]})
    return b


def draw_rubble() -> Building:
    """캔 바위 자리(12×5): 바위를 캐 가고 남은 작은 돌 부스러기. 몇 시간 지나면 다시 단단한 바위가 된다."""
    b = Building(12, 5)
    rows = [
        "...oo.......",
        "..oaso..oo..",
        ".oassdooaso.",
        "oasddsoasdso",
        "oooooooooooo",
    ]
    stamp(b.c, 0, 0, rows, {"o": OL, "a": ROCKY[0], "s": ROCKY[1], "d": ROCKY[2]})
    b.c.set(9, 1, MOSS[1])
    return b


def draw_sapling(season: str) -> Canvas:
    """어린나무(7×10): 베어 낸 자리에 다시 자라는 작은 나무."""
    c = Canvas(7, 10)
    for y in range(5, 10):
        c.set(3, y, WOOD[2])
    c.set(2, 9, WOOD[3])
    c.set(4, 9, WOOD[3])
    pal = CANOPY[season]
    m = ellipse(3.5, 3.4, 3.3, 3.1)
    m = {(x, y) for (x, y) in m if 0 <= x < 7 and 0 <= y < 10}
    paint(c, m, pal, (3, 2.8), (3.3, 3.1))
    c.set(5, 6, pal[1])
    c.set(6, 6, OL)
    c.set(5, 7, OL)
    if season == "spring":
        c.set(2, 2, PAPER[0])
        c.set(4, 4, PINK[2])
    return c


def draw_berries() -> Canvas:
    """덤불에 달린 빨간 열매(11×7, 덤불 위에 겹쳐 그린다)."""
    c = Canvas(11, 7)
    for (x, y) in ((2, 3), (5, 1), (7, 4), (8, 2)):
        c.set(x, y, BERRY_HI)
        c.set(x + 1, y, S.BERRY[1])
        c.set(x, y + 1, S.BERRY[2])
        c.set(x + 1, y + 1, S.BERRY[3])
    return c


BERRY_HI = hexc("#ffd6dc")


# ─── 나르는 자원과 공사장 자원 더미(나무·돌·식량) ──────────────────────



GOODS = [
    [".......", ".ooooo.", "otxtTWo", "oxttrWo", "ottxTWo", ".ooooo.", "......."],
    [".......", "..ooo..", ".oMMSo.", "oSSSSso", "oSSsSso", "osssdso", ".ooooo."],
    ["...g...", ".oRoRo.", "oRRRRRo", "ooooooo", "oTtTtTo", ".otTto.", "..ooo.."],
]
GOODS_COLORS = {
    "o": OL, "t": BARK[1], "T": S.TIMBER[1], "x": BARK[2], "W": S.TIMBER[0], "r": S.TIMBER[2],
    "S": S.ROCK[1], "s": S.ROCK[2], "d": S.ROCK[3], "M": MOSS[1],
    "R": S.BERRY[1], "g": hexc("#5fb85a"),
}


def draw_goods(i: int) -> Canvas:
    c = Canvas(7, 7)
    stamp(c, 0, 0, GOODS[i], GOODS_COLORS)
    return c


def draw_pile(kind: str) -> Canvas:
    """공사장 옆 자원 더미(12×7): 통나무 단면을 쌓은 나무 더미, 다듬은 돌 더미, 열매 바구니와 콩 자루."""
    c = Canvas(12, 7)
    if kind == "wood":
        # 통나무 단면을 쌓은 장작더미(아래 셋, 위 둘)
        stamp(c, 0, 0, [
            "...ooooo....",
            "..oawaoawo..",
            ".oorwooorwoo",
            "oawaoawaoawo",
            "owrwoorwoowo",
            "oawaoawaoawo",
            "oooooooooooo",
        ], {"o": OL, "a": S.TIMBER[0], "w": S.TIMBER[1], "r": S.TIMBER[2]})
    elif kind == "stone":
        S.block(c, 0, 3, 6, 4, STONE)
        S.block(c, 6, 3, 6, 4, STONE)
        S.block(c, 3, 0, 6, 4, STONE)
        c.set(1, 4, WHITE)
        c.set(4, 1, WHITE)
    else:
        # 콩 자루(왼쪽)와 열매 바구니(오른쪽)
        sack = ellipse(3.0, 4.2, 2.9, 2.8) | rect(2, 0, 2, 2)
        sack = {(x, y) for (x, y) in sack if 0 <= x < 12 and 0 <= y < 7}
        paint(c, sack, [hexc("#fbf1dc"), hexc("#ecd9b3"), hexc("#d6bb8a"), hexc("#b39567")], (2.5, 3.5), (2.9, 2.8))
        c.set(2, 2, S.ROPE[1])
        c.set(3, 2, S.ROPE[1])
        basket = {(x, y) for y in range(4, 7) for x in range(5 + (y - 4) // 2, 12 - (y - 4) // 2)}
        flat(c, basket, S.TIMBER[1])
        for (x, y) in basket - edge(basket):
            c.set(x, y, S.TIMBER[0] if (x + y) % 2 else S.TIMBER[2])
        for (x, y) in ((6, 3), (8, 2), (10, 3), (7, 3), (9, 3)):
            c.set(x, y, S.BERRY[1] if (x + y) % 2 else S.BERRY[2])
        c.set(8, 1, LEAF[2])
    return c


# ─── 문화 시대: 책숲 도서관, 별 보는 천문대 ───────────────────────────


def draw_library() -> Building:
    """책숲 도서관(30×28): 기둥이 늘어선 하얀 도서관, 초록 박공에 둥근 창, 키 큰 창과 아치 문."""
    b = Building(30, 28)
    b.wall(1, 12, 28, 16, WALL)
    # 기둥 네 개
    for cx_ in (2, 8, 20, 26):
        for y in range(13, 26):
            b.c.set(cx_, y, STONE[0])
            b.c.set(cx_ + 1, y, STONE[2])
        b.c.set(cx_, 13, STONE[3])
        b.c.set(cx_ + 1, 13, STONE[3])
    for x in range(1, 29):
        b.c.set(x, 27, STONE[3] if x % 2 else STONE[2])
        b.c.set(x, 26, STONE[1])
    b.gable(15, 12, 15.4, 9, MINTROOF)
    # 박공의 둥근 창(밤에 불이 켜진다)
    oculus = ellipse(15, 8.5, 2.6, 2.2)
    flat(b.c, oculus, GLASS[1])
    for (x, y) in oculus - edge(oculus):
        b.c.set(x, y, GLASS[0] if x < 15 else GLASS[1])
        b.lights.set(x, y, LIT[1])
        b.keep.add((x, y))
    # 키 큰 창(밤에 불이 켜진다)
    b.window(4, 15, 4, 8, cross=False)
    b.window(22, 15, 4, 8, cross=False)
    b.door(12, 18, 6, 8, ramp=CHOCO, round_top=True, lit=True)
    # 문 위 책꽂이 띠
    for x in range(11, 19):
        b.c.set(x, 15, [ROOF[1], SKYROOF[1], SUNNY[1], MINTROOF[1]][x % 4])
        b.c.set(x, 16, [ROOF[2], SKYROOF[2], SUNNY[2], MINTROOF[2]][x % 4])
        b.c.set(x, 17, OL)
    return b


def draw_observatory() -> Building:
    """별 보는 천문대(22×36): 돌탑 위 둥근 지붕, 지붕 틈으로 망원경이 하늘을 본다."""
    b = Building(22, 36)
    b.wall(4, 16, 14, 20, STONE)
    for y in range(18, 35, 4):
        for x in range(5, 17):
            b.c.set(x, y, STONE[2] if (x + y) % 3 else STONE[1])
    # 둥근 지붕
    dome = {(x, y) for (x, y) in ellipse(11, 16.5, 8.6, 9.2) if y <= 16}
    paint(b.c, dome, LILACROOF, (9, 10), (8.6, 9.2))
    for y in range(8, 16):
        b.c.set(11, y, PLUM_DARK)
        b.c.set(12, y, PLUM_DARK)
    # 망원경
    for i in range(5):
        b.c.set(13 + i, 9 - i, BRASS[1] if i % 2 else BRASS[2])
        b.c.set(13 + i, 10 - i, BRASS[3])
    b.c.set(18, 4, OL)
    b.c.set(17, 4, BRASS[0])
    for x in range(3, 19):
        b.c.set(x, 16, OL)
    b.window(9, 20, 4, 4)
    b.door(8, 28, 6, 8, ramp=WOOD, round_top=True, lit=True)
    # 별 깃발
    for y in range(1, 4):
        b.c.set(4, y + 6, OL)
    stamp(b.c, 5, 6, ["ys", "sy"], {"y": SUNNY[1], "s": SUNNY[2]})
    return b


# ─── 기계 시대: 기차역, 철길, 기차, 전파탑 ─────────────────────────────


def draw_station() -> Building:
    """칙칙폭폭 기차역(38×26): 벽돌 역사 가운데 둥근 시계, 하늘색 지붕, 플랫폼 차양."""
    b = Building(38, 26)
    b.wall(4, 11, 30, 15, PEACH)
    for x in range(5, 33):
        b.c.set(x, 24, BRICK[2] if x % 3 else BRICK[1])
        b.c.set(x, 23, BRICK[1])
    b.gable(19, 11, 15.6, 8, SKYROOF)
    # 시계
    clock = ellipse(19, 6.5, 3.2, 3.2)
    flat(b.c, clock, PAPER[0])
    b.c.set(19, 6, OL)
    b.c.set(19, 5, OL)
    b.c.set(20, 6, OL)
    # 양옆 플랫폼 차양(기둥 위 납작 지붕)
    b.slab(0, 13, 5, 3, SKYROOF)
    b.slab(33, 13, 5, 3, SKYROOF)
    for y in range(16, 26):
        b.c.set(1, y, METAL[3])
        b.c.set(36, y, METAL[3])
    b.window(7, 14, 5, 5)
    b.window(26, 14, 5, 5)
    b.door(16, 17, 6, 9, ramp=SKYROOF, lit=True)
    # 문 위 기차 간판
    stamp(b.c, 14, 13, ["oooooooooo", "oWrrWWwwWo", "oooooooooo"], {"o": OL, "W": PAPER[0], "r": ROOF[2], "w": SKYROOF[2]})
    return b


def draw_rails() -> Canvas:
    """철길 무늬(8×3): 레일 아래 침목이 보인다. 가로로 이어 붙인다."""
    c = Canvas(8, 3)
    for x in range(8):
        c.set(x, 0, METAL[1])
        c.set(x, 1, METAL[3])
    for x in (1, 2, 5, 6):
        c.set(x, 2, WOOD[2] if x % 2 else WOOD[3])
    return c


def draw_train(f: int) -> Canvas:
    """기차(46×14) 두 칸: 민트 객차 하나와 빨간 증기 기관차(오른쪽을 본다). 칸마다 바퀴 살이 돈다."""
    c = Canvas(46, 14)
    # 객차
    S.block(c, 1, 3, 19, 8, MINT)
    S.block(c, 0, 1, 21, 3, SKYROOF)
    for wx in (3, 8, 13):
        flat(c, rect(wx, 5, 4, 3), GLASS[1])
        c.set(wx + 1, 6, GLASS[0])
    # 연결고리
    for x in range(20, 23):
        c.set(x, 9, METAL[3])
    # 기관차: 운전석과 보일러
    S.block(c, 22, 2, 8, 9, ROOF)
    S.block(c, 21, 0, 10, 3, PLUM_RAMP)
    flat(c, rect(24, 4, 4, 3), GLASS[1])
    S.block(c, 29, 5, 14, 6, ROOF)
    for x in (33, 38):
        for y in range(6, 10):
            c.set(x, y, BRASS[1])
    # 굴뚝과 앞 등
    S.block(c, 37, 1, 4, 5, PLUM_RAMP)
    c.set(42, 6, SUNNY[1])
    c.set(43, 6, SUNNY[0])
    # 앞 배장기
    for i in range(3):
        c.set(43 + i, 10 - i // 2, METAL[2])
    c.set(45, 10, OL)
    # 바퀴
    for wx in (4, 15, 25, 32, 39):
        wheel = ellipse(wx + 0.5, 11.5, 2.0, 2.0)
        wheel = {(x, y) for (x, y) in wheel if y < 14}
        flat(c, wheel, METAL[1])
        hub = (wx, 11) if f == 0 else (wx + 1, 12)
        c.set(hub[0], hub[1], METAL[3])
        c.set(wx + (1 if f == 0 else 0), 11 + (1 if f == 0 else 0), METAL[0])
    for x in range(25, 41):
        c.set(x, 10, METAL[3] if (x + f) % 3 else METAL[2])
    return c


PLUM_RAMP = [hexc("#7a6f99"), PLUM_DARK, hexc("#3a3154"), hexc("#2b2141")]


def draw_tower() -> Building:
    """반짝 전파탑(16×46): 빨강·하양 다리의 격자 철탑, 꼭대기 빨간 불(밤에 깜빡), 옆구리 접시 안테나."""
    b = Building(16, 46)
    top, bottom, seg = 7, 45, 8

    def legs(y: int) -> tuple[int, int]:
        t = (y - top) / (bottom - top)
        half = 1.6 + 5.6 * t
        return int(math.floor(7.5 - half + 0.5)), int(math.floor(7.5 + half + 0.5)) - 1

    # 엇갈린 버팀대(X)와 가로대
    for s0 in range(top, bottom, seg):
        s1 = min(bottom, s0 + seg)
        l0, r0 = legs(s0)
        l1, r1 = legs(s1)
        for i in range(41):
            f = i / 40
            y = int(round(s0 + (s1 - s0) * f))
            xa = int(round((l0 + 1) + ((r1 - 1) - (l0 + 1)) * f))
            xb = int(round((r0 - 1) + ((l1 + 1) - (r0 - 1)) * f))
            b.c.set(xa, y, METAL[2])
            b.c.set(xb, y, METAL[2])
        for x in range(l1 + 1, r1):
            b.c.set(x, s1, METAL[3])
    # 다리(빨강·하양 띠)
    for y in range(top, bottom + 1):
        l, r = legs(y)
        band = ((y - top) // seg) % 2 == 0
        b.c.set(l, y, OL)
        b.c.set(l + 1, y, ROOF[2] if band else PAPER[1])
        b.c.set(r, y, OL)
        b.c.set(r - 1, y, ROOF[3] if band else PAPER[2])
    # 꼭대기 전망대와 안테나
    S.block(b.c, 4, 5, 8, 4, SKYROOF)
    for y in range(1, 5):
        b.c.set(7, y, METAL[2])
        b.c.set(8, y, METAL[3])
    stamp(b.c, 6, 0, ["oRRo"], {"o": OL, "R": ROOF[2]})
    b.lights.set(7, 0, hexc("#ff6b6b"))
    b.lights.set(8, 0, hexc("#ffb3b3"))
    b.keep |= {(7, 0), (8, 0)}
    # 접시 안테나
    stamp(b.c, 0, 17, [".oo", "oWo", "oWo", ".oo"], {"o": OL, "W": PAPER[1]})
    b.c.set(3, 18, METAL[3])
    return b


# ─── 우주 시대: 별빛 연구소, 발사대, 로켓, 로켓 불꽃 ───────────────────


def draw_lab() -> Building:
    """별빛 연구소(34×24): 라일락 연구동 위에 커다란 유리 돔, 태양 전지판과 접시 안테나."""
    b = Building(34, 24)
    b.wall(1, 13, 32, 11, LILACWALL)
    # 유리 돔(밤에는 안이 환하다)
    dome = {(x, y) for (x, y) in ellipse(17, 13.5, 10.5, 11) if y <= 13}
    flat(b.c, dome, GLASS[1])
    inner = dome - edge(dome)
    for (x, y) in inner:
        stripe = (x - 17) % 5 == 0 or y in (7, 10)
        b.c.set(x, y, GLASS[3] if stripe else GLASS[0] if x < 15 and y < 9 else GLASS[1])
        if not stripe:
            b.lights.set(x, y, LIT[0] if y < 9 else LIT[1])
        b.keep.add((x, y))
    # 돔 안 작은 별
    b.c.set(19, 6, SUNNY[1])
    b.lights.set(19, 6, WHITE)
    # 태양 전지판(왼쪽 지붕)
    for i in range(6):
        for j in range(3):
            b.c.set(2 + i, 10 + j - i // 3, SOLAR[(i + j) % 2])
    b.c.set(4, 12, METAL[3])
    # 접시 안테나(오른쪽)
    stamp(b.c, 28, 7, [".oo.", "oWWo", ".oWo", "..o."], {"o": OL, "W": PAPER[1]})
    for y in range(11, 13):
        b.c.set(30, y, METAL[3])
    b.window(4, 16, 4, 4)
    b.window(26, 16, 4, 4)
    b.door(14, 16, 6, 8, ramp=LILACROOF, lit=True)
    return b


SOLAR = [hexc("#4f6fc9"), hexc("#7b96e3")]


def draw_launchpad() -> Building:
    """발사대(30×10): 노랑 줄무늬 받침대와 양끝 신호등."""
    b = Building(30, 10)
    S.block(b.c, 2, 5, 26, 5, METAL)
    for x in range(3, 27):
        b.c.set(x, 6, SUNNY[1] if (x // 2) % 2 == 0 else PLUM_DARK)
    for (x0, x1) in ((4, 7), (22, 25)):
        for x in range(x0, x1):
            b.c.set(x, 9, OL)
    # 양끝 신호등(밤에 빛난다)
    for lx in (0, 28):
        for y in range(2, 10):
            b.c.set(lx, y, METAL[3])
            b.c.set(lx + 1, y, METAL[2])
        b.c.set(lx, 1, ROOF[2])
        b.c.set(lx + 1, 1, ROOF[1])
        b.lights.set(lx, 1, hexc("#ff7a7a"))
        b.lights.set(lx + 1, 1, hexc("#ffc2c2"))
        b.keep |= {(lx, 1), (lx + 1, 1)}
    return b


def draw_rocket() -> Building:
    """별빛 로켓(14×38): 하얀 몸통, 빨간 뾰족 머리와 날개, 둥근 창. 발사대 위에 선다."""
    b = Building(14, 38)
    body: Mask = set()
    for y in range(0, 33):
        if y < 10:
            hw = 0.6 + 2.6 * (y / 10) ** 0.7
        else:
            hw = 3.2 if y < 30 else 3.2 - (y - 29) * 0.4
        for x in range(int(math.floor(7 - hw)), int(math.ceil(7 + hw))):
            body.add((x, y))
    flat(b.c, body, PAPER[1])
    for (x, y) in body - edge(body):
        col = PAPER[0] if x < 6 else PAPER[1] if x < 8 else PAPER[2]
        if y < 10:
            col = ROOF[1] if x < 7 else ROOF[2]
        if y in (22, 23):
            col = ROOF[2] if x < 8 else ROOF[3]
        b.c.set(x, y, col)
    # 둥근 창(밤에 불이 켜진다)
    window = ellipse(7, 15.5, 2.2, 2.2)
    flat(b.c, window, GLASS[1], outline=OL)
    for (x, y) in window - edge(window):
        b.c.set(x, y, GLASS[0] if x < 7 else GLASS[1])
        b.lights.set(x, y, LIT[0])
        b.keep.add((x, y))
    # 날개
    for (sx, d) in ((3, -1), (10, 1)):
        fin: Mask = set()
        for j in range(8):
            for k in range(3):
                x = sx + d * k
                y = 26 + j - (2 - k) * (1 if j < 2 else 0)
                if j >= k:
                    fin.add((x, y))
        flat(b.c, fin, ROOF[2])
        for (x, y) in fin - edge(fin):
            b.c.set(x, y, ROOF[1] if d < 0 else ROOF[3])
    # 분사구
    S.block(b.c, 5, 33, 4, 5, METAL)
    return b


def draw_flame(f: int) -> Canvas:
    """로켓 불꽃(8×9) 두 칸: 아래로 뿜는 불꽃이 일렁인다."""
    c = Canvas(8, 9)
    length = 8 if f == 0 else 6
    for j in range(length + 1):
        hw = 3.4 * (1 - j / (length + 1.5))
        for x in range(int(math.floor(4 - hw)), int(math.ceil(4 + hw))):
            d = abs(x + 0.5 - 4) / max(0.6, hw)
            col = FIRE[0] if d < 0.35 and j < length - 2 else FIRE[1] if d < 0.6 else FIRE[2] if d < 0.85 else FIRE[3]
            c.set(x, j, col)
    return c


# ─── 미리보기(개발용): python3 generate-town.py --preview <png> ─────


PREVIEW_BUILDERS: list = []


def preview(path: str):
    items: list[Canvas] = [villager_sheet()]
    items += [frames_to_sheet([draw_campfire(i) for i in range(3)])]
    for fn in PREVIEW_BUILDERS:
        got = fn()
        items.append(frames_to_sheet(got.frames()) if isinstance(got, Building) else got)
    pad = 4
    w = max(i.w for i in items) + pad * 2
    h = sum(i.h + pad for i in items) + pad
    sheet = Canvas(w, h)
    y = pad
    for it in items:
        for yy in range(it.h):
            for xx in range(it.w):
                if it.px[yy][xx] is not None:
                    sheet.px[y + yy][pad + xx] = it.px[yy][xx]
        y += it.h + pad
    S.write_png(path, sheet.w, sheet.h, sheet.px)


PREVIEW_BUILDERS = [
    draw_tent, draw_log_seat, draw_signpost, lambda: draw_hut("a"), lambda: draw_hut("b"), draw_well, draw_beanfield,
    draw_woodpile, lambda: draw_cottage("a"), lambda: draw_cottage("b"), draw_bakery, draw_noticeboard,
    lambda: draw_stall("a"), lambda: draw_stall("b"), lambda: draw_house2("a"), lambda: draw_house2("b"), draw_inn,
    draw_bridge, draw_wall, draw_gate, draw_castle,
    draw_school, draw_clocktower, draw_forge, draw_archive, draw_greenhouse, draw_pagoda, draw_postoffice, draw_windmill,
    lambda: frames_to_sheet([draw_windmill_blades(0), draw_windmill_blades(1)]), draw_workshop,
    draw_flowers, draw_mushroom, draw_fence, draw_bench, draw_lamp, draw_pond,
    lambda: frames_to_sheet([draw_swing(0), draw_swing(1)]), draw_telescope, draw_balloon,
    lambda: frames_to_sheet([draw_round_tree(s) for s in SEASONS]), lambda: frames_to_sheet([draw_pine(s) for s in SEASONS]),
    lambda: frames_to_sheet([draw_bush(s) for s in SEASONS]),
    draw_rock, draw_boulder, draw_crystal_rock,
    lambda: frames_to_sheet([draw_grass(s) for s in SEASONS]), lambda: frames_to_sheet([draw_wildflowers(s) for s in SEASONS]),
    draw_scaffold,
    lambda: frames_to_sheet([draw_pile(k) for k in PILE_KINDS]),
    lambda: frames_to_sheet([draw_sparkle(0), draw_sparkle(1)]),
    lambda: frames_to_sheet([draw_sapling(s) for s in SEASONS]),
    rabbit_sheet, bird_sheet, butterfly_sheet,
    draw_library, draw_observatory, draw_station, draw_tower, draw_lab, draw_launchpad, draw_rocket,
    lambda: frames_to_sheet([draw_flame(0), draw_flame(1)]), draw_rails,
    lambda: frames_to_sheet([draw_train(0), draw_train(1)]),
]

PILE_KINDS = ("wood", "stone", "food")

# ─── 저장 ────────────────────────────────────────────────────────

# 건물·소품: 가로로 [기본, 눈 덮임, 불빛] 세 칸
BUILDINGS = {
    "tent": draw_tent,
    "log": draw_log_seat,
    "signpost": draw_signpost,
    "hut-a": lambda: draw_hut("a"),
    "hut-b": lambda: draw_hut("b"),
    "well": draw_well,
    "beanfield": draw_beanfield,
    "woodpile": draw_woodpile,
    "cottage-a": lambda: draw_cottage("a"),
    "cottage-b": lambda: draw_cottage("b"),
    "bakery": draw_bakery,
    "noticeboard": draw_noticeboard,
    "stall-a": lambda: draw_stall("a"),
    "stall-b": lambda: draw_stall("b"),
    "house-a": lambda: draw_house2("a"),
    "house-b": lambda: draw_house2("b"),
    "inn": draw_inn,
    "bridge": draw_bridge,
    "wall": draw_wall,
    "gate": draw_gate,
    "castle": draw_castle,
    "school": draw_school,
    "clocktower": draw_clocktower,
    "forge": draw_forge,
    "archive": draw_archive,
    "greenhouse": draw_greenhouse,
    "pagoda": draw_pagoda,
    "postoffice": draw_postoffice,
    "windmill": draw_windmill,
    "workshop": draw_workshop,
    "deco-flowers": draw_flowers,
    "deco-mushroom": draw_mushroom,
    "deco-fence": draw_fence,
    "deco-bench": draw_bench,
    "deco-lamp": draw_lamp,
    "deco-pond": draw_pond,
    "deco-telescope": draw_telescope,
    "rock": draw_rock,
    "boulder": draw_boulder,
    "crystal": draw_crystal_rock,
    "stump": draw_stump,
    "rubble": draw_rubble,
    "library": draw_library,
    "observatory": draw_observatory,
    "station": draw_station,
    "tower": draw_tower,
    "lab": draw_lab,
    "launchpad": draw_launchpad,
    "rocket": draw_rocket,
}


def save(rel: str, c: Canvas) -> str:
    path = os.path.join(TOWN_DIR, rel)
    S.write_png(path, c.w, c.h, c.px)
    return path


def main():
    outputs: list[str] = []
    outputs.append(save("villagers.png", villager_sheet()))
    outputs.append(save("campfire.png", frames_to_sheet([draw_campfire(i) for i in range(3)])))
    for name, fn in BUILDINGS.items():
        outputs.append(save(f"{name}.png", frames_to_sheet(fn().frames())))
    outputs.append(save("windmill-blades.png", frames_to_sheet([draw_windmill_blades(0), draw_windmill_blades(1)])))
    outputs.append(save("deco-swing.png", frames_to_sheet([draw_swing(0), draw_swing(1)])))
    outputs.append(save("deco-balloon.png", draw_balloon()))
    outputs.append(save("tree-round.png", frames_to_sheet([draw_round_tree(s) for s in SEASONS])))
    outputs.append(save("tree-pine.png", frames_to_sheet([draw_pine(s) for s in SEASONS])))
    outputs.append(save("bush.png", frames_to_sheet([draw_bush(s) for s in SEASONS])))
    outputs.append(save("grass.png", frames_to_sheet([draw_grass(s) for s in SEASONS])))
    outputs.append(save("wildflowers.png", frames_to_sheet([draw_wildflowers(s) for s in SEASONS])))
    outputs.append(save("scaffold.png", draw_scaffold()))
    outputs.append(save("site-piles.png", frames_to_sheet([draw_pile(k) for k in PILE_KINDS])))
    outputs.append(save("sparkle.png", frames_to_sheet([draw_sparkle(0), draw_sparkle(1)])))
    outputs.append(save("sapling.png", frames_to_sheet([draw_sapling(s) for s in SEASONS])))
    outputs.append(save("bigtree.png", frames_to_sheet([draw_bigtree(s) for s in SEASONS] + [draw_bigtree(None)])))
    outputs.append(save("berries.png", draw_berries()))
    outputs.append(save("goods.png", frames_to_sheet([draw_goods(i) for i in range(len(GOODS))])))
    outputs.append(save("rabbit.png", rabbit_sheet()))
    outputs.append(save("bird.png", bird_sheet()))
    outputs.append(save("butterfly.png", butterfly_sheet()))
    outputs.append(save("flame.png", frames_to_sheet([draw_flame(0), draw_flame(1)])))
    outputs.append(save("rails.png", draw_rails()))
    outputs.append(save("train.png", frames_to_sheet([draw_train(0), draw_train(1)])))
    total = 0
    for out in outputs:
        size = os.path.getsize(out)
        total += size
        with open(out, "rb") as fp:
            head = fp.read(24)
        w, h = int.from_bytes(head[16:20], "big"), int.from_bytes(head[20:24], "big")
        print(f"{os.path.relpath(out, S.ROOT)} {w}x{h} ({size} bytes)")
    print(f"{len(outputs)} files, total {total} bytes ({total / 1024:.1f} KB)")


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 2 and sys.argv[1] == "--preview":
        preview(sys.argv[2])
    elif len(sys.argv) > 1 and sys.argv[1] == "--meta":
        for name, fn in BUILDINGS.items():
            b = fn()
            if isinstance(b, Building):
                print(name, b.w, b.h, "doors", b.doors, "chimneys", b.chimneys)
    else:
        main()
