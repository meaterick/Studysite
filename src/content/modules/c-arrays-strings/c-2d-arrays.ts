import { c, defineLesson, md } from "../../kit";
import exercises from "./labs/c-2d-arrays";

export default defineLesson({
  id: "c-2d-arrays",
  title: "2차원 배열",
  tier: "supplement",
  requires: ["c-strings"],
  goal: "행과 열이 있는 자료를 2차원 배열에 담아 가장자리를 벗어나지 않게 다루고, 함수에 넘긴다.",
  why: "좌석표, 게임판, 흑백 이미지는 모두 행과 열로 이루어진다. 가장자리에서 한 칸 밖을 보는 실수가 가장 흔하다.",
  body: md`
### 배열의 배열

\`int seats[3][4]\`는 네 칸짜리 배열 세 개를 이어 놓은 것이다. 첫 번째 번호가 행, 두 번째 번호가 열이다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    int seats[3][4] = {
        {1, 0, 0, 1},
        {1, 1, 0, 1},
        {0, 0, 0, 1},
    };
    for (int row = 0; row < 3; row++) {
        int taken = 0;
        for (int col = 0; col < 4; col++) {
            taken += seats[row][col];
        }
        printf("%d행 %d석\n", row, taken);
    }
    printf("전체 %zu바이트, 한 행 %zu바이트\n", sizeof(seats), sizeof(seats[0]));
    return 0;
}
\`\`\`

\`\`\`output
0행 2석
1행 3석
2행 1석
전체 48바이트, 한 행 16바이트
\`\`\`

메모리에는 0행의 네 칸, 1행의 네 칸, 2행의 네 칸이 순서대로 놓인다. 그래서 행을 바깥 반복에, 열을 안쪽 반복에 두면 메모리를 앞에서부터 차례로 읽는다. 순서가 속도에 주는 영향은 [[lesson:c-cache-performance]]에서 잰다.

### 함수에 넘긴다

받는 쪽에는 **열의 수를 반드시** 적는다. \`grid[r][c]\`의 자리를 계산하려면 한 행이 몇 칸인지 알아야 하기 때문이다. 행의 수는 따로 넘긴다.

\`\`\`c-run
#include <stdio.h>

#define COLS 3

void print_grid(const int grid[][COLS], int rows) {
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < COLS; c++) {
            printf("%4d", grid[r][c]);
        }
        printf("\n");
    }
}

int main(void) {
    int sales[2][COLS] = {{10, 20, 30}, {5, 15, 25}};
    print_grid(sales, 2);
    return 0;
}
\`\`\`

\`\`\`output
  10  20  30
   5  15  25
\`\`\`

\`#define COLS 3\`은 컴파일하기 전에 \`COLS\`를 3으로 바꾼다. 같은 숫자를 여러 곳에 적으면 하나만 고치는 실수가 생기므로 이름을 붙인다.

### 문자열 배열

문자열도 배열이므로 문자열 여러 개는 2차원 \`char\` 배열에 담을 수 있다. \`names[i]\`가 문자열 하나다.

\`\`\`c-run
#include <stdio.h>

int main(void) {
    char names[3][8] = {"kim", "lee", "park"};    // 한 이름에 끝 표시까지 8바이트
    names[1][0] = 'L';
    for (int i = 0; i < 3; i++) {
        printf("%s\n", names[i]);
    }
    return 0;
}
\`\`\`

\`\`\`output
kim
Lee
park
\`\`\`

### 가장자리를 확인한다

칸의 위아래나 옆을 볼 때는 **그 칸이 판 안에 있는지 먼저** 확인한다. 확인하는 조건을 함수 하나로 만들어 두면 빠뜨리지 않는다.

\`\`\`c
bool inside(int r, int c) {
    return r >= 0 && r < ROWS && c >= 0 && c < COLS;
}
\`\`\`

보통의 C에서 \`grid[0][COLS]\`는 다음 행의 첫 칸이 놓인 자리다. 멈추지 않고 틀린 값을 읽기 때문에 알아채기 어렵다.

:::warn 흔한 오해: grid[1, 2]로 쓴다
다른 언어의 표기다. C에서 쉼표는 왼쪽을 계산해 버리고 오른쪽 값만 남기므로 \`grid[1, 2]\`는 \`grid[2]\`, 즉 2번 행 전체가 된다. 번호마다 대괄호를 따로 적는다.
:::
`,
  exercises,
  predicts: [
    {
      key: "p1",
      lang: "c",
      question: "출력되는 한 줄을 적으십시오.",
      code: c`
#include <stdio.h>

int main(void) {
    int grid[3][3] = {{1, 2, 3}, {4, 5}, {6}};
    for (int c = 0; c < 3; c++) {
        int sum = 0;
        for (int r = 0; r < 3; r++) {
            sum += grid[r][c];
        }
        printf("%d ", sum);
    }
    printf("\n");
    return 0;
}
`,
      expected: "11 7 3",
      explanation: "바깥 반복이 열이므로 열마다 합을 구한다. 적지 않은 칸은 0이다. 0열은 1 + 4 + 6 = 11, 1열은 2 + 5 + 0 = 7, 2열은 3 + 0 + 0 = 3이다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "`void clear(int grid[][], int rows, int cols)`가 컴파일되지 않는다. 까닭을 `grid[r][c]`의 자리를 계산하는 방법과 연결해 설명하고, 고친 선언을 쓰라.",
      answer: md`
2차원 배열은 행을 이어 놓은 것이라 \`grid[r][c]\`는 처음부터 \`r × (한 행의 칸 수) + c\`번째 칸이다. 한 행이 몇 칸인지 모르면 자리를 계산할 수 없으므로, 첫 번째를 뺀 크기는 매개변수에 적어야 한다.

열의 수가 정해져 있으면 \`void clear(int grid[][COLS], int rows)\`로 쓴다. 크기가 실행할 때 정해지면 \`void clear(int rows, int cols, int grid[rows][cols])\`처럼 크기를 먼저 받아 적을 수 있다.
`,
      keyPoints: [
        "행을 이어 놓은 배치라고 썼다.",
        "한 행의 칸 수가 있어야 자리를 계산할 수 있다고 썼다.",
        "열의 수를 적은 선언으로 고쳤다.",
      ],
    },
  ],
  checks: [
    {
      key: "c1",
      question: "`int a[2][5];`의 전체 칸 수와 마지막 칸은?",
      choices: ["7칸, `a[2][5]`", "10칸, `a[2][5]`", "10칸, `a[1][4]`", "10칸, `a[4][1]`"],
      answer: 2,
      explanation: "다섯 칸짜리 행이 두 개라 10칸이다. 번호는 0부터이므로 마지막은 1행 4열이다. `a[4][1]`은 행과 열을 바꾸어 쓴 것이라 범위를 벗어난다.",
    },
    {
      key: "c2",
      question: "2차원 배열을 받는 매개변수로 옳은 것은?",
      choices: ["`int grid[][4]`", "`int grid[][]`", "`int grid[3][]`", "`int grid[,4]`"],
      answer: 0,
      explanation: "한 행이 몇 칸인지는 적어야 하고, 행의 수는 생략할 수 있다. 행의 수를 적고 열의 수를 비우면 자리를 계산할 수 없다.",
    },
    {
      key: "c3",
      question: "`char names[10][16];`에 담을 수 있는 것은?",
      choices: [
        "10글자 이하의 이름 16개",
        "16글자 이하의 이름 10개",
        "15글자 이하의 이름 11개",
        "15바이트 이하의 이름 10개",
      ],
      answer: 3,
      explanation: "한 행이 이름 하나이고 16바이트다. 끝 표시를 빼면 15바이트까지 담는다. 한글은 한 글자가 3바이트이므로 다섯 글자까지다.",
    },
    {
      key: "c4",
      question: "`(r, c)`의 오른쪽 칸을 볼 때 먼저 확인할 조건은? 판의 열은 `COLS`개다.",
      choices: ["`c <= COLS`", "`c + 1 < COLS`", "`c + 1 <= COLS`", "`r + 1 < COLS`"],
      answer: 1,
      explanation: "보려는 칸의 열 번호 `c + 1`이 마지막 번호 `COLS - 1`을 넘지 않아야 한다. `c + 1 <= COLS`는 없는 칸 `COLS`번을 허용한다. `r`은 행이므로 이 조건과 관계가 없다.",
    },
  ],
  references: [
    {
      title: "Microsoft Learn · 다차원 배열",
      url: "https://learn.microsoft.com/ko-kr/cpp/c-language/multidimensional-arrays-c",
      note: "행 순서로 놓이는 배열의 자리 계산",
    },
    {
      title: "Beej's Guide to C Programming · Arrays (영문)",
      url: "https://beej.us/guide/bgc/html/split/arrays.html",
      note: "여러 차원의 배열과 함수 (영문)",
    },
  ],
});
