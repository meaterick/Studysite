import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/numpy-arrays";

export default defineLesson({
  id: "numpy-arrays",
  title: "NumPy 배열, 축, 형태, 자료형",
  tier: "core",
  concepts: ["numpy-arrays"],
  goal: "NumPy 배열을 만들고 자료형(dtype)을 확인·변환하며, 원소별 연산과 축(axis)을 지정한 집계의 결과와 그 모양을 실행 전에 예측한다.",
  why: "머신러닝 라이브러리는 데이터와 파라미터를 모두 NumPy 배열이나 같은 규칙을 따르는 텐서로 다룬다([[lesson:pytorch]]). pandas의 열도 내부적으로 NumPy 배열이고([[lesson:dataframes]]), 배열의 자료형은 메모리 사용량과 계산 정밀도를 정한다.",
  body: md`
### 리스트 대신 배열을 쓰는 이유

파이썬 리스트는 원소마다 자료형이 달라도 되고, 원소 하나하나가 따로 저장된 파이썬 객체다. NumPy 배열(\`ndarray\`)은 **모든 원소의 자료형이 같고**, 원소들이 메모리에 연속으로 저장된다. 그래서 배열 전체에 하나의 연산을 적용할 때 반복문 없이 C로 구현된 코드가 한꺼번에 처리하고, 같은 계산이 리스트보다 수십 배 이상 빠르다([[lesson:vectorization]]). 배열의 모양(shape)과 차원 수(ndim)는 [[lesson:scalars-tensors]]에서 다루었다.

### 배열 만들기

\`\`\`python
import numpy as np

print(np.array([[1, 2, 3], [4, 5, 6]]))   # 중첩 리스트 → 2차원 배열
print(np.zeros((2, 3)))                    # 0으로 채운 (2, 3) 배열
print(np.ones(3), np.full(3, 7))           # 1로, 7로 채운 길이 3 배열
print(np.arange(0, 10, 3))                 # [0 3 6 9]: range처럼 끝값은 포함하지 않는다
print(np.linspace(0, 1, 5))                # [0.   0.25 0.5  0.75 1.  ]: 끝값을 포함해 5개로 균등 분할
print(np.eye(2))                           # 2×2 단위행렬
\`\`\`

\`\`\`output
[[1 2 3]
 [4 5 6]]
[[0. 0. 0.]
 [0. 0. 0.]]
[1. 1. 1.] [7 7 7]
[0 3 6 9]
[0.   0.25 0.5  0.75 1.  ]
[[1. 0.]
 [0. 1.]]
\`\`\`

출력의 \`0.\`과 \`1.\`은 실수 \`0.0\`, \`1.0\`을 줄여 쓴 표기다. \`np.zeros\`, \`np.ones\`, \`np.eye\`는 실수 배열을 만들고, 정수 리스트로 만든 배열과 \`np.full(3, 7)\`은 정수 배열이다. 2차원 배열은 행마다 한 줄로 출력된다.

\`np.arange\`는 간격을, \`np.linspace\`는 개수를 정한다. 실수 간격으로 \`arange\`를 쓰면 반올림 오차 때문에 끝값 근처의 원소 개수가 예상과 다를 수 있으므로, 개수가 중요할 때는 \`linspace\`를 쓴다.

### 자료형

배열의 모든 원소는 같은 자료형(\`dtype\`)을 가진다. 실수는 \`float64\`, 참·거짓은 \`bool\`이고, 정수의 기본 자료형은 실행 환경에 따라 다르다. 64비트 컴퓨터의 Python에서는 \`int64\`, 이 사이트의 브라우저 실행 환경(Pyodide, 32비트 WebAssembly)에서는 \`int32\`다. 정수의 범위가 중요하면 \`np.array([1, 2, 3], dtype=np.int64)\`처럼 자료형을 직접 지정한다. 정수와 실수를 섞어 만들면 모두 실수로 바뀐다.

\`\`\`python
a = np.array([1, 2, 3])
b = np.array([1, 2.5, 3])
# 실수가 하나라도 있으면 실수 배열이 된다
# 브라우저에서는 int32 float64, 64비트 컴퓨터의 Python에서는 int64 float64
print(a.dtype, b.dtype)
\`\`\`

\`\`\`python
print(a / 2, a // 2)                 # [0.5 1.  1.5] [0 1 1]: /는 실수 나눗셈, //는 정수 나눗셈

a[0] = 9.7                           # 정수 배열에 실수를 넣으면
print(a)                             # [9 2 3]: 소수점 이하가 버려진다
print(a.astype(np.float32), a.astype(np.float32).dtype)   # 자료형 변환

x = np.zeros(1_000_000)
print(x.nbytes, x.astype(np.float32).nbytes)   # 8000000 4000000: float32는 메모리가 절반
\`\`\`

\`\`\`output
[0.5 1.  1.5] [0 1 1]
[9 2 3]
[9. 2. 3.] float32
8000000 4000000
\`\`\`

\`float64\`는 원소 하나에 8바이트, \`float32\`는 4바이트를 쓴다. 딥러닝에서는 메모리와 속도를 위해 보통 \`float32\`를 쓰고, 더 작은 형식(16비트 등)도 쓴다([[lesson:pytorch-practice]]). 문자열이 하나라도 섞이면 \`np.array([1, "a"])\`처럼 모든 원소가 문자열 배열이 되어 계산이 되지 않으므로, 데이터를 읽은 뒤에는 \`dtype\`부터 확인한다.

### 원소별 연산

배열끼리의 산술 연산과 비교 연산은 **같은 자리의 원소끼리** 계산한다. 리스트의 \`+\`가 두 리스트를 이어 붙이는 것과 다르다.

\`\`\`python
a = np.array([1, 2, 3])
b = np.array([10, 20, 30])
print(a + b, a * b, a ** 2)          # [11 22 33] [10 40 90] [1 4 9]
print(a * 2 + 1)                     # [3 5 7]: 수 하나와의 연산은 모든 원소에 적용된다
print(a > 1)                         # [False  True  True]: 비교 결과는 bool 배열
print(np.sqrt(a), np.exp(0 * a))     # 수학 함수도 원소마다 적용된다
print([1, 2, 3] + [10, 20, 30])      # 리스트의 +는 이어 붙이기
\`\`\`

\`\`\`output
[11 22 33] [10 40 90] [1 4 9]
[3 5 7]
[False  True  True]
[1.         1.41421356 1.73205081] [1. 1. 1.]
[1, 2, 3, 10, 20, 30]
\`\`\`

배열은 대괄호 안을 공백으로, 리스트는 쉼표로 구분해 출력한다. 마지막 줄이 쉼표로 구분된 것은 결과가 리스트라는 뜻이다.

[[diagram:numpy-elementwise]]

\`np.sqrt\`, \`np.exp\`, \`np.log\`처럼 배열의 원소마다 같은 함수를 적용하는 함수를 **유니버설 함수**(ufunc)라고 한다. 같은 자리끼리 곱해 모두 더하는 내적은 \`a @ b\`로 따로 쓴다([[lesson:dot-product]]).

### 축을 따라 집계하기

\`sum\`, \`mean\`, \`max\`, \`argmax\` 같은 집계 함수에 \`axis\`를 지정하면 그 축을 따라 값을 합쳐 축 하나를 없앤다. 행이 학생, 열이 과목인 $(2, 3)$ 점수표에서 \`axis=0\`은 학생 축을 합쳐 과목마다 값 하나를, \`axis=1\`은 과목 축을 합쳐 학생마다 값 하나를 만든다.

\`\`\`python
scores = np.array([[90, 85, 100],     # 학생 0
                   [70, 95, 80]])     # 학생 1   (행: 학생, 열: 과목)
print(scores.sum())                   # 520: 전체 합
print(scores.sum(axis=0))             # [160 180 180]: 과목별 합, shape (3,)
print(scores.mean(axis=1))            # [91.66666667 81.66666667]: 학생별 평균, shape (2,)
print(scores.argmax(axis=1))          # [2 1]: 학생마다 점수가 가장 높은 과목의 번호
print(scores.max(axis=0, keepdims=True).shape)   # (1, 3): 합친 축을 길이 1로 남긴다
\`\`\`

\`axis=0\`과 \`axis=1\`의 계산을 표로 보면 어느 방향으로 합치는지 분명하다.

| | 과목 0 | 과목 1 | 과목 2 | \`mean(axis=1)\`: 학생별 평균 |
| --- | --- | --- | --- | --- |
| 학생 0 | 90 | 85 | 100 | $(90 + 85 + 100) / 3 \approx 91.67$ |
| 학생 1 | 70 | 95 | 80 | $(70 + 95 + 80) / 3 \approx 81.67$ |
| \`sum(axis=0)\`: 과목별 합 | $90 + 70 = 160$ | $85 + 95 = 180$ | $100 + 80 = 180$ | |

\`axis=0\`은 표를 위에서 아래로(행 번호가 바뀌는 방향으로) 합쳐 열마다 값 하나를 남긴다. \`axis=1\`은 왼쪽에서 오른쪽으로 합쳐 행마다 값 하나를 남긴다.

:::task 직접 해 보기
\`scores.max(axis=0)\`과 \`scores.argmax(axis=0)\`의 결과를 표에서 먼저 읽어 적는다. 과목마다 가장 높은 점수와 그 점수를 받은 학생의 번호다. 그다음 두 식을 출력해 확인한다.
:::

[[diagram:numpy-axis]]

모양이 $(2, 3)$인 배열에 \`axis=0\`을 쓰면 결과는 $(3,)$, \`axis=1\`을 쓰면 $(2,)$다. "지정한 축이 결과의 모양에서 빠진다"고 기억하면 결과의 모양을 미리 알 수 있다. 3차원 이상에서도 같다. 이미지 묶음 $(N, H, W, 3)$에서 \`axis=(1, 2)\`로 평균을 내면 이미지마다 색별 평균인 $(N, 3)$이 된다. \`keepdims=True\`는 합친 축을 길이 1로 남겨, 결과를 원래 배열과 다시 계산할 때 쓴다([[lesson:array-indexing]]).

### 1차원 배열과 2차원 배열을 구분하기

모양 $(3,)$, $(1, 3)$, $(3, 1)$은 원소가 모두 3개지만 서로 다른 배열이다. $(3,)$은 축이 하나인 벡터이고, $(1, 3)$은 행이 하나인 행렬, $(3, 1)$은 열이 하나인 행렬이다. 함수에 따라 요구하는 모양이 다르므로(예: scikit-learn은 특성 행렬로 2차원 배열을 요구한다) \`reshape(-1, 1)\`이나 \`reshape(1, -1)\`로 맞춘다.

[[diagram:numpy-shapes-1d-2d]]

\`\`\`python
v = np.array([1, 2, 3])
print(v.shape, v.reshape(1, -1).shape, v.reshape(-1, 1).shape)   # (3,) (1, 3) (3, 1)
\`\`\`

### 배열 합치기: concatenate, vstack, column_stack

여러 배열을 축을 따라 이어 붙일 때는 \`np.concatenate\`를 쓰고, 행 방향으로 쌓을 때는 \`np.vstack\`, 1차원 특성 벡터 여러 개를 열로 나란히 붙여 2차원 특성 행렬을 만들 때는 \`np.column_stack\`을 쓴다.

\`\`\`python
a = np.array([[1, 2], [3, 4]])
b = np.array([[5, 6]])
print(np.concatenate([a, b], axis=0))
print(np.vstack([a, b]).shape)
x1, x2 = np.array([10, 20, 30]), np.array([1, 2, 3])
print(np.column_stack([x1, x2]))
\`\`\`

\`\`\`output
[[1 2]
 [3 4]
 [5 6]]
(3, 2)
[[10  1]
 [20  2]
 [30  3]]
\`\`\`

:::warn 흔한 실수
- **리스트와 배열의 연산을 혼동한다.** 리스트의 \`+\`는 이어 붙이기, \`*\`는 반복이다. 배열은 원소별로 계산한다.
- **정수 배열에 실수를 넣는다.** 소수점 이하가 경고 없이 버려진다. 실수 계산을 할 배열은 처음부터 \`float\`로 만든다.
- **\`axis\`의 방향을 거꾸로 쓴다.** 결과에서 사라질 축을 지정한다. 과목별 평균이 필요하면 학생 축(\`axis=0\`)을 지정한다.
- **$(n,)$과 $(n, 1)$을 같은 것으로 본다.** 다음 레슨의 브로드캐스팅에서 둘은 전혀 다른 결과를 만든다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "`x = np.array([[1, 2, 3], [4, 5, 6]])`일 때 `x.sum(axis=0)`의 결과는?",
      choices: ["`[6, 15]`", "`[5, 7, 9]`", "`21`", "`[[5, 7, 9]]`"],
      answer: 1,
      explanation: "`axis=0`은 첫 번째 축(행)을 합쳐 없앤다. 같은 열끼리 더해 길이 3인 `[1 + 4, 2 + 5, 3 + 6]`이 된다. `[6, 15]`는 행마다 더한 `axis=1`의 결과다.",
    },
    {
      key: "c2",
      question: "`np.array([1, 2.5, 3]).dtype`은?",
      choices: ["`float64`", "`int64`", "`object`", "원소마다 자료형이 다르다"],
      answer: 0,
      explanation: "배열의 원소는 모두 같은 자료형이어야 하므로, 실수가 하나라도 있으면 정수도 실수로 바뀌어 `float64` 배열이 된다. 정수와 실수가 섞였다고 `object` 배열이 되지는 않는다.",
    },
    {
      key: "c3",
      question: "`a = np.array([1, 2, 3])`일 때 `a * a`의 결과는?",
      choices: ["`[1, 4, 9]`", "`14`", "`[2, 4, 6]`", "`[1, 2, 3, 1, 2, 3]`"],
      answer: 0,
      explanation: "배열끼리의 `*`는 같은 자리끼리 곱하는 원소별 연산이다. 곱해서 모두 더하는 내적은 `a @ a = 14`로 쓴다. 리스트의 `*`(반복)와도 다르다.",
    },
    {
      key: "c4",
      question: "모양이 `(32, 28, 28, 3)`인 이미지 묶음 `x`에 대해 `x.mean(axis=(1, 2))`의 모양은?",
      choices: ["`(32, 3)`", "`(28, 28)`", "`(32, 28, 28)`", "`(3,)`"],
      answer: 0,
      explanation: "지정한 축 1과 2(세로·가로)가 결과에서 빠지므로 `(32, 3)`이 된다. 이미지마다 색별 평균 밝기다. `(3,)`은 0번 축(이미지)까지 함께 평균한 결과다.",
    },
    {
      key: "c5",
      question: "`a = np.array([1, 2, 3])`에서 `a[0] = 9.7`을 실행한 뒤 `a`는?",
      choices: ["`[9 2 3]`", "`[9.7 2. 3.]`", "오류가 난다", "`[10 2 3]`"],
      answer: 0,
      explanation: "`a`는 정수 배열이라 실수를 넣으면 소수점 이하가 버려진다. 반올림이 아니라 버림이고, 경고도 나오지 않는다.",
    },
    {
      key: "c6",
      question: "`scores`의 모양이 `(학생 수, 과목 수)`일 때, 학생마다 점수가 가장 높은 과목의 번호를 구하는 코드는?",
      choices: ["`scores.argmax(axis=1)`", "`scores.argmax(axis=0)`", "`scores.max(axis=1)`", "`scores.argmax()`"],
      answer: 0,
      explanation: "과목 축(axis=1)을 따라 가장 큰 값의 위치를 찾는다. `axis=0`은 과목마다 점수가 가장 높은 학생의 번호이고, `max`는 값 자체를, 축 없는 `argmax()`는 배열을 펼쳤을 때의 위치 하나를 돌려준다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
import numpy as np
x = np.array([[1, 2, 3],
              [4, 5, 6]])
print(x.shape, x.sum(axis=0))
print(x.mean(axis=1), x.dtype, x.mean(axis=1).dtype)
`,
      expected: "(2, 3) [5 7 9]\n[2. 5.] int32 float64",
      alternatives: ["(2, 3) [5 7 9]\n[2. 5.] int64 float64"],
      explanation: "`axis=0`은 같은 열끼리 더해 `[1 + 4, 2 + 5, 3 + 6]`이다. `axis=1`은 같은 행끼리 평균을 내 `[2, 5]`이고, 평균은 실수라 결과의 자료형이 `float64`가 되어 `2.`처럼 출력된다. 원래 배열은 정수 배열이며, 이 사이트의 브라우저에서는 `int32`, 64비트 컴퓨터의 Python에서는 `int64`로 출력된다. 두 답을 모두 정답으로 인정한다.",
    },
    {
      key: "p2",
      question: "2차원 배열을 축마다 합하고 전체 평균을 구한다. 출력을 예측하십시오.",
      code: py`
import numpy as np
m = np.array([[1, 2, 3], [4, 5, 6]])
print(m.sum(axis=0), m.sum(axis=1), m.mean())
`,
      expected: "[5 7 9] [ 6 15] 3.5",
      alternatives: ["[5 7 9] [6 15] 3.5"],
      explanation: "`axis=0`은 위아래로 합쳐 열마다 $1 + 4, 2 + 5, 3 + 6$을 남기고, `axis=1`은 좌우로 합쳐 행마다 $1 + 2 + 3 = 6$, $4 + 5 + 6 = 15$를 남긴다. 전체 평균은 $21 / 6 = 3.5$다. NumPy는 자릿수를 맞추느라 `[ 6 15]`처럼 앞에 공백을 넣어 출력한다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "모양이 `(100, 4)`인 배열 `X`(샘플 100개, 특성 4개)에서 `X.mean(axis=0)`과 `X.mean(axis=1)`이 각각 무엇을 계산하는지, 결과의 모양과 함께 설명하라. 특성마다 평균을 빼려면 어느 쪽을 써야 하는지도 쓰라.",
      answer: md`
\`X.mean(axis=0)\`은 샘플 축(0번 축)을 합쳐 없애므로 특성마다 100개 샘플의 평균을 구하고, 결과의 모양은 $(4,)$다. \`X.mean(axis=1)\`은 특성 축(1번 축)을 합쳐 없애므로 샘플마다 4개 특성의 평균을 구하고, 결과의 모양은 $(100,)$다.

특성마다 평균을 빼려면 \`X - X.mean(axis=0)\`을 쓴다. 모양 $(100, 4)$와 $(4,)$는 오른쪽 끝 축의 길이가 같아, 같은 특성 평균이 100개 행 모두에서 빠진다. 샘플마다의 평균(axis=1)은 특성의 단위가 서로 다를 때 의미가 없는 값이다.
`,
      keyPoints: ["axis=0: 특성별 평균, 모양 (4,)", "axis=1: 샘플별 평균, 모양 (100,)", "지정한 축이 결과에서 빠진다", "특성별 중심화는 X - X.mean(axis=0)"],
    },
  ],
  references: [
    { title: "NumPy — the absolute basics for beginners", url: "https://numpy.org/doc/stable/user/absolute_beginners.html", note: "배열 생성, 자료형, 축 연산 공식 입문서 (영문)" },
    { title: "NumPy — Data types", url: "https://numpy.org/doc/stable/user/basics.types.html", note: "dtype의 종류와 변환 (영문)" },
  ],
});
