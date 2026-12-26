import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "상태 기록으로 느린 원인 찾기",
    prompt: md`
프로세스의 상태가 바뀌는 과정을 재현하고, 상태별로 보낸 시간을 계산해 느린 원인을 판단하는 함수 세 개를 완성합니다.

시작 코드의 \`MOVES\`는 가능한 전이를 저장한 딕셔너리이며 이미 채워져 있습니다. 키는 \`(지금 상태, 사건)\`이고 값은 다음 상태입니다. 예를 들어 \`MOVES[("준비", "디스패치")]\`의 값은 \`"실행"\`입니다.

\`replay(events)\`는 사건을 차례로 적용해 지나온 상태를 구합니다.

- **전달받는 값**: 사건 이름을 일어난 순서대로 저장한 리스트입니다.
- **반환하는 값**: 지나온 상태를 순서대로 저장한 리스트입니다. 시작 상태인 \`"생성"\`을 맨 앞에 포함합니다.
- **규칙**: \`MOVES\`에 없는 전이이면 \`raise ValueError("설명")\`으로 오류를 발생시킵니다. \`ValueError\`는 전달받은 값이 올바르지 않다는 뜻의 Python 오류이며, 발생하면 함수의 실행이 멈춥니다.
- **예**: \`replay(["승인", "디스패치"])\`는 \`["생성", "준비", "실행"]\`을 반환합니다.

\`time_in_states(log)\`는 상태별로 보낸 시간의 합을 구합니다.

- **전달받는 값**: \`(시각, 새 상태)\`를 시간 순서대로 저장한 리스트입니다. 마지막 항목은 프로세스가 끝난 시각입니다.
- **반환하는 값**: 상태를 키로, 시간의 합을 값으로 저장한 딕셔너리입니다.
- **규칙**: 마지막 항목의 상태는 시간을 계산하지 않고, 딕셔너리에도 추가하지 않습니다.
- **예**: \`[(0, "실행"), (3, "대기"), (7, "종료")]\`를 전달하면 \`{"실행": 3, "대기": 4}\`를 반환합니다.

\`diagnose(log)\`는 준비 시간과 대기 시간을 비교해 느린 원인을 판단합니다.

- **전달받는 값**: \`time_in_states\`와 같은 형식의 기록입니다.
- **반환하는 값**: 준비 시간이 더 길면 \`"CPU 부족"\`, 대기 시간이 더 길면 \`"I/O 대기"\`, 두 시간이 같으면 \`"뚜렷하지 않음"\`입니다.
- **규칙**: 기록에 없는 상태의 시간은 0으로 계산합니다.
- **예**: 위의 \`log\`는 준비 시간이 0, 대기 시간이 4이므로 \`"I/O 대기"\`를 반환합니다.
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
    # TODO: 사건마다 MOVES에서 다음 상태를 찾아 states에 추가합니다.
    # 없으면 ValueError를 발생시킵니다.
    return states

def time_in_states(log):
    # TODO: 이웃한 두 기록의 시각 차이를 앞 기록의 상태에 더합니다.
    return {}

def diagnose(log):
    # TODO: time_in_states(log)의 결과에서 준비 시간과 대기
    # 시간을 읽어 비교합니다.
    return ""

print(replay(["승인", "디스패치", "I/O 요청", "I/O 완료"]))
print(time_in_states([(0, "준비"), (2, "실행"), (5, "대기"), (9, "준비"), (10, "실행"), (12, "종료")]))
`,
    tests: py`
@test("replay: 지나온 상태를 모두 반환한다")
def _():
    got = replay(["승인", "디스패치", "I/O 요청", "I/O 완료", "디스패치", "종료"])
    assert got == ["생성", "준비", "실행", "대기", "준비", "실행", "종료"], f"결과: {got}"
    assert replay([]) == ["생성"], "사건이 없으면 시작 상태만 있는 리스트를 반환해야 합니다"

@test("replay: 일어날 수 없는 전이이면 ValueError를 발생시킨다")
def _():
    for bad in (["디스패치"], ["승인", "디스패치", "I/O 요청", "디스패치"], ["승인", "종료"]):
        try:
            replay(bad)
        except ValueError:
            continue
        raise AssertionError(f"{bad}에는 일어날 수 없는 전이가 있으므로 ValueError를 발생시켜야 합니다")

@test("time_in_states: 같은 상태가 여러 번 나오면 시간을 더한다")
def _():
    log = [(0, "준비"), (2, "실행"), (5, "대기"), (9, "준비"), (10, "실행"), (12, "종료")]
    assert time_in_states(log) == {"준비": 3, "실행": 5, "대기": 4}, f"결과: {time_in_states(log)}"

@test("diagnose: 준비 시간과 대기 시간 가운데 긴 쪽으로 판단한다")
def _():
    assert diagnose([(0, "준비"), (60, "실행"), (90, "대기"), (100, "종료")]) == "CPU 부족", "준비 60초, 대기 10초이면 'CPU 부족'을 반환해야 합니다"
    assert diagnose([(0, "실행"), (10, "대기"), (55, "준비"), (60, "종료")]) == "I/O 대기", "준비 5초, 대기 45초이면 'I/O 대기'를 반환해야 합니다"
    assert diagnose([(0, "실행"), (5, "종료")]) == "뚜렷하지 않음", "준비와 대기가 모두 0초이면 '뚜렷하지 않음'을 반환해야 합니다"
`,
    hints: [
      "`replay`부터 완성합니다. `for event in events:`로 사건을 하나씩 읽으면서 지금 상태와 사건을 묶은 키가 `MOVES`에 있는지 확인하고, 있으면 다음 상태를 `states`에 추가합니다. `time_in_states`는 본문의 코드처럼 이웃한 두 기록을 짝지어 시각 차이를 더합니다. `diagnose`는 `time_in_states(log)`의 결과에서 두 시간을 읽어 비교합니다.",
      "지금 상태는 항상 `states`의 마지막 항목인 `states[-1]`입니다. 이웃한 두 기록의 시각 차이는 뒤 기록이 아니라 앞 기록의 상태로 보낸 시간입니다. 딕셔너리에 없는 키를 `total[\"준비\"]`처럼 읽으면 오류가 발생하므로 `total.get(\"준비\", 0)`으로 읽습니다.",
      "`replay`의 반복문에서는 먼저 `key = (states[-1], event)`를 만듭니다. `if key not in MOVES:` 아래에서는 `raise ValueError(\"일어날 수 없는 전이입니다\")`를 실행합니다. 그다음 줄에서 `states.append(MOVES[key])`로 상태를 추가합니다. `time_in_states`의 반복문은 `for (start, state), (end, _) in zip(log, log[1:]):`입니다. `diagnose`에서는 두 시간을 `if`, `elif`, `else`로 비교해 세 문자열 가운데 하나를 반환합니다.",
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
