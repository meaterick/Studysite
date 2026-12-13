import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "병합 충돌 블록 파싱과 해결",
    prompt: md`

Git 병합 충돌이 발생한 텍스트를 받아 충돌 구간을 해석하고 해결하는 두 함수를 작성합니다.

1. \`extract_conflicts(text)\`: 텍스트에서 \`<<<<<<<\`, \`=======\`, \`>>>>>>>\` 표시로 감싸인 충돌 구간을 모두 찾아 \`[{"ours": 문자열, "theirs": 문자열}, ...]\` 리스트로 돌려줍니다.
   - \`<<<<<<<\`으로 시작하는 줄과 \`=======\` 줄 사이의 줄들을 \`"\\n"\`으로 이어 \`"ours"\`에 담습니다.
   - \`=======\` 줄과 \`>>>>>>>\`으로 시작하는 줄 사이의 줄들을 \`"\\n"\`으로 이어 \`"theirs"\`에 담습니다.
2. \`resolve_conflicts(text, choices)\`: \`choices\` 리스트(\`"ours"\`, \`"theirs"\`, \`"both"\` 중 하나)에 따라 각 충돌 구간을 치환한 최종 텍스트를 돌려줍니다.
   - \`"both"\`이면 \`ours\` 줄 뒤에 \`theirs\` 줄을 이어 붙입니다(둘 다 비어 있지 않을 때 \`"\\n"\`으로 연결).
   - 충돌 구간 바깥의 일반 줄은 그대로 유지합니다.
`,
    starter: py`
def extract_conflicts(text):
    """충돌 표시 구간을 찾아 [{"ours": ..., "theirs": ...}, ...]를 돌려준다."""
    conflicts = []
    mode = "normal"
    ours, theirs = [], []
    for line in text.splitlines():
        # TODO: "<<<<<<<", "=======", ">>>>>>>" 줄을 만나면 mode를 전환하고
        # 충돌이 끝나면 {"ours": "\n".join(ours), "theirs": "\n".join(theirs)}를 추가합니다.
        pass
    return conflicts

def resolve_conflicts(text, choices):
    """choices("ours" | "theirs" | "both")에 따라 충돌 표시를 제거한 텍스트를 돌려준다."""
    out = []
    mode = "normal"
    ours, theirs = [], []
    idx = 0
    for line in text.splitlines():
        # TODO: 일반 줄은 out에 추가하고, 충돌 구간이 끝나면 choices[idx]에 맞는 줄을 out에 추가합니다.
        pass
    return "\n".join(out)

sample = """lr = 0.01
<<<<<<< HEAD
batch_size = 32
=======
batch_size = 64
>>>>>>> feat/tune
epochs = 10"""

print(extract_conflicts(sample))
print("---")
print(resolve_conflicts(sample, ["theirs"]))
`,
    tests: py`
@test("extract_conflicts: 단일 충돌 구간 추출")
def _():
    sample = "a = 1\n<<<<<<< HEAD\nb = 2\n=======\nb = 3\n>>>>>>> feat\nc = 4"
    got = extract_conflicts(sample)
    assert got == [{"ours": "b = 2", "theirs": "b = 3"}], f"결과: {got}"

@test("extract_conflicts: 여러 줄이 들어 있는 다중 충돌")
def _():
    sample = "<<<<<<< HEAD\nx = 1\ny = 2\n=======\nx = 10\n>>>>>>> b1\nmid\n<<<<<<< HEAD\nz = 0\n=======\nz = 9\n>>>>>>> b2"
    got = extract_conflicts(sample)
    assert got == [
        {"ours": "x = 1\ny = 2", "theirs": "x = 10"},
        {"ours": "z = 0", "theirs": "z = 9"},
    ], f"결과: {got}"

@test("resolve_conflicts: ours, theirs, both 선택 반영 및 표시 제거")
def _():
    sample = "top\n<<<<<<< HEAD\nA\n=======\nB\n>>>>>>> feat\nmid\n<<<<<<< HEAD\nC\n=======\nD\n>>>>>>> feat\nend"
    res1 = resolve_conflicts(sample, ["ours", "theirs"])
    assert res1 == "top\nA\nmid\nD\nend", f"결과: {res1}"
    res2 = resolve_conflicts(sample, ["both", "ours"])
    assert res2 == "top\nA\nB\nmid\nC\nend", f"결과: {res2}"
    assert "<<<<<<<" not in res2 and "=======" not in res2 and ">>>>>>>" not in res2
`,
    hints: [
      "`line.startswith(\"<<<<<<<\")`이면 `mode = \"ours\"`로 바꾸고 `ours, theirs = [], []`로 초기화합니다. `line == \"=======\"`이면 `mode = \"theirs\"`로 바꿉니다.",
      "`line.startswith(\">>>>>>>\")`이면 `mode = \"normal\"`로 되돌리고 모아 둔 `ours`와 `theirs`를 기록합니다.",
      "`resolve_conflicts`에서 `choice == \"both\"`일 때는 `out.extend(ours)` 뒤에 `out.extend(theirs)`를 호출하면 줄 단위 순서가 자연스럽게 유지됩니다.",
    ],
    solution: py`
def extract_conflicts(text):
    """충돌 표시 구간을 찾아 [{"ours": ..., "theirs": ...}, ...]를 돌려준다."""
    conflicts = []
    mode = "normal"
    ours, theirs = [], []
    for line in text.splitlines():
        if line.startswith("<<<<<<<"):
            mode = "ours"
            ours, theirs = [], []
        elif line == "=======" and mode == "ours":
            mode = "theirs"
        elif line.startswith(">>>>>>>") and mode == "theirs":
            conflicts.append({"ours": "\n".join(ours), "theirs": "\n".join(theirs)})
            mode = "normal"
        elif mode == "ours":
            ours.append(line)
        elif mode == "theirs":
            theirs.append(line)
    return conflicts

def resolve_conflicts(text, choices):
    """choices("ours" | "theirs" | "both")에 따라 충돌 표시를 제거한 텍스트를 돌려준다."""
    out = []
    mode = "normal"
    ours, theirs = [], []
    idx = 0
    for line in text.splitlines():
        if line.startswith("<<<<<<<"):
            mode = "ours"
            ours, theirs = [], []
        elif line == "=======" and mode == "ours":
            mode = "theirs"
        elif line.startswith(">>>>>>>") and mode == "theirs":
            choice = choices[idx]
            idx += 1
            if choice == "ours":
                out.extend(ours)
            elif choice == "theirs":
                out.extend(theirs)
            else:
                out.extend(ours)
                out.extend(theirs)
            mode = "normal"
        elif mode == "ours":
            ours.append(line)
        elif mode == "theirs":
            theirs.append(line)
        else:
            out.append(line)
    return "\n".join(out)

sample = """lr = 0.01
<<<<<<< HEAD
batch_size = 32
=======
batch_size = 64
>>>>>>> feat/tune
epochs = 10"""

print(extract_conflicts(sample))
print("---")
print(resolve_conflicts(sample, ["theirs"]))
`,
  },
  {
    key: "ex2",
    title: "브랜치 병합 방식 판별(Fast-Forward vs 3-way)",
    prompt: md`

커밋 이력 그래프 \`parents\`(딕셔너리: \`{커밋: 부모_커밋_또는_None}\`)와 두 브랜치가 가리키는 커밋 \`base_commit\`, \`feature_commit\`이 주어졌을 때 병합 방식을 판별하는 함수를 작성합니다.

1. \`ancestors(parents, commit)\`: \`commit\` 자신을 포함해 부모를 따라가며 만나는 모든 커밋의 집합(\`set\`)을 돌려줍니다.
2. \`merge_kind(parents, base_commit, feature_commit)\`:
   - \`feature_commit\`이 이미 \`base_commit\`의 조상이면 \`"up-to-date"\`를 돌려줍니다(이미 반영됨).
   - \`base_commit\`이 \`feature_commit\`의 조상이면 \`"fast-forward"\`를 돌려줍니다(포인터만 앞으로 이동).
   - 둘 다 아니면 갈라진 이력이므로 \`"3-way"\`를 돌려줍니다.
`,
    starter: py`
def ancestors(parents, commit):
    """commit 자신과 모든 조상 커밋의 집합을 돌려준다."""
    seen = set()
    cur = commit
    # TODO: cur가 None이 아닌 동안 seen에 추가하고 cur = parents[cur]로 이동합니다.
    return seen

def merge_kind(parents, base_commit, feature_commit):
    """base_commit에 feature_commit을 합칠 때의 병합 방식을 판별한다."""
    # TODO: ancestors를 써서 "up-to-date", "fast-forward", "3-way" 중 하나를 돌려줍니다.
    return ""

history = {
    "c1": None,
    "c2": "c1",
    "c3": "c2",
    "c4": "c2",
}
print(merge_kind(history, "c2", "c3"))
print(merge_kind(history, "c3", "c4"))
print(merge_kind(history, "c3", "c1"))
`,
    tests: py`
@test("ancestors: 루트 커밋까지의 조상 집합")
def _():
    h = {"c1": None, "c2": "c1", "c3": "c2", "c4": "c2"}
    assert ancestors(h, "c3") == {"c1", "c2", "c3"}
    assert ancestors(h, "c4") == {"c1", "c2", "c4"}

@test("merge_kind: fast-forward 판별")
def _():
    h = {"c1": None, "c2": "c1", "c3": "c2"}
    assert merge_kind(h, "c1", "c3") == "fast-forward"
    assert merge_kind(h, "c2", "c3") == "fast-forward"

@test("merge_kind: 이미 반영됨(up-to-date)과 3-way 병합")
def _():
    h = {"c1": None, "c2": "c1", "c3": "c2", "c4": "c2"}
    assert merge_kind(h, "c3", "c2") == "up-to-date"
    assert merge_kind(h, "c3", "c3") == "up-to-date"
    assert merge_kind(h, "c3", "c4") == "3-way"
`,
    hints: [
      "`while cur is not None:` 반복문 안에서 `seen.add(cur)`와 `cur = parents[cur]`를 실행합니다.",
      "`if feature_commit in ancestors(parents, base_commit): return \"up-to-date\"`를 먼저 검사하면 두 커밋이 같을 때도 올바르게 처리됩니다.",
      "다음으로 `if base_commit in ancestors(parents, feature_commit): return \"fast-forward\"`, 그렇지 않으면 `\"3-way\"`를 돌려줍니다.",
    ],
    solution: py`
def ancestors(parents, commit):
    """commit 자신과 모든 조상 커밋의 집합을 돌려준다."""
    seen = set()
    cur = commit
    while cur is not None:
        seen.add(cur)
        cur = parents[cur]
    return seen

def merge_kind(parents, base_commit, feature_commit):
    """base_commit에 feature_commit을 합칠 때의 병합 방식을 판별한다."""
    if feature_commit in ancestors(parents, base_commit):
        return "up-to-date"
    if base_commit in ancestors(parents, feature_commit):
        return "fast-forward"
    return "3-way"

history = {
    "c1": None,
    "c2": "c1",
    "c3": "c2",
    "c4": "c2",
}
print(merge_kind(history, "c2", "c3"))
print(merge_kind(history, "c3", "c4"))
print(merge_kind(history, "c3", "c1"))
`,
  },
]);
