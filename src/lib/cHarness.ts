// C 실습의 컴파일 명령과 자동 채점 코드를 만든다. 컴파일과 실행은 브라우저 워커(public/c-worker.js)가 맡는다.
// 이 파일은 React·Node 의존성이 없어 화면(cRunner.ts)과 로컬 검증 스크립트(scripts/content/check-labs.ts)가 함께 쓴다.
//
// 채점 코드는 이렇게 쓴다. TEST마다 프로그램을 새로 시작하므로 앞 항목이 바꾼 전역 변수가 남지 않는다.
//   TEST("가득 찬 버퍼에는 넣지 않는다") {
//       CHECK_EQ(rb_put(&rb, 9), 0, "가득 찬 뒤 rb_put의 반환값");
//   }

/** 채점 매크로. 학습자 코드 바로 뒤에 붙으므로 표준 헤더를 부르지 않는다(학습자가 빠뜨린 헤더를 가리지 않게). */
const TEST_MACROS = String.raw`
void aegis_add(const char *name, void (*run)(void));
_Noreturn void aegis_fail(const char *format, ...);
_Noreturn void aegis_fail_int(long long actual, long long expected, const char *format, ...);
_Noreturn void aegis_fail_hex(unsigned long long actual, unsigned long long expected, const char *format, ...);
_Noreturn void aegis_fail_real(double actual, double expected, const char *format, ...);
void aegis_check_bytes(const void *actual, const void *expected, unsigned long count, const char *format, ...);
void aegis_check_str(const char *actual, const char *expected, const char *format, ...);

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
`;

/**
 * 채점 결과 보고와 실행 중 오류 안내를 맡는 코드. 학습자 코드와 따로 컴파일해 이름이 겹치지 않게 한다.
 * 결과는 표준 출력과 섞이지 않도록 3번 파일 디스크립터로 한 줄씩 내보낸다.
 *   P 통과 / F메시지 통과하지 못함 / E파일:줄:메시지 실행 중 오류
 */
