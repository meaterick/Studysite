// 학습자의 C 프로그램에 함께 연결하는 실행 지원 코드(C 소스)와, 채점 코드가 쓰는 매크로.
// 브라우저 워커(public/c-worker.js)가 한 번 컴파일해 두고 모든 프로그램에 연결한다. 이 파일은 React·Node 의존성이 없다.
//
// 맡는 일
//   1. 정의되지 않은 동작 검사(UBSan)의 처리 함수: 배열 번호, 오버플로, 0으로 나누기, NULL
//   2. 메모리 검사(AddressSanitizer 방식): 컴파일러가 메모리를 읽고 쓰는 곳마다 넣어 둔 __asan_* 호출을 받아 확인한다.
//      배열 밖, 해제한 메모리, 끝난 함수의 지역 변수, 초기화하지 않은 포인터에 닿으면 멈춘다.
//   3. C 라이브러리 함수가 건드리는 메모리 확인: 링커의 --wrap으로 strcpy, scanf, fgets 같은 함수를 감싼다.
//   4. 자동 채점: TEST와 CHECK, 프로그램 전체를 입력과 함께 실행하는 RUN_MAIN
//
// 메모리 배치(위로 갈수록 큰 주소): [그림자 8MiB][스택 1MiB][전역 변수][힙 …최대 64MiB]
// 그림자는 메모리 8바이트마다 1바이트로, 0이면 모두 쓸 수 있고 1~7이면 앞의 그만큼만, 음수면 쓸 수 없는 까닭을 나타낸다.

/** 감싸는 C 라이브러리 함수. 라이브러리 안에서 부르는 것도 함께 바뀐다. */
export const C_WRAPPED = [
  "malloc", "calloc", "realloc", "free", "aligned_alloc",
  "strlen", "strnlen", "strcpy", "strncpy", "strcat", "strncat", "strcmp", "strncmp", "strchr", "strrchr", "strstr", "strdup", "strndup",
  "strtol", "strtoul", "strtod", "atoi", "atof", "memcmp", "memchr", "qsort", "bsearch",
  "vsnprintf", "vfprintf", "vfscanf", "fgets", "fputs", "fgetc", "getc", "fputc", "putc", "fread", "fwrite", "fopen", "fclose", "feof", "fseek", "ftell", "rewind",
  "__uflow", "__assert_fail",
];

/** 채점 매크로. 학습자 코드 바로 뒤에 붙으므로 표준 헤더를 부르지 않는다(학습자가 빠뜨린 헤더를 가리지 않게). */
export const C_TEST_HEADER = String.raw`
void aegis_add(const char *name, void (*run)(void));
_Noreturn void aegis_fail(const char *format, ...);
_Noreturn void aegis_fail_int(long long actual, long long expected, const char *format, ...);
_Noreturn void aegis_fail_hex(unsigned long long actual, unsigned long long expected, const char *format, ...);
_Noreturn void aegis_fail_real(double actual, double expected, const char *format, ...);
void aegis_check_bytes(const void *actual, const void *expected, unsigned long count, const char *format, ...);
void aegis_check_str(const char *actual, const char *expected, const char *format, ...);
void aegis_check_output(const char *actual, const char *expected, const char *format, ...);
void aegis_check_no_leak(const char *format, ...);
const char *aegis_run_main(const char *input, const char *const *args);
int aegis_exit_code(void);
const char *aegis_error_output(void);
void aegis_capture(void);
const char *aegis_captured(void);
const char *aegis_line_of(const char *text, int nth);
void aegis_set_input(const char *input);
void aegis_write_file(const char *name, const char *text);
const char *aegis_read_file(const char *name);
void aegis_fail_malloc(int nth);
unsigned aegis_malloc_calls(void);
unsigned aegis_live_blocks(void);
unsigned aegis_live_bytes(void);

#define AEGIS_JOIN2(a, b) a##b
#define AEGIS_JOIN(a, b) AEGIS_JOIN2(a, b)
#define TEST(name) \
  static void AEGIS_JOIN(aegis_test_, __LINE__)(void); \
  __attribute__((constructor)) static void AEGIS_JOIN(aegis_add_, __LINE__)(void) { aegis_add(name, AEGIS_JOIN(aegis_test_, __LINE__)); } \
  static void AEGIS_JOIN(aegis_test_, __LINE__)(void)
#define CHECK(condition, ...) \
  do { if (!(condition)) aegis_fail(__VA_ARGS__); } while (0)
#define CHECK_EQ(actual, expected, ...) \
  do { long long aegis_a = (long long)(actual), aegis_e = (long long)(expected); \
       if (aegis_a != aegis_e) aegis_fail_int(aegis_a, aegis_e, __VA_ARGS__); } while (0)
#define CHECK_HEX(actual, expected, ...) \
  do { unsigned long long aegis_a = (unsigned long long)(actual), aegis_e = (unsigned long long)(expected); \
       if (aegis_a != aegis_e) aegis_fail_hex(aegis_a, aegis_e, __VA_ARGS__); } while (0)
#define CHECK_NEAR(actual, expected, tolerance, ...) \
  do { double aegis_a = (double)(actual), aegis_e = (double)(expected); \
       if (!(aegis_a - aegis_e <= (tolerance) && aegis_e - aegis_a <= (tolerance))) aegis_fail_real(aegis_a, aegis_e, __VA_ARGS__); } while (0)
#define CHECK_BYTES(actual, expected, count, ...) aegis_check_bytes(actual, expected, count, __VA_ARGS__)
#define CHECK_STR(actual, expected, ...) aegis_check_str(actual, expected, __VA_ARGS__)
#define CHECK_OUTPUT(actual, expected, ...) aegis_check_output(actual, expected, __VA_ARGS__)
#define CHECK_NO_LEAK(...) aegis_check_no_leak(__VA_ARGS__)
#define RUN_MAIN(input) aegis_run_main(input, 0)
#define RUN_ARGS(input, ...) aegis_run_main(input, (const char *const[]){ __VA_ARGS__, 0 })
#define EXIT_CODE() aegis_exit_code()
#define ERROR_OUTPUT() aegis_error_output()
#define OUTPUT_OF(...) ({ aegis_capture(); __VA_ARGS__; aegis_captured(); })
#define LINE_OF(text, nth) aegis_line_of(text, nth)
#define SET_INPUT(input) aegis_set_input(input)
#define WRITE_FILE(name, text) aegis_write_file(name, text)
#define READ_FILE(name) aegis_read_file(name)
#define FAIL_MALLOC(nth) aegis_fail_malloc(nth)
#define MALLOC_CALLS() aegis_malloc_calls()
#define LIVE_BLOCKS() aegis_live_blocks()
#define LIVE_BYTES() aegis_live_bytes()
`;

