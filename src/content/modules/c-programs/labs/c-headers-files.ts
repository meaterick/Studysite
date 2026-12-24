import { c, defineExercises, md } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    lang: "c",
    title: "빠진 헤더 만들기",
    faulty: true,
    prompt: md`
\`stats.c\`와 \`main.c\`는 완성되어 있지만 \`stats.h\`가 비어 있어 컴파일되지 않습니다. **\`stats.h\`만** 채웁니다.

- \`Stats\` 구조체를 정의합니다. 멤버는 \`int count;\`와 \`double sum;\`입니다.
- 세 함수 \`stats_reset\`, \`stats_add\`, \`stats_mean\`을 선언합니다. 모양은 \`stats.c\`의 정의를 보고 맞춥니다.
- 두 번 포함해도 컴파일되도록 인클루드 가드를 넣습니다.
`,
    starter: c`
// ===== stats.h =====
// TODO: 가드, Stats 구조체, 세 함수의 선언을 적습니다.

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

TEST("다른 파일에서 구조체와 함수를 쓴다") {
    Stats s;
    stats_reset(&s);
    CHECK_EQ(s.count, 0, "처음의 count");
    stats_add(&s, 2);
    stats_add(&s, 3);
    stats_add(&s, 7);
    CHECK_EQ(s.count, 3, "세 번 넣은 뒤의 count");
    CHECK_NEAR(s.sum, 12, 1e-9, "세 번 넣은 뒤의 sum");
    CHECK_NEAR(stats_mean(&s), 4, 1e-9, "평균");
}

TEST("프로그램이 평균을 출력한다") {
    CHECK_OUTPUT(RUN_MAIN(""), "평균 3.5", "프로그램이 출력한 글");
}
`,
    hints: [
      "헤더는 가드 두 줄(`#ifndef`, `#define`)로 시작해 `#endif`로 끝납니다. 그 사이에 구조체를 먼저, 그 구조체를 쓰는 선언을 다음에 적습니다.",
      "선언은 정의의 첫 줄에서 본문을 빼고 세미콜론을 붙인 것입니다. `stats_mean`의 `const`도 그대로 옮겨야 정의와 같아집니다.",
      "`#ifndef STATS_H`, `#define STATS_H` 다음에 `typedef struct { int count; double sum; } Stats;`, `void stats_reset(Stats *s);`, `void stats_add(Stats *s, double value);`, `double stats_mean(const Stats *s);`를 적고 `#endif`로 닫습니다.",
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
    title: "겹친 정의 풀기",
    faulty: true,
    prompt: md`
소리와 밝기를 조절하는 프로그램이 연결 단계에서 실패합니다. 실행해 메시지를 읽고 **두 가지 원인**을 고칩니다.

- \`clamp\`는 두 소스 파일이 저마다 쓰는 도우미 함수입니다. 두 파일의 \`clamp\`는 내용이 달라 합칠 수 없습니다. 다른 파일에서 보이지 않게 합니다.
- \`current_volume\` 변수는 헤더에 정의되어 있습니다. \`volume.c\`로 옮기고 감춥니다. 다른 파일은 \`get_volume\`으로 읽습니다.

함수의 이름과 하는 일은 바꾸지 않습니다. 소리는 0~100, 밝기는 10~100 사이입니다.
`,
    starter: c`
// ===== volume.h =====
#ifndef VOLUME_H
#define VOLUME_H

int current_volume = 50;    // TODO: 헤더에 두어도 되는지 확인합니다.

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

TEST("소리는 0과 100 사이다") {
    CHECK_EQ(get_volume(), 50, "처음의 소리");
    change_volume(20);
    CHECK_EQ(get_volume(), 70, "20 키운 소리");
    change_volume(70);
    CHECK_EQ(get_volume(), 100, "100을 넘게 키운 소리");
    change_volume(-300);
    CHECK_EQ(get_volume(), 0, "0보다 작게 줄인 소리");
}

TEST("밝기는 10과 100 사이다") {
    CHECK_EQ(brighter(30, 20), 50, "30에서 20 밝게");
    CHECK_EQ(brighter(30, -50), 10, "30에서 50 어둡게");
    CHECK_EQ(brighter(90, 50), 100, "90에서 50 밝게");
    CHECK_EQ(brighter(100, 1), 100, "100에서 1 밝게");
}

TEST("다른 파일이 clamp라는 이름을 써도 된다") {
    CHECK_EQ(clamp(500), 500, "채점 파일에 따로 만든 clamp");
}
`,
    hints: [
      "메시지는 겹친 이름과 함께 \"정의가 두 파일에 있다\"고 알려 줍니다. 겹친 이름마다 정의가 어디에 있는지 찾습니다.",
      "`#ifndef` 가드가 있어도 변수의 정의는 겹칩니다. `main.c`와 `volume.c`가 따로 컴파일되며 저마다 하나씩 만들기 때문입니다.",
      "두 `clamp` 앞에 `static`을 붙이고, 헤더의 `int current_volume = 50;`을 지운 뒤 `volume.c`의 위쪽에 `static int current_volume = 50;`을 적습니다.",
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
