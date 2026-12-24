import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "접근 시간과 헤드 이동 거리",
    prompt: md`
1. \`access_ms(seek_ms, rpm, size, mb_per_s)\`: 탐색, 평균 회전 지연, 전송 시간을 더한 값(ms)을 돌려줍니다. \`size\`는 바이트이고 1 MB는 1,000,000바이트입니다.
2. \`movement(head, order)\`: 헤드가 \`order\`의 순서대로 움직일 때의 이동 거리 합을 돌려줍니다.
3. \`c_look(requests, head)\`: 번호가 커지는 방향으로 처리하는 C-LOOK의 순서를 돌려줍니다. 헤드와 같거나 큰 요청을 오름차순으로, 그다음 나머지를 오름차순으로 처리합니다.
4. \`sstf(requests, head)\`: 가장 가까운 요청부터 처리하는 순서를 돌려줍니다. 거리가 같으면 번호가 작은 쪽을 먼저 고릅니다. 입력 리스트는 바꾸지 않습니다.
`,
    starter: py`
def access_ms(seek_ms, rpm, size, mb_per_s):
    # TODO: 반 바퀴 도는 시간과 전송 시간을 구해 더합니다.
    return seek_ms

def movement(head, order):
    # TODO: 이웃한 위치의 차이를 모두 더합니다.
    return 0

def c_look(requests, head):
    # TODO: head 이상인 요청과 미만인 요청을 나누어 정렬합니다.
    return list(requests)

def sstf(requests, head):
    left, order = list(requests), []
    # TODO: 남은 요청 가운데 가장 가까운 것을 골라 옮겨 갑니다.
    return order

queue = [98, 183, 37, 122, 14, 124, 65, 67]
print(f"{access_ms(8, 7200, 4096, 200):.2f} ms")
print("FCFS", movement(53, queue))
print("C-LOOK", c_look(queue, 53), movement(53, c_look(queue, 53)))
print("SSTF", sstf(queue, 53), movement(53, sstf(queue, 53)))
`,
    tests: py`
QUEUE = [98, 183, 37, 122, 14, 124, 65, 67]

@test("access_ms: 세 부분을 모두 더한다")
def _():
    assert approx(access_ms(8, 7200, 4096, 200), 8 + 25 / 6 + 0.02048), f"결과: {access_ms(8, 7200, 4096, 200)}"
    assert approx(access_ms(4, 15000, 1_000_000, 100), 4 + 2 + 10)

@test("movement: 처음 위치에서 출발한다")
def _():
    assert movement(53, QUEUE) == 640, f"결과: {movement(53, QUEUE)}"
    assert movement(10, [10]) == 0 and movement(5, []) == 0

@test("c_look: 한 방향으로 처리하고 처음으로 돌아간다")
def _():
    assert c_look(QUEUE, 53) == [65, 67, 98, 122, 124, 183, 14, 37]
    assert movement(53, c_look(QUEUE, 53)) == 322
    assert c_look([10, 50], 50) == [50, 10], "헤드 위치와 같은 요청은 바로 처리합니다"

@test("sstf: 가장 가까운 요청부터 처리한다")
def _():
    queue = list(QUEUE)
    assert sstf(queue, 53) == [65, 67, 37, 14, 98, 122, 124, 183], f"결과: {sstf(queue, 53)}"
    assert queue == QUEUE, "입력 리스트를 바꾸지 않아야 합니다"
    assert sstf([60, 40], 50) == [40, 60], "거리가 같으면 작은 번호가 먼저입니다"
`,
    hints: [
      "반 바퀴는 `60_000 / rpm / 2` ms이고, 전송은 `size / (mb_per_s * 1_000_000) * 1000` ms입니다.",
      "`movement`는 `for cylinder in order: total += abs(cylinder - head); head = cylinder`로 셉니다.",
      "`sstf`에서 `min(left, key=lambda r: (abs(r - head), r))`를 쓰면 거리가 같을 때 번호가 작은 쪽이 뽑힙니다.",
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
