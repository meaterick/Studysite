import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex0",
    title: "준비 실습: if/elif/else 분기와 None 검사",
    prompt: md`
주어진 \`score\`와 \`note\`의 값에 따라 두 변수를 채웁니다.

1. \`grade\`: \`score\`가 90 이상이면 \`"A"\`, 80 이상이면 \`"B"\`, 그 밖은 \`"C"\`를 저장합니다. \`if\` / \`elif\` / \`else\`를 씁니다.
2. \`is_missing\`: \`note\`가 \`None\`인지 \`is None\`으로 검사한 결과를 저장합니다.
`,
    starter: py`
score = 84
note = None

grade = ""
# TODO: score가 90 이상이면 "A", 80 이상이면 "B", 아니면 "C"를 grade에 대입합니다.

is_missing = False  # TODO: note가 None인지 is None으로 검사합니다.

print(grade, is_missing)
`,
    tests: py`
@test("score가 84일 때의 grade")
def _():
    assert grade == "B", f"grade={grade!r}"

@test("score를 100, 90, 89, 80, 79로 바꾸어도 맞다")
def _():
    for value, want in ((100, "A"), (90, "A"), (89, "B"), (80, "B"), (79, "C")):
        assert rerun(score=value)["grade"] == want

@test("is_missing은 note가 None일 때만 True")
def _():
    assert is_missing is True, f"is_missing={is_missing!r}"
    assert rerun(note="메모")["is_missing"] is False
    assert rerun(note="")["is_missing"] is False
`,
    hints: [
      "`if score >= 90:` 다음에 `elif score >= 80:`과 `else:`를 차례로 씁니다.",
      "`is_missing = note is None`처럼 `is None` 연산자로 검사합니다.",
    ],
    solution: py`
score = 84
note = None

grade = ""
if score >= 90:
    grade = "A"
elif score >= 80:
    grade = "B"
else:
    grade = "C"

is_missing = note is None

print(grade, is_missing)
`,
  },
  {
    key: "ex1",
    title: "점수 등급과 확률 임계값",
    prompt: md`
:::info 실습 시작 코드 안내
함수(\`def\`·\`return\`)는 [[lesson:functions-scope]]에서 배웁니다. 지금은 함수의 뼈대를 유지하고 TODO 자리에 이 레슨의 비교·조건문과 조건 표현식을 채웁니다.
:::

두 함수의 TODO를 채웁니다.

1. \`grade(score)\`: 90 이상 \`"A"\`, 80 이상 \`"B"\`, 70 이상 \`"C"\`, 그 밖은 \`"F"\`를 돌려줍니다. 0보다 작거나 100보다 큰 점수는 \`"invalid"\`입니다.
2. \`classify(prob, threshold)\`: 확률 \`prob\`이 \`threshold\` 이상이면 \`"양성"\`, 아니면 \`"음성"\`을 돌려줍니다. 조건 표현식으로 한 줄에 씁니다.
`,
    starter: py`
def grade(score):
    """0~100 점수 → 등급. 범위를 벗어나면 "invalid" """
    if score < 0 or score > 100:
        return "invalid"
    # TODO: 좁은 조건(90 이상)부터 차례로 검사해 등급을 돌려줍니다.
    return "F"

def classify(prob, threshold=0.5):
    """확률이 임계값 이상이면 "양성", 아니면 "음성" """
    return ""   # TODO: 조건 표현식 A if 조건 else B

for s in (95, 90, 89.5, 70, 69, -3):
    print(s, grade(s))
print(classify(0.73), classify(0.5), classify(0.2), classify(0.6, threshold=0.7))
`,
    tests: py`
@test("등급 경계: 90 → A, 89.5 → B, 80 → B, 70 → C, 69 → F")
def _():
    got = [grade(s) for s in (90, 89.5, 80, 70, 69)]
    assert got == ["A", "B", "B", "C", "F"], f"결과: {got}"

@test("100점과 0점은 유효하다")
def _():
    assert grade(100) == "A" and grade(0) == "F", f"100점: {grade(100)}, 0점: {grade(0)}"

@test("범위를 벗어난 점수는 invalid")
def _():
    assert grade(-1) == "invalid" and grade(101) == "invalid"

@test("임계값과 같으면 양성")
def _():
    assert classify(0.5) == "양성", f"classify(0.5) = {classify(0.5)!r}"

@test("임계값을 바꾸면 결과가 바뀐다")
def _():
    assert classify(0.6) == "양성" and classify(0.6, threshold=0.7) == "음성"
    assert classify(0.2) == "음성"
`,
    hints: [
      "`if score >= 90: return \"A\"` 다음에 `if score >= 80: return \"B\"`처럼 쓰면, 앞에서 돌려준 경우는 뒤 조건까지 가지 않습니다.",
      "넓은 조건(70 이상)을 먼저 쓰면 95점도 C가 됩니다. 90 → 80 → 70 순서로 씁니다.",
      "`return \"양성\" if prob >= threshold else \"음성\"`입니다. 같을 때 양성이므로 `>=`를 씁니다.",
    ],
    solution: py`
def grade(score):
    if score < 0 or score > 100:
        return "invalid"
    if score >= 90:
        return "A"
    elif score >= 80:
        return "B"
    elif score >= 70:
        return "C"
    else:
        return "F"

def classify(prob, threshold=0.5):
    return "양성" if prob >= threshold else "음성"

for s in (95, 90, 89.5, 70, 69, -3):
    print(s, grade(s))
print(classify(0.73), classify(0.5), classify(0.2), classify(0.6, threshold=0.7))
`,
  },
]);
