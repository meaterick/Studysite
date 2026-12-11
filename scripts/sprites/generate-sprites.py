#!/usr/bin/env python3
"""
Deterministic 16-bit retro color pixel-art sprite sheet generator for meatericked.
Outputs 5 evolution stages of `core-bot` as crisp 128x96 RGBA PNG sheets
(4 frames x 3 rows: row 0 = idle, row 1 = studying, row 2 = celebrate; each frame 32x32).
Uses only Python stdlib (struct + zlib). Zero external dependencies.
"""
from __future__ import annotations

import os
import struct
import zlib

FRAME = 32
COLS = 4
ROWS = 3
W = FRAME * COLS
H = FRAME * ROWS

OUT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "public",
    "sprites",
    "characters",
    "core-bot",
)

# Vibrant 16-bit retro palette (RGBA tuples)
PAL = {
    "outline": (24, 28, 52, 255),
    "shadow": (20, 24, 46, 70),
    "screen_bg": (20, 32, 58, 255),
    "screen_hi": (36, 56, 94, 255),
    # Teal / cyan (Stage 1-2)
    "teal_hi": (144, 244, 232, 255),
    "teal": (64, 212, 200, 255),
    "teal_sh": (34, 152, 156, 255),
    "cream_hi": (255, 252, 240, 255),
    "cream": (236, 242, 248, 255),
    "cream_sh": (184, 200, 220, 255),
    # Cobalt & coral (Stage 3)
    "blue_hi": (132, 198, 255, 255),
    "blue": (68, 138, 255, 255),
    "blue_sh": (42, 86, 196, 255),
    "coral_hi": (255, 162, 138, 255),
    "coral": (255, 108, 92, 255),
    "coral_sh": (196, 58, 64, 255),
    # Violet & neon mint (Stage 4)
    "violet_hi": (198, 160, 255, 255),
    "violet": (138, 92, 246, 255),
    "violet_sh": (86, 48, 178, 255),
    "mint_hi": (166, 255, 220, 255),
    "mint": (56, 234, 176, 255),
    "mint_sh": (22, 168, 126, 255),
    # Gold & royal indigo (Stage 5)
    "gold_hi": (255, 244, 168, 255),
    "gold": (255, 204, 64, 255),
    "gold_sh": (212, 138, 24, 255),
    "indigo_hi": (118, 134, 240, 255),
    "indigo": (66, 76, 178, 255),
    "indigo_sh": (38, 42, 118, 255),
    # Accents / eyes / sparks
    "eye_cyan": (110, 246, 255, 255),
    "eye_hi": (235, 255, 255, 255),
    "cheek": (255, 138, 172, 255),
    "spark_y": (255, 232, 92, 255),
    "spark_w": (255, 255, 255, 255),
    "flame_o": (255, 146, 56, 255),
    "flame_y": (255, 234, 104, 255),
    "metal_hi": (208, 220, 238, 255),
    "metal": (136, 152, 178, 255),
    "metal_sh": (78, 92, 120, 255),
}


