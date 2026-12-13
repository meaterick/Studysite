import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/indexing-slicing";

export default defineLesson({
  id: "indexing-slicing",
  title: "인덱싱과 슬라이싱",
  tier: "core",
  concepts: ["indexing-slicing"],
  goal: "양수·음수 인덱스와 [시작:끝:간격] 슬라이싱으로 리스트·튜플·문자열의 원소와 구간을 꺼내고, 데이터 분할·구간 자르기·중첩 리스트 선택에 적용한다.",
  why: "데이터를 학습용과 평가용으로 나누기, 최근 n개의 기록 보기, 시계열에서 길이 k의 구간을 잘라 입력으로 만들기가 모두 슬라이싱이다. 같은 문법이 [[lesson:array-indexing]]에서 다차원 배열의 행과 열을 고르는 데 그대로 쓰인다.",
  body: md`
### 인덱스: 위치 번호로 원소 꺼내기

리스트·튜플·문자열은 순서가 있으므로 번호로 원소를 꺼낸다. 이 번호를 **인덱스(index)**라고 한다. 파이썬은 첫 원소를 **0번**으로 센다. 인덱스는 "첫 원소에서 몇 칸 떨어져 있는가"를 뜻하기 때문이다. 첫 원소는 0칸, 두 번째 원소는 1칸 떨어져 있다. 그래서 원소가 $n$개면 마지막 인덱스는 $n - 1$이다.

음수 인덱스는 뒤에서부터 센다. \`-1\`은 마지막, \`-2\`는 뒤에서 두 번째다. \`scores = [90, 85, 77, 60, 98]\`의 인덱스는 다음과 같다.

| 원소 | 90 | 85 | 77 | 60 | 98 |
| --- | --- | --- | --- | --- | --- |
| 인덱스 | 0 | 1 | 2 | 3 | 4 |
| 음수 인덱스 | -5 | -4 | -3 | -2 | -1 |

[[diagram:list-index-slice]]

\`\`\`python
scores = [90, 85, 77, 60, 98]
print(scores[0], scores[4], scores[-1], scores[-2])   # 90 98 98 60
print(len(scores) - 1)                                # 4
print(scores[len(scores) - 1])                        # 98
word = "model"
print(word[0], word[1], word[-1])                     # m o l
\`\`\`

\`scores[-1]\`은 \`scores[len(scores) - 1]\`과 같다. 원소 개수를 몰라도 마지막 원소를 꺼낼 수 있어 편하다. 범위를 벗어난 인덱스를 쓰면 \`IndexError\`가 난다. 원소가 5개인 리스트의 인덱스는 4까지이므로 \`scores[5]\`는 오류다.

\`\`\`text
scores = [90, 85, 77, 60, 98]
print(scores[5])

IndexError: list index out of range
\`\`\`

인덱스로 리스트의 원소를 바꿀 수 있다. 튜플과 문자열은 만든 뒤 바꿀 수 없으므로 인덱스 대입은 \`TypeError\`다(\`TypeError: 'str' object does not support item assignment\`, [[lesson:mutability-copy]]). 문자열의 한 글자를 바꾸려면 새 문자열을 만든다.

\`\`\`python
scores = [90, 85, 77, 60, 98]
scores[0] = 91
print(scores)                 # [91, 85, 77, 60, 98]
word = "model"
new_word = "M" + word[1:]     # word[1:]은 1번부터 끝까지(다음 절)
print(new_word)               # Model
\`\`\`

반복문에서 \`range(len(xs))\`로 인덱스를 차례로 만들면, 인덱스와 원소를 함께 쓸 수 있다.

\`\`\`python
scores = [90, 85, 77]
for i in range(len(scores)):
    print(i, scores[i])
\`\`\`

\`\`\`output
0 90
1 85
2 77
\`\`\`

### 슬라이싱: 구간 잘라 내기

\`seq[시작:끝]\`은 시작 인덱스부터 **끝 인덱스 직전까지**의 구간을 새 리스트(문자열이면 새 문자열)로 돌려준다. 이를 **슬라이싱(slicing)**이라고 한다. \`range(시작, 끝)\`과 같은 규칙이다. 세 번째 값 \`간격\`을 주면 그 간격만큼 건너뛰며 고른다.

\`scores = [90, 85, 77, 60, 98]\`일 때:

| 식 | 결과 | 설명 |
| --- | --- | --- |
| \`scores[1:3]\` | \`[85, 77]\` | 1번, 2번(3번은 빠진다) |
| \`scores[:2]\` | \`[90, 85]\` | 시작을 생략하면 처음부터 |
| \`scores[2:]\` | \`[77, 60, 98]\` | 끝을 생략하면 끝까지 |
| \`scores[-2:]\` | \`[60, 98]\` | 마지막 두 개 |
| \`scores[::2]\` | \`[90, 77, 98]\` | 두 칸 간격 |
| \`scores[::-1]\` | \`[98, 60, 77, 85, 90]\` | 거꾸로 |
| \`scores[3:100]\` | \`[60, 98]\` | 범위를 넘는 슬라이스는 오류 없이 있는 만큼만 |

\`\`\`python
scores = [90, 85, 77, 60, 98]
print(scores[1:3])      # [85, 77]
print(scores[:2])       # [90, 85]
print(scores[2:])       # [77, 60, 98]
print(scores[-2:])      # [60, 98]
print(scores[::2])      # [90, 77, 98]
print(scores[::-1])     # [98, 60, 77, 85, 90]
print(scores[3:100])    # [60, 98]
print(scores[2:2])      # []
\`\`\`

\`scores[1:3]\`을 계산하는 과정은 "1번 원소에서 시작해, 3번 원소에 닿기 직전에 멈춘다"이다. 그래서 1번(85)과 2번(77)만 나온다. \`scores[::2]\`는 처음부터 끝까지 0번, 2번, 4번처럼 두 칸씩 건너뛰며 고르고, 간격이 -1인 \`scores[::-1]\`은 끝에서부터 거꾸로 고른다. 시작과 끝이 같은 \`scores[2:2]\`는 고를 원소가 없어 빈 리스트다.

문자열도 같은 규칙으로 자른다. 파일 이름에서 확장자를 떼거나 앞 몇 글자만 볼 때 쓴다.

\`\`\`python
name = "report_2026.txt"
print(name[:6])         # report
print(name[-4:])        # .txt
print(name[:-4])        # report_2026
print("data"[::-1])     # atad
\`\`\`

\`name[:-4]\`는 "처음부터 뒤에서 네 번째 글자 직전까지"이므로 마지막 네 글자 \`.txt\`를 뺀 부분이다.

끝을 포함하지 않는 규칙에는 두 가지 장점이 있다. \`seq[a:b]\`의 길이가 정확히 \`b - a\`이고, \`seq[:k]\`와 \`seq[k:]\`가 겹치거나 빠지는 원소 없이 전체를 나눈다.

\`\`\`python
letters = ["a", "b", "c", "d", "e", "f"]
print(len(letters[1:4]))              # 3
k = 2
print(letters[:k], letters[k:])       # ['a', 'b'] ['c', 'd', 'e', 'f']
print(letters[:k] + letters[k:] == letters)   # True
\`\`\`

슬라이싱은 **새 리스트**를 만든다. 잘라 낸 리스트를 바꿔도 원래 리스트는 그대로다.

\`\`\`python
scores = [90, 85, 77, 60, 98]
part = scores[1:3]
part[0] = 0
print(part, scores)     # [0, 77] [90, 85, 77, 60, 98]
\`\`\`

### 데이터를 앞뒤로 나누기

데이터를 학습용 80%와 평가용 20%로 나누는 가장 단순한 방법은 나누는 위치 \`k\`를 정하고 \`[:k]\`와 \`[k:]\`로 자르는 것이다. \`k\`는 인덱스이므로 정수여야 한다. \`len(data) * 0.8\`은 float이므로 \`int()\`로 바꾼다.

\`\`\`python
data = list(range(1, 11))          # 1~10, 데이터 10건이라고 가정한다
k = int(len(data) * 0.8)
print(k)                           # 8
train, test = data[:k], data[k:]
print(train)                       # [1, 2, 3, 4, 5, 6, 7, 8]
print(test)                        # [9, 10]
print(len(train) + len(test) == len(data))   # True
\`\`\`

마지막 줄은 빠지거나 겹친 원소가 없다는 확인이다. \`int()\`를 빼고 float인 8.0을 그대로 쓰면 슬라이스 위치는 정수여야 한다는 오류가 난다.

\`\`\`text
k = len(data) * 0.8
print(data[:k])

TypeError: slice indices must be integers or None or have an __index__ method
\`\`\`

실제 데이터는 순서대로 저장되어 있는 경우가 많다(예: 날짜순, 레이블순). 그대로 앞뒤로 자르면 학습용과 평가용의 성격이 달라지므로, 보통 섞은 뒤 자른다. 섞는 순서를 고정해 같은 결과를 다시 얻는 방법은 [[lesson:notebooks-reproducibility]]에서, 분할의 원칙은 [[lesson:data-splits]]에서 다룬다.

### 연속 구간 자르기

시계열이나 문장처럼 순서가 있는 데이터는 길이 \`k\`의 연속 구간으로 잘라 모델의 입력으로 쓴다. 시작 위치 \`i\`를 한 칸씩 옮기며 \`seq[i:i + k]\`를 자른다. 길이 \`n\`인 시퀀스에서 시작 위치는 \`0\`부터 \`n - k\`까지이므로 구간은 \`n - k + 1\`개다.

\`\`\`python
temps = [21.0, 22.5, 23.1, 22.8, 24.0, 25.2]
k = 3
print(len(temps) - k + 1)          # 4
for i in range(len(temps) - k + 1):
    window = temps[i:i + k]
    print(i, window, f"평균 {sum(window) / k:.2f}")
\`\`\`

\`\`\`output
4
0 [21.0, 22.5, 23.1] 평균 22.20
1 [22.5, 23.1, 22.8] 평균 22.80
2 [23.1, 22.8, 24.0] 평균 23.30
3 [22.8, 24.0, 25.2] 평균 24.00
\`\`\`

\`temps\`는 6개, \`k\`는 3이므로 시작 위치는 0, 1, 2, 3이다. 시작 위치 3에서 자른 \`temps[3:6]\`이 마지막 세 원소이고, 시작 위치 4에서 자르면 원소가 두 개뿐이라 길이 3의 구간이 되지 않는다. 그래서 \`range(len(temps) - k + 1)\`, 즉 \`range(4)\`까지만 반복한다.

### 중첩 리스트

리스트 안에 리스트를 넣으면 표 모양의 데이터를 표현할 수 있다. \`grid[r]\`은 r번 행(리스트)이고, \`grid[r][c]\`는 r번 행의 c번 원소다. 인덱스를 두 번 쓰면 왼쪽부터 차례로 꺼낸다. \`grid[1][0]\`은 ① \`grid[1]\`로 \`[4, 5, 6]\`을 꺼낸 뒤 ② 그 리스트의 0번 원소 4를 꺼낸다.

\`\`\`python
grid = [
    [1, 2, 3],
    [4, 5, 6],
]
print(len(grid), len(grid[0]))             # 2 3
print(grid[1], grid[1][0], grid[-1][-1])   # [4, 5, 6] 4 6
\`\`\`

\`len(grid)\`는 행의 개수, \`len(grid[0])\`은 첫 행의 원소 개수(열의 개수)다. 행 하나는 \`grid[r]\`로 바로 꺼내지만, 열 하나를 꺼내려면 행마다 같은 위치의 원소를 모아야 한다.

\`\`\`python
column = []
for row in grid:
    column.append(row[1])
print(column)                               # [2, 5]
\`\`\`

열을 꺼내는 데 반복문이 필요한 점이 중첩 리스트의 불편함이다. NumPy 배열은 \`a[:, 1]\`처럼 행과 열을 한 번에 지정한다([[lesson:array-indexing]]).

:::warn 흔한 실수
- **끝 인덱스가 포함된다고 생각한다.** \`scores[1:3]\`에 3번 원소는 없다.
- **\`seq[len(seq)]\`로 마지막 원소를 꺼낸다.** 마지막 인덱스는 \`len(seq) - 1\`이다. \`seq[-1]\`로 쓴다.
- **\`seq[-n:]\`로 마지막 n개를 꺼낼 때 n이 0일 수 있다.** \`-0\`은 \`0\`이라 \`seq[0:]\`, 즉 전체가 나온다. \`seq[len(seq) - n:]\`로 쓴다.
- **구간 개수를 \`n - k\`로 센다.** 시작 위치는 \`0\`부터 \`n - k\`까지라 \`n - k + 1\`개다.
- **나누는 위치를 float로 둔다.** \`len(data) * 0.8\`은 \`int()\`로 바꾼 뒤 슬라이스에 쓴다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "`scores = [90, 85, 77, 60]`일 때 `scores[1:3]`의 결과는?",
      choices: ["`[90, 85, 77]`", "`[85, 77]`", "`[85, 77, 60]`", "`[90, 85]`"],
      answer: 1,
      explanation: "슬라이싱 `[시작:끝]`은 시작 인덱스를 포함하고 끝 인덱스는 **포함하지 않는다**. 인덱스는 0부터 세므로 1번(85), 2번(77)만 나온다. `[85, 77, 60]`은 끝 인덱스 3을 포함해 읽은 오답이고, `[90, 85]`는 1번을 첫 원소(0번)로 착각한 결과다.",
    },
    {
      key: "c2",
      question: "`filename = \"train_data.csv\"`에서 확장자를 뺀 `\"train_data\"`를 얻는 식은?",
      choices: ["`filename[:-4]`", "`filename[-4:]`", "`filename[4:]`", "`filename[:-3]`"],
      answer: 0,
      explanation: "\".csv\"는 네 글자다. `[:-4]`는 처음부터 뒤에서 네 번째 글자 직전까지라 확장자를 뺀 부분이다. `[-4:]`는 반대로 뒤의 \".csv\"만 꺼내고, `[4:]`는 앞 네 글자(\"trai\")를 버리며, `[:-3]`은 \"train_data.\"처럼 점이 남는다.",
    },
    {
      key: "c3",
      question: "길이 10인 시퀀스를 길이 3의 연속 구간으로 자르면 구간은 몇 개인가?",
      choices: ["7", "8", "3", "10"],
      answer: 1,
      explanation: "시작 위치가 0부터 $10 - 3 = 7$까지 가능하므로 $10 - 3 + 1 = 8$개다. `7`은 시작 위치 0을 빼먹어 $n - k$로만 계산한 오답이고, `3`은 구간의 길이, `10`은 전체 원소 수다.",
    },
    {
      key: "c4",
      question: "`grid = [[1, 2, 3], [4, 5, 6]]`일 때 `grid[1][0]`과 `grid[0][-1]`은?",
      choices: ["`2`와 `3`", "`4`와 `3`", "`4`와 `6`", "`1`과 `6`"],
      answer: 1,
      explanation: "`grid[1]`은 두 번째 행 `[4, 5, 6]`이고 그 0번은 4다. `grid[0]`은 `[1, 2, 3]`이고 마지막 원소(`-1`)는 3이다. `2`는 행과 열을 뒤바꿔 `grid[0][1]`로 읽은 오답이고, `6`은 `grid[0][-1]` 대신 두 번째 행의 마지막 원소 `grid[1][-1]`을 꺼낸 결과다.",
    },
    {
      key: "c5",
      question: "`data`를 앞 80%와 뒤 20%로 나누는 코드로 알맞은 것은?",
      choices: [
        "`k = len(data) * 0.8` 다음 `data[:k], data[k:]`",
        "`k = int(len(data) * 0.8)` 다음 `data[:k], data[k:]`",
        "`k = int(len(data) * 0.8)` 다음 `data[:k], data[k + 1:]`",
        "`k = int(len(data) * 0.8)` 다음 `data[:k - 1], data[k:]`",
      ],
      answer: 1,
      explanation: "슬라이스 인덱스는 정수여야 하므로 `len(data) * 0.8`(float)을 그대로 쓰면 `TypeError`가 난다. `int()`로 바꾼 뒤 `[:k]`와 `[k:]`로 나누면 겹치거나 빠지는 원소 없이 전체를 나눈다. `data[k + 1:]`을 쓰면 `data[k]`가 빠지고, `data[:k - 1]`을 쓰면 `data[k - 1]`이 빠진다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
data = [10, 20, 30, 40, 50, 60]
print(data[-2:], data[::2], data[4:100])
print(data[::-1][:2], len(data[2:2]))
`,
      expected: "[50, 60] [10, 30, 50] [50, 60]\n[60, 50] 0",
      explanation: "`[-2:]`는 마지막 두 개, `[::2]`는 두 칸 간격, `[4:100]`은 범위를 넘어도 오류 없이 4번부터 끝까지다. `[::-1]`로 뒤집은 뒤 앞의 두 개를 꺼내면 `[60, 50]`이다. `[2:2]`는 시작과 끝이 같아 빈 리스트다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "슬라이싱 `[시작:끝]`이 끝 인덱스를 포함하지 않는 규칙의 장점을, 데이터를 앞 80%와 뒤 20%로 나누는 예로 설명하라.",
      answer: md`
\`seq[a:b]\`의 길이가 정확히 \`b - a\`이고, 나누는 위치 \`k\` 하나로 \`seq[:k]\`와 \`seq[k:]\`를 만들면 두 부분이 겹치거나 빠지는 원소 없이 전체를 이룬다. 10건을 80%로 나누면 \`k = int(10 * 0.8) = 8\`이고, \`data[:8]\`은 8건, \`data[8:]\`은 2건이다. 끝을 포함하는 규칙이었다면 한쪽에 \`k - 1\`이나 \`k + 1\`을 써야 해서 한 건이 겹치거나 빠지는 실수가 생기기 쉽다.
`,
      keyPoints: ["`seq[a:b]`의 길이는 `b - a`", "`[:k]`와 `[k:]`는 겹치지도 빠지지도 않고 전체를 나눈다", "나누는 위치는 `int()`로 정수로 바꾼다"],
    },
  ],
  references: [
    { title: "Python 자습서 3.1.2 — 문자열의 인덱싱과 슬라이싱 (한국어)", url: "https://docs.python.org/ko/3/tutorial/introduction.html#text", note: "인덱스와 슬라이스의 기본 규칙" },
  ],
});
