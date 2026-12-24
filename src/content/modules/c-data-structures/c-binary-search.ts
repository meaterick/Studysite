import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-binary-search";

export default defineLesson({
  id: "c-binary-search",
  title: "이분 탐색",
  tier: "core",
  requires: ["c-sorting"],
  goal: "정렬된 배열에서 남은 범위를 반씩 줄여 값을 찾고, 찾는 값이 없을 때와 같은 값이 여럿일 때를 옳게 다룬다.",
  why: "100만 개에서 값 하나를 앞에서부터 찾으면 최대 100만 번, 이분 탐색으로는 20번 비교한다. 코드는 짧지만 경계를 하나만 틀려도 끝나지 않거나 값을 놓친다. 경계를 정확히 다루는 연습이 되는 문제다.",
  body: md`
### 가운데를 보고 반을 버린다

정렬된 배열에서 가운데 값이 찾는 값보다 작으면, 그 왼쪽도 모두 작다. 한 번 비교할 때마다 남은 범위가 반으로 준다.

\`\`\`c-run
#include <stdio.h>

int binary_search(const int values[], int n, int target) {
    int lo = 0, hi = n;                        // 남은 범위: lo번부터 hi번 앞까지
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        printf("[%d, %d) → %d번 칸 %d\n", lo, hi, mid, values[mid]);
        if (values[mid] == target) {
            return mid;
        }
        if (values[mid] < target) {
            lo = mid + 1;                      // mid까지 버린다
        } else {
            hi = mid;                          // mid부터 버린다
        }
    }
    return -1;                                 // 남은 칸이 없다
}

int main(void) {
    int values[] = {3, 8, 12, 17, 21, 26, 30, 35, 41};
    printf("%d\n", binary_search(values, 9, 26));
    printf("%d\n", binary_search(values, 9, 10));
    return 0;
}
\`\`\`

\`\`\`output
[0, 9) → 4번 칸 21
[5, 9) → 7번 칸 35
[5, 7) → 6번 칸 30
[5, 6) → 5번 칸 26
5
[0, 9) → 4번 칸 21
[0, 4) → 2번 칸 12
[0, 2) → 1번 칸 8
-1
\`\`\`

범위를 **\`lo\`는 포함하고 \`hi\`는 포함하지 않는 것**으로 정했다. \`[0, 9)\`는 0번부터 8번까지다. 이렇게 정하면 규칙이 하나로 이어진다.

- 처음의 \`hi\`는 배열의 길이다.
- 남은 칸의 수는 \`hi - lo\`이고, \`lo == hi\`이면 남은 칸이 없다.
- 오른쪽을 버릴 때는 \`hi = mid\`다. \`mid\`번은 이미 확인했으므로 범위에서 빠진다.

| 값의 수 | 앞에서부터 찾을 때 최대 | 이분 탐색 최대 |
| --- | --- | --- |
| 15 | 15 | 4 |
| 1,000 | 1,000 | 10 |
| 1,000,000 | 1,000,000 | 20 |

### 들어갈 자리를 찾는다

찾는 값이 없을 때 **어디에 들어가야 하는지** 알면 쓸모가 많다. \`target\` **이상인 첫 번째 칸**을 찾는 방법이다.

\`\`\`c
int lower_bound(const int values[], int n, int target) {
    int lo = 0, hi = n;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (values[mid] < target) {
            lo = mid + 1;
        } else {
            hi = mid;          /* 같아도 멈추지 않고 왼쪽을 더 본다 */
        }
    }
    return lo;                 /* 모두 target보다 작으면 n */
}
\`\`\`

값을 찾아도 멈추지 않으므로 같은 값이 여럿일 때 **맨 앞**을 찾는다. 돌려준 자리의 값이 \`target\`과 같으면 찾은 것이고, 아니면 그 자리가 들어갈 자리다. 두 자리의 차이로 어떤 범위에 든 값이 몇 개인지도 알 수 있다.

### 표준 라이브러리의 bsearch

\`<stdlib.h>\`의 \`bsearch(&key, 배열, 개수, 한 칸의 크기, 비교 함수)\`는 \`qsort\`와 같은 비교 함수를 받아, 찾은 원소의 주소나 \`NULL\`을 돌려준다. 같은 값이 여럿이면 그 가운데 어느 것을 돌려줄지는 정해져 있지 않다.

:::warn 흔한 오해: 가운데는 (lo + hi) / 2다
원소가 10억 개를 넘으면 \`lo + hi\`가 \`int\`의 범위를 벗어날 수 있다. \`lo + (hi - lo) / 2\`는 같은 값이면서 넘치지 않는다. Java 표준 라이브러리의 이분 탐색에도 이 실수가 9년쯤 남아 있었다.
:::

:::warn 흔한 오해: lo = mid;로 두어도 결국 끝난다
칸이 하나 남으면 \`mid\`와 \`lo\`가 같아 범위가 줄지 않고, 반복이 끝나지 않는다. 확인한 칸은 언제나 범위에서 뺀다.
:::

:::warn 흔한 오해: 정렬되지 않은 배열에서도 가끔은 맞으니 쓸 수 있다
정렬되어 있지 않으면 버린 쪽에 값이 있을 수 있다. 오류 없이 -1을 돌려주므로 알아차리기 어렵다. 한 번만 찾는다면 정렬하지 말고 앞에서부터 찾는 편이 빠르다.
:::
`,
  exercises,
  experiment: {
    title: "남은 범위가 반으로 줄어드는 과정",
    diagram: "c-binary-search",
    instructions: md`
1. 59를 찾으며 단계마다 \`lo\`, \`hi\`, 가운데 칸을 적으십시오.
2. 맨 앞의 3과 맨 뒤의 77을 찾을 때 비교한 횟수를, 앞에서부터 찾을 때와 비교하십시오.
3. 배열에 없는 40을 찾아, 마지막에 남은 범위가 어디인지 확인하십시오.
`,
    expected: md`
- 값이 15개이면 어떤 값을 찾아도 비교는 네 번을 넘지 않는다.
- 3은 앞에서부터 찾으면 한 번이지만 이분 탐색은 네 번이다. 77은 15번이 네 번으로 준다. 이분 탐색은 언제나 빠른 것이 아니라 **가장 나쁜 경우가 짧다.**
- 40을 찾으면 35와 41 사이에서 범위가 사라진다. 40이 들어갈 자리는 41이 있는 8번이다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int v[] = {10, 20, 20, 20, 30, 40};
    int lo = 0, hi = 6, steps = 0;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        steps++;
        if (v[mid] < 20) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    printf("%d %d\n", lo, steps);
    return 0;
}
`,
      expected: "1 3",
      explanation: "범위는 [0, 6) → [0, 3) → [0, 1) → [1, 1)로 준다. 가운데는 3, 1, 0번이다. 20을 찾아도 멈추지 않고 왼쪽을 더 보므로 20이 처음 나오는 1번에서 끝난다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "배열에 없는 값을 찾을 때 이분 탐색의 반복이 반드시 끝나는 까닭을 lo, hi, mid의 관계로 설명하라.",
      answer: md`
반복 안에서는 \`lo < hi\`이므로 \`mid\`는 \`lo\` 이상이고 \`hi\`보다 작다. \`lo = mid + 1\`이면 \`lo\`가 적어도 1 커지고, \`hi = mid\`이면 \`hi\`가 적어도 1 작아진다.

어느 쪽이든 남은 칸의 수 \`hi - lo\`가 반복마다 1 이상 줄어든다. 0보다 작아지지 않는 정수가 계속 줄어들므로 언젠가 \`lo == hi\`가 되어 끝난다.
`,
      keyPoints: [
        "mid가 lo 이상 hi 미만이라고 썼다.",
        "두 경우 모두 남은 범위가 1 이상 줄어든다고 썼다.",
        "범위가 0이 되면 반복이 끝난다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "이분 탐색을 쓸 수 있는 조건은?",
      choices: [
        "찾는 순서대로 정렬되어 있다.",
        "값의 수가 2의 거듭제곱이다.",
        "같은 값이 없다.",
        "값이 모두 정수다.",
      ],
      answer: 0,
      explanation: "가운데와 비교해 반을 버리려면 그쪽에 찾는 값이 없다는 것이 확실해야 한다. 개수나 자료형은 상관없고, 같은 값이 있어도 된다. 글도 `strcmp`로 비교하면 찾을 수 있다.",
    },
    {
      key: "c2",
      question: "범위를 `[lo, hi)`로 정했을 때 `values[mid] > target`이면 할 일은?",
      choices: ["`hi = mid - 1;`", "`lo = mid;`", "`hi = mid;`", "`lo = mid + 1;`"],
      answer: 2,
      explanation: "`hi`는 범위에 들지 않으므로 `hi = mid`로 두면 `mid`번이 빠진다. `mid - 1`로 두면 확인하지 않은 칸까지 버려 값을 놓칠 수 있다.",
    },
    {
      key: "c3",
      question: "정렬된 값이 1,000개에서 2,000개로 늘면 이분 탐색의 최대 비교 횟수는?",
      choices: ["두 배가 된다.", "1,000번 늘어난다.", "변하지 않는다.", "한 번 늘어난다."],
      answer: 3,
      explanation: "한 번 비교하면 2,000개가 1,000개로 줄고, 그 뒤는 전과 같다. 두 배가 되는 것은 앞에서부터 찾는 방법이다.",
    },
    {
      key: "c4",
      question: "`lower_bound`가 `{10, 20, 30}`에서 25를 찾아 돌려주는 값은?",
      choices: ["-1", "2", "1", "3"],
      answer: 1,
      explanation: "25 이상인 첫 값은 2번 칸의 30이다. 없는 값이어도 들어갈 자리를 돌려준다. 3은 모든 값이 찾는 값보다 작을 때 나온다.",
    },
    {
      key: "c5",
      question: "정렬되지 않은 100만 개의 값에서 **한 번만** 찾을 때 알맞은 방법은?",
      choices: [
        "앞에서부터 차례로 찾는다.",
        "정렬한 뒤 이분 탐색을 한다.",
        "바로 이분 탐색을 한다.",
        "선택 정렬을 한 뒤 앞에서부터 찾는다.",
      ],
      answer: 0,
      explanation: "정렬하는 데만 약 2천만 번의 비교가 든다. 한 번 찾을 때는 100만 번이면 되는 차례로 찾기가 낫다. 여러 번 찾을 때 정렬한 값이 쓸모가 있다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · bsearch",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/bsearch",
      note: "표준 라이브러리의 이분 탐색",
    },
    {
      title: "CS50's Introduction to Computer Science (영문)",
      url: "https://cs50.harvard.edu/x/",
      note: "탐색과 정렬의 비용을 다루는 공개 강의 (영문)",
    },
    {
      title: "Google Research · Nearly All Binary Searches and Mergesorts are Broken (영문)",
      url: "https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/",
      note: "가운데를 구하다 넘친 실제 사례 (영문)",
    },
  ],
});