class Canvas:
    def __init__(self, w: int = FRAME, h: int = FRAME):
        self.w = w
        self.h = h
        self.px = [[(0, 0, 0, 0) for _ in range(w)] for _ in range(h)]

    def set(self, x: int, y: int, color: str | tuple[int, int, int, int]):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = PAL[color] if isinstance(color, str) else color

    def rect(self, x: int, y: int, w: int, h: int, color: str | tuple[int, int, int, int]):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.set(xx, yy, color)

    def rounded_box(
        self,
        x: int,
        y: int,
        w: int,
        h: int,
        fill: str,
        hi: str,
        sh: str,
        outline: str = "outline",
    ):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                is_corner = (xx in (x, x + w - 1)) and (yy in (y, y + h - 1))
                if is_corner:
                    continue
                is_border = xx == x or xx == x + w - 1 or yy == y or yy == y + h - 1
                is_inner_corner = (
                    (xx == x + 1 and yy == y + 1)
                    or (xx == x + w - 2 and yy == y + 1)
                    or (xx == x + 1 and yy == y + h - 2)
                    or (xx == x + w - 2 and yy == y + h - 2)
                )
                if is_border:
                    self.set(xx, yy, outline)
                elif yy == y + 1 or (xx == x + 1 and yy < y + h - 2):
                    self.set(xx, yy, hi)
                elif yy == y + h - 2 or xx == x + w - 2:
                    self.set(xx, yy, sh)
                else:
                    self.set(xx, yy, fill)
                if is_inner_corner and (w >= 8 and h >= 8):
                    # Subtle rounded inner highlight/shade
                    pass

    def oval(self, cx: float, cy: float, rx: float, ry: float, fill: str, hi: str, sh: str):
        for y in range(self.h):
            for x in range(self.w):
                dx = (x - cx) / rx
                dy = (y - cy) / ry
                d = dx * dx + dy * dy
                if d <= 1.0:
                    if d > 0.72:
                        self.set(x, y, "outline")
                    elif dy < -0.35 and dx < 0.25:
                        self.set(x, y, hi)
                    elif dy > 0.35 or dx > 0.45:
                        self.set(x, y, sh)
                    else:
                        self.set(x, y, fill)

    def ground_shadow(self, cx: int = 16, y: int = 29, rx: int = 8):
        for x in range(cx - rx, cx + rx + 1):
            self.set(x, y, "shadow")
            if abs(x - cx) <= rx - 2:
                self.set(x, y - 1, (20, 24, 46, 45))

    def star(self, x: int, y: int, color: str = "spark_y", big: bool = False):
        self.set(x, y, "spark_w" if big else color)
        if big:
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                self.set(x + dx, y + dy, color)
        else:
            self.set(x - 1, y, color)
            self.set(x + 1, y, color)

    def eyes(self, x1: int, x2: int, y: int, mood: str, frame: int, color: str = "eye_cyan"):
        if mood == "celebrate":
            # Happy ^ ^ pixel eyes
            for ex in (x1, x2):
                self.set(ex - 1, y + 1, color)
                self.set(ex, y, color)
                self.set(ex + 1, y + 1, color)
        elif mood == "studying":
            # Focused scanning eyes
            shift = 1 if frame in (1, 2) else 0
            for ex in (x1, x2):
                self.rect(ex - 1, y, 3, 2, color)
                self.set(ex - 1 + shift, y, "eye_hi")
        else:
            # Idle with occasional blink on frame 3
            if frame == 3:
                for ex in (x1, x2):
                    self.rect(ex - 1, y + 1, 3, 1, color)
            else:
                for ex in (x1, x2):
                    self.rect(ex - 1, y, 2, 3, color)
                    self.set(ex - 1, y, "eye_hi")


def draw_stage_1(c: Canvas, mood: str, f: int):
    """Stage 1: 픽셀 코어 (반짝이는 레트로 픽셀 캡슐/알)"""
    bob = [0, -1, -1, 0][f] if mood != "celebrate" else [0, -3, -2, -1][f]
    c.ground_shadow(16, 29, 7 if bob >= -1 else 5)
    cy = 18 + bob
    # Capsule egg body
    c.oval(15.5, cy, 8.2, 9.2, "cream", "cream_hi", "cream_sh")
    # Teal band around equator
    for x in range(9, 23):
        c.set(x, cy + 1, "teal")
        c.set(x, cy + 2, "teal_sh")
    c.set(8, cy + 1, "outline")
    c.set(23, cy + 1, "outline")
    c.set(8, cy + 2, "outline")
    c.set(23, cy + 2, "outline")
    # Glowing core window
    c.rounded_box(12, cy - 4, 8, 6, "screen_bg", "screen_hi", "screen_bg")
    core_col = "eye_cyan" if f % 2 == 0 else "teal_hi"
    if mood == "studying":
        # Scanning horizontal light bar
        bar_x = 13 + (f % 4)
        c.rect(13, cy - 2, 6, 2, "teal_sh")
        c.rect(bar_x, cy - 2, 2, 2, "eye_hi")
    elif mood == "celebrate":
        c.rect(14, cy - 3, 4, 4, "spark_y")
        c.rect(15, cy - 2, 2, 2, "spark_w")
        c.star(6, 9 + (f % 2), "spark_y", big=True)
        c.star(25, 11 - (f % 2), "eye_cyan", big=True)
        c.star(16, 4 + (f % 2), "spark_y", big=False)
    else:
        c.rect(14, cy - 2, 4, 2, core_col)
        c.set(15, cy - 2, "eye_hi")
        if f in (1, 2):
            c.star(25, 10, "teal_hi", big=False)
    # Little top pixel sprout nub
    c.rect(15, cy - 11, 2, 2, "teal_hi")
    c.set(14, cy - 10, "outline")
    c.set(17, cy - 10, "outline")
    c.set(15, cy - 12, "outline")
    c.set(16, cy - 12, "outline")


