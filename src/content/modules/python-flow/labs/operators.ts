import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex0",
    title: "준비 실습: 몫·나머지와 f-string 출력",
    prompt: md`
쿠키 17개를 한 상자에 5개씩 담고, 결과를 f-string으로 요약합니다.

1. \`boxes\`: \`cookies\`를 \`per_box\`로 나눈 정수 몫(\`//\`)을 저장합니다.
2. \`leftover\`: \`cookies\`를 \`per_box\`로 나눈 나머지(\`%\`)를 저장합니다.
3. \`summary\`: f-string을 써서 \`"상자 3개, 남음 2개, 정확도 84.5%"\` 문자열을 만듭니다. \`acc\`는 소수점 아래 한 자리 백분율(\`:.1%\`)로 적습니다.
`,
    starter: py`
cookies = 17
per_box = 5
acc = 0.845

boxes = 0      # TODO: // 연산자로 꽉 찬 상자 수를 구합니다.
leftover = 0   # TODO: % 연산자로 남는 쿠키 수를 구합니다.
summary = ""   # TODO: f"상자 {boxes}개, 남음 {leftover}개, 정확도 {acc:.1%}"

print(boxes, leftover)
print(summary)
`,
    tests: py`
@test("boxes는 몫, leftover는 나머지(둘 다 정수)")
def _():
    assert type(boxes) is int and boxes == 3, f"boxes={boxes!r}"
    assert type(leftover) is int and leftover == 2, f"leftover={leftover!r}"

@test("summary가 서식에 맞는다")
def _():
    assert summary == "상자 3개, 남음 2개, 정확도 84.5%", f"summary={summary!r}"

@test("쿠키 45개를 7개씩 담고, 정확도가 0.9여도 맞다")
def _():
    assert rerun(cookies=45, per_box=7)["boxes"] == 6
    assert rerun(cookies=45, per_box=7)["leftover"] == 3
    assert rerun(acc=0.9)["summary"] == "상자 3개, 남음 2개, 정확도 90.0%"
`,
    hints: [
      "`boxes = cookies // per_box`, `leftover = cookies % per_box`로 몫과 나머지를 구합니다.",
      "f-string 안에서 `{acc:.1%}`는 0.845를 `84.5%`로 바꿉니다.",
    ],
    solution: py`
cookies = 17
per_box = 5
acc = 0.845

boxes = cookies // per_box
leftover = cookies % per_box
summary = f"상자 {boxes}개, 남음 {leftover}개, 정확도 {acc:.1%}"

print(boxes, leftover)
print(summary)
`,
  },
  {
    key: "ex1",
    title: "몫·나머지와 결과 서식",
    prompt: md`
:::info 실습 시작 코드 안내
함수(\`def\`·\`return\`)는 [[lesson:functions-scope]]에서 배웁니다. 지금은 함수의 뼈대를 유지하고 TODO 자리에 이 레슨의 몫(\`//\`)·나머지(\`%\`)와 f-string 서식을 적용합니다.
:::


세 함수를 완성합니다.

1. \`split_seconds(total)\`: 초 단위 시간을 \`(시, 분, 초)\` 튜플로 바꿉니다. 3,725초는 \`(1, 2, 5)\`입니다.
2. \`batch_count(n, batch_size)\`: \`n\`개를 \`batch_size\`개씩 묶을 때의 묶음 수를 돌려줍니다. 마지막의 덜 찬 묶음도 하나로 셉니다. \`math\` 모듈 없이 \`//\`와 \`%\`만 씁니다.
3. \`report(name, acc, loss)\`: \`"모델 A | 정확도 84.6% | 손실 0.312"\` 형식의 문자열을 돌려줍니다. 정확도는 소수점 아래 한 자리 백분율, 손실은 소수점 아래 세 자리입니다.
`,
    starter: py`
def split_seconds(total):
    """초 단위 시간 → (시, 분, 초)"""
    hours = 0     # TODO: total을 3600으로 나눈 몫
    rest = 0      # TODO: total을 3600으로 나눈 나머지
    minutes = 0   # TODO: rest를 60으로 나눈 몫
    seconds = 0   # TODO: rest를 60으로 나눈 나머지
    return hours, minutes, seconds

def batch_count(n, batch_size):
    """n개를 batch_size개씩 묶을 때의 묶음 수(덜 찬 마지막 묶음 포함)"""
    return 0      # TODO: 꽉 찬 묶음 수(//)에, 남는 것(%)이 있으면 1을 더합니다.

def report(name, acc, loss):
    """'모델 A | 정확도 84.6% | 손실 0.312' 형식의 문자열"""
    return ""     # TODO: f-string과 서식 {acc:.1%}, {loss:.3f}를 씁니다.

print(split_seconds(3725))
print(batch_count(1000, 32))
print(report("모델 A", 0.84567, 0.312345))
`,
    tests: py`
@test("split_seconds(3725) == (1, 2, 5)")
def _():
    got = split_seconds(3725)
    assert got == (1, 2, 5), f"결과: {got}"

@test("경계값: 59초, 86399초")
def _():
    assert split_seconds(59) == (0, 0, 59), f"59초: {split_seconds(59)}"
    assert split_seconds(86399) == (23, 59, 59), f"86399초: {split_seconds(86399)}"
    assert split_seconds(3600) == (1, 0, 0), f"3600초: {split_seconds(3600)}"
    assert split_seconds(60) == (0, 1, 0), f"60초: {split_seconds(60)}"

@test("batch_count: 1000개를 32개씩 → 32묶음")
def _():
    assert batch_count(1000, 32) == 32, f"결과: {batch_count(1000, 32)}"

@test("batch_count: 나누어떨어질 때, 1개, 0개")
def _():
    assert batch_count(96, 32) == 3, f"96개: {batch_count(96, 32)}"
    assert batch_count(1, 32) == 1, f"1개: {batch_count(1, 32)}"
    assert batch_count(0, 32) == 0, f"0개: {batch_count(0, 32)}"

@test("report 서식")
def _():
    got = report("모델 A", 0.84567, 0.312345)
    assert got == "모델 A | 정확도 84.6% | 손실 0.312", f"결과: {got!r}"
`,
    hints: [
      "`3725 // 3600`은 1, `3725 % 3600`은 125입니다. 남은 125초를 다시 60으로 나눕니다.",
      "남는 것이 있는지는 `n % batch_size > 0`으로 알 수 있습니다. 비교 결과 `True`는 더할 때 1로 계산됩니다.",
      "`f\"{name} | 정확도 {acc:.1%} | 손실 {loss:.3f}\"`처럼 중괄호 안에 서식을 씁니다.",
    ],
    solution: py`
def split_seconds(total):
    hours = total // 3600
    rest = total % 3600
    minutes = rest // 60
    seconds = rest % 60
    return hours, minutes, seconds

def batch_count(n, batch_size):
    return n // batch_size + (n % batch_size > 0)

def report(name, acc, loss):
    return f"{name} | 정확도 {acc:.1%} | 손실 {loss:.3f}"

print(split_seconds(3725))
print(batch_count(1000, 32))
print(report("모델 A", 0.84567, 0.312345))
`,
  },
]);