export const C_RUNTIME = String.raw`
#include <errno.h>
#include <limits.h>
#include <stdarg.h>
#include <stdint.h>
#include <stdio.h>
#include <stdio_ext.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <wasi/api.h>

/* ─── 워커와 주고받는 함수 ─────────────────────────────────────────── */
#define JS(name) __attribute__((import_module("aegis"), import_name(name)))
JS("mode") int aegis_js_mode(void);                       /* 실행할 채점 항목의 번호. -1이면 main을 실행한다. */
JS("stop") _Noreturn void aegis_js_stop(const char *file, uint32_t line, const char *text);
JS("report") void aegis_js_report(int kind, const char *text);
JS("site") void aegis_js_site(uint32_t id);               /* 지금 실행 중인 줄을 id로 기억해 둔다. */
JS("leak") void aegis_js_leak(uint32_t id, uint32_t size);
JS("spawn") int aegis_js_spawn(const char *input, const char *const *args, int fail_nth);
JS("failing") int aegis_js_failing(void);
JS("capture") void aegis_js_capture(void);
JS("text") uint32_t aegis_js_text(int which, char *out, uint32_t size);
JS("input") void aegis_js_input(const char *text);
enum { TEXT_STDOUT = 1, TEXT_STDERR = 2, TEXT_CAPTURED = 3, TEXT_LEAKS = 4 };

struct aegis_loc { const char *file; uint32_t line; uint32_t column; };

static int aegis_busy;      /* 0이 아니면 메모리 검사를 쉰다: 이 파일이 라이브러리 함수를 쓰는 동안 */
static int aegis_internal;  /* 0이 아니면 라이브러리가 스스로 쓰는 메모리를 할당하는 중 */

#define FORMAT(out) \
  do { va_list args; va_start(args, format); vsnprintf(out, sizeof out, format, args); va_end(args); } while (0)

/** 까닭을 알리고 멈춘다. loc이 NULL이면 워커가 호출 목록에서 줄 번호를 찾는다. */
static _Noreturn void aegis_stop_at(const struct aegis_loc *loc, const char *format, ...) {
  static char text[1400];
  aegis_busy = 1;
  FORMAT(text);
  fflush(stdout);
  aegis_js_stop(loc && loc->file ? loc->file : "", loc ? loc->line : 0, text);
}
#define STOP(...) aegis_stop_at(NULL, __VA_ARGS__)

/* ─── 정의되지 않은 동작 검사(UBSan) ───────────────────────────────── */
struct aegis_type { uint16_t kind; uint16_t info; char name[1]; };

static unsigned aegis_bits(const struct aegis_type *type) { return 1u << (type->info >> 1); }

static long long aegis_value(const struct aegis_type *type, uintptr_t raw) {
  unsigned bits = aegis_bits(type);
  int is_signed = type->info & 1;
  if (bits > 32) return *(const long long *)raw;
  if (is_signed && bits < 64 && (raw >> (bits - 1) & 1)) return (long long)raw - (1LL << bits);
  return (long long)raw;
}

/* 자료형 이름은 'uint8_t' (aka 'unsigned char')처럼 온다. 첫 따옴표 안쪽만 쓴다. */
static const char *aegis_name(const struct aegis_type *type) {
  static char name[80];
  const char *from = type->name;
  size_t n = 0;
  if (*from == '\'') from++;
  while (*from && *from != '\'' && n + 1 < sizeof name) name[n++] = *from++;
  name[n] = '\0';
  return strcmp(name, "_Bool") == 0 ? "bool" : name;
}

struct aegis_mismatch { struct aegis_loc loc; const struct aegis_type *type; uint8_t log_alignment; uint8_t kind; };
void __ubsan_handle_type_mismatch_v1_abort(struct aegis_mismatch *data, uintptr_t address) {
  aegis_busy = 1;
  if (address == 0) {
    if (data->kind == 1) aegis_stop_at(&data->loc, "NULL 포인터가 가리키는 곳에 쓰려고 했습니다.");
    if (data->kind == 3) aegis_stop_at(&data->loc, "NULL 포인터로 구조체 멤버에 접근했습니다.");
    aegis_stop_at(&data->loc, "NULL 포인터가 가리키는 값을 읽으려고 했습니다.");
  }
  if (address >= 0xFFFF0000u) aegis_stop_at(&data->loc, "초기화하지 않은 포인터를 사용했습니다. 사용하기 전에 주소를 저장하십시오.");
  if (address >= 0xCDCD0000u && address < 0xCDCF0000u)
    aegis_stop_at(&data->loc, "malloc으로 할당한 뒤 값을 저장하지 않은 포인터를 사용했습니다. 사용하기 전에 주소나 NULL을 저장하십시오.");
  if (data->log_alignment && (address & ((1u << data->log_alignment) - 1)))
    aegis_stop_at(&data->loc, "정렬이 맞지 않는 주소입니다. %s에 접근하려면 주소가 %u의 배수여야 하는데 0x%x입니다.",
                  aegis_name(data->type), 1u << data->log_alignment, (unsigned)address);
  aegis_stop_at(&data->loc, "%s의 크기보다 작은 공간에 접근했습니다.", aegis_name(data->type));
}

struct aegis_bounds { struct aegis_loc loc; const struct aegis_type *array; const struct aegis_type *index; };
void __ubsan_handle_out_of_bounds_abort(struct aegis_bounds *data, uintptr_t raw) {
  aegis_busy = 1;
  const char *name = aegis_name(data->array);
  const char *bracket = strchr(name, '[');
  long long index = aegis_value(data->index, raw);
  long size = bracket ? strtol(bracket + 1, NULL, 10) : 0;
  if (size > 0) aegis_stop_at(&data->loc, "배열 범위를 벗어났습니다. %s에서 쓸 수 있는 번호는 0~%ld인데 %lld번에 접근했습니다.", name, size - 1, index);
  aegis_stop_at(&data->loc, "배열 범위를 벗어났습니다. %lld번에 접근했습니다.", index);
}

struct aegis_overflow { struct aegis_loc loc; const struct aegis_type *type; };
static _Noreturn void aegis_overflow(struct aegis_overflow *data, const char *what, char sign, uintptr_t a, uintptr_t b) {
  aegis_busy = 1;
  aegis_stop_at(&data->loc, "%s 결과가 %s의 범위를 벗어났습니다(오버플로): %lld %c %lld",
                what, aegis_name(data->type), aegis_value(data->type, a), sign, aegis_value(data->type, b));
}
void __ubsan_handle_add_overflow_abort(struct aegis_overflow *data, uintptr_t a, uintptr_t b) { aegis_overflow(data, "덧셈", '+', a, b); }
void __ubsan_handle_sub_overflow_abort(struct aegis_overflow *data, uintptr_t a, uintptr_t b) { aegis_overflow(data, "뺄셈", '-', a, b); }
void __ubsan_handle_mul_overflow_abort(struct aegis_overflow *data, uintptr_t a, uintptr_t b) { aegis_overflow(data, "곱셈", '*', a, b); }
void __ubsan_handle_negate_overflow_abort(struct aegis_overflow *data, uintptr_t a) {
  aegis_busy = 1;
  aegis_stop_at(&data->loc, "부호를 바꾼 값이 %s의 범위를 벗어났습니다(오버플로): %lld", aegis_name(data->type), aegis_value(data->type, a));
}
void __ubsan_handle_divrem_overflow_abort(struct aegis_overflow *data, uintptr_t a, uintptr_t b) {
  if (aegis_value(data->type, b) == 0) aegis_stop_at(&data->loc, "0으로 나누었습니다.");
  aegis_overflow(data, "나눗셈", '/', a, b);
}

struct aegis_shift { struct aegis_loc loc; const struct aegis_type *left; const struct aegis_type *right; };
void __ubsan_handle_shift_out_of_bounds_abort(struct aegis_shift *data, uintptr_t a, uintptr_t b) {
  aegis_busy = 1;
  long long value = aegis_value(data->left, a), count = aegis_value(data->right, b);
  unsigned bits = aegis_bits(data->left);
  if (count < 0) aegis_stop_at(&data->loc, "시프트하는 비트 수가 음수(%lld)입니다.", count);
  if (count >= (long long)bits) aegis_stop_at(&data->loc, "%u비트 값을 %lld비트 시프트했습니다. %u비트보다 적게 시프트해야 합니다.", bits, count, bits);
  if (value < 0) aegis_stop_at(&data->loc, "음수(%lld)를 왼쪽으로 시프트했습니다. 부호 없는 자료형으로 바꾸어 시프트하십시오.", value);
  aegis_stop_at(&data->loc, "%lld << %lld의 결과가 %s에 들어가지 않습니다. 1u나 (uint32_t)처럼 부호 없는 값으로 바꾸어 시프트하십시오.",
                value, count, aegis_name(data->left));
}

struct aegis_cast { struct aegis_loc loc; const struct aegis_type *from; const struct aegis_type *to; };
void __ubsan_handle_float_cast_overflow_abort(struct aegis_cast *data, uintptr_t raw) {
  (void)raw;
  aegis_busy = 1;
  aegis_stop_at(&data->loc, "실수 값이 %s의 범위를 벗어나 바꿀 수 없습니다.", aegis_name(data->to));
}
void __ubsan_handle_load_invalid_value_abort(struct aegis_overflow *data, uintptr_t raw) {
  (void)raw;
  aegis_busy = 1;
  aegis_stop_at(&data->loc, "%s 변수에 들어갈 수 없는 값이 있습니다. 초기화하지 않은 변수인지 확인하십시오.", aegis_name(data->type));
}
void __ubsan_handle_vla_bound_not_positive_abort(struct aegis_overflow *data, uintptr_t raw) {
  aegis_stop_at(&data->loc, "배열의 크기가 %lld입니다. 1 이상이어야 합니다.", aegis_value(data->type, raw));
}
void __ubsan_handle_pointer_overflow_abort(struct aegis_loc *loc, uintptr_t base, uintptr_t result) {
  (void)result;
  if (base == 0) aegis_stop_at(loc, "NULL 포인터로 주소를 계산했습니다.");
  if (base >= 0xFFFF0000u) aegis_stop_at(loc, "초기화하지 않은 포인터로 주소를 계산했습니다. 사용하기 전에 주소를 저장하십시오.");
  aegis_stop_at(loc, "포인터 계산이 메모리 범위를 벗어났습니다.");
}
void __ubsan_handle_builtin_unreachable(struct aegis_loc *loc) { aegis_stop_at(loc, "실행되면 안 되는 곳에 도달했습니다."); }
void __ubsan_handle_invalid_builtin_abort(struct aegis_loc *loc) { aegis_stop_at(loc, "0을 전달하면 안 되는 내장 함수에 0을 전달했습니다."); }

/* ─── 메모리 검사 ──────────────────────────────────────────────────── */
#define STACK_LOW 0x800000u
#define STACK_HIGH 0x900000u
#define SHADOW(address) ((int8_t *)((uintptr_t)(address) >> 3))
enum { HEAP_OUTSIDE = -6 /* 0xfa */, HEAP_FREED = -3 /* 0xfd */, GLOBAL_OUTSIDE = -7 /* 0xf9 */, SCOPE_ENDED = -8 /* 0xf8 */ };

extern char __heap_base;
static uintptr_t aegis_memory_end(void) { return (uintptr_t)__builtin_wasm_memory_size(0) << 16; }

/** malloc으로 준 메모리의 앞에 붙이는 기록. 크기가 32바이트여서 그 뒤의 주소도 16의 배수다. */
struct aegis_block {
  struct aegis_block *prev, *next;
  size_t size;
  uint32_t allocated, freed;   /* 할당한 줄과 해제한 줄을 찾는 id. 해제하지 않았으면 freed가 0 */
  uint32_t internal;
  uint32_t check;
  uint32_t unused;
};
#define BLOCK_CHECK(block) ((uint32_t)(uintptr_t)(block) ^ 0xAE615u)
struct aegis_list { struct aegis_block *first, *last; size_t bytes; unsigned count; };
static struct aegis_list aegis_live, aegis_freed;
static uint32_t aegis_sites;
static unsigned aegis_calls;
static int aegis_fail_nth;

struct aegis_global { uintptr_t start; size_t size, padded; const char *name, *module; uintptr_t dynamic, location, indicator; };
struct aegis_globals { const struct aegis_global *items; size_t count; struct aegis_globals *next; };
static struct aegis_globals *aegis_global_lists;

static uintptr_t aegis_data(const struct aegis_block *block) { return (uintptr_t)(block + 1); }

/** address부터 size바이트 가운데 건드리면 안 되는 첫 바이트의 주소. 모두 괜찮으면 0 */
static uintptr_t aegis_first_bad(uintptr_t address, size_t size) {
  uintptr_t last = address + size - 1;
  for (uintptr_t cell = address >> 3; cell <= last >> 3; cell++) {
    int8_t usable = *(int8_t *)cell;
    if (usable == 0) continue;
    uintptr_t limit = (cell << 3) + (usable > 0 ? (uintptr_t)usable : 0);
    uintptr_t to = (cell << 3 | 7) < last ? (cell << 3 | 7) : last;
    if (to >= limit) return limit > address ? limit : address;
  }
  return 0;
}

static struct aegis_block *aegis_near(const struct aegis_list *list, uintptr_t address, uintptr_t *distance) {
  struct aegis_block *best = NULL;
  for (struct aegis_block *b = list->first; b; b = b->next) {
    uintptr_t start = aegis_data(b), end = start + b->size;
    uintptr_t away = address < start ? start - address : address >= end ? address - end : 0;
    if (away < *distance) { *distance = away; best = b; }
  }
  return best;
}

static int aegis_is_word(const char *name, size_t length) {
  for (size_t i = 0; i < length; i++) {
    char c = name[i];
    if (!(c == '_' || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (i > 0 && c >= '0' && c <= '9'))) return 0;
  }
  return length > 0;
}

/**
 * 지역 변수가 있는 곳을 찾는다. 컴파일러는 함수마다 변수를 하나의 틀에 모으고, 틀의 앞에 표식과 설명을 적어 둔다.
 * 설명의 모양: "변수 수 (틀에서의 위치 크기 이름길이 이름)…"
 */
static int aegis_find_local(uintptr_t address, char *name, size_t name_size, uintptr_t *start, size_t *size) {
  uintptr_t cell = address >> 3;
  while (cell > STACK_LOW >> 3 && *(uint8_t *)cell != 0xf1) cell--;
  while (cell > STACK_LOW >> 3 && *(uint8_t *)(cell - 1) == 0xf1) cell--;
  const uint32_t *frame = (const uint32_t *)(cell << 3);
  if (frame[0] != 0x41B58AB3) return 0;
  char *at = (char *)frame[1];
  long count = strtol(at, &at, 10), offset = (long)(address - (cell << 3)), best = LONG_MAX;
  for (long i = 0; i < count; i++) {
    long from = strtol(at, &at, 10), bytes = strtol(at, &at, 10), length = strtol(at, &at, 10);
    const char *label = at + 1;
    at += 1 + length;
    long away = offset < from ? (from - offset) * 2 : offset - (from + bytes);
    if (away >= best) continue;
    best = away;
    *start = (cell << 3) + (uintptr_t)from;
    *size = (size_t)bytes;
    size_t shown = 0;
    while (shown < (size_t)length && label[shown] != ':') shown++;
    if (aegis_is_word(label, shown)) snprintf(name, name_size, "변수 %.*s", (int)shown, label);
    else snprintf(name, name_size, "지역 변수");
  }
  return best != LONG_MAX;
}

/* 전역 변수의 이름은 total, 함수 안의 static 변수는 main.count, 문자열 상수는 .str처럼 적혀 있다. */
static int aegis_is_literal(const char *name) { return strncmp(name, ".str", 4) == 0; }
static int aegis_find_global(uintptr_t address, char *name, size_t name_size, uintptr_t *start, size_t *size) {
  for (struct aegis_globals *list = aegis_global_lists; list; list = list->next) {
    for (size_t i = 0; i < list->count; i++) {
      const struct aegis_global *g = &list->items[i];
      if (address + 32 < g->start || address >= g->start + g->padded) continue;
      *start = g->start;
      *size = g->size;
      const char *dot = strchr(g->name, '.'), *label = dot ? dot + 1 : g->name;
      size_t shown = strcspn(label, ".");
      if (aegis_is_literal(g->name)) snprintf(name, name_size, "문자열 상수");
      else if (aegis_is_word(label, shown)) snprintf(name, name_size, "변수 %.*s", (int)shown, label);
      else snprintf(name, name_size, "전역 변수");
      return 1;
    }
  }
  return 0;
}

/** 프로그램에 없는 주소, 끝난 함수의 지역 변수처럼 그림자를 볼 것도 없는 주소 */
static _Noreturn void aegis_wild(uintptr_t address, size_t size, int write, const char *who, uintptr_t stack) {
  const char *act = write ? "쓰려고" : "읽으려고";
  char by[60] = "";
  aegis_busy = 1;
  if (who) snprintf(by, sizeof by, "%s에 전달한 주소가 올바르지 않습니다. ", who);
  if (stack < STACK_LOW + 4096)
    STOP("지역 변수를 저장하는 스택(1MB)을 모두 사용했습니다. 재귀의 종료 조건과 크기가 큰 지역 배열을 확인하십시오.");
  if (address >= STACK_LOW && address < STACK_HIGH && address < stack)
    STOP("%s이미 끝난 함수의 지역 변수를 %s 했습니다. 지역 변수의 주소는 함수가 끝나면 사용할 수 없습니다.", by, act);
  if (address >= STACK_LOW && address < aegis_memory_end())
    STOP("%s%u바이트를 %s 했습니다. 크기가 너무 큽니다. 음수가 부호 없는 값으로 바뀌지 않았는지 확인하십시오.", by, (unsigned)size, act);
  if (address < 4096) STOP("%sNULL 포인터가 가리키는 곳을 %s 했습니다.", by, act);
  if (address >= 0xFFFF0000u) STOP("%s초기화하지 않은 포인터가 가리키는 곳을 %s 했습니다.", by, act);
  if (address >= 0xCDCD0000u && address < 0xCDCF0000u)
    STOP("%smalloc으로 할당한 뒤 값을 저장하지 않은 포인터가 가리키는 곳을 %s 했습니다. 사용하기 전에 주소나 NULL을 저장하십시오.", by, act);
  STOP("%s프로그램이 쓰지 않는 주소(0x%x)를 %s 했습니다. 포인터에 주소가 아닌 값이 들어 있는지 확인하십시오.", by, (unsigned)address, act);
}

/** bad에서 가장 가까운 변수나 할당한 메모리의 이름과 크기를 찾고 시작 주소를 돌려준다. 모르면 0 */
static uintptr_t aegis_describe(uintptr_t bad, char *what, size_t what_size, size_t *bytes) {
  uintptr_t start = 0, distance = UINT32_MAX;
  snprintf(what, what_size, "메모리");
  *bytes = 0;
  if (bad >= (uintptr_t)&__heap_base) {
    struct aegis_block *live = aegis_near(&aegis_live, bad, &distance);
    if (!live) return 0;
    *bytes = live->size;
    snprintf(what, what_size, "@A%u@메모리", live->allocated);
    return aegis_data(live);
  }
  if (bad < STACK_HIGH) aegis_find_local(bad, what, what_size, &start, bytes);
  else aegis_find_global(bad, what, what_size, &start, bytes);
  return start;
}

/** 변수나 할당한 메모리의 바깥, 해제한 메모리 */
static _Noreturn void aegis_outside(uintptr_t address, size_t size, uintptr_t bad, int write, const char *who, int text) {
  char what[160], detail[200] = "";
  const char *act = write ? "쓰려고" : "읽으려고";
  size_t bytes;
  int kind = *SHADOW(bad);
  aegis_busy = 1;
  if (kind > 0) kind = SHADOW(bad)[1];
  if (kind == SCOPE_ENDED) STOP("이미 끝난 블록({ })의 지역 변수를 %s 했습니다.", act);
  if (kind == HEAP_FREED) {
    uintptr_t distance = UINT32_MAX;
    struct aegis_block *freed = aegis_near(&aegis_freed, bad, &distance);
    if (freed) STOP("이미 해제한 메모리를 %s 했습니다. @A%u@%u바이트이고 @F%u@", act, freed->allocated, (unsigned)freed->size, freed->freed);
  }
  uintptr_t start = aegis_describe(bad, what, sizeof what, &bytes);
  if (!start && who) STOP("%s이(가) 허용되지 않은 메모리를 %s 했습니다.", who, act);
  if (!start) STOP("허용되지 않은 메모리를 %s 했습니다.", act);
  if (text) STOP("%s에 전달한 %s(%u바이트)에 문자열의 끝을 나타내는 '\\0'이 없습니다.", who, what, (unsigned)bytes);
  if (who) {
    if (address == start) STOP("%s에 필요한 공간은 %u바이트인데 %s의 크기는 %u바이트입니다.", who, (unsigned)size, what, (unsigned)bytes);
    STOP("%s에 필요한 공간은 %u바이트인데 %s에는 %d바이트만 남아 있습니다.", who, (unsigned)size, what, (int)(start + bytes - address));
  }
  long offset = (long)(address - start);
  if (size <= 16 && bytes % size == 0 && offset % (long)size == 0 && bytes >= size)
    snprintf(detail, sizeof detail, " %u바이트씩 세면 0~%u번까지 있는데 %ld번에 접근했습니다.", (unsigned)size, (unsigned)(bytes / size - 1), offset / (long)size);
  else if (offset < 0) snprintf(detail, sizeof detail, " 시작보다 %ld바이트 앞입니다.", -offset);
  else if (offset == 0) snprintf(detail, sizeof detail, " 맨 앞에서부터 %u바이트가 필요합니다.", (unsigned)size);
  else snprintf(detail, sizeof detail, " 앞의 %ld바이트를 지난 곳에서부터 %u바이트가 필요합니다.", offset, (unsigned)size);
  STOP("%s(%u바이트)의 범위를 벗어나 %s 했습니다.%s", what, (unsigned)bytes, act, detail);
}

/* 문자열 상수가 놓인 구간. 이 안에 쓰려고 하면 상수를 고치는지 확인한다. */
static uintptr_t aegis_text_low = UINTPTR_MAX, aegis_text_high;
static void aegis_check_literal(uintptr_t address) {
  char what[80];
  uintptr_t start;
  size_t bytes;
  if (!aegis_find_global(address, what, sizeof what, &start, &bytes) || address < start || address >= start + bytes || strcmp(what, "문자열 상수") != 0) return;
  aegis_busy = 1;
  STOP("문자열 상수는 변경할 수 없습니다. 변경할 문자열은 char s[] = \"...\"처럼 배열에 저장하십시오.");
}

/* 이 함수를 부른 함수의 스택 위치. 이보다 작은 스택 주소는 이미 끝난 함수가 쓰던 곳이다. */
#define CALLER_STACK() ((uintptr_t)__builtin_frame_address(0))

static inline __attribute__((always_inline)) void aegis_check(const volatile void *pointer, size_t size, int write, const char *who) {
  uintptr_t address = (uintptr_t)pointer, stack = CALLER_STACK();
  if (size == 0 || aegis_busy) return;
  /* 살아 있는 지역 변수는 모두 stack 위에 있다. 그 아래는 이미 끝난 함수가 쓰던 자리이거나 그림자다. */
  if (address < stack || address < STACK_LOW) aegis_wild(address, size, write, who, stack);
  if (address >= aegis_memory_end() || size > aegis_memory_end() - address) aegis_wild(address, size, write, who, stack);
  if (write && address >= aegis_text_low && address < aegis_text_high) aegis_check_literal(address);
  uintptr_t bad = aegis_first_bad(address, size);
  if (bad) aegis_outside(address, size, bad, write, who, 0);
}

#define ACCESS(size) \
  void __asan_load##size(uintptr_t address) { aegis_check((void *)address, size, 0, NULL); } \
  void __asan_store##size(uintptr_t address) { aegis_check((void *)address, size, 1, NULL); }
ACCESS(1) ACCESS(2) ACCESS(4) ACCESS(8) ACCESS(16)
void __asan_loadN(uintptr_t address, size_t size) { aegis_check((void *)address, size, 0, NULL); }
void __asan_storeN(uintptr_t address, size_t size) { aegis_check((void *)address, size, 1, NULL); }
void *__asan_memcpy(void *to, const void *from, size_t size) {
  aegis_check(from, size, 0, "memcpy");
  aegis_check(to, size, 1, "memcpy");
  return memcpy(to, from, size);
}
void *__asan_memmove(void *to, const void *from, size_t size) {
  aegis_check(from, size, 0, "memmove");
  aegis_check(to, size, 1, "memmove");
  return memmove(to, from, size);
}
void *__asan_memset(void *to, int value, size_t size) {
  aegis_check(to, size, 1, "memset");
  return memset(to, value, size);
}

/* 지역 변수의 틀을 만들고 없앨 때 컴파일러가 부르는 함수 */
#define SET_SHADOW(value) void __asan_set_shadow_##value(uintptr_t at, size_t size) { memset((void *)at, 0x##value, size); }
SET_SHADOW(00) SET_SHADOW(01) SET_SHADOW(02) SET_SHADOW(03) SET_SHADOW(04) SET_SHADOW(05) SET_SHADOW(06) SET_SHADOW(07)
SET_SHADOW(f1) SET_SHADOW(f2) SET_SHADOW(f3) SET_SHADOW(f5) SET_SHADOW(f8)
static void aegis_mark(uintptr_t start, size_t size, uint8_t outside, size_t after) {
  memset(SHADOW(start), 0, size >> 3);
  uint8_t *end = (uint8_t *)SHADOW(start) + (size >> 3);
  if (size & 7) *end++ = size & 7;
  memset(end, outside, after >> 3);
}
void __asan_poison_stack_memory(uintptr_t at, size_t size) { memset(SHADOW(at), 0xf8, (size + 7) >> 3); }
void __asan_unpoison_stack_memory(uintptr_t at, size_t size) { aegis_mark(at, size, 0, 0); }
void __asan_alloca_poison(uintptr_t at, size_t size) {
  memset(SHADOW(at - 32), 0xca, 4);
  aegis_mark(at, size, 0xcb, 32 + (32 - size % 32) % 32);
}
void __asan_allocas_unpoison(uintptr_t top, uintptr_t bottom) { if (top && top < bottom) memset(SHADOW(top), 0, (bottom - top) >> 3); }
void __asan_handle_no_return(void) {}
void __asan_version_mismatch_check_v8(void) {}
void __asan_unregister_globals(void *items, size_t count) { (void)items; (void)count; }
void __asan_before_dynamic_init(const char *module) { (void)module; }
void __asan_after_dynamic_init(void) {}

void __asan_init(void) {
  uintptr_t heap = ((uintptr_t)&__heap_base + 7) & ~(uintptr_t)7;
  memset(SHADOW(heap), HEAP_OUTSIDE, (aegis_memory_end() - heap) >> 3);
}
void __asan_register_globals(const struct aegis_global *items, size_t count) {
  static struct aegis_globals lists[64];
  static unsigned used;
  if (used < 64) {
    lists[used] = (struct aegis_globals){ items, count, aegis_global_lists };
    aegis_global_lists = &lists[used++];
  }
  for (size_t i = 0; i < count; i++) {
    size_t kept = (items[i].size + 7) & ~(size_t)7;
    aegis_mark(items[i].start, items[i].size, 0xf9, items[i].padded - kept);
    if (!aegis_is_literal(items[i].name)) continue;
    if (items[i].start < aegis_text_low) aegis_text_low = items[i].start;
    if (items[i].start + items[i].size > aegis_text_high) aegis_text_high = items[i].start + items[i].size;
  }
}

/* ─── malloc과 free ────────────────────────────────────────────────── */
void *__real_malloc(size_t size);
void __real_free(void *pointer);

static void aegis_link(struct aegis_list *list, struct aegis_block *block) {
  block->prev = list->last;
  block->next = NULL;
  if (list->last) list->last->next = block; else list->first = block;
  list->last = block;
  list->bytes += block->size;
  list->count++;
}
static void aegis_unlink(struct aegis_list *list, struct aegis_block *block) {
  if (block->prev) block->prev->next = block->next; else list->first = block->next;
  if (block->next) block->next->prev = block->prev; else list->last = block->prev;
  list->bytes -= block->size;
  list->count--;
}

static void *aegis_allocate(size_t size, int fill) {
  if (!aegis_internal) {
    aegis_calls++;
    if (aegis_fail_nth > 0 && --aegis_fail_nth == 0) { errno = ENOMEM; return NULL; }
  }
  if (size > 0x4000000) { errno = ENOMEM; return NULL; }
  uintptr_t before = aegis_memory_end();
  size_t kept = (size + 7) & ~(size_t)7;
  struct aegis_block *block = __real_malloc(sizeof *block + kept + 32);
  if (aegis_memory_end() > before) memset(SHADOW(before), HEAP_OUTSIDE, (aegis_memory_end() - before) >> 3);
  if (!block) return NULL;
  *block = (struct aegis_block){ .size = size, .allocated = ++aegis_sites, .internal = aegis_internal != 0, .check = BLOCK_CHECK(block) };
  aegis_js_site(block->allocated);
  aegis_link(&aegis_live, block);
  memset(block + 1, fill, size);
  aegis_mark(aegis_data(block), size, (uint8_t)HEAP_OUTSIDE, 32);
  return block + 1;
}

static struct aegis_block *aegis_block_of(void *pointer, const char *who) {
  uintptr_t address = (uintptr_t)pointer, distance = UINT32_MAX;
  struct aegis_block *block = (struct aegis_block *)pointer - 1;
  if (address % 16 == 0 && address > (uintptr_t)&__heap_base + sizeof *block && address < aegis_memory_end() && block->check == BLOCK_CHECK(block)) {
    if (!block->freed) return block;
    aegis_busy = 1;
    STOP("이미 해제한 메모리를 %s에 다시 전달했습니다. @A%u@%u바이트이고 @F%u@", who, block->allocated, (unsigned)block->size, block->freed);
  }
  aegis_busy = 1;
  if (address >= 0xFFFF0000u) STOP("초기화하지 않은 포인터를 %s에 전달했습니다.", who);
  if (address >= STACK_LOW && address < STACK_HIGH) STOP("지역 변수의 주소를 %s에 전달했습니다. malloc, calloc, realloc이 반환한 주소만 전달할 수 있습니다.", who);
  struct aegis_block *near = aegis_near(&aegis_live, address, &distance);
  if (near && distance == 0)
    STOP("malloc이 반환한 주소가 아니라 %u바이트 뒤의 주소를 %s에 전달했습니다. 처음 반환받은 주소를 따로 저장해 두십시오.", (unsigned)(address - aegis_data(near)), who);
  STOP("malloc으로 할당하지 않은 주소를 %s에 전달했습니다.", who);
}

static void aegis_release(struct aegis_block *block) {
  aegis_unlink(&aegis_live, block);
  block->freed = ++aegis_sites;
  aegis_js_site(block->freed);
  memset(SHADOW(aegis_data(block)), (uint8_t)HEAP_FREED, (block->size + 7) >> 3);
  aegis_link(&aegis_freed, block);
  /* 해제한 메모리는 한동안 다시 주지 않는다. 그래야 해제한 뒤에 쓰는 실수를 알아챈다. */
  while (aegis_freed.bytes > (4u << 20) || aegis_freed.count > 20000) {
    struct aegis_block *oldest = aegis_freed.first;
    aegis_unlink(&aegis_freed, oldest);
    memset(SHADOW(oldest), HEAP_OUTSIDE, (sizeof *oldest + oldest->size + 7) >> 3);
    oldest->check = 0;
    __real_free(oldest);
  }
}

void *__wrap_malloc(size_t size) { return aegis_allocate(size, 0xCD); }
void *__wrap_calloc(size_t count, size_t size) {
  size_t total;
  if (__builtin_mul_overflow(count, size, &total)) { errno = ENOMEM; return NULL; }
  return aegis_allocate(total, 0);
}
void *__wrap_aligned_alloc(size_t alignment, size_t size) { return alignment <= 16 ? aegis_allocate(size, 0xCD) : NULL; }
void __wrap_free(void *pointer) { if (pointer) aegis_release(aegis_block_of(pointer, "free")); }
/* 크기를 바꿀 때마다 새 자리로 옮긴다. 예전 주소를 계속 쓰는 실수가 늘 드러난다. */
void *__wrap_realloc(void *pointer, size_t size) {
  if (!pointer) return aegis_allocate(size, 0xCD);
  struct aegis_block *block = aegis_block_of(pointer, "realloc");
  if (size == 0) { aegis_release(block); return NULL; }
  void *moved = aegis_allocate(size, 0xCD);
  if (!moved) return NULL;
  memcpy(moved, pointer, block->size < size ? block->size : size);
  aegis_release(block);
  return moved;
}

/** 프로그램이 끝날 때 남아 있는 메모리를 알린다. 라이브러리가 쓰는 것은 뺀다. */
static void aegis_send_leaks(void) {
  for (struct aegis_block *b = aegis_live.first; b; b = b->next) if (!b->internal) aegis_js_leak(b->allocated, b->size);
}
/* 가장 먼저 등록해 가장 나중에 실행한다. 학습자가 atexit에 넣은 정리 함수가 먼저 끝난다. */
__attribute__((constructor(101))) static void aegis_at_exit(void) { atexit(aegis_send_leaks); }

/* ─── C 라이브러리 함수 감싸기 ─────────────────────────────────────── */
#define WRAP(type, name, ...) type __real_##name(__VA_ARGS__); type __wrap_##name(__VA_ARGS__)

/** 문자열의 길이(최대 max). '\0'을 찾을 때까지 읽어도 되는 곳인지 함께 확인한다. */
static size_t aegis_length(const char *text, size_t max, const char *who) {
  uintptr_t end = aegis_memory_end();
  if (max == 0) return 0;
  if (!aegis_busy) {
    if (!text) { aegis_busy = 1; STOP("%s에 NULL을 전달했습니다.", who); }
    aegis_check(text, 1, 0, who);
  }
  for (size_t i = 0; i < max; i++) {
    uintptr_t at = (uintptr_t)text + i;
    if (at >= end) return i;
    if (!aegis_busy && i > 0) {
      uintptr_t bad = aegis_first_bad(at, 1);
      if (bad) aegis_outside((uintptr_t)text, i + 1, bad, 0, who, 1);
    }
    if (!text[i]) return i;
  }
  return max;
}
static FILE *aegis_file(FILE *file, const char *who) {
  if (aegis_busy) return file;
  if (!file) { aegis_busy = 1; STOP("%s에 전달한 파일이 NULL입니다. fopen이 파일을 열지 못했는지 먼저 확인하십시오.", who); }
  if (*SHADOW(file) == HEAP_FREED) { aegis_busy = 1; STOP("이미 닫은 파일을 %s에 전달했습니다.", who); }
  return file;
}

WRAP(size_t, strlen, const char *s) { return aegis_length(s, SIZE_MAX, "strlen"); }
WRAP(size_t, strnlen, const char *s, size_t max) { return aegis_length(s, max, "printf의 %s"); }
WRAP(char *, strcpy, char *to, const char *from) {
  aegis_check(to, aegis_length(from, SIZE_MAX, "strcpy") + 1, 1, "strcpy");
  return __real_strcpy(to, from);
}
WRAP(char *, strncpy, char *to, const char *from, size_t size) {
  aegis_length(from, size, "strncpy");
  aegis_check(to, size, 1, "strncpy");
  return __real_strncpy(to, from, size);
}
WRAP(char *, strcat, char *to, const char *from) {
  size_t used = aegis_length(to, SIZE_MAX, "strcat");
  aegis_check(to, used + aegis_length(from, SIZE_MAX, "strcat") + 1, 1, "strcat");
  return __real_strcat(to, from);
}
WRAP(char *, strncat, char *to, const char *from, size_t size) {
  size_t used = aegis_length(to, SIZE_MAX, "strncat");
  aegis_check(to, used + aegis_length(from, size, "strncat") + 1, 1, "strncat");
  return __real_strncat(to, from, size);
}
/* 비교는 다른 글자가 나오면 멈추므로 한 글자씩 확인한다. */
static int aegis_compare(const char *a, const char *b, size_t max, const char *who) {
  for (size_t i = 0; i < max; i++) {
    if (!aegis_busy) {
      if (!a || !b) { aegis_busy = 1; STOP("%s에 NULL을 전달했습니다.", who); }
      for (int k = 0; k < 2; k++) {
        const char *text = k ? b : a;
        if (i == 0) aegis_check(text, 1, 0, who);
        uintptr_t bad = aegis_first_bad((uintptr_t)text + i, 1);
        if (bad) aegis_outside((uintptr_t)text, i + 1, bad, 0, who, 1);
      }
    }
    unsigned char x = (unsigned char)a[i], y = (unsigned char)b[i];
    if (x != y) return x < y ? -1 : 1;
    if (!x) return 0;
  }
  return 0;
}
WRAP(int, strcmp, const char *a, const char *b) { return aegis_compare(a, b, SIZE_MAX, "strcmp"); }
WRAP(int, strncmp, const char *a, const char *b, size_t max) { return aegis_compare(a, b, max, "strncmp"); }
WRAP(char *, strchr, const char *s, int c) { aegis_length(s, SIZE_MAX, "strchr"); return __real_strchr(s, c); }
WRAP(char *, strrchr, const char *s, int c) { aegis_length(s, SIZE_MAX, "strrchr"); return __real_strrchr(s, c); }
WRAP(char *, strstr, const char *s, const char *part) {
  aegis_length(s, SIZE_MAX, "strstr");
  aegis_length(part, SIZE_MAX, "strstr");
  return __real_strstr(s, part);
}
static char *aegis_copy(const char *s, size_t length) {
  char *copy = __wrap_malloc(length + 1);
  if (copy) { memcpy(copy, s, length); copy[length] = '\0'; }
  return copy;
}
WRAP(char *, strdup, const char *s) { return aegis_copy(s, aegis_length(s, SIZE_MAX, "strdup")); }
WRAP(char *, strndup, const char *s, size_t max) { return aegis_copy(s, aegis_length(s, max, "strndup")); }
WRAP(long, strtol, const char *s, char **end, int base) { aegis_length(s, SIZE_MAX, "strtol"); return __real_strtol(s, end, base); }
WRAP(unsigned long, strtoul, const char *s, char **end, int base) { aegis_length(s, SIZE_MAX, "strtoul"); return __real_strtoul(s, end, base); }
WRAP(double, strtod, const char *s, char **end) { aegis_length(s, SIZE_MAX, "strtod"); return __real_strtod(s, end); }
WRAP(int, atoi, const char *s) { aegis_length(s, SIZE_MAX, "atoi"); return __real_atoi(s); }
WRAP(double, atof, const char *s) { aegis_length(s, SIZE_MAX, "atof"); return __real_atof(s); }
WRAP(int, memcmp, const void *a, const void *b, size_t size) {
  aegis_check(a, size, 0, "memcmp");
  aegis_check(b, size, 0, "memcmp");
  return __real_memcmp(a, b, size);
}
WRAP(void *, memchr, const void *s, int c, size_t size) { return __real_memchr(s, c, size); }
WRAP(void, qsort, void *base, size_t count, size_t size, int (*compare)(const void *, const void *)) {
  aegis_check(base, count * size, 1, "qsort");
  __real_qsort(base, count, size, compare);
}
WRAP(void *, bsearch, const void *key, const void *base, size_t count, size_t size, int (*compare)(const void *, const void *)) {
  aegis_check(base, count * size, 0, "bsearch");
  return __real_bsearch(key, base, count, size, compare);
}

/** address부터 이어서 쓸 수 있는 바이트 수(최대 max) */
static size_t aegis_room(const char *address, size_t max) {
  size_t room = 0;
  while (room < max && (uintptr_t)address + room < aegis_memory_end() && !aegis_first_bad((uintptr_t)address + room, 1)) room++;
  return room;
}
/* snprintf와 sprintf는 라이브러리 안에서 vsnprintf를 부른다. sprintf는 크기를 모르므로 INT_MAX를 넘긴다. */
WRAP(int, vsnprintf, char *to, size_t size, const char *format, va_list args) {
  if (aegis_busy || size == 0) return __real_vsnprintf(to, size, format, args);
  if (size <= INT_MAX - 1u) {
    aegis_check(to, size, 1, "snprintf");
    return __real_vsnprintf(to, size, format, args);
  }
  aegis_check(to, 1, 1, "sprintf");
  size_t room = aegis_room(to, 1u << 20);
  int length = __real_vsnprintf(to, room, format, args);
  if (length >= 0 && (size_t)length >= room) aegis_check(to, (size_t)length + 1, 1, "sprintf");
  return length;
}
WRAP(int, vfprintf, FILE *f, const char *format, va_list args) { return __real_vfprintf(aegis_file(f, "fprintf"), format, args); }

int __real_vfscanf(FILE *f, const char *format, va_list args);
static int aegis_scan_one(FILE *f, const char *format, ...) {
  va_list args;
  va_start(args, format);
  int result = __real_vfscanf(f, format, args);
  va_end(args);
  return result;
}
/**
 * scanf 계열. 형식을 변환 하나씩 나누어 읽으면서, 넘겨받은 주소에 그 크기만큼 쓸 수 있는지 확인한다.
 * 크기를 적지 않은 %s는 배열에 들어갈 만큼만 읽고, 글자가 더 남아 있으면 배열을 넘친 것으로 알린다.
 */
int __wrap_vfscanf(FILE *f, const char *format, va_list args) {
  char piece[200];
  int assigned = 0, consumed = 0;
  aegis_file(f, "fscanf");
  if (!format) STOP("scanf에 형식 문자열이 없습니다.");
  while (*format) {
    size_t n = 0;
    /* 변환 앞의 공백과 글자 */
    while (*format && (*format != '%' || format[1] == '%') && n < 90) {
      if (*format == '%') piece[n++] = *format++;
      piece[n++] = *format++;
    }
    int wanted = 0, skip = 0, longs = 0, shorts = 0, width = 0;
    char kind = 0;
    char *target = NULL;
    size_t set_from = 0, set_size = 0;
    const char *spec = format;
    if (*format == '%') {
      format++;
      if (*format == '*') { skip = 1; format++; }
      while (*format >= '0' && *format <= '9') width = width * 10 + (*format++ - '0');
      while (*format == 'l' || *format == 'h' || *format == 'z' || *format == 'j' || *format == 't' || *format == 'L') {
        if (*format == 'l' || *format == 'j' || *format == 'L') longs += *format == 'l' ? 1 : 2;
        if (*format == 'h') shorts++;
        format++;
      }
      kind = *format ? *format++ : 0;
      if (kind == '[') {
        set_from = (size_t)(format - spec) - 1;
        if (*format == '^') format++;
        if (*format == ']') format++;
        while (*format && *format != ']') format++;
        if (*format) format++;
        set_size = (size_t)(format - spec) - set_from;
      }
      wanted = !skip && kind;
      if (wanted) target = va_arg(args, char *);
    }
    if (kind == 'n') {
      piece[n] = '\0';
      int at = -1;
      strcat(piece, "%n");
      aegis_scan_one(f, piece, &at);
      if (at < 0) return assigned;
      consumed += at;
      if (target) *(int *)target = consumed;
      continue;
    }
    int is_text = kind == 's' || kind == '[';
    size_t room = 0;
    if (wanted) {
      size_t size = is_text ? 1 : kind == 'c' ? (size_t)(width ? width : 1) : kind == 'p' ? 4
                  : strchr("fFeEgGaA", kind) ? (longs ? 8 : 4) : longs > 1 ? 8 : shorts > 1 ? 1 : shorts ? 2 : 4;
      if ((uintptr_t)target < STACK_LOW || (uintptr_t)target >= aegis_memory_end())
        STOP("scanf에 주소가 아닌 값을 전달했습니다. 변수 이름 앞에 &를 붙였는지 확인하십시오.");
      aegis_check(target, size, 1, "scanf");
      if (is_text) room = aegis_room(target, 1u << 20);
    }
    if (kind) {
      if (n + 40 + set_size >= sizeof piece) STOP("scanf의 형식 문자열이 너무 깁니다.");
      if (is_text && wanted) {
        size_t limit = width && (size_t)width < room ? (size_t)width : room - 1;
        n += (size_t)snprintf(piece + n, sizeof piece - n, "%%%u", (unsigned)(limit ? limit : 1));
        if (kind == 's') piece[n++] = 's';
        else { memcpy(piece + n, spec + set_from, set_size); n += set_size; }
      } else {
        size_t size = (size_t)(format - spec);
        memcpy(piece + n, spec, size);
        n += size;
      }
    }
    piece[n] = '\0';
    strcat(piece, "%n");
    int at = -1;
    aegis_busy++;
    int result = wanted ? aegis_scan_one(f, piece, target, &at) : aegis_scan_one(f, piece, &at);
    aegis_busy--;
    if (result == EOF) return assigned ? assigned : EOF;
    if (wanted && result == 1) assigned++;
    if (at < 0) return assigned;
    consumed += at;
    if (is_text && wanted && !(width && (size_t)width < room) && strlen(target) + 1 >= room) {
      /* 글자가 더 남아 있는데 자리가 없다. 실제 C에서는 그대로 넘쳐 쓴다. */
      int next = getc(f);
      if (next != EOF) ungetc(next, f);
      if (kind == 's' && next > ' ') {
        char what[160];
        size_t bytes;
        aegis_busy = 1;
        aegis_describe((uintptr_t)target + room, what, sizeof what, &bytes);
        STOP("scanf로 읽은 문자열이 %s(%u바이트)보다 깁니다. %%%us처럼 읽을 문자 수를 지정하십시오.", what, (unsigned)bytes, (unsigned)(room - 1));
      }
    }
  }
  return assigned;
}

WRAP(char *, fgets, char *to, int size, FILE *f) {
  aegis_file(f, "fgets");
  if (size > 0) aegis_check(to, (size_t)size, 1, "fgets");
  return __real_fgets(to, size, f);
}
WRAP(int, fputs, const char *s, FILE *f) { aegis_length(s, SIZE_MAX, "fputs"); return __real_fputs(s, aegis_file(f, "fputs")); }
WRAP(int, fgetc, FILE *f) { return __real_fgetc(aegis_file(f, "fgetc")); }
WRAP(int, getc, FILE *f) { return __real_getc(aegis_file(f, "getc")); }
WRAP(int, fputc, int c, FILE *f) { return __real_fputc(c, aegis_file(f, "fputc")); }
WRAP(int, putc, int c, FILE *f) { return __real_putc(c, aegis_file(f, "putc")); }
WRAP(size_t, fread, void *to, size_t size, size_t count, FILE *f) {
  aegis_check(to, size * count, 1, "fread");
  return __real_fread(to, size, count, aegis_file(f, "fread"));
}
WRAP(size_t, fwrite, const void *from, size_t size, size_t count, FILE *f) {
  aegis_check(from, size * count, 0, "fwrite");
  return __real_fwrite(from, size, count, aegis_file(f, "fwrite"));
}
WRAP(FILE *, fopen, const char *name, const char *mode) {
  aegis_length(name, SIZE_MAX, "fopen");
  aegis_internal++;
  FILE *f = __real_fopen(name, mode);
  aegis_internal--;
  return f;
}
WRAP(int, fclose, FILE *f) { return __real_fclose(aegis_file(f, "fclose")); }
WRAP(int, feof, FILE *f) { return __real_feof(aegis_file(f, "feof")); }
WRAP(int, fseek, FILE *f, long offset, int from) { return __real_fseek(aegis_file(f, "fseek"), offset, from); }
WRAP(long, ftell, FILE *f) { return __real_ftell(aegis_file(f, "ftell")); }
WRAP(void, rewind, FILE *f) { __real_rewind(aegis_file(f, "rewind")); }

/* 라이브러리가 입력을 새로 읽어 올 때 지난다. 터미널에서처럼 묻는 글이 먼저 보이게 하고, 끝난 입력을 끝없이 읽으면 멈춘다. */
WRAP(int, __uflow, FILE *f) {
  static int ended;
  if (f == stdin) fflush(stdout);
  int c = __real___uflow(f);
  if (f == stdin && c == EOF && ++ended > 2000)
    STOP("입력이 끝났는데 계속 읽고 있습니다. 입력 함수의 반환값(scanf는 읽은 개수, getchar는 EOF)을 확인해 반복을 끝내십시오.");
  return c;
}
_Noreturn void __wrap___assert_fail(const char *condition, const char *file, int line, const char *function) {
  struct aegis_loc loc = { file, (uint32_t)line, 0 };
  (void)function;
  aegis_busy = 1;
  aegis_stop_at(&loc, "assert(%s)가 거짓입니다.", condition);
}

/* ─── 자동 채점 ────────────────────────────────────────────────────── */
#define AEGIS_MAX_TESTS 64
static struct { const char *name; void (*run)(void); } aegis_tests[AEGIS_MAX_TESTS];
static int aegis_count, aegis_exit;

void aegis_add(const char *name, void (*run)(void)) {
  if (aegis_count < AEGIS_MAX_TESTS) {
    aegis_tests[aegis_count].name = name;
    aegis_tests[aegis_count++].run = run;
  }
}

static _Noreturn void aegis_fail_text(const char *text) {
  aegis_js_report('F', text);
  _Exit(0);
}
_Noreturn void aegis_fail(const char *format, ...) {
  char what[900];
  aegis_busy = 1;
  FORMAT(what);
  aegis_fail_text(what);
}
_Noreturn void aegis_fail_int(long long actual, long long expected, const char *format, ...) {
  char what[600], text[800];
  aegis_busy = 1;
  FORMAT(what);
  snprintf(text, sizeof text, "%s: %lld (기대한 값 %lld)", what, actual, expected);
  aegis_fail_text(text);
}
_Noreturn void aegis_fail_hex(unsigned long long actual, unsigned long long expected, const char *format, ...) {
  char what[600], text[800];
  unsigned long long all = actual | expected;
  int digits = all <= 0xFF ? 2 : all <= 0xFFFF ? 4 : all <= 0xFFFFFFFF ? 8 : 16;
  aegis_busy = 1;
  FORMAT(what);
  snprintf(text, sizeof text, "%s: 0x%0*llX (기대한 값 0x%0*llX)", what, digits, actual, digits, expected);
  aegis_fail_text(text);
}
_Noreturn void aegis_fail_real(double actual, double expected, const char *format, ...) {
  char what[600], text[800];
  aegis_busy = 1;
  FORMAT(what);
  snprintf(text, sizeof text, "%s: %g (기대한 값 %g)", what, actual, expected);
  aegis_fail_text(text);
}

static void aegis_hex(char *out, size_t size, const unsigned char *bytes, unsigned long count) {
  size_t at = 0;
  out[0] = '\0';
  for (unsigned long i = 0; i < count && i < 24 && at + 4 < size; i++)
    at += (size_t)snprintf(out + at, size - at, "%s%02X", i ? " " : "", bytes[i]);
}
void aegis_check_bytes(const void *actual, const void *expected, unsigned long count, const char *format, ...) {
  char what[400], a[100], e[100], text[800];
  if (actual && memcmp(actual, expected, count) == 0) return;
  aegis_busy = 1;
  FORMAT(what);
  aegis_hex(e, sizeof e, expected, count);
  if (actual) aegis_hex(a, sizeof a, actual, count);
  else snprintf(a, sizeof a, "NULL");
  snprintf(text, sizeof text, "%s: %s (기대한 값 %s)", what, a, e);
  aegis_fail_text(text);
}

/** 글을 큰따옴표로 묶는다. 보이지 않는 글자는 \n처럼 풀어 적고, 긴 글은 글자 경계에서 자른다. */
static const char *aegis_quote(char *out, size_t size, const char *text, size_t length) {
  size_t n = 0;
  out[n++] = '"';
  for (size_t i = 0; i < length; i++) {
    unsigned char c = (unsigned char)text[i];
    if (n + 12 > size && (c & 0xC0) != 0x80) { memcpy(out + n, "…", 3); n += 3; break; }
    if (c == '\n' || c == '\t' || c == '\r') { out[n++] = '\\'; out[n++] = c == '\n' ? 'n' : c == '\t' ? 't' : 'r'; }
    else if (c < 0x20) n += (size_t)snprintf(out + n, size - n, "\\x%02X", c);
    else out[n++] = (char)c;
  }
  out[n++] = '"';
  out[n] = '\0';
  return out;
}
void aegis_check_str(const char *actual, const char *expected, const char *format, ...) {
  char what[400], a[260], e[260], text[1000];
  if (actual && strcmp(actual, expected) == 0) return;
  aegis_busy = 1;
  FORMAT(what);
  snprintf(text, sizeof text, "%s: %s (기대한 값 %s)", what, actual ? aegis_quote(a, sizeof a, actual, strlen(actual)) : "NULL", aegis_quote(e, sizeof e, expected, strlen(expected)));
  aegis_fail_text(text);
}

/** 한 줄을 읽어 다음 줄의 시작을 돌려준다. 줄 끝의 공백은 세지 않는다. */
static const char *aegis_line(const char *text, size_t *length) {
  size_t n = strcspn(text, "\n");
  const char *next = text[n] ? text + n + 1 : text + n;
  while (n > 0 && (text[n - 1] == ' ' || text[n - 1] == '\t' || text[n - 1] == '\r')) n--;
  *length = n;
  return next;
}
static int aegis_only_blank(const char *text) { return text[strspn(text, " \t\r\n")] == '\0'; }

/** 화면 출력을 줄마다 비교한다. 줄 끝의 공백과 마지막 빈 줄은 무시하고, 처음으로 다른 줄을 알린다. */
void aegis_check_output(const char *actual, const char *expected, const char *format, ...) {
  char what[400], a[260], e[260], text[1000];
  const char *from = actual ? actual : "";
  int busy = aegis_busy, many = strchr(expected, '\n') && !aegis_only_blank(strchr(expected, '\n'));
  aegis_busy = 1;
  for (int line = 1;; line++) {
    int actual_ended = aegis_only_blank(from), expected_ended = aegis_only_blank(expected);
    if (actual_ended && expected_ended) { aegis_busy = busy; return; }
    size_t got, want;
    const char *from_next = aegis_line(from, &got), *expected_next = aegis_line(expected, &want);
    if (!actual_ended && !expected_ended && got == want && memcmp(from, expected, got) == 0) {
      from = from_next;
      expected = expected_next;
      continue;
    }
    FORMAT(what);
    aegis_quote(a, sizeof a, from, got);
    aegis_quote(e, sizeof e, expected, want);
    if (actual_ended && line == 1) snprintf(text, sizeof text, many ? "%s: 아무것도 출력하지 않았습니다. (기대한 첫 줄 %s)" : "%s: 아무것도 출력하지 않았습니다. (기대한 값 %s)", what, e);
    else if (actual_ended) snprintf(text, sizeof text, "%s: 출력이 %d줄에서 끝났습니다. (%d번째 줄에 기대한 값 %s)", what, line - 1, line, e);
    else if (expected_ended) snprintf(text, sizeof text, "%s: %d번째 줄은 없어야 하는데 %s이(가) 출력되었습니다.", what, line, a);
    else if (many) snprintf(text, sizeof text, "%s: %d번째 줄 %s (기대한 값 %s)", what, line, a, e);
    else snprintf(text, sizeof text, "%s: %s (기대한 값 %s)", what, a, e);
    aegis_fail_text(text);
  }
}

static const char *aegis_take(int which) {
  uint32_t size = aegis_js_text(which, NULL, 0);
  aegis_internal++;
  char *text = __wrap_malloc(size + 1);
  aegis_internal--;
  aegis_js_text(which, text, size);
  text[size] = '\0';
  return text;
}
/** 학습자의 프로그램을 처음부터 따로 실행하고 화면에 출력한 글을 돌려준다. 앞에서 부른 FAIL_MALLOC은 그 프로그램에서 센다. */
const char *aegis_run_main(const char *input, const char *const *args) {
  aegis_exit = aegis_js_spawn(input ? input : "", args, aegis_fail_nth);
  aegis_fail_nth = 0;
  return aegis_take(TEXT_STDOUT);
}
int aegis_exit_code(void) { return aegis_exit; }
const char *aegis_error_output(void) { return aegis_take(TEXT_STDERR); }
void aegis_capture(void) { fflush(stdout); aegis_js_capture(); }
const char *aegis_captured(void) { fflush(stdout); return aegis_take(TEXT_CAPTURED); }
/** 출력한 글의 nth번째 줄(1부터). 줄 끝의 공백은 빼고, 없는 줄은 빈 글이다. */
const char *aegis_line_of(const char *text, int nth) {
  static char lines[4][256];
  static unsigned turn;
  char *line = lines[turn++ % 4];
  const char *next = text;
  size_t length = 0;
  while (nth-- > 0) {
    text = next;
    length = 0;
    if (*text == '\0') break;
    next = aegis_line(text, &length);
  }
  if (length > sizeof lines[0] - 1) length = sizeof lines[0] - 1;
  memcpy(line, text, length);
  line[length] = '\0';
  return line;
}
void aegis_set_input(const char *input) {
  __fpurge(stdin);
  clearerr(stdin);
  aegis_js_input(input);
}
void aegis_write_file(const char *name, const char *text) {
  FILE *f = __wrap_fopen(name, "w");
  if (!f) aegis_fail("채점에 쓸 파일 %s를 만들지 못했습니다.", name);
  fputs(text, f);
  fclose(f);
}
const char *aegis_read_file(const char *name) {
  FILE *f = __wrap_fopen(name, "r");
  if (!f) return NULL;
  fseek(f, 0, SEEK_END);
  long size = ftell(f);
  rewind(f);
  aegis_internal++;
  char *text = __wrap_malloc((size_t)size + 1);
  aegis_internal--;
  text[fread(text, 1, (size_t)size, f)] = '\0';
  fclose(f);
  return text;
}
void aegis_fail_malloc(int nth) { aegis_fail_nth = nth; }
unsigned aegis_malloc_calls(void) { return aegis_calls; }
unsigned aegis_live_blocks(void) {
  unsigned count = 0;
  for (struct aegis_block *b = aegis_live.first; b; b = b->next) count += !b->internal;
  return count;
}
unsigned aegis_live_bytes(void) {
  unsigned bytes = 0;
  for (struct aegis_block *b = aegis_live.first; b; b = b->next) if (!b->internal) bytes += b->size;
  return bytes;
}
void aegis_check_no_leak(const char *format, ...) {
  char what[400];
  aegis_send_leaks();
  const char *leaks = aegis_take(TEXT_LEAKS);
  if (!*leaks) return;
  aegis_busy = 1;
  FORMAT(what);
  aegis_fail("%s: %s", what, leaks);
}

/* ─── 시작 ─────────────────────────────────────────────────────────── */
void __wasm_call_ctors(void);
/* 학습자의 main은 컴파일러가 이름을 바꾼다. int main(void)는 __main_void, 인자를 받는 main은 __main_argc_argv가 된다. */
__attribute__((weak)) int aegis_main_args(int count, char **args) __asm__("__main_argc_argv");
/* main이 없을 때 남는 약한 정의 */
int aegis_main_args(int count, char **args) {
  (void)count;
  (void)args;
  STOP("main 함수가 없습니다. 프로그램은 int main(void)에서 시작합니다.");
}
/* C 라이브러리의 같은 함수는 인자를 담을 메모리를 malloc으로 받아, 학습자가 해제하지 않은 것처럼 보인다. */
__attribute__((weak)) int __main_void(void) {
  __wasi_size_t count = 0, size = 0;
  if (__wasi_args_sizes_get(&count, &size) != 0) _Exit(71);
  aegis_internal++;
  char *text = __wrap_malloc(size + 1);
  char **args = __wrap_calloc(count + 1, sizeof *args);
  aegis_internal--;
  if (__wasi_args_get((uint8_t **)args, (uint8_t *)text) != 0) _Exit(71);
  return aegis_main_args((int)count, args);
}

/* 이 환경에는 CPU 시간을 재는 기능이 없어 clock이 빠져 있다. 처음 부른 뒤 흐른 시간으로 대신한다. */
__attribute__((weak)) clock_t clock(void) {
  static __wasi_timestamp_t begin;
  __wasi_timestamp_t now = 0;
  if (__wasi_clock_time_get(__WASI_CLOCKID_MONOTONIC, 1, &now) != 0) return (clock_t)-1;
  if (begin == 0) begin = now;
  return (clock_t)(now - begin);
}

__attribute__((export_name("_start"))) void _start(void) {
  __wasm_call_ctors();
  int test = aegis_js_mode();
  if (test < 0) {
    aegis_fail_nth = aegis_js_failing();
    exit(__main_void());
  }
  if (test >= aegis_count) _Exit(2);
  aegis_tests[test].run();
  fflush(stdout);
  aegis_js_report('P', "");
  _Exit(0);
}
`;