def draw_stage_2(c: Canvas, mood: str, f: int):
    """Stage 2: 호기심 봇 (안테나와 귀여운 CRT 얼굴의 꼬마 봇)"""
    bob = [0, -1, 0, 1][f] if mood == "idle" else ([0, 0, -1, 0][f] if mood == "studying" else [0, -3, -2, 0][f])
    c.ground_shadow(16, 29, 7 if bob >= -1 else 5)
    y = 10 + bob
    # Antenna
    c.rect(15, y - 4, 2, 4, "outline")
    ant_col = "spark_y" if (mood == "celebrate" or f % 2 == 0) else "coral"
    c.rect(14, y - 6, 4, 3, ant_col)
    c.set(15, y - 6, "spark_w")
    c.set(14, y - 7, "outline")
    c.set(17, y - 7, "outline")
    # Feet
    step_l = -1 if mood == "celebrate" and f in (1, 2) else 0
    step_r = -1 if mood == "celebrate" and f in (1, 2) else 0
    c.rounded_box(11, y + 14 + step_l, 4, 4, "metal", "metal_hi", "metal_sh")
    c.rounded_box(17, y + 14 + step_r, 4, 4, "metal", "metal_hi", "metal_sh")
    # Compact body
    c.rounded_box(11, y + 10, 10, 6, "cream", "cream_hi", "cream_sh")
    c.rect(14, y + 12, 4, 2, "teal")
    # Cute arms
    arm_y = y + 11 - (3 if mood == "celebrate" else (1 if mood == "studying" and f % 2 == 0 else 0))
    c.rounded_box(7, arm_y, 4, 4, "teal", "teal_hi", "teal_sh")
    c.rounded_box(21, arm_y, 4, 4, "teal", "teal_hi", "teal_sh")
    # Big cute CRT head
    c.rounded_box(8, y, 16, 12, "teal", "teal_hi", "teal_sh")
    c.rounded_box(10, y + 2, 12, 8, "screen_bg", "screen_hi", "screen_bg")
    c.eyes(13, 19, y + 4, mood, f, "eye_cyan")
    # Rosy pixel cheeks
    c.set(11, y + 7, "cheek")
    c.set(20, y + 7, "cheek")
    if mood == "celebrate":
        c.star(5, 8 + (f % 2), "spark_y", big=True)
        c.star(26, 7 - (f % 2), "eye_cyan", big=True)
    elif mood == "studying":
        # Floating mini code bracket/pixel note
        c.rect(24, y + 1 + (f % 2), 3, 1, "spark_y")
        c.rect(25, y + 3 + (f % 2), 2, 1, "eye_cyan")


def draw_stage_3(c: Canvas, mood: str, f: int):
    """Stage 3: 탐구자 봇 (헤드셋과 코랄 스카프를 두른 탐험가 봇)"""
    bob = [0, -1, 0, 1][f] if mood == "idle" else ([0, -1, 0, -1][f] if mood == "studying" else [0, -4, -2, 0][f])
    c.ground_shadow(16, 29, 8 if bob >= -1 else 6)
    y = 8 + bob
    # Dual antennas / headset arch
    c.rect(10, y - 2, 12, 2, "coral")
    c.rect(11, y - 3, 10, 1, "outline")
    # Headset earcups
    c.rounded_box(6, y + 2, 4, 7, "coral", "coral_hi", "coral_sh")
    c.rounded_box(22, y + 2, 4, 7, "coral", "coral_hi", "coral_sh")
    # Legs
    c.rounded_box(10, y + 17, 5, 4, "blue_sh", "blue", "outline")
    c.rounded_box(17, y + 17, 5, 4, "blue_sh", "blue", "outline")
    # Torso with glowing energy core & belt
    c.rounded_box(10, y + 11, 12, 7, "cream", "cream_hi", "cream_sh")
    c.rect(11, y + 11, 10, 2, "coral")  # Scarf
    c.rect(14, y + 14, 4, 2, "eye_cyan" if f % 2 == 0 else "spark_y")
    # Arms
    arm_l_y = y + 12 - (4 if mood == "celebrate" else (1 if mood == "studying" and f % 2 == 0 else 0))
    arm_r_y = y + 12 - (4 if mood == "celebrate" else (1 if mood == "studying" and f % 2 == 1 else 0))
    c.rounded_box(6, arm_l_y, 4, 5, "blue", "blue_hi", "blue_sh")
    c.rounded_box(22, arm_r_y, 4, 5, "blue", "blue_hi", "blue_sh")
    # Head
    c.rounded_box(8, y, 16, 12, "blue", "blue_hi", "blue_sh")
    c.rounded_box(10, y + 2, 12, 8, "screen_bg", "screen_hi", "screen_bg")
    c.eyes(13, 19, y + 4, mood, f, "eye_cyan")
    c.set(11, y + 7, "cheek")
    c.set(20, y + 7, "cheek")
    if mood == "celebrate":
        c.star(4, 6 + (f % 2), "spark_y", big=True)
        c.star(27, 6 - (f % 2), "coral_hi", big=True)
        c.star(16, 2 + (f % 2), "eye_hi", big=False)
    elif mood == "studying":
        # Floating mini hologram book/screen
        c.rounded_box(24, y + 9 + (f % 2), 6, 5, "screen_bg", "eye_cyan", "blue_sh")
        c.rect(25, y + 11 + (f % 2), 4, 1, "spark_y")


