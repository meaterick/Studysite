"""Render the electromagnetism figures with Pillow and Noto Sans CJK KR."""

from functools import lru_cache
from math import atan2, cos, pi, sin
from pathlib import Path
from subprocess import check_output

from PIL import Image, ImageDraw, ImageFont

WIDTH, HEIGHT, SCALE = 1040, 520, 2
PAPER, INK, LINE = "#f5f8fc", "#202e44", "#d4deeb"
ORANGE, BLUE, GREEN = "#b64117", "#1d58a0", "#176d60"
WARM, COOL = "#ffecde", "#eaf3ff"
OUTPUT = Path(__file__).resolve().parents[2] / "public" / "images" / "electromagnetism"


@lru_cache
def font(size, bold=False):
    weight = "Bold" if bold else "Regular"
    locator = check_output(
        ["fc-match", "-f", "%{file}\n%{index}", f"Noto Sans CJK KR:style={weight}"], text=True
    )
    file, index = locator.splitlines()
    return ImageFont.truetype(file, size * SCALE, index=int(index))


class Drawing:
    def __init__(self):
        self.image = Image.new("RGB", (WIDTH * SCALE, HEIGHT * SCALE), PAPER)
        self.draw = ImageDraw.Draw(self.image)

    def text(self, at, text, size=34, color=INK, bold=False):
        self.draw.text(self.scaled(at), text, font=font(size, bold), fill=color, anchor="mm")

    @staticmethod
    def scaled(values):
        return tuple(round(value * SCALE) for value in values)

    def line(self, points, color=INK, width=5):
        self.draw.line([self.scaled(point) for point in points], fill=color, width=width * SCALE, joint="curve")

    def box(self, bounds, fill, outline=None, radius=14, width=2):
        self.draw.rounded_rectangle(self.scaled(bounds), radius=radius * SCALE, fill=fill, outline=outline, width=width * SCALE)

    def ellipse(self, bounds, fill=None, outline=None, width=3):
        self.draw.ellipse(self.scaled(bounds), fill=fill, outline=outline, width=width * SCALE)

    def arrow(self, start, end, color=INK, width=6, head=17):
        self.line([start, end], color, width)
        angle = atan2(end[1] - start[1], end[0] - start[0])
        wings = [(end[0] - head * cos(angle + a), end[1] - head * sin(angle + a)) for a in (-0.48, 0.48)]
        self.draw.polygon([self.scaled(point) for point in [end, *wings]], fill=color)

    def panels(self, first, second):
        for left, label in ((24, first), (528, second)):
            self.box((left, 24, left + 488, 496), "white", LINE, radius=24)
            self.text((left + 244, 86), label, size=40, bold=True)

    def save(self, name):
        self.image.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS).save(OUTPUT / name, optimize=True)


def charge_forces():
    figure = Drawing()
    figure.panels("같은 부호", "반대 부호")
    for left, repel in ((24, True), (528, False)):
        for x, positive in ((left + 146, True), (left + 342, repel)):
            color, fill = (ORANGE, WARM) if positive else (BLUE, COOL)
            figure.ellipse((x - 44, 232, x + 44, 320), fill, color, width=4)
            figure.text((x, 274), "+" if positive else "−", 56, color, True)
        if repel:
            figure.arrow((left + 91, 276), (left + 32, 276))
            figure.arrow((left + 397, 276), (left + 456, 276))
        else:
            figure.arrow((left + 195, 276), (left + 239, 276))
            figure.arrow((left + 293, 276), (left + 249, 276))
        figure.text((left + 244, 415), "서로 밀어낸다" if repel else "서로 끌어당긴다")
    figure.save("charge-forces.png")


def capacitor_field():
    figure = Drawing()
    figure.box((24, 24, 1016, 496), "white", LINE, radius=24)
    figure.text((250, 94), "양전하가 모인 판", 40, ORANGE, True)
    figure.text((790, 94), "음전하가 모인 판", 40, BLUE, True)
    for center, color, tint, symbol in ((250, ORANGE, WARM, "+"), (790, BLUE, COOL, "−")):
        figure.box((center - 44, 147, center + 44, 425), tint, color, radius=12, width=4)
        for y in range(191, 389, 64):
            figure.text((center, y), symbol, 44, color, True)
    for y in range(191, 389, 64):
        figure.arrow((328, y), (712, y), GREEN)
    figure.text((520, 440), "전기장 방향", 36, GREEN, True)
    figure.save("capacitor-field.png")


