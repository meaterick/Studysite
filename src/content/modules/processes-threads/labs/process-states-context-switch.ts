import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "상태 기록으로 병목 찾기",
    prompt: md`
프로세스의 상태 전이를 재현하고, 상태별 시간을 재서 느린 원인을 찾는 함수를 완성합니다. 전이 표 \`MOVES\`는 \`{(지금 상태, 사건): 다음 상태}\`이며 이미 채워져 있습니다.

1. \`replay(events)\`: \`"생성"\` 상태에서 시작해 사건을 차례로 적용하고, 지나온 상태를 시작 상태까지 넣은 리스트로 돌려줍니다. 일어날 수 없는 전이를 만나면 \`ValueError\`를 일으킵니다.
2. \`time_in_states(log)\`: \`[(시각, 새 상태), ...]\` 기록에서 상태별로 보낸 시간의 합을 딕셔너리로 돌려줍니다. 마지막 항목은 끝난 시각이므로 시간을 더하지 않습니다.
3. \`diagnose(log)\`: 준비 시간이 대기 시간보다 길면 \`"CPU 부족"\`, 대기 시간이 더 길면 \`"I/O 대기"\`, 같으면 \`"뚜렷하지 않음"\`을 돌려줍니다. 기록에 없는 상태의 시간은 0으로 봅니다.
`,
    starter: py`
MOVES = {
    ("생성", "승인"): "준비",
    ("준비", "디스패치"): "실행",
    ("실행", "타이머"): "준비",
    ("실행", "I/O 요청"): "대기",
    ("대기", "I/O 완료"): "준비",
    ("실행", "종료"): "종료",
}

def replay(events):
    states = ["생성"]
    # TODO: 사건마다 MOVES에서 다음 상태를 찾아 덧붙입니다. 없으면 ValueError를 일으킵니다.
    return states

def time_in_states(log):
    # TODO: 이웃한 두 기록의 시각 차이를 상태별로 더합니다.
    return {}

def diagnose(log):
    # TODO: 준비 시간과 대기 시간을 비교합니다.
    return ""

print(replay(["승인", "디스패치", "I/O 요청", "I/O 완료"]))
print(time_in_states([(0, "준비"), (2, "실행"), (5, "대기"), (9, "준비"), (10, "실행"), (12, "종료")]))
`,
    tests: py`
@test("replay: 지나온 상태를 모두 돌려준다")
def _():
    got = replay(["승인", "디스패치", "I/O 요청", "I/O 완료", "디스패치", "종료"])
    assert got == ["생성", "준비", "실행", "대기", "준비", "실행", "종료"], f"결과: {got}"
    assert replay([]) == ["생성"]

@test("replay: 일어날 수 없는 전이는 ValueError")
def _():
    for bad in (["디스패치"], ["승인", "디스패치", "I/O 요청", "디스패치"], ["승인", "종료"]):
        try:
            replay(bad)
        except ValueError:
            continue
        raise AssertionError(f"{bad}는 ValueError를 일으켜야 합니다")

@test("time_in_states: 같은 상태를 여러 번 지나면 더한다")
def _():
    log = [(0, "준비"), (2, "실행"), (5, "대기"), (9, "준비"), (10, "실행"), (12, "종료")]
    assert time_in_states(log) == {"준비": 3, "실행": 5, "대기": 4}, f"결과: {time_in_states(log)}"

@test("diagnose: 준비와 대기 가운데 긴 쪽으로 판단한다")
def _():
    assert diagnose([(0, "준비"), (60, "실행"), (90, "대기"), (100, "종료")]) == "CPU 부족"
    assert diagnose([(0, "실행"), (10, "대기"), (55, "준비"), (60, "종료")]) == "I/O 대기"
    assert diagnose([(0, "실행"), (5, "종료")]) == "뚜렷하지 않음"
`,
    hints: [
      "`replay`에서는 `key = (states[-1], event)`를 만들고 `if key not in MOVES: raise ValueError(...)`로 확인합니다.",
      "`zip(log, log[1:])`은 이웃한 두 기록을 짝지어 줍니다. 앞 기록의 상태에 머문 시간은 뒤 시각에서 앞 시각을 뺀 값입니다.",
      "`diagnose`에서는 `total.get(\"준비\", 0)`처럼 없는 상태를 0으로 읽습니다.",
    ],
    solution: py`
MOVES = {
    ("생성", "승인"): "준비",
    ("준비", "디스패치"): "실행",
    ("실행", "타이머"): "준비",
    ("실행", "I/O 요청"): "대기",
    ("대기", "I/O 완료"): "준비",
    ("실행", "종료"): "종료",
}

def replay(events):
    states = ["생성"]
    for event in events:
        key = (states[-1], event)
        if key not in MOVES:
            raise ValueError(f"{states[-1]} 상태에서 {event}은(는) 일어날 수 없습니다")
        states.append(MOVES[key])
    return states

def time_in_states(log):
    total = {}
    for (start, state), (end, _) in zip(log, log[1:]):
        total[state] = total.get(state, 0) + (end - start)
    return total

def diagnose(log):
    total = time_in_states(log)
    ready, waiting = total.get("준비", 0), total.get("대기", 0)
    if ready > waiting:
        return "CPU 부족"
    if waiting > ready:
        return "I/O 대기"
    return "뚜렷하지 않음"

print(replay(["승인", "디스패치", "I/O 요청", "I/O 완료"]))
print(time_in_states([(0, "준비"), (2, "실행"), (5, "대기"), (9, "준비"), (10, "실행"), (12, "종료")]))
`,
  },
]);