def draw_stage_4(c: Canvas, mood: str, f: int):
    """Stage 4: 엔지니어 봇 (트윈 부스터와 네온 민트 바이저의 실력자 봇)"""
    bob = [0, -1, -2, -1][f] if mood != "celebrate" else [-1, -4, -3, -1][f]
    c.ground_shadow(16, 29, 8 if bob >= -2 else 6)
    y = 7 + bob
    # Twin jetpack wings/thrusters behind torso
    c.rounded_box(5, y + 10, 5, 8, "metal", "metal_hi", "metal_sh")
    c.rounded_box(22, y + 10, 5, 8, "metal", "metal_hi", "metal_sh")
    # Thruster flames (animated!)
    flame_len = 3 if mood == "celebrate" else (2 if f % 2 == 0 else 1)
    for fx in (7, 24):
        for dy in range(flame_len):
            c.set(fx, y + 18 + dy, "flame_y" if dy == 0 else "flame_o")
            c.set(fx + 1, y + 18 + dy, "flame_o" if dy == 0 else "coral")
    # Hover boots
    c.rounded_box(10, y + 18, 5, 4, "violet_sh", "violet", "outline")
    c.rounded_box(17, y + 18, 5, 4, "violet_sh", "violet", "outline")
    # Armored torso
    c.rounded_box(9, y + 11, 14, 8, "violet", "violet_hi", "violet_sh")
    c.rounded_box(13, y + 13, 6, 4, "screen_bg", "mint_hi", "mint_sh")
    c.rect(14, y + 14, 4, 2, "mint" if f % 2 == 0 else "mint_hi")
    # Articulated arms
    arm_y = y + 11 - (4 if mood == "celebrate" else 0)
    c.rounded_box(5, arm_y + 1, 4, 5, "mint", "mint_hi", "mint_sh")
    c.rounded_box(23, arm_y + 1, 4, 5, "mint", "mint_hi", "mint_sh")
    # Horn / dual sensor crest
    c.rect(10, y - 3, 2, 3, "mint_hi")
    c.rect(20, y - 3, 2, 3, "mint_hi")
    c.set(10, y - 4, "outline")
    c.set(21, y - 4, "outline")
    # Sleek helmet + glowing neon visor
    c.rounded_box(8, y, 16, 12, "violet", "violet_hi", "violet_sh")
    c.rounded_box(9, y + 2, 14, 7, "screen_bg", "screen_hi", "screen_bg")
    c.eyes(13, 19, y + 4, mood, f, "mint_hi")
    # Visor neon trim
    c.rect(10, y + 8, 12, 1, "mint")
    if mood == "celebrate":
        c.star(3, 5 + (f % 2), "spark_y", big=True)
        c.star(28, 5 - (f % 2), "mint_hi", big=True)
        c.star(16, 1 + (f % 2), "spark_y", big=True)
    elif mood == "studying":
        # Floating glowing matrix glyphs
        c.star(4, y + 4 + (f % 2), "mint_hi", big=False)
        c.star(27, y + 3 - (f % 2), "eye_cyan", big=False)


