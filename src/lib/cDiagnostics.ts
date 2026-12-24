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
  [/^expected ';'/, () => "문장 끝에 세미콜론(;)이 빠졌습니다."],
  [
    /^expected '\}'/,
    (_, d) => {
      const open = d.notes.find((n) => /to match this '\{'/.test(n.message));
      return open ? `${open.line}번째 줄에서 연 중괄호 {를 닫지 않았습니다.` : "닫는 중괄호 }가 빠졌습니다.";
    },
  ],
  [/^expected '\)'/, () => "닫는 괄호 )가 빠졌습니다."],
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
  [/^call to undeclared function '(.+?)'/, (m) => `함수 '${m[1]}'의 선언이 없습니다. 철자가 맞는지, 부르는 곳보다 앞에 있는지 확인하십시오.`],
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
  [/^too (few|many) arguments to function call, expected (\d+), have (\d+)/, (m) => `함수가 받는 값은 ${m[2]}개인데 ${m[3]}개를 넘겼습니다.`],
  [/^too few arguments to function call/, () => "함수에 넘긴 값이 모자랍니다."],
  [/^too many arguments to function call/, () => "함수에 넘긴 값이 너무 많습니다."],
  [/^incompatible (integer to pointer|pointer to integer) conversion/, () => "정수와 포인터를 섞어 썼습니다. 주소가 필요하면 &를, 가리키는 값이 필요하면 *를 붙입니다."],
  [/^incompatible function pointer types/, () => "함수 포인터와 함수의 인자나 반환형이 다릅니다."],
  [/^incompatible pointer types/, () => "가리키는 자료형이 서로 다른 포인터입니다."],
  [/^indirection requires pointer operand/, () => "포인터가 아닌 값에 *를 붙였습니다."],
  [/^member reference type '.+?' is a pointer/, () => "포인터이므로 . 대신 ->를 써야 합니다."],
  [/^member reference type '.+?' is not a pointer/, () => "포인터가 아니므로 -> 대신 .을 써야 합니다."],
  [/^member reference base type/, () => "구조체가 아닌 값에서 멤버를 찾았습니다."],
  [/^no member named '(.+?)' in '(.+?)'/, (m) => `'${m[2]}'에 없는 멤버 '${m[1]}'입니다.`],
  [/^redefinition of '(.+?)'/, (m) => `'${m[1]}'의 정의가 두 번 나옵니다.`],
  [/^conflicting types for '(.+?)'/, (m) => `'${m[1]}'의 자료형이 앞에서 선언한 것과 다릅니다.`],
  [/const-qualified type|^read-only variable is not assignable/, () => "const로 선언한 값은 바꿀 수 없습니다."],
  [/^expression is not assignable/, () => "=의 왼쪽에는 값을 넣을 수 있는 변수가 와야 합니다."],
  [/^array type '.+?' is not assignable/, () => "배열에는 =로 값을 넣을 수 없습니다. 원소마다 넣거나 memcpy를 씁니다."],
  [/^invalid operands to binary expression/, () => "이 자료형에는 쓸 수 없는 연산입니다."],
  [/^subscripted value is not an array/, () => "배열이나 포인터가 아닌 값에 [ ]를 썼습니다."],
  [/^void function '(.+?)' should not return a value/, (m) => `함수 '${m[1]}'의 반환형이 void라 값을 돌려줄 수 없습니다.`],
  [/^non-void function '(.+?)' should return a value/, (m) => `함수 '${m[1]}'의 return 뒤에 돌려줄 값이 없습니다.`],
  [/^non-void function does not return a value/, () => "값을 돌려주어야 하는 함수가 return 없이 끝날 수 있습니다."],
  [/^(?:assigning to|initializing|passing|returning) '.+?' (?:from|with|to|from a).*incompatible/, () => "자료형이 서로 맞지 않습니다."],
  [/^variable '(.+?)' is (?:used )?uninitialized/, (m) => `변수 '${m[1]}'에 값을 넣기 전에 읽었습니다.`],
  [/^using the result of an assignment as a condition/, () => "조건에 =를 썼습니다. 같은지 비교하려면 ==를 씁니다."],
  [/^(?:operator )?'?(\S+?)'? has lower precedence than '?(\S+?)'?;/, (m) => `${m[2]} 연산을 ${m[1]} 연산보다 먼저 계산합니다. 원하는 순서대로 괄호를 치십시오.`],
  [/^(?:while loop|for loop|if statement) has empty body/, () => "조건 바로 뒤에 세미콜론(;)이 있어 본문이 비었습니다."],
  [/^(?:equality|relational) comparison result unused/, () => "비교한 결과를 쓰지 않습니다. 값을 넣으려면 ==가 아니라 =를 씁니다."],
  [/^expression result unused/, () => "계산한 결과를 어디에도 넣지 않았습니다."],
  [
    /^format specifies type '(.+?)' but the argument has type '(.+?)'/,
    (m) =>
      m[1].endsWith("*") && m[1] !== "char *"
        ? `scanf의 서식과 넘긴 주소가 맞지 않습니다(서식 ${m[1]}, 넘긴 값 ${m[2]}). 변수 이름 앞에 &를 붙였는지, 서식과 변수의 자료형이 같은지 확인하십시오.`
        : `서식과 넘긴 값의 자료형이 다릅니다(서식 ${m[1]}, 넘긴 값 ${m[2]}).`,
  ],
  [/^more '%' conversions than data arguments/, () => "서식의 %보다 넘긴 값이 적습니다."],
  [/^data argument not used by format string/, () => "넘긴 값이 서식의 %보다 많습니다."],
  [/^'(\w+)' will always overflow; destination buffer has size (\d+), but the source string has length (\d+)/, (m) => `${m[1]}로 옮길 문자열은 끝의 '\\0'까지 ${m[3]}바이트인데 받을 배열은 ${m[2]}바이트입니다.`],
  [/^'(\w+)' will always overflow; destination buffer has size (\d+), but size argument is (\d+)/, (m) => `${m[1]}로 ${m[3]}바이트를 옮기는데 받을 곳은 ${m[2]}바이트입니다.`],
  [/^'(\w+)' size argument is too large; destination buffer has size (\d+), but size argument is (\d+)/, (m) => `${m[1]}에 넘긴 크기는 ${m[3]}인데 받을 배열은 ${m[2]}바이트입니다.`],
  [/^attempt to call free on non-heap object '(.+?)'/, (m) => `'${m[1]}'은 malloc으로 받은 메모리가 아니므로 free에 넘길 수 없습니다.`],
  [/^array index (\S+) is (?:past the end|before the beginning) of/, (m) => `배열 범위를 벗어난 번호(${m[1]})입니다.`],
  [/^implicit conversion from '(.+?)' to '(.+?)' changes value from (\S+) to (\S+)/, (m) => `${m[2]}에 들어가지 않는 값이라 바뀌어 저장됩니다(${m[3]} → ${m[4]}).`],
  [/^shift count (?:>=|is negative)/, () => "시프트하는 칸 수가 자료형의 비트 수를 벗어났습니다."],
  [/^all paths through this function will call itself/, () => "이 함수는 어떤 경우에도 자기 자신을 다시 부릅니다. 끝나는 조건이 필요합니다."],
  [/^static assertion failed/, () => "_Static_assert의 조건이 거짓입니다."],
  [/^duplicate symbol: (\S+)/, (m) => `'${m[1]}'의 정의가 두 파일에 있습니다. 정의는 .c 파일 하나에만 두고 헤더에는 선언만 적으십시오.`],
  [
    /undefined symbol: (\S+)/,
    (m) =>
      /^(?:main|__main_void|__original_main|__main_argc_argv)$/.test(m[1])
        ? "main 함수가 없습니다. 프로그램은 int main(void)에서 시작합니다."
        : `함수 '${m[1]}'의 본문이 없습니다. 선언만 하지 않았는지, 이름이 같은지 확인하십시오.`,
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
