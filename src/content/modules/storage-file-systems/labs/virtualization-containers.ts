import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "오버레이 파일 시스템과 CPU 몫",
    prompt: md`
1. \`Overlay(layers)\`: \`layers\`는 아래층부터 쌓은 읽기 전용 딕셔너리 \`{경로: 내용}\`의 리스트입니다. 쓰기용 층은 \`self.upper\`이고 처음에 비어 있습니다.
   - \`read(path)\`: 위층부터 찾아 내용을 돌려줍니다. 없거나 지워진 파일이면 \`FileNotFoundError\`를 일으킵니다.
   - \`write(path, text)\`: 쓰기용 층에만 씁니다.
   - \`delete(path)\`: 보이는 파일이 아니면 \`FileNotFoundError\`를 일으키고, 보이면 쓰기용 층에 \`DELETED\`를 남깁니다.
   - \`listing()\`: 지금 보이는 경로를 정렬해 돌려줍니다.
2. \`throttled(work, quota, period, threads=1)\`: 주기의 처음에 시작한 작업이 끝날 때까지 **멈추어 있던 시간**(ms)을 돌려줍니다. 작업은 스레드에 고르게 나뉘고, 코어는 충분하며, 스레드 \`threads\`개는 CPU 시간을 \`threads\`배 빠르게 씁니다.
`,
    starter: py`
DELETED = object()

class Overlay:
    def __init__(self, layers):
        self.layers, self.upper = layers, {}

    def read(self, path):
        # TODO: 쓰기용 층, 그다음 위층부터 차례로 찾습니다.
        raise FileNotFoundError(path)

    def write(self, path, text):
        # TODO: 읽기 전용 층은 고치지 않습니다.
        pass

    def delete(self, path):
        # TODO: 보이는 파일인지 확인하고 DELETED를 남깁니다.
        pass

    def listing(self):
        # TODO: 모든 층의 경로 가운데 읽을 수 있는 것만 고릅니다.
        return []

def throttled(work, quota, period, threads=1):
    # TODO: 몫을 다 쓴 주기마다 멈추는 시간은 period - quota / threads입니다.
    return 0

image = [{"/bin/sh": "셸", "/etc/app": "v1"}, {"/etc/app": "v2"}]
box = Overlay(image)
print(box.listing())
print(throttled(60, 50, 100), throttled(60, 50, 100, threads=4))
`,
    tests: py`
def image():
    return [{"/bin/sh": "셸", "/etc/app": "v1"}, {"/etc/app": "v2", "/tmp/big": "압축"}]

def missing(box, path, action="read"):
    try:
        getattr(box, action)(path)
    except FileNotFoundError:
        return True
    return False

@test("read: 위층의 파일이 보인다")
def _():
    box = Overlay(image())
    assert box.read("/etc/app") == "v2" and box.read("/bin/sh") == "셸"
    assert missing(box, "/none")

@test("write: 읽기 전용 층을 바꾸지 않는다")
def _():
    layers = image()
    first, second = Overlay(layers), Overlay(layers)
    first.write("/etc/app", "v3")
    assert first.read("/etc/app") == "v3" and second.read("/etc/app") == "v2"
    assert layers == image(), "이미지의 층은 그대로여야 합니다"

@test("delete: 표시만 남기고 아래층에는 그대로 있다")
def _():
    layers = image()
    box = Overlay(layers)
    box.delete("/tmp/big")
    assert missing(box, "/tmp/big") and layers[1]["/tmp/big"] == "압축"
    assert missing(box, "/tmp/big", "delete"), "이미 지운 파일은 다시 지울 수 없습니다"
    box.write("/tmp/big", "새 파일")
    assert box.read("/tmp/big") == "새 파일"

@test("listing: 지금 보이는 파일만 나온다")
def _():
    box = Overlay(image())
    box.write("/data", "x")
    box.delete("/bin/sh")
    assert box.listing() == ["/data", "/etc/app", "/tmp/big"], f"결과: {box.listing()}"

@test("throttled: 몫을 다 쓴 주기마다 멈춘다")
def _():
    assert throttled(30, 50, 100) == 0 and throttled(50, 50, 100) == 0
    assert throttled(60, 50, 100) == 50, f"결과: {throttled(60, 50, 100)}"
    assert throttled(200, 50, 100) == 150
    assert approx(throttled(60, 50, 100, threads=4), 87.5)
`,
    hints: [
      "`read`에서는 `for layer in [self.upper, *reversed(self.layers)]:`로 찾고, 찾은 내용이 `DELETED`이면 `FileNotFoundError`를 일으킵니다.",
      "`delete`는 먼저 `self.read(path)`를 불러 보이는 파일인지 확인한 뒤 `self.upper[path] = DELETED`를 넣습니다. `listing`은 모든 층의 경로를 집합으로 모아 `read`가 되는 것만 남깁니다.",
      "다음 주기로 넘어가는 횟수는 `math.ceil(work / quota) - 1`입니다. 작업이 몫과 정확히 같으면 멈추지 않고 끝납니다.",
    ],
    solution: py`
import math

DELETED = object()

class Overlay:
    def __init__(self, layers):
        self.layers, self.upper = layers, {}

    def read(self, path):
        for layer in [self.upper, *reversed(self.layers)]:
            if path in layer:
                if layer[path] is DELETED:
                    break
                return layer[path]
        raise FileNotFoundError(path)

    def write(self, path, text):
        self.upper[path] = text

    def delete(self, path):
        self.read(path)
        self.upper[path] = DELETED

    def listing(self):
        paths = set(self.upper).union(*self.layers)
        visible = []
        for path in sorted(paths):
            try:
                self.read(path)
            except FileNotFoundError:
                continue
            visible.append(path)
        return visible

def throttled(work, quota, period, threads=1):
    waits = math.ceil(work / quota) - 1
    return waits * (period - quota / threads)

image = [{"/bin/sh": "셸", "/etc/app": "v1"}, {"/etc/app": "v2"}]
box = Overlay(image)
print(box.listing())
print(throttled(60, 50, 100), throttled(60, 50, 100, threads=4))
`,
  },
]);
