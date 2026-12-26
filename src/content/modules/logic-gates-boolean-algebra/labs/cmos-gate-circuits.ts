import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "트랜지스터의 연결로 게이트 출력 구하기",
    prompt: md`
트랜지스터의 상태에서 게이트의 출력을 구하는 함수를 완성합니다.

**1. \`connected(kind, wiring, inputs)\`**: 한쪽 트랜지스터 묶음이 양 끝을 연결하는지 판정합니다.

- 전달받는 값: 종류 \`kind\`(\`"nMOS"\` 또는 \`"pMOS"\`), 연결 방법 \`wiring\`(\`"series"\` 또는 \`"parallel"\`), 입력 리스트 \`inputs\`
- 반환하는 값: 연결되면 \`True\`, 끊어지면 \`False\`
- nMOS는 입력이 1일 때, pMOS는 입력이 0일 때 켜집니다.
- 직렬(\`"series"\`)은 모두 켜져야 연결되고, 병렬(\`"parallel"\`)은 하나라도 켜지면 연결됩니다.

**2. \`cmos_output(pmos_wiring, nmos_wiring, inputs)\`**: 게이트의 출력을 구합니다.

| 전원 쪽(pMOS) | 0 V 쪽(nMOS) | 반환하는 값 |
| --- | --- | --- |
| 연결 | 끊어짐 | \`1\` |
| 끊어짐 | 연결 | \`0\` |
| 연결 | 연결 | \`"short"\`. 전원과 0 V가 이어진 잘못된 회로입니다 |
| 끊어짐 | 끊어짐 | \`"floating"\`. 출력이 어디에도 연결되지 않은 잘못된 회로입니다 |

| 호출 | 결과 |
| --- | --- |
| \`cmos_output("parallel", "series", [1, 1])\` | \`0\`(NAND) |
| \`cmos_output("parallel", "parallel", [0, 1])\` | \`"short"\` |
`,
    starter: py`
def connected(kind, wiring, inputs):
    # TODO: 켜지는 조건에 따라 True와 False의 리스트를 만듭니다.
    on = [v == 1 for v in inputs]
    # TODO: 직렬이면 all(on), 병렬이면 any(on)을 반환합니다.
    return all(on)

def cmos_output(pmos_wiring, nmos_wiring, inputs):
    up = connected("pMOS", pmos_wiring, inputs)
    down = connected("nMOS", nmos_wiring, inputs)
    # TODO: up과 down의 네 가지 조합에 따라 값을 반환합니다.
    return 1

for a in [0, 1]:
    for b in [0, 1]:
        print(a, b, cmos_output("parallel", "series", [a, b]),
              cmos_output("series", "parallel", [a, b]))
`,
    tests: py`
PAIRS = [[0, 0], [0, 1], [1, 0], [1, 1]]

@test("connected: nMOS는 1, pMOS는 0에서 켜진다")
def _():
    assert connected("nMOS", "series", [1]) is True and connected("nMOS", "series", [0]) is False
    assert connected("pMOS", "series", [0]) is True and connected("pMOS", "series", [1]) is False

@test("connected: 직렬과 병렬을 구분한다")
def _():
    assert connected("nMOS", "series", [1, 0]) is False, "직렬은 모두 켜져야 연결됩니다"
    assert connected("nMOS", "parallel", [1, 0]) is True, "병렬은 하나만 켜져도 연결됩니다"
    assert connected("pMOS", "parallel", [1, 0]) is True

@test("cmos_output: NAND와 NOR, NOT의 진리표")
def _():
    got = [cmos_output("parallel", "series", p) for p in PAIRS]
    assert got == [1, 1, 1, 0], f"NAND의 출력: {got}"
    got = [cmos_output("series", "parallel", p) for p in PAIRS]
    assert got == [1, 0, 0, 0], f"NOR의 출력: {got}"
    assert [cmos_output("series", "series", [v]) for v in (0, 1)] == [1, 0]

@test("cmos_output: 잘못 연결한 회로를 알려 준다")
def _():
    assert cmos_output("parallel", "parallel", [0, 1]) == "short"
    assert cmos_output("series", "series", [0, 1]) == "floating"
`,
    hints: [
      "`connected`는 먼저 트랜지스터마다 켜졌는지 판정하고, 그다음 연결 방법에 따라 전체가 이어지는지 판정합니다. `cmos_output`은 두 결과의 조합 네 가지를 `if`로 나눕니다.",
      "시작 코드의 `on`은 nMOS의 조건입니다. pMOS는 `v == 0`일 때 켜집니다. `all`은 모두 참일 때, `any`는 하나라도 참일 때 `True`입니다.",
      "`on = [v == (1 if kind == \"nMOS\" else 0) for v in inputs]`로 만들고 `return all(on) if wiring == \"series\" else any(on)`을 작성합니다. `cmos_output`에는 `if up and down: return \"short\"`, `if not up and not down: return \"floating\"`, `return 1 if up else 0`을 작성합니다.",
    ],
    solution: py`
def connected(kind, wiring, inputs):
    on = [v == (1 if kind == "nMOS" else 0) for v in inputs]
    return all(on) if wiring == "series" else any(on)

def cmos_output(pmos_wiring, nmos_wiring, inputs):
    up = connected("pMOS", pmos_wiring, inputs)
    down = connected("nMOS", nmos_wiring, inputs)
    if up and down:
        return "short"
    if not up and not down:
        return "floating"
    return 1 if up else 0

for a in [0, 1]:
    for b in [0, 1]:
        print(a, b, cmos_output("parallel", "series", [a, b]),
              cmos_output("series", "parallel", [a, b]))
`,
  },
]);
