import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "ps 출력에서 좀비의 부모 찾기",
    prompt: md`
\`ps\` 출력 글자를 읽어 문제가 있는 프로세스를 찾는 함수를 완성합니다.

1. \`parse_ps(text)\`: 첫 줄의 열 이름을 키로 하는 딕셔너리 리스트를 돌려줍니다. \`PID\`와 \`PPID\`는 정수로 바꿉니다. 마지막 열(\`COMMAND\`)에는 공백이 들어갈 수 있으므로 나누지 않습니다. 빈 줄은 건너뜁니다.
2. \`zombie_parents(rows)\`: 좀비(\`STAT\`이 \`Z\`로 시작)를 부모별로 세어 \`{부모 PID: 좀비 수}\`를 돌려줍니다.
3. \`kind(voluntary, nonvoluntary)\`: 자발적 문맥 교환이 더 많으면 \`"I/O 중심"\`, 비자발적 교환이 더 많으면 \`"CPU 중심"\`, 같으면 \`"알 수 없음"\`을 돌려줍니다.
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
    # TODO: 열 이름과 값을 짝지어 딕셔너리 리스트를 만듭니다.
    return []

def zombie_parents(rows):
    # TODO: STAT이 Z로 시작하는 행을 PPID별로 셉니다.
    return {}

def kind(voluntary, nonvoluntary):
    # TODO: 두 횟수를 비교합니다.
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

@test("parse_ps: 빈 줄이 있어도 된다")
def _():
    assert parse_ps("  PID  PPID STAT COMMAND\n\n   7     1 S    sleep 10\n\n") == [
        {"PID": 7, "PPID": 1, "STAT": "S", "COMMAND": "sleep 10"}
    ]

@test("zombie_parents: 부모별로 좀비를 센다")
def _():
    assert zombie_parents(parse_ps(SAMPLE)) == {4100: 2, 4300: 1}
    assert zombie_parents([]) == {}

@test("zombie_parents: Z 뒤에 다른 글자가 붙어도 좀비다")
def _():
    rows = [{"PID": 9, "PPID": 5, "STAT": "Zs", "COMMAND": "x"}, {"PID": 10, "PPID": 5, "STAT": "S", "COMMAND": "Z"}]
    assert zombie_parents(rows) == {5: 1}, "명령 이름이 아니라 STAT 열을 보아야 합니다"

@test("kind: 문맥 교환의 종류로 구분한다")
def _():
    assert kind(76, 0) == "I/O 중심"
    assert kind(2, 5) == "CPU 중심"
    assert kind(3, 3) == "알 수 없음"
`,
    hints: [
      "`lines = [line for line in text.splitlines() if line.strip()]`으로 빈 줄을 거르고, 첫 줄을 `names = lines[0].split()`으로 나눕니다.",
      "`line.split(None, len(names) - 1)`은 공백을 기준으로 앞에서부터 정해진 횟수만 나누므로 마지막 열의 공백이 남습니다.",
      "`counts[ppid] = counts.get(ppid, 0) + 1`로 부모별 개수를 셉니다.",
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