const RUNTIME = String.raw`
#include <stdarg.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef __wasm__
/* 학습자가 write 같은 이름의 함수를 만들어도 영향을 받지 않도록 시스템 함수를 직접 가져온다. */
struct aegis_iov { const char *data; uint32_t size; };
__attribute__((import_module("wasi_snapshot_preview1"), import_name("fd_write")))
int32_t aegis_fd_write(int32_t fd, const struct aegis_iov *iov, int32_t count, uint32_t *written);
static void aegis_emit(const char *line, size_t size) {
  struct aegis_iov iov = { line, (uint32_t)size };
  uint32_t written = 0;
  aegis_fd_write(3, &iov, 1, &written);
}
#else
#include <unistd.h>
static void aegis_emit(const char *line, size_t size) {
  ssize_t written = write(3, line, size);
  (void)written;
}
#endif

/* 결과는 한 줄이어야 하므로 줄바꿈과 탭은 \n, \t처럼 풀어서 적는다. */
static void aegis_send(char kind, const char *text) {
  char line[1600];
  size_t n = 0;
  line[n++] = kind;
  for (; *text && n + 5 < sizeof line; text++) {
    unsigned char c = (unsigned char)*text;
    if (c == '\n' || c == '\r' || c == '\t') {
      line[n++] = '\\';
      line[n++] = c == '\n' ? 'n' : c == '\r' ? 'r' : 't';
    } else if (c < 0x20) {
      n += (size_t)snprintf(line + n, sizeof line - n, "\\x%02X", c);
    } else {
      line[n++] = (char)c;
    }
  }
  line[n++] = '\n';
  aegis_emit(line, n);
}

#ifdef __wasm__
/* 정의되지 않은 동작 검사(UBSan)의 처리 함수. 검사에 걸린 줄 번호와 까닭을 알리고 멈춘다. */
struct aegis_loc { const char *file; uint32_t line; uint32_t column; };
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

static _Noreturn void aegis_stop(const struct aegis_loc *loc, const char *format, ...) {
  char message[700], text[1000];
  va_list args;
  va_start(args, format);
  vsnprintf(message, sizeof message, format, args);
  va_end(args);
  fflush(stdout);
  snprintf(text, sizeof text, "%s:%u:%s", loc->file ? loc->file : "", (unsigned)loc->line, message);
  aegis_send('E', text);
  _Exit(1);
}

struct aegis_mismatch { struct aegis_loc loc; const struct aegis_type *type; uint8_t log_alignment; uint8_t kind; };
void __ubsan_handle_type_mismatch_v1_abort(struct aegis_mismatch *data, uintptr_t address) {
  if (address == 0) {
    if (data->kind == 1) aegis_stop(&data->loc, "NULL 포인터가 가리키는 곳에 쓰려고 했습니다.");
    if (data->kind == 3) aegis_stop(&data->loc, "NULL 포인터로 구조체 멤버에 접근했습니다.");
    aegis_stop(&data->loc, "NULL 포인터가 가리키는 값을 읽으려고 했습니다.");
  }
  if (data->log_alignment && (address & ((1u << data->log_alignment) - 1)))
    aegis_stop(&data->loc, "정렬이 맞지 않는 주소입니다. %s에 접근하려면 주소가 %u의 배수여야 하는데 0x%x입니다.",
               aegis_name(data->type), 1u << data->log_alignment, (unsigned)address);
  aegis_stop(&data->loc, "%s의 크기보다 작은 공간에 접근했습니다.", aegis_name(data->type));
}

struct aegis_bounds { struct aegis_loc loc; const struct aegis_type *array; const struct aegis_type *index; };
void __ubsan_handle_out_of_bounds_abort(struct aegis_bounds *data, uintptr_t raw) {
  const char *name = aegis_name(data->array);
  const char *bracket = strchr(name, '[');
  long long index = aegis_value(data->index, raw);
  long size = bracket ? strtol(bracket + 1, NULL, 10) : 0;
  if (size > 0) aegis_stop(&data->loc, "배열 범위를 벗어났습니다. %s에서 쓸 수 있는 번호는 0~%ld인데 %lld번에 접근했습니다.", name, size - 1, index);
  aegis_stop(&data->loc, "배열 범위를 벗어났습니다. %lld번에 접근했습니다.", index);
}

struct aegis_overflow { struct aegis_loc loc; const struct aegis_type *type; };
static _Noreturn void aegis_overflow(struct aegis_overflow *data, const char *what, char sign, uintptr_t a, uintptr_t b) {
  aegis_stop(&data->loc, "%s 결과가 %s의 범위를 벗어났습니다(오버플로): %lld %c %lld",
             what, aegis_name(data->type), aegis_value(data->type, a), sign, aegis_value(data->type, b));
}
void __ubsan_handle_add_overflow_abort(struct aegis_overflow *data, uintptr_t a, uintptr_t b) { aegis_overflow(data, "덧셈", '+', a, b); }
void __ubsan_handle_sub_overflow_abort(struct aegis_overflow *data, uintptr_t a, uintptr_t b) { aegis_overflow(data, "뺄셈", '-', a, b); }
void __ubsan_handle_mul_overflow_abort(struct aegis_overflow *data, uintptr_t a, uintptr_t b) { aegis_overflow(data, "곱셈", '*', a, b); }
void __ubsan_handle_negate_overflow_abort(struct aegis_overflow *data, uintptr_t a) {
  aegis_stop(&data->loc, "부호를 바꾼 값이 %s의 범위를 벗어났습니다(오버플로): %lld", aegis_name(data->type), aegis_value(data->type, a));
}
void __ubsan_handle_divrem_overflow_abort(struct aegis_overflow *data, uintptr_t a, uintptr_t b) {
  if (aegis_value(data->type, b) == 0) aegis_stop(&data->loc, "0으로 나누었습니다.");
  aegis_overflow(data, "나눗셈", '/', a, b);
}

struct aegis_shift { struct aegis_loc loc; const struct aegis_type *left; const struct aegis_type *right; };
void __ubsan_handle_shift_out_of_bounds_abort(struct aegis_shift *data, uintptr_t a, uintptr_t b) {
  long long value = aegis_value(data->left, a), count = aegis_value(data->right, b);
  unsigned bits = aegis_bits(data->left);
  if (count < 0) aegis_stop(&data->loc, "시프트하는 칸 수가 음수(%lld)입니다.", count);
  if (count >= (long long)bits) aegis_stop(&data->loc, "%u비트 값을 %lld칸 시프트했습니다. %u칸보다 적게 시프트해야 합니다.", bits, count, bits);
  if (value < 0) aegis_stop(&data->loc, "음수(%lld)를 왼쪽으로 시프트했습니다. 부호 없는 자료형으로 바꾸어 시프트하십시오.", value);
  aegis_stop(&data->loc, "%lld << %lld의 결과가 %s에 들어가지 않습니다. 1u나 (uint32_t)처럼 부호 없는 값으로 바꾸어 시프트하십시오.",
             value, count, aegis_name(data->left));
}

struct aegis_cast { struct aegis_loc loc; const struct aegis_type *from; const struct aegis_type *to; };
void __ubsan_handle_float_cast_overflow_abort(struct aegis_cast *data, uintptr_t raw) {
  (void)raw;
  aegis_stop(&data->loc, "실수 값이 %s의 범위를 벗어나 바꿀 수 없습니다.", aegis_name(data->to));
}
void __ubsan_handle_load_invalid_value_abort(struct aegis_overflow *data, uintptr_t raw) {
  (void)raw;
  aegis_stop(&data->loc, "%s 변수에 들어갈 수 없는 값이 있습니다. 초기화하지 않은 변수인지 확인하십시오.", aegis_name(data->type));
}
void __ubsan_handle_vla_bound_not_positive_abort(struct aegis_overflow *data, uintptr_t raw) {
  aegis_stop(&data->loc, "배열의 크기가 %lld입니다. 1 이상이어야 합니다.", aegis_value(data->type, raw));
}
void __ubsan_handle_pointer_overflow_abort(struct aegis_loc *loc, uintptr_t base, uintptr_t result) {
  (void)result;
  if (base == 0) aegis_stop(loc, "NULL 포인터로 주소를 계산했습니다.");
  aegis_stop(loc, "포인터 계산이 메모리 범위를 벗어났습니다.");
}
void __ubsan_handle_builtin_unreachable(struct aegis_loc *loc) { aegis_stop(loc, "실행되면 안 되는 곳에 도달했습니다."); }
void __ubsan_handle_invalid_builtin_abort(struct aegis_loc *loc) { aegis_stop(loc, "0을 넘기면 안 되는 내장 함수에 0을 넘겼습니다."); }
#endif

#ifdef AEGIS_GRADE
#define AEGIS_MAX_TESTS 64
static struct { const char *name; void (*run)(void); } aegis_tests[AEGIS_MAX_TESTS];
static int aegis_count;

void aegis_add(const char *name, void (*run)(void)) {
  if (aegis_count < AEGIS_MAX_TESTS) {
    aegis_tests[aegis_count].name = name;
    aegis_tests[aegis_count++].run = run;
  }
}

static _Noreturn void aegis_fail_text(const char *text) {
  aegis_send('F', text);
  _Exit(0);
}

#define AEGIS_FORMAT(out) \
  do { va_list args; va_start(args, format); vsnprintf(out, sizeof out, format, args); va_end(args); } while (0)

_Noreturn void aegis_fail(const char *format, ...) {
  char what[600];
  AEGIS_FORMAT(what);
  aegis_fail_text(what);
}
_Noreturn void aegis_fail_int(long long actual, long long expected, const char *format, ...) {
  char what[600], text[800];
  AEGIS_FORMAT(what);
  snprintf(text, sizeof text, "%s: %lld (기대한 값 %lld)", what, actual, expected);
  aegis_fail_text(text);
}
_Noreturn void aegis_fail_hex(unsigned long long actual, unsigned long long expected, const char *format, ...) {
  char what[600], text[800];
  unsigned long long all = actual | expected;
  int digits = all <= 0xFF ? 2 : all <= 0xFFFF ? 4 : all <= 0xFFFFFFFF ? 8 : 16;
  AEGIS_FORMAT(what);
  snprintf(text, sizeof text, "%s: 0x%0*llX (기대한 값 0x%0*llX)", what, digits, actual, digits, expected);
  aegis_fail_text(text);
}
_Noreturn void aegis_fail_real(double actual, double expected, const char *format, ...) {
  char what[600], text[800];
  AEGIS_FORMAT(what);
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
  AEGIS_FORMAT(what);
  aegis_hex(e, sizeof e, expected, count);
  if (actual) aegis_hex(a, sizeof a, actual, count);
  else snprintf(a, sizeof a, "NULL");
  snprintf(text, sizeof text, "%s: %s (기대한 값 %s)", what, a, e);
  aegis_fail_text(text);
}
void aegis_check_str(const char *actual, const char *expected, const char *format, ...) {
  char what[400], text[800];
  if (actual && strcmp(actual, expected) == 0) return;
  AEGIS_FORMAT(what);
  if (actual) snprintf(text, sizeof text, "%s: \"%.120s\" (기대한 값 \"%.120s\")", what, actual, expected);
  else snprintf(text, sizeof text, "%s: NULL (기대한 값 \"%.120s\")", what, expected);
  aegis_fail_text(text);
}

int main(int argc, char **argv) {
  int index = argc > 1 ? atoi(argv[1]) : -1;
  if (index < 0 || index >= aegis_count) return 2;
  aegis_tests[index].run();
  fflush(stdout);
  aegis_send('P', "");
  return 0;
}
#endif
`;

