import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "ps 출력에서 좀비의 부모 찾기",
    prompt: md`
\`ps\`의 출력에서 좀비 프로세스를 찾아 부모별로 세고, 문맥 교환 횟수로 프로그램의 종류를 구분하는 함수 세 개를 완성합니다. 좀비는 부모가 종료 코드를 읽지 않아 남은 것이므로, 문제를 고치려면 부모를 찾아야 합니다.

**1. \`parse_ps(text)\`**: \`ps\`의 출력을 읽기 쉬운 자료로 바꿉니다.

- 전달받는 값: \`ps\`의 출력 전체인 문자열 \`text\`
- 반환하는 값: 프로세스마다 딕셔너리 하나를 만들어 순서대로 저장한 리스트

1. 첫 줄의 열 이름을 딕셔너리의 키(값을 찾는 이름)로 씁니다.
2. \`PID\`와 \`PPID\`의 값은 정수로 바꿉니다. 나머지는 문자열로 둡니다.
3. 마지막 열 \`COMMAND\`에는 공백이 있을 수 있으므로 나누지 않습니다.
4. 내용이 없는 줄은 건너뜁니다.

**2. \`zombie_parents(rows)\`**: 좀비의 수를 부모별로 셉니다.

- 전달받는 값: \`parse_ps\`가 반환한 리스트 \`rows\`
- 반환하는 값: \`{부모의 PID: 좀비 수}\` 모양의 딕셔너리. 좀비가 없으면 빈 딕셔너리 \`{}\`
- 규칙: \`STAT\`이 \`Z\`로 시작하면 좀비입니다.

**3. \`kind(voluntary, nonvoluntary)\`**: 프로그램의 종류를 구분합니다.

- 전달받는 값: 자발적 문맥 교환 횟수와 비자발적 문맥 교환 횟수
- 반환하는 값: 자발적 교환이 더 많으면 \`"I/O 중심"\`, 비자발적 교환이 더 많으면 \`"CPU 중심"\`, 같으면 \`"알 수 없음"\`

시작 코드의 \`SAMPLE\`을 읽은 결과의 예는 다음과 같습니다.

| 호출 | 결과 |
| --- | --- |
| \`parse_ps(SAMPLE)[1]\` | \`{"PID": 4210, "PPID": 4100, "STAT": "Z", "COMMAND": "worker"}\` |
| \`zombie_parents(parse_ps(SAMPLE))\` | \`{4100: 2, 4300: 1}\` |
| \`kind(76, 0)\` | \`"I/O 중심"\` |
`,
    starter: py`
SAMPLE = """  PID  PPID STAT COMMAND
 4100     1 Ss   /usr/bin/server --port 80
 4210  4100 Z    worker
 4211  4100 Z    worker
 4300     1 R+   python3 train.py
 4301  4300 Z    helper
"""

def parse_ps(text):
    # TODO: 줄마다 열 이름과 값을 짝지은 딕셔너리를
    # 만들어 리스트에 추가합니다.
    return []

def zombie_parents(rows):
    # TODO: STAT이 Z로 시작하는 프로세스의 수를 PPID별로 셉니다.
    return {}

def kind(voluntary, nonvoluntary):
    # TODO: 두 횟수를 비교해 세 문자열 가운데 하나를 반환합니다.
    return ""

for row in parse_ps(SAMPLE):
    print(row)
print(zombie_parents(parse_ps(SAMPLE)))
`,
    tests: py`
@test("parse_ps: 열 이름으로 읽고 번호는 정수로 바꾼다")
def _():
    rows = parse_ps(SAMPLE)
    assert len(rows) == 5, f"프로세스는 5개입니다. 결과: {len(rows)}개"
    assert rows[0] == {"PID": 4100, "PPID": 1, "STAT": "Ss", "COMMAND": "/usr/bin/server --port 80"}, f"결과: {rows[0]}"

@test("parse_ps: 내용이 없는 줄은 건너뛴다")
def _():
    assert parse_ps("  PID  PPID STAT COMMAND\n\n   7     1 S    sleep 10\n\n") == [
        {"PID": 7, "PPID": 1, "STAT": "S", "COMMAND": "sleep 10"}
    ]

@test("zombie_parents: 부모별로 좀비를 센다")
def _():
    assert zombie_parents(parse_ps(SAMPLE)) == {4100: 2, 4300: 1}
    assert zombie_parents([]) == {}

@test("zombie_parents: Z 뒤에 다른 문자가 있어도 좀비로 센다")
def _():
    rows = [{"PID": 9, "PPID": 5, "STAT": "Zs", "COMMAND": "x"}, {"PID": 10, "PPID": 5, "STAT": "S", "COMMAND": "Z"}]
    assert zombie_parents(rows) == {5: 1}, "COMMAND 열이 아니라 STAT 열을 확인해야 합니다"

@test("kind: 문맥 교환의 종류로 구분한다")
def _():
    assert kind(76, 0) == "I/O 중심"
    assert kind(2, 5) == "CPU 중심"
    assert kind(3, 3) == "알 수 없음"
`,
    hints: [
      "`parse_ps`는 세 단계로 생각합니다. 먼저 내용이 없는 줄을 제외합니다. 다음으로 첫 줄을 나누어 열 이름을 얻습니다. 마지막으로 나머지 줄마다 값을 나누고 열 이름과 짝지어 딕셔너리를 만듭니다. `zombie_parents`는 빈 딕셔너리에서 시작해, 좀비를 찾을 때마다 그 부모의 좀비 수를 1씩 늘립니다.",
      "틀리기 쉬운 점은 세 가지입니다. `line.split()`으로 나누면 `COMMAND`의 공백까지 나누어지므로, 나누는 횟수를 `len(names) - 1`로 제한합니다. 나눈 값은 모두 문자열이므로 `PID`와 `PPID`는 `int()`로 바꿉니다. `STAT`은 `Zs`일 수도 있으므로 `==`로 비교하지 않고 `startswith(\"Z\")`로 확인합니다.",
      "내용이 있는 줄은 `[line for line in text.splitlines() if line.strip()]`으로 얻습니다. 한 줄은 `dict(zip(names, line.split(None, len(names) - 1)))`로 딕셔너리가 됩니다. 부모별 개수는 `counts[ppid] = counts.get(ppid, 0) + 1`로 셉니다. `get(ppid, 0)`은 `ppid`가 아직 없으면 0을 반환합니다.",
    ],
    solution: py`
SAMPLE = """  PID  PPID STAT COMMAND
 4100     1 Ss   /usr/bin/server --port 80
 4210  4100 Z    worker
 4211  4100 Z    worker
 4300     1 R+   python3 train.py
 4301  4300 Z    helper
"""

def parse_ps(text):
    lines = [line for line in text.splitlines() if line.strip()]
    names = lines[0].split()
    rows = []
    for line in lines[1:]:
        row = dict(zip(names, line.split(None, len(names) - 1)))
        row["PID"], row["PPID"] = int(row["PID"]), int(row["PPID"])
        rows.append(row)
    return rows

def zombie_parents(rows):
    counts = {}
    for row in rows:
        if row["STAT"].startswith("Z"):
            counts[row["PPID"]] = counts.get(row["PPID"], 0) + 1
    return counts

def kind(voluntary, nonvoluntary):
    if voluntary > nonvoluntary:
        return "I/O 중심"
    if nonvoluntary > voluntary:
        return "CPU 중심"
    return "알 수 없음"

for row in parse_ps(SAMPLE):
    print(row)
print(zombie_parents(parse_ps(SAMPLE)))
`,
  },
]);
