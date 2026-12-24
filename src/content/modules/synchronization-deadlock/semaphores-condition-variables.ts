import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/semaphores-condition-variables";

export default defineLesson({
  id: "semaphores-condition-variables",
  title: "세마포어와 조건 변수: 생산자·소비자 문제",
  tier: "core",
  requires: ["locks-mutex-spinlock"],
  goal: "세마포어의 값과 대기 줄을 추적하고, 크기가 정해진 버퍼를 세마포어와 조건 변수로 보호하며, 깨어난 뒤 조건을 다시 확인해야 하는 이유를 설명한다.",
  why: "웹 서버의 요청 큐, 로그 수집기, 영상 처리 파이프라인은 모두 한쪽이 만들고 다른 쪽이 꺼내 쓰는 구조다. 큐가 가득 차거나 비었을 때 CPU를 낭비하지 않고 기다리게 하려면 잠금보다 한 단계 높은 도구가 필요하다.",
  body: md`
### 잠금만으로는 부족한 경우

크기가 정해진 버퍼에 **생산자(producer)**는 데이터를 넣고 **소비자(consumer)**는 꺼낸다. 버퍼가 가득 차면 생산자가, 비어 있으면 소비자가 기다려야 한다. 이를 생산자·소비자 문제라 한다.

잠금은 "한 번에 하나만"을 지켜 주지만 "조건이 참이 될 때까지"는 표현하지 못한다. 잠그고, 확인하고, 아니면 풀고 다시 잠그기를 되풀이하면 동작은 하지만 기다리는 내내 CPU를 쓴다. 조건이 바뀔 때까지 잠들었다가 깨어나는 방법이 필요하다.

### 세마포어: 값과 대기 줄

**세마포어(semaphore)**는 0 이상의 정수 하나와 잠든 스레드의 줄로 이루어진다. 두 동작은 모두 원자적으로 실행된다.

| 동작 | 다른 이름 | 하는 일 |
| --- | --- | --- |
| \`wait\` | P, down, acquire | 값이 0보다 크면 1 줄이고 지나간다. 0이면 줄을 서서 잠든다 |
| \`signal\` | V, up, release, post | 잠든 스레드가 있으면 하나를 깨운다. 없으면 값을 1 늘린다 |

값은 **지금 지나갈 수 있는 스레드의 수**다. 초깃값을 무엇으로 두느냐에 따라 쓰임이 달라진다.

| 초깃값 | 쓰임 | 예 |
| ---: | --- | --- |
| 1 | 상호 배제 | 임계 구역을 \`wait\`와 \`signal\`로 감싼다 |
| $N$ | 동시에 쓰는 수의 제한 | 데이터베이스 연결 10개를 나누어 쓴다 |
| 0 | 사건 기다리기 | 내려받기가 끝나면 \`signal\`, 처리하는 쪽은 \`wait\` |

연결이 2개인 풀을 스레드 셋이 쓰려고 한다. \`blocking=False\`는 잠드는 대신 거짓을 돌려받게 한다.

\`\`\`python
import threading

pool = threading.Semaphore(2)                       # 연결 2개
def try_connect(name):
    print(name, "연결을 얻음" if pool.acquire(blocking=False) else "기다려야 함")

for name in ["A", "B", "C"]:
    try_connect(name)
pool.release()                                      # A가 연결을 돌려준다
try_connect("C")
\`\`\`

\`\`\`output
A 연결을 얻음
B 연결을 얻음
C 기다려야 함
C 연결을 얻음
\`\`\`

### 세마포어 세 개로 만드는 버퍼

버퍼의 크기가 $N$이면 빈 칸의 수를 세는 \`empty\`(초깃값 $N$), 찬 칸의 수를 세는 \`full\`(0), 버퍼를 보호하는 \`mutex\`(1)를 둔다.

\`\`\`text
생산자                             소비자
wait(empty)    빈 칸을 확보한다    wait(full)     데이터를 확보한다
wait(mutex)                        wait(mutex)
  버퍼에 넣는다                      버퍼에서 꺼낸다
signal(mutex)                      signal(mutex)
signal(full)   데이터를 알린다     signal(empty)  빈 칸을 알린다
\`\`\`

$N = 2$일 때의 추적이다.

| 순서 | 일어난 일 | empty | full |
| ---: | --- | ---: | ---: |
| 1 | 생산자가 하나 넣는다 | 1 | 1 |
| 2 | 생산자가 하나 더 넣는다 | 0 | 2 |
| 3 | 생산자가 \`wait(empty)\`에서 잠든다 | 0 | 2 |
| 4 | 소비자가 하나 꺼내고, \`signal(empty)\`가 생산자를 깨운다 | 0 | 1 |
| 5 | 깨어난 생산자가 넣는다 | 0 | 2 |

4단계에서 빈 칸은 깨어난 생산자의 몫으로 넘어갔으므로 \`empty\`는 0에 머문다.

:::warn 흔한 오해: 두 wait의 순서는 바꾸어도 된다
생산자가 \`wait(mutex)\`를 먼저 부른다고 하자. 버퍼가 가득 찼다면 생산자는 \`mutex\`를 쥔 채 \`wait(empty)\`에서 잠든다. 소비자는 \`mutex\`를 얻지 못해 꺼낼 수 없고, 꺼내지 못하니 생산자도 깨어나지 못한다. 둘 다 영원히 멈춘다. **기다릴 수 있는 세마포어를 먼저, 잠금을 나중에** 얻는다.
:::

### 조건 변수: 조건을 코드로 쓴다

개수로 나타내기 어려운 조건에는 **조건 변수(condition variable)**를 쓴다. 뮤텍스와 짝을 이루며 동작은 두 가지다.

- \`wait\`: 잠금을 놓으면서 잠든다. 두 일은 나뉘지 않는다. 깨어나면 잠금을 다시 얻은 뒤 돌아온다.
- \`notify\`, \`notify_all\`: 잠든 스레드를 하나 또는 모두 깨운다.

다음은 실제 스레드를 만들므로 Python이 설치된 컴퓨터에서 실행한다.

\`\`\`python-colab
import threading
from collections import deque

buffer, capacity = deque(), 2
cond = threading.Condition()                # 잠금과 조건 변수를 함께 가진다

def producer(items):
    for item in items:
        with cond:                          # 잠금을 얻는다
            while len(buffer) == capacity:  # 가득 차 있는 동안
                cond.wait()                 # 잠금을 놓고 잠든다
            buffer.append(item)
            cond.notify_all()               # 상태가 바뀌었음을 알린다

def consumer(count, got):
    for _ in range(count):
        with cond:
            while not buffer:               # 비어 있는 동안
                cond.wait()
            got.append(buffer.popleft())
            cond.notify_all()

got = []
threads = [threading.Thread(target=producer, args=(range(5),)),
           threading.Thread(target=consumer, args=(5, got))]
for t in threads: t.start()
for t in threads: t.join()
print(got)                                  # [0, 1, 2, 3, 4]
\`\`\`

### 깨어난 뒤에는 while로 다시 확인한다

깨어난 스레드가 잠금을 다시 얻기 전에 다른 스레드가 먼저 들어올 수 있다.

| 순서 | 일어난 일 | 버퍼 |
| ---: | --- | ---: |
| 1 | 소비자 C1이 빈 버퍼를 보고 잠든다 | 0개 |
| 2 | 생산자가 하나를 넣고 C1을 깨운다 | 1개 |
| 3 | C1이 잠금을 얻기 전에 소비자 C2가 들어와 꺼낸다 | 0개 |
| 4 | C1이 잠금을 얻고 \`wait\`에서 돌아온다 | 0개 |

\`if\`로 한 번만 확인했다면 C1은 4단계에서 빈 버퍼를 꺼내려다 오류를 낸다. \`while\`이면 다시 확인하고 잠든다. 운영체제가 알림 없이 스레드를 깨우는 경우도 있으므로 조건 변수의 \`wait\`는 **언제나 \`while\` 안에** 둔다.

### 무엇을 쓸 것인가

| | 세마포어 | 조건 변수 |
| --- | --- | --- |
| 알림을 기억하는가 | 값으로 남는다 | 기다리는 스레드가 없으면 사라진다 |
| 표현할 수 있는 조건 | 개수로 셀 수 있는 것 | 변수 여러 개가 얽힌 어떤 조건이든 |
| 뮤텍스 | 필요하면 따로 둔다 | 반드시 함께 쓴다 |

조건 변수는 알림을 기억하지 않으므로, 상태는 언제나 버퍼의 길이 같은 변수에 남겨야 한다. 실무에서는 직접 만들기보다 Python의 \`queue.Queue(maxsize=...)\`처럼 검증된 큐를 먼저 쓴다. 안에서 하는 일은 위 코드와 같다.

잠금이 여러 개일 때 서로 기다리며 멈추는 문제는 [[lesson:deadlock-bankers]]에서 배운다.
`,
  exercises,
  predicts: [
    {
      key: "p1",
      question: "상호 배제용 세마포어에서 `release`를 실수로 한 번 더 불렀습니다. 출력되는 세 줄을 적으십시오.",
      code: py`
import threading

s = threading.Semaphore(1)
print(s.acquire(blocking=False))
print(s.acquire(blocking=False))
s.release()
s.release()              # 실수로 한 번 더 놓는다
print([s.acquire(blocking=False) for _ in range(3)])
`,
      expected: "True\nFalse\n[True, True, False]",
      explanation: "값이 1에서 0이 된 뒤 두 번 놓아 2가 되었다. 이제 두 스레드가 함께 임계 구역에 들어갈 수 있어 상호 배제가 깨진다. 세마포어는 누가 얻었는지 기억하지 않으므로 이런 실수를 막지 못한다. 상호 배제에는 뮤텍스를 쓰는 편이 안전하다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "조건 변수의 `wait`를 `if` 안에 두면 생기는 문제를 소비자 둘과 생산자 하나의 실행 순서로 쓰고, `while`이 이를 막는 방법을 설명하라.",
      answer: md`
1. 소비자 C1이 빈 버퍼를 보고 \`wait\`에서 잠든다.
2. 생산자가 데이터 하나를 넣고 C1을 깨운다.
3. C1이 잠금을 다시 얻기 전에 소비자 C2가 먼저 잠금을 얻어 그 데이터를 꺼낸다.
4. C1이 잠금을 얻고 \`wait\`에서 돌아온다. \`if\`라면 조건을 다시 보지 않으므로 빈 버퍼에서 꺼내려다 오류를 낸다.

\`while\`을 쓰면 \`wait\`에서 돌아온 뒤 조건을 다시 확인한다. 버퍼가 비어 있으면 다시 잠들고, 데이터가 있을 때만 꺼낸다. 깨어났다는 사실은 조건이 참일 수도 있다는 신호일 뿐이며, 조건이 참임을 보장하지 않는다.
`,
      keyPoints: [
        "깨어남과 잠금을 다시 얻는 것 사이에 다른 소비자가 끼어드는 순서를 썼다.",
        "`if`라면 빈 버퍼에서 꺼내게 된다고 썼다.",
        "`while`은 돌아온 뒤 조건을 다시 확인해 필요하면 다시 잠든다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "초깃값이 3인 세마포어에 스레드 다섯이 차례로 `wait`를 부르고, 그 뒤 `signal`이 한 번 불렸다. 잠들어 있는 스레드의 수와 세마포어의 값은?",
      choices: ["2개, 값 0", "1개, 값 0", "1개, 값 1", "0개, 값 1"],
      answer: 1,
      explanation: "셋이 지나가며 값이 0이 되고 둘이 잠든다. `signal`은 잠든 스레드가 있으면 하나를 깨우고 값을 늘리지 않는다. 그래서 하나가 남고 값은 0이다.",
    },
    {
      key: "c2",
      question: "버퍼가 가득 찼을 때 생산자가 `wait(mutex)`, `wait(empty)` 순서로 부른다. 일어나는 일은?",
      choices: [
        "생산자가 가장 오래된 데이터를 덮어쓰고 계속 진행한다.",
        "소비자가 `mutex`를 건너뛰고 데이터를 꺼내 문제가 풀린다.",
        "생산자는 `mutex`를 쥔 채 잠들고 소비자는 `mutex`를 얻지 못해 모두 멈춘다.",
        "`empty`의 값이 음수가 되어 프로그램이 오류를 내고 끝난다.",
      ],
      answer: 2,
      explanation: "생산자를 깨우려면 소비자가 하나를 꺼내야 하는데, 꺼내려면 생산자가 쥔 `mutex`가 필요하다. 서로 기다리므로 둘 다 진행하지 못한다. 기다릴 수 있는 세마포어를 먼저 얻고 잠금을 나중에 얻어야 한다.",
    },
    {
      key: "c3",
      question: "외부 서비스에 보내는 요청이 한꺼번에 20개를 넘지 않게 하려고 한다. 스레드는 200개다. 가장 알맞은 도구는?",
      choices: [
        "초깃값이 20인 세마포어로 요청 부분을 감싼다.",
        "초깃값이 200인 세마포어로 요청 부분을 감싼다.",
        "뮤텍스 하나로 요청 부분을 감싼다.",
        "요청을 보내기 전마다 0.1초씩 쉰다.",
      ],
      answer: 0,
      explanation: "값이 20이면 스무 스레드까지 지나가고 나머지는 잠들어 기다린다. 200이면 모두 지나가고, 뮤텍스는 한 번에 하나만 보내게 해 느리다. 시간을 두고 쉬는 방법은 요청이 오래 걸리면 20개를 넘을 수 있다.",
    },
    {
      key: "c4",
      question: "생산자가 `notify`를 불렀는데 그 순간 기다리는 소비자가 없었다. 조건 변수에서 일어나는 일은?",
      choices: [
        "알림이 저장되어 다음에 `wait`를 부르는 소비자가 곧바로 지나간다.",
        "생산자가 소비자가 생길 때까지 잠들어 기다린다.",
        "조건 변수의 값이 1 늘어난다.",
        "알림이 사라지므로 소비자는 버퍼의 상태를 보고 판단해야 한다.",
      ],
      answer: 3,
      explanation: "조건 변수는 값을 가지지 않으므로 알림을 기억하지 못한다. 그래서 소비자는 `wait`를 부르기 전에 버퍼가 비었는지 먼저 확인해야 한다. 알림을 값으로 남기는 것은 세마포어다.",
    },
    {
      key: "c5",
      question: "소비자가 `if not buffer: cond.wait()` 다음에 데이터를 꺼낸다. 소비자가 여럿일 때 가끔 빈 버퍼에서 꺼내는 오류가 난다. 고치는 방법은?",
      choices: [
        "`notify_all`을 `notify`로 바꾸어 하나만 깨운다.",
        "버퍼의 크기를 소비자 수보다 크게 늘린다.",
        "`cond.wait()`를 부르기 전에 잠금을 놓고, 돌아온 다음에 다시 얻는다.",
        "`if`를 `while`로 바꾸어 깨어난 뒤 조건을 다시 확인한다.",
      ],
      answer: 3,
      explanation: "깨어난 뒤 잠금을 얻기 전에 다른 소비자가 꺼내 갈 수 있으므로 다시 확인해야 한다. 하나만 깨워도 새로 온 소비자가 먼저 꺼낼 수 있어 오류가 남는다. `wait`는 이미 잠금을 놓았다가 다시 얻어 주므로 직접 할 필요가 없다.",
    },
  ],
  references: [
    {
      title: "OSTEP · Condition Variables",
      url: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf",
      note: "`if`를 쓴 코드가 틀리는 과정과 `while`로 고치는 이유 (영문)",
    },
    {
      title: "OSTEP · Semaphores",
      url: "https://pages.cs.wisc.edu/~remzi/OSTEP/threads-sema.pdf",
      note: "유한 버퍼, 읽기-쓰기 잠금, 식사하는 철학자 문제 (영문)",
    },
    {
      title: "Python 문서 · threading",
      url: "https://docs.python.org/ko/3/library/threading.html",
      note: "`Semaphore`와 `Condition` 객체의 동작",
    },
  ],
});