/**
 * 최적화는 켜지 않는다. 쓰지 않은 malloc이나 반복문이 사라지지 않아 적은 대로 실행되고, 멈춘 함수의 이름도 남는다.
 * SANITIZE는 실행 중에 잡아낼 정의되지 않은 동작이다. 부호 없는 정수의 넘침처럼 C가 결과를 정해 둔 동작은 넣지 않는다.
 */
const SANITIZE = "alignment,bool,bounds,builtin,float-cast-overflow,integer-divide-by-zero,null,pointer-overflow,shift,signed-integer-overflow,unreachable,vla-bound";

/** 학습자 코드에 켜 두는 경고. 아직 쓰지 않은 변수·함수는 실습 도중에 늘 생기므로 알리지 않는다. */
const WARNINGS = ["-Wall", "-Wno-unused-variable", "-Wno-unused-but-set-variable", "-Wno-unused-function", "-Wno-unused-parameter"];

const CODE_ARGS = ["-std=gnu17", ...WARNINGS, "-fno-color-diagnostics", `-fsanitize=${SANITIZE}`, "-fno-sanitize-recover=all"];

/** 브라우저 컴파일러에만 주는 인자: 스택과 힙의 크기를 정해 두어 끝나지 않는 재귀·할당이 탭 전체를 멈추지 않게 한다. */
const LINK_ARGS = ["-Wl,--stack-first", "-Wl,-z,stack-size=1048576", "-Wl,--max-memory=67108864"];

