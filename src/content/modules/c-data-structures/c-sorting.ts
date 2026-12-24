import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-sorting";

export default defineLesson({
  id: "c-sorting",
  title: "정렬",
  tier: "core",
  requires: ["c-recursion", "c-structs"],
  goal: "삽입 정렬을 직접 만들고, 병합 정렬이 빠른 까닭을 비교 횟수로 설명하며, qsort에 비교 함수를 넘겨 구조체를 정렬한다.",
  why: "성적표, 순위, 검색 결과는 모두 정렬한 목록이다. 정렬해 두면 이분 탐색으로 빨리 찾고, 같은 값을 모으기도 쉽다. 자료가 많아지면 방법에 따라 0.1초와 몇 시간의 차이가 난다.",
  body: md`
### 남은 것 가운데 가장 작은 것을 앞으로

**선택 정렬**은 아직 정리하지 않은 값 가운데 가장 작은 것을 찾아 앞자리와 맞바꾼다.

\`\`\`c-run
#include <stdio.h>

void selection_sort(int values[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int smallest = i;
        for (int j = i + 1; j < n; j++) {
            if (values[j] < values[smallest]) {
                smallest = j;
            }
        }
        int kept = values[i];
        values[i] = values[smallest];
        values[smallest] = kept;

        for (int k = 0; k < n; k++) {      // 한 번 돌 때마다의 모습
            printf("%d ", values[k]);
        }
        printf("\n");
    }
}

int main(void) {
    int values[] = {30, 10, 40, 20};
    selection_sort(values, 4);
    return 0;
}
\`\`\`

\`\`\`output
10 30 40 20 
10 20 40 30 
10 20 30 40
\`\`\`

**삽입 정렬**은 앞쪽을 정렬된 상태로 두고, 다음 값을 알맞은 자리까지 밀어 넣는다. 실습에서 직접 만든다. 두 방법 모두 두 값을 비교하는 횟수가 \`n × n\`에 비례한다.

### 정렬된 둘을 합치는 일은 쉽다

**병합 정렬**은 배열을 반으로 나누어 각각 정렬한 뒤 합친다. 정렬된 두 배열은 앞의 값만 비교하면 한 번 훑어 합칠 수 있다.

\`\`\`c-run
#include <stdio.h>

void merge(const int a[], int na, const int b[], int nb, int out[]) {
    int i = 0, j = 0, k = 0;
    while (i < na && j < nb) {
        if (a[i] <= b[j]) {            // 같으면 앞 배열의 것을 먼저
            out[k++] = a[i++];
        } else {
            out[k++] = b[j++];
        }
    }
    while (i < na) {                   // 남은 것을 옮긴다
        out[k++] = a[i++];
    }
    while (j < nb) {
        out[k++] = b[j++];
    }
}

int main(void) {
    int a[] = {10, 30, 50}, b[] = {20, 30, 40, 60};
    int out[7];
    merge(a, 3, b, 4, out);
    for (int i = 0; i < 7; i++) {
        printf("%d ", out[i]);
    }
    printf("\n");
    return 0;
}
\`\`\`

\`\`\`output
10 20 30 30 40 50 60
\`\`\`

반으로 나누기를 되풀이하면 1,000개는 약 10단계 만에 하나씩 나뉜다. 단계마다 합치는 비교가 1,000번을 넘지 않으므로 모두 약 10,000번이다. 선택 정렬은 499,500번이다.

| 무작위 값의 수 | 선택 정렬 | 삽입 정렬 | 병합 정렬 |
| --- | --- | --- | --- |
| 100 | 4,950 | 2,594 | 541 |
| 1,000 | 499,500 | 257,068 | 8,707 |

값이 10배가 될 때 앞의 두 방법은 비교가 약 100배, 병합 정렬은 약 16배로 늘었다.

### 실무에서는 qsort를 쓴다

표준 라이브러리의 \`qsort\`는 무엇을 정렬하든 쓸 수 있다. 대신 **두 원소를 비교하는 함수**를 넘겨야 한다. 이 함수는 앞에 올 것이 \`a\`이면 음수, \`b\`이면 양수, 순서가 상관없으면 0을 돌려준다.

\`\`\`c-run
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    char name[16];
    int price;
} Item;

int by_price(const void *a, const void *b) {
    const Item *x = a, *y = b;                       // 원소의 자료형으로 받는다
    return (x->price > y->price) - (x->price < y->price);
}

int main(void) {
    Item items[] = {{"milk", 2500}, {"salt", 900}, {"rice", 12000}};
    qsort(items, 3, sizeof(items[0]), by_price);     // 배열, 개수, 한 칸의 크기, 비교 함수
    for (int i = 0; i < 3; i++) {
        printf("%s %d\n", items[i].name, items[i].price);
    }
    return 0;
}
\`\`\`

\`\`\`output
salt 900
milk 2500
rice 12000
\`\`\`

\`qsort\`는 원소가 무엇인지 모르므로 주소를 \`const void *\`(자료형을 정하지 않은 주소)로 넘긴다. 비교 함수가 원래 자료형의 포인터에 담아 읽는다. 큰 것부터 정렬하려면 \`x\`와 \`y\`의 자리를 바꾼다.

:::warn 흔한 오해: return x->price - y->price;가 더 간단하다
두 값의 차가 \`int\`의 범위를 벗어나면 부호가 뒤집혀 순서가 틀린다. \`(x > y) - (x < y)\`는 언제나 -1, 0, 1 가운데 하나다.
:::

:::warn 흔한 오해: 같은 값끼리는 원래 순서가 남는다
\`qsort\`는 같은 값의 순서를 정해 두지 않았다. 순서가 필요하면 비교 함수에서 이름처럼 **다음 기준**을 비교한다. 위의 \`merge\`는 같을 때 앞의 것을 먼저 옮기므로 원래 순서를 지킨다. 이런 정렬을 안정 정렬이라고 한다.
:::
`,
  exercises,
  experiment: {
    title: "정렬 방법과 비교 횟수",
    diagram: "c-sorting",
    instructions: md`
1. **무작위**에서 값의 수를 10개, 100개, 1,000개로 바꾸며 네 방법의 비교 횟수를 적으십시오.
2. **이미 정렬됨**으로 바꾸어 삽입 정렬과 퀵 정렬의 횟수가 어떻게 달라지는지 보십시오.
3. 처음의 순서와 관계없이 횟수가 똑같은 방법을 찾으십시오.
`,
    expected: md`
- 무작위 값이 100개에서 1,000개가 되면 선택 정렬은 4,950번에서 499,500번, 병합 정렬은 541번에서 8,707번이 된다.
- 이미 정렬된 1,000개에서 삽입 정렬은 999번이면 끝나지만, 마지막 값을 기준으로 나누는 퀵 정렬은 499,500번으로 가장 나쁜 경우가 된다.
- 선택 정렬은 순서와 관계없이 언제나 모두 비교하므로 횟수가 같다.
`,
  },
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "삽입 정렬을 두 번째 값까지만 진행하는 코드입니다. 출력되는 두 줄을 그대로 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int v[] = {40, 10, 30, 20};
    for (int i = 1; i < 3; i++) {
        int value = v[i], j = i;
        while (j > 0 && v[j - 1] > value) {
            v[j] = v[j - 1];
            j--;
        }
        v[j] = value;
        printf("%d %d %d %d\n", v[0], v[1], v[2], v[3]);
    }
    return 0;
}
`,
      expected: "10 40 30 20\n10 30 40 20",
      explanation: "첫 줄에서는 10이 40을 밀고 맨 앞에 들어간다. 둘째 줄에서는 30이 40만 밀고 그 앞에 들어간다. 아직 다루지 않은 20은 제자리에 있다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "값이 1,000개에서 1,000,000개로 늘 때 선택 정렬과 병합 정렬의 비교 횟수가 각각 약 몇 배가 되는지 계산하고, 그 까닭을 설명하라.",
      answer: md`
선택 정렬은 \`n × n / 2\`번 비교하므로 개수가 1,000배이면 비교는 약 1,000,000배, 약 5천억 번이 된다.

병합 정렬은 단계마다 \`n\`번까지 비교하고, 단계의 수는 반으로 나누는 횟수다. 1,000개는 약 10단계, 1,000,000개는 약 20단계이므로 비교는 약 2,000배, 약 2천만 번이 된다.
`,
      keyPoints: [
        "선택 정렬은 개수의 제곱에 비례해 약 100만 배가 된다고 썼다.",
        "병합 정렬의 단계 수가 10에서 20으로 늘 뿐이라고 썼다.",
        "병합 정렬은 약 2,000배가 된다고 썼다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "선택 정렬로 `{30, 10, 40, 20}`을 정렬할 때 바깥 반복을 한 번 마친 배열은?",
      choices: ["`{10, 20, 30, 40}`", "`{10, 30, 40, 20}`", "`{30, 10, 20, 40}`", "`{10, 40, 30, 20}`"],
      answer: 1,
      explanation: "가장 작은 10을 0번 칸의 30과 맞바꾼다. 나머지는 그대로다. 모두 정렬되려면 바깥 반복을 세 번 돌아야 한다.",
    },
    {
      key: "c2",
      question: "이미 거의 정렬된 큰 배열에 값 몇 개를 더 넣고 정렬할 때 비교가 가장 적은 방법은?",
      choices: ["선택 정렬", "마지막 값을 기준으로 나누는 퀵 정렬", "삽입 정렬", "어느 방법이나 같다."],
      answer: 2,
      explanation: "삽입 정렬은 앞의 값이 이미 작으면 한 번만 비교하고 넘어간다. 선택 정렬은 순서와 관계없이 모두 비교한다. 마지막 값을 기준으로 하는 퀵 정렬은 이미 정렬된 배열에서 가장 느리다.",
    },
    {
      key: "c3",
      question: "`qsort`의 비교 함수가 음수를 돌려주면 뜻하는 것은?",
      choices: [
        "첫째 원소가 둘째 원소보다 앞에 온다.",
        "두 원소가 같다.",
        "첫째 원소가 뒤로 간다.",
        "비교할 수 없다.",
      ],
      answer: 0,
      explanation: "음수이면 첫째가 앞, 양수이면 둘째가 앞, 0이면 어느 쪽이 앞이어도 된다. 큰 것부터 정렬하려면 부호를 반대로 만든다.",
    },
    {
      key: "c4",
      question: "정렬된 배열 두 개(500개와 500개)를 합칠 때 비교하는 횟수는 최대 약 몇 번인가?",
      choices: ["250,000번", "500번", "10번", "1,000번"],
      answer: 3,
      explanation: "비교할 때마다 값 하나가 결과로 옮겨지므로 1,000번을 넘지 않는다. 정렬되어 있지 않다면 모든 쌍을 비교해야 할 수도 있다.",
    },
    {
      key: "c5",
      question: "비교 함수에서 `x->price - y->price`를 돌려주면 생길 수 있는 문제는?",
      choices: [
        "정렬이 느려진다.",
        "값의 차가 `int` 범위를 벗어나 순서가 틀릴 수 있다.",
        "컴파일되지 않는다.",
        "언제나 큰 것부터 정렬된다.",
      ],
      answer: 1,
      explanation: "아주 큰 양수에서 음수를 빼면 넘쳐 부호가 뒤집힌다. 가격처럼 작은 양수만 있으면 우연히 문제가 없지만, 비교 연산자를 쓰면 언제나 안전하다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · qsort",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-runtime-library/reference/qsort",
      note: "비교 함수가 돌려줄 값과 예제",
    },
    {
      title: "Algorithms, 4th Edition · Sorting (영문)",
      url: "https://algs4.cs.princeton.edu/20sorting/",
      note: "정렬 방법과 비용의 비교 (영문)",
    },
    {
      title: "SEI CERT · INT32-C (영문)",
      url: "https://wiki.sei.cmu.edu/confluence/display/c/INT32-C.+Ensure+that+operations+on+signed+integers+do+not+result+in+overflow",
      note: "부호 있는 정수가 넘치지 않게 하는 규칙 (영문)",
    },
  ],
});