def dc_connections():
    figure = Drawing()
    figure.panels("직렬 연결", "병렬 연결")
    for left, parallel in ((24, False), (528, True)):
        x0, x1, y0, y1 = left + 65, left + 423, (204 if parallel else 236), 406
        figure.line([(left + 232, y1), (x0, y1), (x0, y0), (x1, y0), (x1, y1), (left + 259, y1)])
        figure.line([(left + 232, y1 - 24), (left + 232, y1 + 24)])
        figure.line([(left + 259, y1 - 14), (left + 259, y1 + 14)])
        figure.text((left + 202, 448), "+", 30, ORANGE, True)
        figure.text((left + 290, 448), "−", 30, BLUE, True)
        figure.text((left + 245, 458), "9 V", 30, bold=True)
        if parallel:
            figure.line([(x0, 310), (x1, 310)])
            for x in (x0, x1):
                figure.ellipse((x - 7, 303, x + 7, 317), INK)
            positions = ((left + 245, y0), (left + 245, 310))
        else:
            positions = ((left + 170, y0), (left + 320, y0))
        for (x, y), label, color, tint in zip(positions, ("R1  6 Ω", "R2  3 Ω"), (ORANGE, BLUE), (WARM, COOL)):
            figure.box((x - 53, y - 19, x + 53, y + 19), tint, color, radius=2, width=4)
            figure.text((x, y - 47), label, 32, color, True)
    figure.save("series-parallel.png")


def wire_field():
    figure = Drawing()
    figure.panels("전류가 다가온다", "전류가 멀어진다")
    for x, towards in ((268, True), (772, False)):
        y, radius = 267, 108
        figure.ellipse((x - 37, y - 37, x + 37, y + 37), COOL, BLUE, width=4)
        if towards:
            figure.ellipse((x - 10, y - 10, x + 10, y + 10), BLUE)
        else:
            figure.line([(x - 13, y - 13), (x + 13, y + 13)], BLUE)
            figure.line([(x - 13, y + 13), (x + 13, y - 13)], BLUE)
        figure.ellipse((x - radius, y - radius, x + radius, y + radius), outline=GREEN, width=6)
        for angle in (pi / 4, 5 * pi / 4):
            prev = angle - 0.17 if towards else angle + 0.17
            start = (x + radius * cos(prev), y - radius * sin(prev))
            end = (x + radius * cos(angle), y - radius * sin(angle))
            figure.arrow(start, end, GREEN, width=6, head=22)
        figure.text((x, 432), "반시계 방향" if towards else "시계 방향", 36, GREEN, True)
    figure.save("wire-magnetic-field.png")


def magnet_and_coil():
    figure = Drawing()
    figure.panels("N극이 다가온다", "N극이 멀어진다")
    for left, approach in ((24, True), (528, False)):
        figure.box((left + 52, 205, left + 140, 285), COOL, BLUE)
        figure.box((left + 140, 205, left + 228, 285), WARM, ORANGE)
        figure.text((left + 96, 245), "S", 41, BLUE, True)
        figure.text((left + 184, 245), "N", 41, ORANGE, True)
        magnet_motion = ((left + 108, 162), (left + 203, 162))
        figure.arrow(*(magnet_motion if approach else magnet_motion[::-1]), color=ORANGE)
        for x in range(left + 332, left + 369, 11):
            figure.ellipse((x - 29, 171, x + 29, 319), outline=INK, width=4)
        field_direction = ((left + 288, 375), (left + 414, 375))
        figure.arrow(*(field_direction[::-1] if approach else field_direction), color=GREEN, width=7)
        figure.text((left + 351, 428), "유도 자기장", 32, GREEN, True)
    figure.save("magnet-and-coil.png")


def wavelength():
    figure = Drawing()
    figure.box((24, 24, 1016, 496), "white", LINE, radius=24)
    middle, amplitude, start, period = 278, 102, 115, 380
    figure.line([(start, middle), (933, middle)], LINE, width=3)
    figure.arrow((start, 421), (start, 132), INK, width=4)
    figure.arrow((start, 421), (942, 421), INK, width=4)
    figure.text((108, 92), "전기장", 34, bold=True)
    figure.text((899, 459), "위치", 34, bold=True)
    points = [(x, middle - amplitude * sin(2 * pi * (x - start) / period)) for x in range(start, 935)]
    figure.line(points, BLUE, width=7)
    first_crest, second_crest = start + period / 4, start + period * 5 / 4
    for x in (first_crest, second_crest):
        figure.line([(x, 120), (x, middle - amplitude)], ORANGE, width=3)
    middle_crest = (first_crest + second_crest) / 2
    figure.arrow((middle_crest - 4, 119), (first_crest, 119), ORANGE, width=4)
    figure.arrow((middle_crest + 4, 119), (second_crest, 119), ORANGE, width=4)
    figure.text((middle_crest, 75), "파장", 40, ORANGE, True)
    figure.save("wavelength.png")


if __name__ == "__main__":
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for draw in (charge_forces, capacitor_field, dc_connections, wire_field, magnet_and_coil, wavelength):
        draw()
