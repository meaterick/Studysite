import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "접근 시간과 헤드 이동 거리",
    prompt: md`
하드 디스크의 접근 시간과 헤드의 이동 거리를 계산하고, 요청의 처리 순서를 정하는 함수 네 개를 완성합니다. 요청과 헤드의 위치는 모두 실린더 번호(정수)입니다.

**전달받는 값**

- \`seek_ms\`: 평균 탐색 시간(ms), \`rpm\`: 1분 동안의 회전수
- \`size\`: 읽을 크기(바이트), \`mb_per_s\`: 1초에 읽는 양(MB). 1 MB는 1,000,000바이트입니다.
- \`head\`: 헤드의 시작 위치
- \`requests\`: 도착한 순서로 저장된 요청의 리스트, \`order\`: 처리할 순서로 저장된 요청의 리스트

**함수와 반환하는 값**

1. \`access_ms(seek_ms, rpm, size, mb_per_s)\`: 탐색 시간, 평균 회전 지연, 전송 시간을 더한 값을 ms 단위로 반환합니다.
2. \`movement(head, order)\`: 헤드가 \`head\`에서 출발해 \`order\`의 순서대로 이동한 거리의 합을 반환합니다. \`order\`가 비어 있으면 0입니다.
3. \`c_look(requests, head)\`: 번호가 커지는 방향으로 처리하는 C-LOOK의 순서를 리스트로 반환합니다. 번호가 \`head\` 이상인 요청을 오름차순으로 처리한 뒤, 나머지 요청을 오름차순으로 처리합니다.
4. \`sstf(requests, head)\`: 지금 위치에서 가장 가까운 요청부터 처리하는 순서를 리스트로 반환합니다. 거리가 같으면 번호가 작은 요청을 먼저 처리합니다. \`requests\` 리스트의 내용은 바꾸지 않습니다.

**예**

| 호출 | 결과 |
| --- | --- |
| \`access_ms(4, 15000, 1_000_000, 100)\` | 탐색 4 + 회전 지연 2 + 전송 10 = \`16.0\` |
| \`movement(50, [45, 60])\` | 5 + 15 = \`20\` |
| \`c_look([10, 70, 60], 50)\` | \`[60, 70, 10]\` |
| \`sstf([60, 40], 50)\` | 거리가 같으므로 \`[40, 60]\` |
`,
    starter: py`
def access_ms(seek_ms, rpm, size, mb_per_s):
    # TODO: 평균 회전 지연(반 바퀴)과 전송 시간을 ms로
    # 계산해 seek_ms에 더합니다.
    return seek_ms

def movement(head, order):
    # TODO: 지금 위치에서 다음 요청까지의 거리를 더하고,
    # 지금 위치를 그 요청으로 바꿉니다.
    return 0

def c_look(requests, head):
    # TODO: head 이상인 요청과 head보다 작은 요청으로 나누고,
    # 각각 정렬해 이어 붙입니다.
    return list(requests)

def sstf(requests, head):
    left, order = list(requests), []
    # TODO: left가 빌 때까지, 가장 가까운 요청을 left에서
    # 제거해 order에 추가합니다.
    return order

queue = [98, 183, 37, 122, 14, 124, 65, 67]
print(f"{access_ms(8, 7200, 4096, 200):.2f} ms")
print("FCFS", movement(53, queue))
print("C-LOOK", c_look(queue, 53), movement(53, c_look(queue, 53)))
print("SSTF", sstf(queue, 53), movement(53, sstf(queue, 53)))
`,
    tests: py`
QUEUE = [98, 183, 37, 122, 14, 124, 65, 67]

@test("access_ms: 탐색, 회전 지연, 전송 시간을 모두 더한다")
def _():
    assert approx(access_ms(8, 7200, 4096, 200), 8 + 25 / 6 + 0.02048), f"결과: {access_ms(8, 7200, 4096, 200)}"
    assert approx(access_ms(4, 15000, 1_000_000, 100), 4 + 2 + 10)

@test("movement: 시작 위치부터 이동한 거리를 모두 더한다")
def _():
    assert movement(53, QUEUE) == 640, f"결과: {movement(53, QUEUE)}"
    assert movement(10, [10]) == 0 and movement(5, []) == 0

@test("c_look: 번호가 커지는 방향으로 처리한 뒤 남은 작은 번호를 처리한다")
def _():
    assert c_look(QUEUE, 53) == [65, 67, 98, 122, 124, 183, 14, 37]
    assert movement(53, c_look(QUEUE, 53)) == 322
    assert c_look([10, 50], 50) == [50, 10], "번호가 헤드 위치와 같은 요청을 먼저 처리해야 합니다"

@test("sstf: 가장 가까운 요청부터 처리한다")
def _():
    queue = list(QUEUE)
    assert sstf(queue, 53) == [65, 67, 37, 14, 98, 122, 124, 183], f"결과: {sstf(queue, 53)}"
    assert queue == QUEUE, "전달받은 requests 리스트의 내용을 바꾸지 않아야 합니다"
    assert sstf([60, 40], 50) == [40, 60], "거리가 같으면 번호가 작은 요청을 먼저 처리해야 합니다"
`,
    hints: [
      "`access_ms`부터 작성합니다. 1분은 60,000 ms이므로 이 값을 회전수로 나누면 한 바퀴를 도는 시간이고, 평균 회전 지연은 그 절반입니다. 전송 시간은 크기를 1초에 읽는 바이트 수로 나눈 뒤 1,000을 곱해 ms로 바꿉니다. `movement`는 `order`의 요청을 하나씩 읽으며 지금 위치와의 차이를 더합니다. `sstf`는 가장 가까운 요청을 찾는 일을 남은 요청이 없을 때까지 반복합니다.",
      "틀리기 쉬운 점은 세 가지입니다. 첫째, 거리를 더한 뒤 `head`를 방금 처리한 요청의 번호로 바꾸어야 다음 거리를 바르게 계산합니다. 둘째, `sstf`에서 요청을 제거할 때는 `requests`가 아니라 복사본인 `left`에서 제거합니다. 셋째, 거리만 비교하면 거리가 같을 때 번호가 큰 요청이 먼저 선택될 수 있습니다.",
      "`access_ms`의 회전 지연은 `60_000 / rpm / 2`, 전송 시간은 `size / (mb_per_s * 1_000_000) * 1000`입니다. `movement`의 반복문에서는 `total += abs(cylinder - head)`와 `head = cylinder`를 차례로 실행합니다. `c_look`은 `sorted(r for r in requests if r >= head)`와 `sorted(r for r in requests if r < head)`를 `+`로 이어 붙입니다. `sstf`는 `min(left, key=lambda r: (abs(r - head), r))`로 거리를 먼저 비교하고, 거리가 같으면 번호를 비교합니다.",
    ],
    solution: py`
def access_ms(seek_ms, rpm, size, mb_per_s):
    rotation = 60_000 / rpm / 2
    transfer = size / (mb_per_s * 1_000_000) * 1000
    return seek_ms + rotation + transfer

def movement(head, order):
    total = 0
    for cylinder in order:
        total += abs(cylinder - head)
        head = cylinder
    return total

def c_look(requests, head):
    above = sorted(r for r in requests if r >= head)
    below = sorted(r for r in requests if r < head)
    return above + below

def sstf(requests, head):
    left, order = list(requests), []
    while left:
        head = min(left, key=lambda r: (abs(r - head), r))
        left.remove(head)
        order.append(head)
    return order

queue = [98, 183, 37, 122, 14, 124, 65, 67]
print(f"{access_ms(8, 7200, 4096, 200):.2f} ms")
print("FCFS", movement(53, queue))
print("C-LOOK", c_look(queue, 53), movement(53, c_look(queue, 53)))
print("SSTF", sstf(queue, 53), movement(53, sstf(queue, 53)))
`,
  },
]);