def draw_stage_5(c: Canvas, mood: str, f: int):
    """Stage 5: 아키텍트 봇 (픽셀 날개·왕관·오비탈 크리스탈의 마스터 파트너)"""
    bob = [0, -1, -2, -1][f] if mood != "celebrate" else [-1, -3, -2, 0][f]
    c.ground_shadow(16, 30, 8 if bob >= -2 else 5)
    y = 9 + bob
    # Floating pixel energy wings (left & right)
    wing_flap = 1 if f in (1, 2) else 0
    for wy_off, wx_len in [(0, 5), (2, 4), (4, 3)]:
        c.rect(2, y + 9 + wy_off - wing_flap, wx_len, 2, "gold_hi" if wy_off == 0 else "eye_cyan")
        c.rect(30 - wx_len, y + 9 + wy_off - wing_flap, wx_len, 2, "gold_hi" if wy_off == 0 else "eye_cyan")
    # Crown / Halo
    c.rect(11, y - 4, 10, 2, "gold")
    c.set(11, y - 5, "gold_hi")
    c.set(15, y - 6, "spark_w")
    c.set(16, y - 6, "spark_w")
    c.set(20, y - 5, "gold_hi")
    c.rect(12, y - 2, 8, 1, "gold_sh")
    # Hover legs with gold trim
    c.rounded_box(10, y + 18, 5, 4, "indigo", "indigo_hi", "indigo_sh")
    c.rounded_box(17, y + 18, 5, 4, "indigo", "indigo_hi", "indigo_sh")
    c.rect(11, y + 21, 3, 1, "gold")
    c.rect(18, y + 21, 3, 1, "gold")
    # Royal indigo & gold torso
    c.rounded_box(9, y + 11, 14, 8, "indigo", "indigo_hi", "indigo_sh")
    c.rect(10, y + 11, 12, 2, "gold")
    c.rounded_box(13, y + 13, 6, 4, "screen_bg", "gold_hi", "gold_sh")
    c.rect(14, y + 14, 4, 2, "gold_hi" if f % 2 == 0 else "eye_cyan")
    # Arms
    arm_y = y + 11 - (4 if mood == "celebrate" else 0)
    c.rounded_box(6, arm_y + 1, 3, 5, "gold", "gold_hi", "gold_sh")
    c.rounded_box(23, arm_y + 1, 3, 5, "gold", "gold_hi", "gold_sh")
    # Master helmet
    c.rounded_box(8, y, 16, 12, "indigo", "indigo_hi", "indigo_sh")
    c.rect(9, y + 1, 14, 1, "gold_hi")
    c.rounded_box(10, y + 2, 12, 8, "screen_bg", "screen_hi", "screen_bg")
    c.eyes(13, 19, y + 4, mood, f, "gold_hi")
    # Orbiting mini pixel crystal drones
    orb_y_l = y + 3 + [0, 1, 2, 1][f]
    orb_y_r = y + 5 - [0, 1, 2, 1][f]
    c.rect(2, orb_y_l, 3, 3, "eye_cyan")
    c.set(3, orb_y_l + 1, "spark_w")
    c.rect(27, orb_y_r, 3, 3, "gold")
    c.set(28, orb_y_r + 1, "spark_w")
    if mood == "celebrate":
        c.star(4, 3 + (f % 2), "spark_y", big=True)
        c.star(27, 3 - (f % 2), "eye_hi", big=True)
        c.star(16, 0, "spark_y", big=True)
        c.star(2, 22, "gold_hi", big=False)
        c.star(29, 22, "eye_cyan", big=False)


def write_png(path: str, width: int, height: int, rgba_rows: list[bytes]):
    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    raw = b"".join(b"\x00" + row for row in rgba_rows)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, level=9))
        + chunk(b"IEND", b"")
    )
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as fp:
        fp.write(png)


def render_sheet(draw_fn) -> list[bytes]:
    sheet = [[(0, 0, 0, 0) for _ in range(W)] for _ in range(H)]
    moods = ["idle", "studying", "celebrate"]
    for r, mood in enumerate(moods):
        for col in range(COLS):
            c = Canvas(FRAME, FRAME)
            draw_fn(c, mood, col)
            for y in range(FRAME):
                for x in range(FRAME):
                    sheet[r * FRAME + y][col * FRAME + x] = c.px[y][x]
    return [b"".join(bytes(px) for px in row) for row in sheet]


def main():
    stages = [
        ("stage-1.png", draw_stage_1),
        ("stage-2.png", draw_stage_2),
        ("stage-3.png", draw_stage_3),
        ("stage-4.png", draw_stage_4),
        ("stage-5.png", draw_stage_5),
    ]
    total_bytes = 0
    for name, fn in stages:
        out = os.path.join(OUT_DIR, name)
        write_png(out, W, H, render_sheet(fn))
        sz = os.path.getsize(out)
        total_bytes += sz
        print(f"Generated {out} ({sz} bytes)")
    print(f"Total sprite bundle size: {total_bytes} bytes ({total_bytes / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