export const C_ANSWER_FILE = "answer.c";
export const C_TESTS_FILE = "tests.c";
const RUNTIME_FILE = "aegis.c";
const PROGRAM_FILE = "program.wasm";

/** clang 명령 하나: 넘길 파일, 인자(첫 항목은 프로그램 이름), 만들어지는 파일 */
interface CStep {
  files: Record<string, string>;
  args: string[];
  output?: string;
}

export interface CBuild extends CStep {
  /** 함께 연결할 실행 지원 코드. 내용이 늘 같아 워커가 한 번만 컴파일해 둔다. */
  support?: CStep;
}

const support = (name: string, ...defines: string[]): CStep => ({
  files: { [RUNTIME_FILE]: RUNTIME },
  args: ["clang", "-c", RUNTIME_FILE, "-o", name, "-std=gnu17", "-O1", ...defines],
  output: name,
});
const RUN_SUPPORT = support("aegis-run.o");
const GRADE_SUPPORT = support("aegis-grade.o", "-DAEGIS_GRADE");
export const C_SUPPORTS = [RUN_SUPPORT, GRADE_SUPPORT];

/** 학습자 코드만 실행한다(main부터 시작). */
export function buildCRun(code: string): CBuild {
  return {
    files: { [C_ANSWER_FILE]: `${code}\n` },
    args: ["clang", C_ANSWER_FILE, RUN_SUPPORT.output!, "-o", PROGRAM_FILE, ...CODE_ARGS, ...LINK_ARGS],
    output: PROGRAM_FILE,
    support: RUN_SUPPORT,
  };
}

