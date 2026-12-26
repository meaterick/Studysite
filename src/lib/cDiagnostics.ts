// clang이 내보낸 오류·경고를 읽어, 처음 배우는 사람이 자주 만나는 것에는 우리말 설명을 붙인다.
// 원문도 함께 보여 주어 다른 환경에서 같은 문장을 만났을 때 알아볼 수 있게 한다. React·Node 의존성이 없다.

export interface CDiagnostic {
  severity: "error" | "warning";
  /** 문제가 난 파일. 링커 오류처럼 위치가 없으면 빈 문자열 */
  file: string;
  line: number;
  /** clang 원문 */
  message: string;
  /** 문제가 난 줄과 그 아래의 ^ 표시 */
  source: string;
  notes: { file: string; line: number; message: string }[];
}

const HEADER_OF: Record<string, string> = {
  bool: "stdbool.h",
  true: "stdbool.h",
  false: "stdbool.h",
  NULL: "stddef.h",
  size_t: "stddef.h",
};

function headerFor(name: string): string | undefined {
  if (name in HEADER_OF) return HEADER_OF[name];
  if (/^u?int(_least|_fast)?(8|16|32|64)_t$|^U?INT(8|16|32|64)_(MAX|MIN|C)$|^u?intptr_t$/.test(name)) return "stdint.h";
  if (/^(INT|UINT|LONG|ULONG|CHAR|SHRT|USHRT)_(MAX|MIN)$|^CHAR_BIT$/.test(name)) return "limits.h";
  return undefined;
}

const needsHeader = (name: string, header: string) => `'${name}'에 필요한 #include <${header}>가 없습니다.`;

type Explain = (m: RegExpMatchArray, d: CDiagnostic) => string;

