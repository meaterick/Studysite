import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "헤더 파일 작성하기",
    faulty: true,
    prompt: md`
여러 수의 개수와 합계를 저장해 평균을 구하는 프로그램입니다. \`stats.c\`와 \`main.c\`는 완성되어 있지만, 두 파일이 포함하는 \`stats.h\`가 비어 있어 컴파일되지 않습니다. **\`stats.h\`만** 작성해 프로그램이 실행되게 합니다.

\`stats.c\`에 정의된 함수는 다음과 같습니다.

| 함수 | 하는 일 |
| --- | --- |
| \`stats_reset\` | 개수와 합계를 0으로 만듭니다. |
| \`stats_add\` | 수 하나를 전달받아 개수를 1 늘리고 합계에 더합니다. |
| \`stats_mean\` | 평균을 반환합니다. 저장한 수가 없으면 0을 반환합니다. |

**규칙**

1. 헤더를 두 번 포함해도 컴파일되도록 인클루드 가드를 작성합니다.
2. \`typedef\`로 구조체 \`Stats\`를 정의합니다. 멤버는 \`int count;\`와 \`double sum;\`입니다.
3. 세 함수를 선언합니다. 이름, 매개변수, 반환형은 \`stats.c\`의 정의와 같아야 합니다.

**예**: 완성한 뒤 실행하면 3과 4의 평균인 \`평균 3.5\`가 출력됩니다.
`,
    starter: c`
// ===== stats.h =====
// TODO: 인클루드 가드, Stats 구조체, 세 함수의 선언을 작성합니다.

// ===== stats.c =====
#include "stats.h"

void stats_reset(Stats *s) {
    s->count = 0;
    s->sum = 0;
}

void stats_add(Stats *s, double value) {
    s->count++;
    s->sum += value;
}

double stats_mean(const Stats *s) {
    return s->count == 0 ? 0 : s->sum / s->count;
}

// ===== main.c =====
#include <stdio.h>
#include "stats.h"

int main(void) {
    Stats s;
    stats_reset(&s);
    stats_add(&s, 3);
    stats_add(&s, 4);
    printf("평균 %.1f\n", stats_mean(&s));    // 평균 3.5
    return 0;
}
`,
    tests: c`
#include "stats.h"
#include "stats.h"

TEST("헤더를 두 번 포함한 파일에서 구조체와 함수를 사용한다") {
    Stats s;
    stats_reset(&s);
    CHECK_EQ(s.count, 0, "stats_reset을 호출한 뒤의 count");
    stats_add(&s, 2);
    stats_add(&s, 3);
    stats_add(&s, 7);
    CHECK_EQ(s.count, 3, "2, 3, 7을 추가한 뒤의 count");
    CHECK_NEAR(s.sum, 12, 1e-9, "2, 3, 7을 추가한 뒤의 sum");
    CHECK_NEAR(stats_mean(&s), 4, 1e-9, "2, 3, 7의 평균");
}

TEST("프로그램이 평균을 출력한다") {
    CHECK_OUTPUT(RUN_MAIN(""), "평균 3.5", "프로그램이 출력한 내용");
}
`,
    hints: [
      "먼저 인클루드 가드의 세 줄을 작성합니다. `#ifndef`와 `#define`은 맨 위에, `#endif`는 맨 아래에 둡니다. `#define`과 `#endif` 사이에 `Stats` 구조체의 정의와 세 함수의 선언을 차례로 작성합니다.",
      "선언의 매개변수에 `Stats`를 사용하므로 구조체의 정의가 선언보다 위에 있어야 합니다. 선언은 `stats.c`에 있는 정의의 첫 줄에서 `{`를 빼고 세미콜론을 붙이면 됩니다. `stats_mean`의 매개변수에 있는 `const`를 빠뜨리면 정의와 달라져 컴파일 오류가 발생합니다.",
      "다음 순서로 작성합니다.\n\n`#ifndef STATS_H`\n\n`#define STATS_H`\n\n`typedef struct { int count; double sum; } Stats;`\n\n`void stats_reset(Stats *s);`\n\n`void stats_add(Stats *s, double value);`\n\n`double stats_mean(const Stats *s);`\n\n`#endif`",
    ],
    solution: c`
// ===== stats.h =====
#ifndef STATS_H
#define STATS_H

typedef struct {
    int count;
    double sum;
} Stats;

void stats_reset(Stats *s);
void stats_add(Stats *s, double value);
double stats_mean(const Stats *s);

#endif

// ===== stats.c =====
#include "stats.h"

void stats_reset(Stats *s) {
    s->count = 0;
    s->sum = 0;
}

void stats_add(Stats *s, double value) {
    s->count++;
    s->sum += value;
}

double stats_mean(const Stats *s) {
    return s->count == 0 ? 0 : s->sum / s->count;
}

// ===== main.c =====
#include <stdio.h>
#include "stats.h"

int main(void) {
    Stats s;
    stats_reset(&s);
    stats_add(&s, 3);
    stats_add(&s, 4);
    printf("평균 %.1f\n", stats_mean(&s));    // 평균 3.5
    return 0;
}
`,
  },
  {
    key: "ex2",
    lang: "c",
    title: "중복된 정의 고치기",
    faulty: true,
    prompt: md`
소리와 밝기를 조절하는 프로그램입니다. 컴파일은 되지만 링크 단계에서 실패합니다. 먼저 실행해 오류 메시지에서 중복된 이름을 확인한 뒤 **두 가지 원인**을 고칩니다.

**함수가 하는 일**(바꾸지 않습니다)

- \`change_volume(amount)\`는 소리에 \`amount\`를 더합니다. 소리는 50에서 시작하며 0~100의 범위를 벗어나지 않습니다.
- \`get_volume()\`은 현재 소리를 반환합니다.
- \`brighter(level, amount)\`는 \`level\`에 \`amount\`를 더한 밝기를 반환합니다. 밝기는 10~100의 범위를 벗어나지 않습니다.

**고칠 내용**

1. \`clamp\`는 값을 정해진 범위로 제한하는 함수입니다. \`volume.c\`와 \`brightness.c\`에 이름은 같지만 범위가 다른 \`clamp\`가 하나씩 있습니다. 이름과 본문은 그대로 두고, 각각 자신의 소스 파일에서만 사용할 수 있게 합니다.
2. 변수 \`current_volume\`이 헤더 \`volume.h\`에 정의되어 있습니다. 정의를 \`volume.c\`로 옮기고, 그 파일에서만 사용할 수 있게 합니다.

**예**: 고친 뒤 실행하면 첫 줄에 \`소리 100\`, 둘째 줄에 \`밝기 10\`이 출력됩니다. 50에 70을 더하면 120이므로 100으로, 30에 -50을 더하면 -20이므로 10으로 제한됩니다.
`,
    starter: c`
// ===== volume.h =====
#ifndef VOLUME_H
#define VOLUME_H

int current_volume = 50;    // TODO: 변수의 정의입니다. 헤더에 두어도 되는지 확인합니다.

void change_volume(int amount);
int get_volume(void);

#endif

// ===== volume.c =====
#include "volume.h"

int clamp(int value) {
    return value < 0 ? 0 : value > 100 ? 100 : value;
}

void change_volume(int amount) {
    current_volume = clamp(current_volume + amount);
}

int get_volume(void) {
    return current_volume;
}

// ===== brightness.h =====
#ifndef BRIGHTNESS_H
#define BRIGHTNESS_H

int brighter(int level, int amount);

#endif

// ===== brightness.c =====
#include "brightness.h"

int clamp(int value) {
    return value < 10 ? 10 : value > 100 ? 100 : value;
}

int brighter(int level, int amount) {
    return clamp(level + amount);
}

// ===== main.c =====
#include <stdio.h>
#include "brightness.h"
#include "volume.h"

int main(void) {
    change_volume(70);
    printf("소리 %d\n", get_volume());         // 소리 100
    printf("밝기 %d\n", brighter(30, -50));    // 밝기 10
    return 0;
}
`,
    tests: c`
#include "brightness.h"
#include "volume.h"

int clamp(int value) { return value; }

TEST("소리는 0~100의 범위를 벗어나지 않는다") {
    CHECK_EQ(get_volume(), 50, "소리의 초깃값");
    change_volume(20);
    CHECK_EQ(get_volume(), 70, "50에 20을 더한 소리");
    change_volume(70);
    CHECK_EQ(get_volume(), 100, "70에 70을 더한 소리(최댓값 100)");
    change_volume(-300);
    CHECK_EQ(get_volume(), 0, "100에서 300을 뺀 소리(최솟값 0)");
}

TEST("밝기는 10~100의 범위를 벗어나지 않는다") {
    CHECK_EQ(brighter(30, 20), 50, "30에 20을 더한 밝기");
    CHECK_EQ(brighter(30, -50), 10, "30에서 50을 뺀 밝기(최솟값 10)");
    CHECK_EQ(brighter(90, 50), 100, "90에 50을 더한 밝기(최댓값 100)");
    CHECK_EQ(brighter(100, 1), 100, "100에 1을 더한 밝기(최댓값 100)");
}

TEST("다른 파일에서 clamp라는 이름을 사용할 수 있다") {
    CHECK_EQ(clamp(500), 500, "채점 파일에 따로 정의한 clamp의 반환값");
}
`,
    hints: [
      "오류 메시지에서 중복된 이름을 찾습니다. 그 이름이 어느 파일에 정의되어 있는지, 정의가 헤더에 있는지 소스 파일에 있는지 확인합니다. 한 파일 안에서만 사용하게 하는 키워드는 `static`입니다.",
      "`volume.h`에 인클루드 가드가 있어도 `current_volume`의 정의는 중복됩니다. `main.c`와 `volume.c`가 따로 컴파일되면서 각각 변수를 하나씩 만들기 때문입니다. 헤더의 정의에 `static`만 붙이면 오류는 사라지지만, 파일마다 다른 변수가 생기므로 옳은 방법이 아닙니다. 헤더에서는 그 줄을 지워야 합니다.",
      "두 소스 파일의 `clamp` 정의를 각각 `static int clamp(int value) {`로 시작하게 바꿉니다. `volume.h`에서 `int current_volume = 50;`을 지웁니다. `volume.c`의 `#include` 아래에 `static int current_volume = 50;`을 작성합니다.",
    ],
    solution: c`
// ===== volume.h =====
#ifndef VOLUME_H
#define VOLUME_H

void change_volume(int amount);
int get_volume(void);

#endif

// ===== volume.c =====
#include "volume.h"

static int current_volume = 50;

static int clamp(int value) {
    return value < 0 ? 0 : value > 100 ? 100 : value;
}

void change_volume(int amount) {
    current_volume = clamp(current_volume + amount);
}

int get_volume(void) {
    return current_volume;
}

// ===== brightness.h =====
#ifndef BRIGHTNESS_H
#define BRIGHTNESS_H

int brighter(int level, int amount);

#endif

// ===== brightness.c =====
#include "brightness.h"

static int clamp(int value) {
    return value < 10 ? 10 : value > 100 ? 100 : value;
}

int brighter(int level, int amount) {
    return clamp(level + amount);
}

// ===== main.c =====
#include <stdio.h>
#include "brightness.h"
#include "volume.h"

int main(void) {
    change_volume(70);
    printf("소리 %d\n", get_volume());         // 소리 100
    printf("밝기 %d\n", brighter(30, -50));    // 밝기 10
    return 0;
}
`,
  },
]);
