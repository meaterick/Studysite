import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "암달의 법칙과 작업 나누기",
    prompt: md`
병렬 처리를 계획할 때 쓰는 함수 세 개를 완성합니다. 코어를 늘렸을 때의 속도 향상, 목표에 필요한 코어 수, 작업자마다 처리할 작업의 구간을 구합니다.

**전달받는 값**

- \`f\`: 전체 시간 가운데 여러 코어로 나눌 수 있는 부분의 비율(0 이상 1 이하)
- \`n\`: 코어 수
- \`target\`: 목표로 하는 속도 향상. 5이면 5배를 뜻합니다.
- \`total\`, \`workers\`: 전체 작업의 수와 작업자의 수

**반환하는 값과 규칙**

1. \`speedup(f, n)\`: 코어 \`n\`개를 쓸 때의 속도 향상을 암달의 법칙으로 계산해 반환합니다.
2. \`cores_needed(f, target)\`: 속도 향상이 \`target\` 이상이 되는 **가장 작은** 코어 수를 반환합니다. 코어를 아무리 늘려도 도달할 수 없으면 \`None\`을 반환합니다. 상한과 똑같은 목표에도 도달할 수 없습니다.
3. \`split_range(total, workers)\`: 0번부터 \`total - 1\`번까지의 작업을 작업자마다 이어진 번호로 나눕니다. 구간을 \`(시작, 끝)\`으로 나타내고 작업자 순서대로 저장한 리스트를 반환합니다. 끝 번호의 작업은 그 구간에 포함하지 않습니다. 나누어떨어지지 않으면 **앞쪽 작업자**부터 하나씩 더 처리합니다.

컴퓨터의 소수 계산에는 아주 작은 오차가 있습니다. \`cores_needed\`에서 크기를 비교할 때는 \`1e-9\`(0.000000001)만큼 여유를 둡니다.

**예**

| 호출 | 결과 | 설명 |
| --- | --- | --- |
| \`speedup(0.9, 4)\` | 약 3.08 | 본문의 표와 같은 계산입니다 |
| \`cores_needed(0.9, 5)\` | \`9\` | 코어 8개는 약 4.71배, 9개는 5배입니다 |
| \`cores_needed(0.9, 10)\` | \`None\` | 상한이 10배입니다 |
| \`split_range(10, 4)\` | \`[(0, 3), (3, 6), (6, 8), (8, 10)]\` | 10을 4로 나눈 몫은 2, 나머지는 2이므로 앞의 두 작업자가 하나씩 더 처리합니다 |
`,
    starter: py`
def speedup(f, n):
    # TODO: 암달의 법칙 1 / ((1 - f) + f / n)을 계산해 반환합니다.
    return 1.0

def cores_needed(f, target):
    # TODO: 도달할 수 없는 목표이면 None을 반환합니다.
    # 도달할 수 있으면 코어 수를 1부터 늘리며 target 이상이
    # 되는 첫 수를 찾습니다.
    return None

def split_range(total, workers):
    # TODO: total을 workers로 나눈 몫과 나머지로 구간마다 길이를 정합니다.
    return []

print(speedup(0.9, 4))
print(cores_needed(0.9, 5), cores_needed(0.9, 10))
print(split_range(10, 4))
`,
    tests: py`
@test("speedup: 암달의 법칙")
def _():
    assert approx(speedup(0.9, 4), 1 / 0.325), "f가 0.9이고 코어가 4개이면 약 3.08배입니다"
    assert approx(speedup(0.5, 2), 4 / 3)
    assert approx(speedup(1.0, 8), 8.0), "f가 1이면 속도 향상이 코어 수와 같아야 합니다"
    assert approx(speedup(0.0, 8), 1.0), "f가 0이면 코어를 늘려도 속도 향상이 1이어야 합니다"

@test("cores_needed: 목표 이상이 되는 가장 작은 코어 수")
def _():
    assert cores_needed(0.9, 3) == 4, f"코어 4개에서 처음으로 3배 이상이 됩니다. 결과: {cores_needed(0.9, 3)}"
    assert cores_needed(0.9, 5) == 9, f"코어 9개에서 5배가 됩니다. 결과: {cores_needed(0.9, 5)}"
    assert cores_needed(0.9, 1) == 1, "목표가 1배이면 코어 1개로 충분합니다"
    assert cores_needed(1.0, 8) == 8, "f가 1이면 상한이 없으므로 8배에는 코어 8개가 필요합니다"

@test("cores_needed: 도달할 수 없는 목표는 None")
def _():
    assert cores_needed(0.9, 10) is None, "속도 향상은 상한인 10배보다 항상 작으므로 None을 반환해야 합니다"
    assert cores_needed(0.5, 3) is None

@test("split_range: 빠짐없이 겹치지 않게 나눈다")
def _():
    assert split_range(10, 4) == [(0, 3), (3, 6), (6, 8), (8, 10)], f"결과: {split_range(10, 4)}"
    assert split_range(8, 2) == [(0, 4), (4, 8)]
    parts = split_range(1000, 7)
    assert parts[0][0] == 0 and parts[-1][1] == 1000
    assert all(a[1] == b[0] for a, b in zip(parts, parts[1:])), "앞 구간의 끝 번호와 다음 구간의 시작 번호가 같아야 합니다"
    sizes = [end - start for start, end in parts]
    assert max(sizes) - min(sizes) <= 1, f"구간 길이의 차이는 1 이하여야 합니다: {sizes}"
`,
    hints: [
      "`speedup`부터 완성합니다. `cores_needed`는 `speedup`을 호출해 구합니다. 먼저 목표가 상한 이상인지 확인해, 그렇다면 `None`을 반환합니다. 아니면 코어 수를 1부터 하나씩 늘리며 속도 향상이 `target` 이상이 되는 첫 수를 찾습니다. `split_range`는 `total`을 `workers`로 나눈 몫을 기본 길이로 정하고, 나머지만큼 앞쪽 구간의 길이를 1씩 늘립니다.",
      "상한은 `1 / (1 - f)`입니다. `f`가 1이면 0으로 나누게 되므로 `f < 1`일 때만 상한을 확인합니다. 컴퓨터는 0.9를 정확히 저장하지 못해 `1 / (1 - 0.9)`가 10이 아니라 10.000000000000002가 됩니다. 이 값과 10을 그대로 비교하면 도달할 수 있는 목표로 잘못 판정해 반복이 사실상 끝나지 않습니다. 그래서 상한에서 `1e-9`를 뺀 값과 비교합니다.",
      "`if f < 1 and target >= 1 / (1 - f) - 1e-9: return None`으로 도달할 수 없는 목표를 확인합니다. 그다음 `n = 1`에서 시작해 `while speedup(f, n) < target - 1e-9: n += 1`로 코어 수를 찾습니다. `size, extra = divmod(total, workers)`는 몫과 나머지를 함께 구합니다. `i`번 작업자가 처리할 작업의 수는 `size + (1 if i < extra else 0)`이며, `i`가 `extra`보다 작으면 하나를 더한다는 뜻입니다. 한 구간의 끝 번호가 다음 구간의 시작 번호가 됩니다.",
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