/** 앞에서부터 처음 맞는 규칙을 쓴다. */
const RULES: [RegExp, Explain][] = [
  [/^expected ';' in 'for' statement/, () => "for의 괄호 안은 쉼표가 아니라 세미콜론(;) 두 개로 나눕니다."],
  [/^expected ';'/, () => "문장 끝에 세미콜론(;)이 빠졌습니다."],
  [
    /^expected '\}'/,
    (_, d) => {
      const open = d.notes.find((n) => /to match this '\{'/.test(n.message));
      return open ? `${open.line}번째 줄에서 연 중괄호 {를 닫지 않았습니다.` : "닫는 중괄호 }가 빠졌습니다.";
    },
  ],
  [
    /^expected '\)'/,
    (_, d) => (/\b(?:and|or|not)\b/.test(d.source.replace(/"[^"]*"/g, "")) ? "C에서는 and, or, not 대신 &&, ||, !를 씁니다." : "닫는 괄호 )가 빠졌습니다."),
  ],
  [/^expected '\]'/, () => "닫는 대괄호 ]가 빠졌습니다."],
  [/^extraneous closing brace/, () => "짝이 없는 닫는 중괄호 }가 있습니다."],
  [/^function definition is not allowed here/, () => "함수 안에서 다른 함수를 정의했습니다. 앞 함수를 닫는 }가 빠지지 않았는지 확인하십시오."],
  [/^expected expression/, () => "이 자리에 값이나 식이 있어야 합니다."],
  [/^expected identifier or '\('/, () => "이 자리에 이름이 있어야 합니다. 바로 앞의 괄호와 중괄호가 짝이 맞는지 확인하십시오."],
  [/^missing terminating '"'/, () => "문자열을 닫는 큰따옴표가 없습니다."],
  [/^missing terminating '/, () => "문자를 닫는 작은따옴표가 없습니다."],
  [/^unterminated \/\* comment/, () => "주석을 닫는 */가 없습니다."],
  [/^'(.+?)' file not found/, (m) => `${m[1]} 헤더가 없습니다. 이 실행 환경에서는 C 표준 라이브러리만 쓸 수 있습니다.`],
  [
    /^call to undeclared library function '(.+?)'/,
    (m, d) => {
      const header = d.notes.map((n) => n.message.match(/include the header <(.+?)>/)?.[1]).find(Boolean);
      return header ? needsHeader(m[1], header) : `'${m[1]}'에 필요한 헤더를 #include 하지 않았습니다.`;
    },
  ],
  [/^call to undeclared function 'gets'/, () => "gets는 배열의 크기를 알 수 없어 C 표준에서 빠졌습니다. fgets를 씁니다."],
  [/^call to undeclared function '(.+?)'/, (m) => `함수 '${m[1]}'의 선언이 없습니다. 철자가 맞는지, 호출하는 줄보다 앞에서 선언했는지 확인하십시오.`],
  [/^(?:use of undeclared identifier|unknown type name) 'string'/, () => "C에는 string이라는 자료형이 없습니다. char 배열이나 char *를 씁니다."],
  [
    /^(use of undeclared identifier|unknown type name) '(.+?)'/,
    (m) => {
      const header = headerFor(m[2]);
      if (header) return needsHeader(m[2], header);
      const kind = m[1].startsWith("unknown") ? "자료형" : "이름";
      return `선언한 적이 없는 ${kind} '${m[2]}'입니다. 철자가 맞는지, 앞에서 선언했는지 확인하십시오.`;
    },
  ],
  [/^must use '(\w+)' tag to refer to type '(.+?)'/, (m) => `자료형 이름 앞에 ${m[1]} 표시가 필요합니다: ${m[1]} ${m[2]}`],
  [/^too (few|many) arguments to function call, expected (\d+), have (\d+)/, (m) => `함수가 받는 인자는 ${m[2]}개인데 ${m[3]}개를 전달했습니다.`],
  [/^too few arguments to function call/, () => "함수에 전달한 인자가 부족합니다."],
  [/^too many arguments to function call/, () => "함수에 전달한 인자가 너무 많습니다."],
  [/^incompatible pointer to integer conversion .* 'char' with an expression of type 'char\[\d+\]'/, () => "문자 하나는 큰따옴표가 아니라 작은따옴표로 감쌉니다."],
  [/^incompatible (integer to pointer|pointer to integer) conversion/, () => "정수와 포인터를 섞어 썼습니다. 주소가 필요하면 &를, 가리키는 값이 필요하면 *를 붙입니다."],
  [/^incompatible function pointer types/, () => "함수 포인터와 함수의 인자나 반환형이 다릅니다."],
  [/^incompatible pointer types/, () => "가리키는 자료형이 서로 다른 포인터입니다."],
  [/^indirection requires pointer operand/, () => "포인터가 아닌 값에 *를 붙였습니다."],
  [/^member reference type '.+?' is a pointer/, () => "포인터이므로 . 대신 ->를 써야 합니다."],
  [/^member reference type '.+?' is not a pointer/, () => "포인터가 아니므로 -> 대신 .을 써야 합니다."],
  [/^member reference base type/, () => "구조체가 아닌 값에서 멤버를 찾았습니다."],
  [/^no member named '(.+?)' in '(.+?)'/, (m) => `'${m[2]}'에 없는 멤버 '${m[1]}'입니다.`],
  [/^redefinition of parameter '(.+?)'/, (m) => `매개변수 '${m[1]}'의 이름이 두 번 나옵니다.`],
  [/^typedef redefinition/, () => "같은 이름의 typedef가 두 번 나옵니다. 같은 헤더가 두 번 포함되었다면, 중복을 막는 #ifndef 가드를 헤더에 작성하십시오."],
  [/^redefinition of '(.+?)'/, (m) => `'${m[1]}'의 정의가 두 번 나옵니다.`],
  [/^conflicting types for '(.+?)'/, (m) => `'${m[1]}'의 자료형이 앞에서 선언한 것과 다릅니다.`],
  [/const-qualified type|^read-only variable is not assignable/, () => "const로 선언한 값은 바꿀 수 없습니다."],
  [/^expression is not assignable/, () => "=의 왼쪽에는 값을 저장할 수 있는 변수가 있어야 합니다."],
  [/^array type '.+?' is not assignable/, () => "배열에는 =로 값을 대입할 수 없습니다. 원소마다 대입하거나 memcpy를 사용합니다."],
  [/^invalid operands to binary expression/, () => "이 자료형에는 쓸 수 없는 연산입니다."],
  [/^subscripted value is not an array/, () => "배열이나 포인터가 아닌 값에 [ ]를 썼습니다."],
  [/^void function '(.+?)' should not return a value/, (m) => `함수 '${m[1]}'의 반환형이 void이므로 값을 반환할 수 없습니다.`],
  [/^non-void function '(.+?)' should return a value/, (m) => `함수 '${m[1]}'의 return 뒤에 반환할 값이 없습니다.`],
  [/^non-void function does not return a value/, () => "값을 반환해야 하는 함수가 return 없이 끝날 수 있습니다."],
  [/^(?:assigning to|initializing|passing|returning) '.+?' (?:from|with|to|from a).*incompatible/, () => "자료형이 서로 맞지 않습니다."],
  [/^variable '(.+?)' is (?:used )?uninitialized/, (m) => `변수 '${m[1]}'에 값을 저장하기 전에 읽었습니다.`],
  [/^chained comparison '(.+?)'/, () => "비교를 연달아 쓸 수 없습니다. 0 < x < 10은 0 < x && x < 10으로 나누어 작성합니다."],
  [/^using the result of an assignment as a condition/, () => "조건에 =를 썼습니다. 같은지 비교하려면 ==를 씁니다."],
  [/^(?:operator )?'?(\S+?)'? has lower precedence than '?(\S+?)'?;/, (m) => `${m[2]} 연산을 ${m[1]} 연산보다 먼저 계산합니다. 원하는 순서대로 계산하려면 괄호를 사용하십시오.`],
  [/^(?:while loop|for loop|if statement) has empty body/, () => "조건 바로 뒤에 세미콜론(;)이 있어 본문이 비었습니다."],
  [/^(?:equality|relational) comparison result unused/, () => "비교한 결과를 사용하지 않았습니다. 값을 저장하려면 ==가 아니라 =를 사용합니다."],
  [
    /^expression result unused/,
    (_, d) => (/^\s*[A-Za-z_]\w*\s*;/.test(d.source) ? "이름만 쓰면 함수가 실행되지 않습니다. 함수를 호출하려면 이름 뒤에 ()를 붙입니다." : "계산한 결과를 저장하거나 사용하지 않았습니다."),
  ],
  [
    /^format specifies type '(.+?)' but the argument has type '(.+?)'/,
    (m) => {
      const [wanted, given] = [m[1], m[2]].map((type) => type.replace("__size_t", "size_t"));
      if (wanted.endsWith("*") && wanted !== "char *") return `scanf의 서식과 전달한 주소의 자료형이 맞지 않습니다(서식 ${wanted}, 전달한 값 ${given}). 변수 이름 앞에 &를 붙였는지, 서식과 변수의 자료형이 같은지 확인하십시오.`;
      const more = given === "size_t" ? " size_t는 %zu로 출력합니다." : given.includes("(*)[") ? " 배열 이름은 그대로 주소가 되므로 &를 붙이지 않습니다." : "";
      return `서식과 전달한 값의 자료형이 다릅니다(서식 ${wanted}, 전달한 값 ${given}).${more}`;
    },
  ],
  [/^(?:incomplete format specifier|invalid conversion specifier)/, () => "서식의 % 뒤에 쓸 수 없는 문자가 있습니다. %를 그대로 출력하려면 %%로 작성합니다."],
  [/^format string is not a string literal/, () => "서식 문자열이 있어야 하는 위치에 변수를 전달했습니다. 서식을 큰따옴표로 감싸 printf(\"%s\", 변수)처럼 작성합니다."],
  [/^more '%' conversions than data arguments/, () => "전달한 값이 서식의 % 개수보다 적습니다."],
  [/^data argument not used by format string/, () => "전달한 값이 서식의 % 개수보다 많습니다."],
  [/^'(\w+)' will always overflow; destination buffer has size (\d+), but the source string has length (\d+)/, (m) => `${m[1]}로 복사할 문자열은 끝의 '\\0'까지 ${m[3]}바이트인데 저장할 배열은 ${m[2]}바이트입니다.`],
  [/^'(\w+)' will always overflow; destination buffer has size (\d+), but size argument is (\d+)/, (m) => `${m[1]}로 ${m[3]}바이트를 복사하는데 저장할 공간은 ${m[2]}바이트입니다.`],
  [/^'(\w+)' size argument is too large; destination buffer has size (\d+), but size argument is (\d+)/, (m) => `${m[1]}에 전달한 크기는 ${m[3]}인데 저장할 배열은 ${m[2]}바이트입니다.`],
  [/^allocation of insufficient size '(\d+)' for type '(.+?)' with size '(\d+)'/, (m) => `${m[1]}바이트를 할당했는데 '${m[2]}' 하나의 크기가 ${m[3]}바이트입니다. malloc에는 개수가 아니라 바이트 수를 전달합니다: 개수 * sizeof(${m[2]})`],
  [/^attempt to call free on non-heap object '(.+?)'/, (m) => `'${m[1]}'은 malloc으로 할당한 메모리가 아니므로 free에 전달할 수 없습니다.`],
  [/^array index (\S+) is (?:past the end|before the beginning) of/, (m) => `배열 범위를 벗어난 인덱스(${m[1]})입니다.`],
  [/^implicit conversion from '(.+?)' to '(.+?)' changes value from (\S+) to (\S+)/, (m) => `${m[2]}에 저장할 수 없는 값이므로 다른 값으로 변환되어 저장됩니다(${m[3]} → ${m[4]}).`],
  [/^shift count (?:>=|is negative)/, () => "시프트하는 비트 수가 자료형의 비트 수를 벗어났습니다."],
  [/^all paths through this function will call itself/, () => "이 함수는 어떤 경우에도 자기 자신을 다시 호출합니다. 종료 조건이 필요합니다."],
  [/^result of comparison against a string literal/, () => "문자열의 내용은 ==로 비교할 수 없습니다. strcmp(a, b) == 0으로 비교합니다."],
  [/^array comparison always evaluates to/, () => "배열끼리 비교하면 내용이 아니라 저장된 주소를 비교합니다. 원소마다 비교하십시오."],
  [/^sizeof on array function parameter/, () => "매개변수로 받은 배열의 sizeof는 포인터 하나의 크기입니다. 원소의 개수를 매개변수로 따로 전달받으십시오."],
  [/^adding '.+?' to a string does not append/, () => "문자열에 +를 사용하면 두 문자열이 연결되지 않고, 읽기 시작하는 위치만 변경됩니다. 연결하려면 snprintf를 사용합니다."],
  [/^left operand of comma operator has no effect/, () => "쉼표 왼쪽의 값은 사용되지 않습니다. 2차원 배열은 grid[1][2]처럼 대괄호를 따로 씁니다."],
  [/^multi-character character constant/, () => "작은따옴표 안에는 문자 하나만 씁니다. 문자열은 큰따옴표로 감쌉니다."],
  [/^character too large for enclosing character literal/, () => "char 하나에 저장할 수 없는 문자입니다. 한글은 3바이트이므로 큰따옴표로 감싸 문자열로 작성합니다."],
  [/^excess elements in array initializer/, () => "배열의 크기보다 많은 초깃값을 지정했습니다."],
  [/^initializer-string for char array is too long/, () => "문자열이 배열보다 깁니다. 끝의 '\\0'까지 저장할 크기가 필요합니다."],
  [/^variable-sized object may not be initialized/, () => "크기를 변수로 정한 배열에는 초깃값을 지정할 수 없습니다. 반복문으로 저장하거나 크기를 숫자로 지정합니다."],
  [/^address of stack memory associated with (?:local variable|parameter) '(.+?)' returned/, (m) => `함수가 끝나면 사용할 수 없는 지역 변수 '${m[1]}'의 주소를 반환합니다.`],
  [/^(?:multiple unsequenced modifications to|unsequenced modification and access to) '(.+?)'/, (m) => `한 식에서 '${m[1]}'의 값을 바꾸면서 또 바꾸거나 읽습니다. 계산 순서가 정해져 있지 않으므로 문장을 나누십시오.`],
  [/^duplicate case value/, () => "값이 같은 case가 두 번 나옵니다."],
  [/^expression is not an integer constant expression/, () => "이 자리에는 변수를 쓸 수 없습니다. 숫자나 #define, enum으로 만든 상수를 사용합니다."],
  [/^'(break|continue)' statement not in/, (m) => (m[1] === "break" ? "break는 반복문이나 switch 안에서만 쓸 수 있습니다." : "continue는 반복문 안에서만 쓸 수 있습니다.")],
  [/^(?:division|remainder) by zero is undefined/, () => "0으로 나눕니다."],
  [/^type specifier missing/, () => "이름 앞에 자료형이 없습니다."],
  [/^cannot take the address of an rvalue/, () => "변수가 아닌 값에는 &를 붙일 수 없습니다."],
  [/^called object type '.+?' is not a function/, () => "함수가 아닌 값 뒤에 괄호를 붙였습니다. 곱셈이라면 *를 사용합니다."],
  [/^(?:variable has incomplete type|incomplete definition of type) '(.+?)'/, (m) => `'${m[1]}'의 멤버를 알 수 없습니다. 구조체의 정의를 먼저 작성하거나 정의가 있는 헤더를 #include 하십시오.`],
  [/discards qualifiers$/, () => "const로 선언한 값의 주소를 const가 없는 포인터에 저장합니다. 포인터에도 const를 붙이십시오."],
  [/^ISO C does not allow indirection on operand of type 'void \*'|^argument type 'void' is incomplete/, () => "void *가 가리키는 값은 바로 읽을 수 없습니다. 자료형이 있는 포인터에 먼저 저장하십시오."],
  [/^(?:\d+ )?enumeration values? .*not handled in switch/, () => "열거형의 값 가운데 case가 없는 것이 있습니다."],
  [/^unterminated conditional directive/, () => "#if, #ifdef, #ifndef를 닫는 #endif가 없습니다."],
  [/^'(.+?)' macro redefined/, (m) => `매크로 '${m[1]}'의 정의가 두 번 나옵니다.`],
  [/^unexpected ';' before/, () => "식 가운데에 세미콜론(;)이 있습니다. #define의 끝에 세미콜론을 쓰지 않았는지 확인하십시오."],
  [/^'size' argument to memset is '0'/, () => "memset에는 배열, 채울 값, 바이트 수를 차례로 전달합니다. 뒤의 두 값의 순서가 바뀌었습니다."],
  [/^logical not is only applied to the left hand side/, () => "비교보다 !를 먼저 계산합니다. !=를 쓰거나 !(a == b)처럼 괄호를 사용하십시오."],
  [/^result of comparison of constant .+? is always (true|false)/, (m) => `이 비교는 언제나 ${m[1] === "true" ? "참" : "거짓"}입니다.`],
  [
    /^use of logical '(.+?)' with constant operand/,
    (m) => `${m[1]}의 한쪽이 숫자 하나입니다. ${m[1] === "||" ? "a == 1 || a == 2" : "a > 1 && a < 9"}처럼 양쪽에 비교를 작성하고, 비트를 확인하는 것이라면 ${m[1][0]} 하나를 씁니다.`,
  ],
  [/^(?:unexpected )?character <U\+/, () => "코드에 쓸 수 없는 문자가 있습니다. 둥근 따옴표(“ ”)나 전각 기호라면 키보드로 다시 입력하십시오."],
  [/^return type of 'main' is not 'int'/, () => "main의 반환형은 int여야 합니다."],
  [/^overflow in expression; result is \S+ with type '(.+?)'/, (m) => `계산한 결과가 ${m[1]}의 범위를 벗어납니다. 숫자 뒤에 LL을 붙이면 long long으로 계산합니다.`],
  [/^invalid suffix '(.+?)' on integer constant/, (m) => `숫자 뒤에 쓸 수 없는 문자(${m[1]})가 있습니다. 이름은 숫자로 시작할 수 없습니다.`],
  [/^omitting the parameter name/, () => "함수를 정의할 때는 매개변수의 이름도 작성합니다."],
  [/^static assertion failed/, () => "_Static_assert의 조건이 거짓입니다."],
  [/^duplicate symbol: (\S+)/, (m) => `'${m[1]}'의 정의가 두 파일에 있습니다. 정의는 .c 파일 하나에만 두고 헤더에는 선언만 작성하십시오.`],
  [
    /undefined symbol: (\S+)/,
    (m) =>
      /^(?:main|__main_void|__original_main|__main_argc_argv)$/.test(m[1])
        ? "main 함수가 없습니다. 프로그램은 int main(void)에서 시작합니다."
        : `'${m[1]}'의 정의가 없습니다. 선언만 하지 않았는지, 이름이 같은지, 다른 파일에서 static으로 선언하지 않았는지 확인하십시오.`,
  ],
];

export function explainCDiagnostic(d: CDiagnostic): string | undefined {
  // uint8_t처럼 다른 이름이 있는 자료형에는 원래 이름이 붙어 나온다: 'uint8_t' (aka 'unsigned char')
  const message = d.message.replace(/ \(aka '[^']*'\)/g, "");
  for (const [pattern, explain] of RULES) {
    const match = message.match(pattern);
    if (match) return explain(match, d);
  }
  return undefined;
}

/** clang과 wasm-ld의 출력에서 오류와 경고를 골라낸다. */
export function parseCDiagnostics(raw: string): CDiagnostic[] {
  const found: CDiagnostic[] = [];
  let current: CDiagnostic | null = null;
  let inNote = false;
  for (const text of raw.replace(/\r/g, "").split("\n")) {
    const located = text.match(/^(.+?):(\d+):\d+: (fatal error|error|warning|note): (.*)$/);
    if (located) {
      const [, file, line, kind, message] = located;
      if (kind === "note") {
        current?.notes.push({ file, line: Number(line), message });
        inNote = true;
        continue;
      }
      // 경고 이름([-Wformat] 등)은 떼어 낸다.
      current = { severity: kind === "warning" ? "warning" : "error", file, line: Number(line), message: message.replace(/ \[-W[^\]]+\]$/, ""), source: "", notes: [] };
      inNote = false;
      found.push(current);
      continue;
    }
    const linker = text.match(/^wasm-ld: error: (?:\S+: )?(.*)$/);
    if (linker) {
      current = { severity: "error", file: "", line: 0, message: linker[1], source: "", notes: [] };
      inNote = false;
      found.push(current);
      continue;
    }
    // 문제가 난 줄과 ^ 표시: "   12 |     int x = 3" / "      |              ^"
    const snippet = text.match(/^\s*(?:\d+ )?\| ?(.*)$/);
    if (snippet && current && !inNote) current.source += (current.source ? "\n" : "") + snippet[1];
  }
  return found;
}

/** ^ 표시 아래의 고쳐 쓸 글자 줄은 빼고, 문제가 난 줄의 공통 들여쓰기를 없앤다. */
function trimSource(source: string): string {
  const [code, marker] = source.split("\n");
  if (!code?.trim() || !marker || !/^[\s~^]*\^[\s~]*$/.test(marker)) return "";
  const indent = code.length - code.trimStart().length;
  return `    ${code.slice(indent)}\n    ${marker.slice(indent)}`;
}

/** 학습자가 쓴 파일(sources) 안의 자리. 파일이 하나면 줄 번호만 적는다. */
export const cPlace = (file: string, line: number, sources: string[]) => `${sources.length > 1 ? `${file} ` : ""}${line}번째 줄`;

/** 화면에 보일 글: 줄 번호와 우리말 설명, 문제가 난 자리, clang 원문. 줄 번호는 학습자의 코드일 때만 적는다. */
export function formatCDiagnostic(d: CDiagnostic, sources: string[]): string {
  const where = sources.includes(d.file) ? cPlace(d.file, d.line, sources) : d.file ? "채점 코드" : "연결 단계";
  const label = d.severity === "warning" ? `경고 · ${where}` : where;
  const explained = explainCDiagnostic(d);
  const source = trimSource(d.source);
  return [`${label}: ${explained ?? d.message}`, source, explained ? `    ${d.message}` : ""].filter(Boolean).join("\n");
}