/** 학습자 코드 뒤에 채점 코드를 붙인 한 파일. main은 이름을 바꾸어 실행하지 않는다. */
export function cGradeSource(code: string, tests: string): string {
  return [
    "#define main aegis_learner_main",
    `#line 1 "${C_ANSWER_FILE}"`,
    code,
    "#undef main",
    '#line 1 "aegis_test.h"',
    TEST_MACROS.trim(),
    `#line 1 "${C_TESTS_FILE}"`,
    tests,
    "",
  ].join("\n");
}

export function buildCGrade(code: string, tests: string): CBuild {
  return {
    files: { "graded.c": cGradeSource(code, tests) },
    args: ["clang", "graded.c", GRADE_SUPPORT.output!, "-o", PROGRAM_FILE, ...CODE_ARGS, ...LINK_ARGS],
    output: PROGRAM_FILE,
    support: GRADE_SUPPORT,
  };
}

/** 학습자 코드만 따로 검사한다. 채점용 컴파일이 실패했을 때 원인이 학습자 코드인지 가린다. */
export function buildCSyntaxCheck(code: string): CBuild {
  return { files: { [C_ANSWER_FILE]: `${code}\n` }, args: ["clang", C_ANSWER_FILE, "-fsyntax-only", ...CODE_ARGS] };
}

/** 로컬 검증 스크립트가 이 컴퓨터의 컴파일러(clang 또는 gcc)로 컴파일할 때 쓰는 파일과 인자 */
export const C_NATIVE = {
  runtimeFile: RUNTIME_FILE,
  runtime: RUNTIME,
  args: ["-std=gnu17", ...WARNINGS, "-fsanitize=undefined", "-fno-sanitize-recover=all"],
};

/** 채점 코드에 적힌 항목 이름. 컴파일하지 않고도 항목 수와 이름을 알 수 있게 TEST("이름")을 줄 머리에 쓴다. */
export function cTestNames(tests: string): string[] {
  return [...tests.matchAll(/^TEST\("((?:[^"\\]|\\.)*)"\)/gm)].map((m) => m[1].replace(/\\(["\\])/g, "$1"));
}

export type CReport = { kind: "pass" } | { kind: "fail"; message: string } | { kind: "error"; file: string; line: number; message: string };

/** 프로그램이 3번 파일 디스크립터로 내보낸 결과의 마지막 줄을 읽는다. */
export function parseCReport(raw: string): CReport | null {
  const line = raw.split("\n").filter(Boolean).pop();
  if (!line) return null;
  if (line[0] === "P") return { kind: "pass" };
  if (line[0] === "F") return { kind: "fail", message: line.slice(1) };
  const error = line.match(/^E([^:]*):(\d+):(.*)$/);
  return error ? { kind: "error", file: error[1], line: Number(error[2]), message: error[3] } : null;
}
