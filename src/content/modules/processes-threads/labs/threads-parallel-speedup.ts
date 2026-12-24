import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "암달의 법칙과 일 나누기",
    prompt: md`
병렬 처리를 계획하는 세 함수를 완성합니다. \`f\`는 나눌 수 있는 비율(0 이상 1 이하)입니다.

1. \`speedup(f, n)\`: 코어 \`n\`개를 쓸 때의 속도 향상을 암달의 법칙으로 구합니다.
2. \`cores_needed(f, target)\`: 속도 향상이 \`target\`배 이상이 되는 **가장 작은** 코어 수를 돌려줍니다. 코어를 아무리 늘려도 도달할 수 없으면 \`None\`을 돌려줍니다.
3. \`split_range(total, workers)\`: 0번부터 \`total - 1\`번까지의 일을 작업자에게 연속된 구간으로 나누어 \`[(시작, 끝), ...]\`을 돌려줍니다. 끝 번호는 포함하지 않습니다. 나누어떨어지지 않으면 **앞쪽 작업자**가 하나씩 더 맡습니다.
`,
    starter: py`
def speedup(f, n):
    # TODO: 1 / ((1 - f) + f / n)
    return 1.0

def cores_needed(f, target):
    # TODO: 도달할 수 없는 목표인지 먼저 확인한 뒤, 1개부터 늘려 가며 찾습니다.
    return None

def split_range(total, workers):
    # TODO: 몫과 나머지를 이용해 구간의 길이를 정합니다.
    return []

print(speedup(0.9, 4))
print(cores_needed(0.9, 5), cores_needed(0.9, 10))
print(split_range(10, 4))
`,
    tests: py`
@test("speedup: 암달의 법칙")
def _():
    assert approx(speedup(0.9, 4), 1 / 0.325)
    assert approx(speedup(0.5, 2), 4 / 3)
    assert approx(speedup(1.0, 8), 8.0), "모두 나눌 수 있으면 코어 수만큼 빨라집니다"
    assert approx(speedup(0.0, 8), 1.0), "나눌 수 없으면 그대로입니다"

@test("cores_needed: 목표를 처음 넘는 코어 수")
def _():
    assert cores_needed(0.9, 3) == 4, f"결과: {cores_needed(0.9, 3)}"
    assert cores_needed(0.9, 5) == 9, f"코어 9개에서 5배가 됩니다. 결과: {cores_needed(0.9, 5)}"
    assert cores_needed(0.9, 1) == 1
    assert cores_needed(1.0, 8) == 8

@test("cores_needed: 상한 이상은 None")
def _():
    assert cores_needed(0.9, 10) is None, "상한 10배에는 다가갈 뿐 도달하지 못합니다"
    assert cores_needed(0.5, 3) is None

@test("split_range: 빠짐없이 겹치지 않게 나눈다")
def _():
    assert split_range(10, 4) == [(0, 3), (3, 6), (6, 8), (8, 10)], f"결과: {split_range(10, 4)}"
    assert split_range(8, 2) == [(0, 4), (4, 8)]
    parts = split_range(1000, 7)
    assert parts[0][0] == 0 and parts[-1][1] == 1000
    assert all(a[1] == b[0] for a, b in zip(parts, parts[1:])), "구간 사이가 비거나 겹칩니다"
    sizes = [end - start for start, end in parts]
    assert max(sizes) - min(sizes) <= 1, f"구간 길이의 차이는 1 이하여야 합니다: {sizes}"
`,
    hints: [
      "상한은 $1/(1-f)$입니다. `if f < 1 and target >= 1 / (1 - f) - 1e-9: return None`으로 도달할 수 없는 목표를 먼저 거릅니다.",
      "`cores_needed`에서 부동소수점 오차를 피하려면 `while speedup(f, n) < target - 1e-9: n += 1`처럼 아주 작은 여유를 둡니다.",
      "`size, extra = divmod(total, workers)`로 몫과 나머지를 구합니다. `i`번 작업자의 길이는 `size + (1 if i < extra else 0)`입니다.",
    ],
    solution: py`
def speedup(f, n):
    return 1 / ((1 - f) + f / n)

def cores_needed(f, target):
    if target <= 1:
        return 1
    if f < 1 and target >= 1 / (1 - f) - 1e-9:
        return None
    n = 1
    while speedup(f, n) < target - 1e-9:
        n += 1
    return n

def split_range(total, workers):
    size, extra = divmod(total, workers)
    parts, start = [], 0
    for i in range(workers):
        end = start + size + (1 if i < extra else 0)
        parts.append((start, end))
        start = end
    return parts

print(speedup(0.9, 4))
print(cores_needed(0.9, 5), cores_needed(0.9, 10))
print(split_range(10, 4))
`,
  },
]);
