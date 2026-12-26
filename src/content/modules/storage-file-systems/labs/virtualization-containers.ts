import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "오버레이 파일 시스템과 CPU 할당량",
    prompt: md`
두 가지를 완성합니다. \`Overlay\`는 오버레이 파일 시스템의 읽기, 쓰기, 지우기 규칙을 딕셔너리로 재현하는 클래스입니다. \`throttled\`는 CPU 할당량을 모두 써서 멈춘 시간을 계산하는 함수입니다.

**클래스 \`Overlay\`**

클래스는 데이터와 그 데이터를 다루는 함수를 묶어 정의한 것입니다. \`box = Overlay(layers)\`는 이 정의에 따라 컨테이너 하나의 파일 시스템을 만들어 \`box\`에 저장합니다. 클래스 안의 함수에서는 \`self\`가 그 파일 시스템을 가리킵니다.

**사용하는 값**

- \`self.layers\`: 이미지의 읽기 전용 층을 **아래층부터** 차례로 저장한 리스트입니다. 층 하나는 \`{경로: 내용}\` 형식의 딕셔너리입니다.
- \`self.upper\`: 쓰기용 층입니다. 형식은 같고, 처음에는 비어 있습니다.
- \`DELETED\`: 지웠다는 표시로 쓰는 값입니다. 쓰기용 층에 파일의 내용 대신 저장합니다.

**완성할 함수**

1. \`read(path)\`: 쓰기용 층을 먼저 찾고, 이어서 읽기 전용 층을 위층부터 찾습니다. 처음 찾은 내용을 반환합니다. 어느 층에도 없거나 처음 찾은 값이 \`DELETED\`이면 \`FileNotFoundError\` 예외를 발생시킵니다.
2. \`write(path, text)\`: 쓰기용 층에만 \`text\`를 저장합니다. 반환하는 값은 없습니다.
3. \`delete(path)\`: 보이는 파일이 아니면 \`FileNotFoundError\` 예외를 발생시킵니다. 보이는 파일이면 쓰기용 층에 \`DELETED\`를 저장합니다. 반환하는 값은 없습니다.
4. \`listing()\`: 지금 보이는 모든 파일의 경로를 정렬한 리스트로 반환합니다.

Python의 예외는 함수가 작업을 끝낼 수 없음을 호출한 코드에 알리는 기능입니다. CPU가 감지하는 예외와는 다릅니다. \`raise FileNotFoundError(path)\`를 실행하면 함수가 바로 끝나고 예외가 전달됩니다.

**함수 \`throttled(work, quota, period, threads=1)\`**

**전달받는 값**: \`work\`는 작업에 필요한 CPU 시간, \`quota\`는 한 주기의 할당량, \`period\`는 주기이며 단위는 모두 ms입니다. \`threads\`는 동시에 실행하는 스레드의 수이고, 생략하면 1입니다.

**반환하는 값**: 작업이 끝날 때까지 **멈추어 있던 시간**의 합(ms)입니다.

1. 작업은 주기의 처음에 시작하고, 모든 스레드에 고르게 나뉩니다. 코어의 수는 충분합니다.
2. 스레드 \`threads\`개는 한 주기의 할당량을 \`quota / threads\` ms 만에 모두 씁니다.
3. 할당량을 모두 쓰고도 작업이 남아 있으면 그 주기의 나머지 시간 동안 멈춥니다.
4. 할당량을 모두 쓴 순간에 작업도 끝나면 멈추지 않습니다.

**입력과 결과의 예**

\`layers\`가 \`[{"/bin/sh": "셸", "/etc/app": "v1"}, {"/etc/app": "v2"}]\`일 때의 결과입니다.

| 실행하는 코드 | 결과 |
| --- | --- |
| \`box.read("/etc/app")\` | \`"v2"\` (위층의 내용) |
| \`box.listing()\` | \`["/bin/sh", "/etc/app"]\` |
| \`box.delete("/bin/sh")\` 다음에 \`box.read("/bin/sh")\` | \`FileNotFoundError\` 예외 |
| \`throttled(50, 50, 100)\` | \`0.0\` (첫 주기 안에 끝나 멈추지 않습니다) |
| \`throttled(60, 50, 100)\` | \`50.0\` (50 ms 실행한 뒤 50 ms 멈춥니다) |
| \`throttled(60, 50, 100, threads=4)\` | \`87.5\` (12.5 ms 실행한 뒤 87.5 ms 멈춥니다) |
`,
    starter: py`
DELETED = object()   # 지웠다는 표시입니다. 다른 어떤 값과도 같지 않습니다.

class Overlay:
    def __init__(self, layers):
        self.layers, self.upper = layers, {}

    def read(self, path):
        # TODO: self.upper를 먼저 찾고, 이어서 self.layers를
        # 마지막 층부터 찾습니다.
        raise FileNotFoundError(path)

    def write(self, path, text):
        # TODO: self.upper에만 저장합니다.
        # self.layers는 바꾸지 않습니다.
        pass

    def delete(self, path):
        # TODO: 보이는 파일인지 확인한 뒤 self.upper에
        # DELETED를 저장합니다.
        pass

    def listing(self):
        # TODO: 모든 층의 경로 가운데 read로 읽을 수 있는
        # 것만 정렬해 반환합니다.
        return []

def throttled(work, quota, period, threads=1):
    # TODO: 할당량을 모두 쓰고도 작업이 남은 주기마다
    # period - quota / threads만큼 멈춥니다.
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

@test("read: 같은 경로가 여러 층에 있으면 위층의 내용을 반환한다")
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
    assert layers == image(), "이미지의 층(layers)은 바뀌지 않아야 합니다"

@test("delete: 쓰기용 층에 표시만 저장하고 읽기 전용 층은 바꾸지 않는다")
def _():
    layers = image()
    box = Overlay(layers)
    box.delete("/tmp/big")
    assert missing(box, "/tmp/big") and layers[1]["/tmp/big"] == "압축"
    assert missing(box, "/tmp/big", "delete"), "이미 지운 파일은 다시 지울 수 없습니다"
    box.write("/tmp/big", "새 파일")
    assert box.read("/tmp/big") == "새 파일"

@test("listing: 지금 보이는 파일의 경로만 정렬해 반환한다")
def _():
    box = Overlay(image())
    box.write("/data", "x")
    box.delete("/bin/sh")
    assert box.listing() == ["/data", "/etc/app", "/tmp/big"], f"결과: {box.listing()}"

@test("throttled: 할당량을 모두 쓰고도 작업이 남은 주기마다 멈춘다")
def _():
    assert throttled(30, 50, 100) == 0 and throttled(50, 50, 100) == 0
    assert throttled(60, 50, 100) == 50, f"결과: {throttled(60, 50, 100)}"
    assert throttled(200, 50, 100) == 150
    assert approx(throttled(60, 50, 100, threads=4), 87.5)
`,
    hints: [
      "`read`부터 완성합니다. `delete`와 `listing`은 `read`를 호출해 보이는 파일인지 확인할 수 있기 때문입니다. `read`에서는 `self.upper`, `self.layers`의 마지막 층, 그 아래층의 순서로 경로를 찾습니다.\n\n`throttled`에서는 두 값을 차례로 구합니다. 먼저 할당량을 모두 쓰고도 작업이 남은 주기의 수를 구하고, 여기에 한 주기에서 멈추는 시간을 곱합니다.",
      "`read`에서 `DELETED`를 찾으면 아래층을 더 찾지 않고 바로 예외를 발생시킵니다. 계속 찾으면 아래층에 있는 같은 경로의 파일을 반환하게 됩니다.\n\n`delete`에서 `self.layers`의 파일을 지우면 같은 이미지를 쓰는 다른 컨테이너에서도 파일이 사라집니다. `self.upper`에 표시만 저장합니다.\n\n`throttled`에서 작업이 할당량으로 나누어떨어지면 마지막 주기에는 멈추지 않습니다. 할당량이 50일 때 작업이 50이면 0번, 60이면 1번, 200이면 3번 멈춥니다.",
      "`read`는 `for layer in [self.upper, *reversed(self.layers)]:`로 반복합니다. `reversed`는 리스트를 뒤에서부터 읽고, `*`는 읽은 원소를 새 리스트에 하나씩 추가합니다. `path in layer`는 그 층에 경로가 있는지, `layer[path] is DELETED`는 지웠다는 표시인지 확인합니다.\n\n`delete`는 `self.read(path)`를 호출한 다음 `self.upper[path] = DELETED`를 실행합니다. 파일이 보이지 않으면 `read`에서 발생한 예외가 그대로 전달됩니다.\n\n`listing`은 `set(self.upper).union(*self.layers)`로 모든 층의 경로를 중복 없이 모읍니다. `sorted`로 정렬한 경로마다 `try:` 안에서 `self.read(path)`를 호출합니다. `except FileNotFoundError:`에서는 `continue`로 다음 경로로 넘어갑니다.\n\n멈추는 횟수는 `math.ceil(work / quota) - 1`입니다. `math.ceil`은 소수점 아래를 올림하며, 사용하려면 코드의 처음에 `import math`가 필요합니다.",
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
