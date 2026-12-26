// Python 오류 문장을 처음 배우는 사람이 읽을 수 있게 다듬는다. 원문은 그대로 두고 짧은 우리말 설명을 덧붙인다.
// React·Node 의존성이 없어 화면과 검사 스크립트가 함께 쓴다.

type Explain = (m: RegExpMatchArray) => string;

const shapeHint = () => "배열의 모양이 서로 맞지 않습니다. 두 배열의 shape를 출력해 비교하십시오.";
const integerHint = () => "정수가 필요한 자리에 실수가 있습니다. / 대신 //를 쓰거나 int()로 바꾸십시오.";
const argumentHint = () => "함수가 받는 인자의 개수와 전달한 인자의 개수가 다릅니다. def 줄의 괄호 안을 확인하십시오.";

/** "오류 종류: 메시지"를 앞에서부터 맞춰 보고 처음 맞는 설명을 쓴다. */
const RULES: [RegExp, Explain][] = [
  // 문법 오류
  [/^\w*Error: expected ':'/, () => "if·for·while·def·class로 시작하는 줄은 콜론(:)으로 끝나야 합니다."],
  [/^\w*Error: '(.)' was never closed/, (m) => `여는 괄호 ${m[1]}의 짝이 되는 닫는 괄호가 없습니다.`],
  [/^\w*Error: unmatched '(.)'/, (m) => `닫는 괄호 ${m[1]}의 짝이 되는 여는 괄호가 없습니다.`],
  [/^\w*Error: closing parenthesis '(.)' does not match opening parenthesis '(.)'/, (m) => `여는 괄호 ${m[2]}와 닫는 괄호 ${m[1]}의 종류가 다릅니다.`],
  [/^\w*Error: unterminated (?:f-string|(?:triple-quoted )?string)/, () => "문자열을 닫는 따옴표가 없습니다."],
  [/^\w*Error: .*Maybe you meant '==' /, () => "값을 비교할 때는 =이 아니라 ==를 씁니다."],
  [/^\w*Error: .*Perhaps you forgot a comma/, () => "값과 값 사이에 쉼표가 빠졌을 수 있습니다."],
  [/^\w*Error: cannot assign to/, () => "= 왼쪽에는 값을 저장할 변수의 이름을 씁니다."],
  [/^\w*Error: 'return' outside function/, () => "return이 함수 밖에 있습니다. 함수 안쪽으로 들여쓰십시오."],
  [/^\w*Error: expected an indented block/, () => "콜론(:)으로 끝난 줄의 다음 줄은 들여써야 합니다."],
  [/^\w*Error: unexpected indent/, () => "앞줄보다 더 들여썼습니다. 같은 묶음의 줄은 들여쓰기를 맞추십시오."],
  [/^\w*Error: unindent does not match/, () => "들여쓰기한 칸 수가 앞의 어느 줄과도 맞지 않습니다."],
  [/^SyntaxError: invalid syntax/, () => "이 줄이나 바로 앞줄에 빠지거나 남는 괄호·쉼표·콜론이 없는지 확인하십시오."],
  // 이름과 None
  [/^NameError: name '(.+?)' is not defined/, (m) => `아직 만들지 않은 이름입니다: ${m[1]}. 철자가 맞는지, 이 줄보다 먼저 만들었는지 확인하십시오.`],
  [/^UnboundLocalError: .*variable '(.+?)'/, (m) => `값을 저장하기 전에 읽은 변수입니다: ${m[1]}. 모든 경우에 값이 저장되는지 확인하십시오.`],
  [/^(?:Type|Attribute)Error: .*NoneType/, () => "값이 None입니다. 함수에 return이 빠졌거나, 아직 채우지 않은 TODO가 남아 있을 때 생깁니다."],
  [/^AttributeError: '(.+?)' object has no attribute '(.+?)'/, (m) => `${m[1]} 자료형에는 없는 속성이나 메서드입니다: ${m[2]}. 철자와 자료형을 확인하십시오.`],
  [/^AttributeError: module '(.+?)' has no attribute '(.+?)'/, (m) => `${m[1]} 모듈에 없는 이름입니다: ${m[2]}. 철자를 확인하십시오.`],
  // 자료형
  [/^TypeError: .*takes .*positional arguments? but/, argumentHint],
  [/^TypeError: .*missing \d+ required positional argument/, argumentHint],
  [/^TypeError: .*got an unexpected keyword argument '(.+?)'/, (m) => `함수가 받지 않는 인자 이름입니다: ${m[1]}.`],
  [/^TypeError: can only concatenate str|^TypeError: unsupported operand type\(s\) for .*'str'/, () => "문자열과 숫자는 바로 계산할 수 없습니다. int(), float(), str()로 자료형을 맞추십시오."],
  [/^TypeError: '(\w+)' object is not callable/, () => "함수가 아닌 값 뒤에 괄호 ( )를 붙였습니다. 함수와 같은 이름의 변수를 만들지 않았는지, 곱셈 기호 *가 빠지지 않았는지 확인하십시오."],
  [/^TypeError: '(?:int|float)' object is not iterable/, () => "숫자 하나는 반복할 수 없습니다. range()로 감싸야 하는지 확인하십시오."],
  [/^TypeError: '(?:int|float)' object is not subscriptable/, () => "숫자에는 [ ]로 위치를 지정할 수 없습니다. 리스트가 들어 있어야 하는 변수인지 확인하십시오."],
  [/^TypeError: unsupported operand type\(s\) for (.+?): '(.+?)' and '(.+?)'/, (m) => `${m[1]} 연산을 할 수 없는 자료형입니다: ${m[2]}, ${m[3]}. 값마다 계산해야 하면 반복문을 쓰십시오.`],
  [/^TypeError: (?:list|slice) indices must be integers|^TypeError: 'float' object cannot be interpreted as an integer|^IndexError: arrays used as indices must be/, integerHint],
  [/^TypeError: unhashable type: '(\w+)'/, (m) => `${m[1]} 자료형은 딕셔너리의 키나 집합의 원소로 쓸 수 없습니다. 바꿀 수 없는 자료형인 튜플을 쓰십시오.`],
  // 값과 위치
  [/^IndexError: (?:list|tuple|string)(?: assignment)? index out of range/, () => "없는 위치입니다. 값이 모두 들어 있는지, 위치가 0부터 길이 - 1 사이인지 확인하십시오."],
  [/^IndexError: pop from (?:an )?empty/, () => "비어 있는 목록에서 값을 읽거나 제거하려고 했습니다. 비어 있는지 먼저 확인하십시오."],
  [/^IndexError: (?:too many indices for array|invalid index to scalar)|AxisError: |^ValueError: axes don't match/, () => "배열의 차원 수가 예상과 다릅니다. shape를 출력해 확인하십시오."],
  [/^IndexError: index (-?\d+) is out of bounds for axis \d+ with size (\d+)/, (m) => `크기가 ${m[2]}인 축에서 ${m[1]}번 위치를 읽었습니다. 위치는 0부터 시작합니다.`],
  [/^KeyError: (.+)/, (m) => `없는 키입니다: ${m[1].replace(/ \(\d+번째 줄\)$/, "")}. 딕셔너리의 키나 표의 열 이름을 확인하십시오.`],
  [/^ZeroDivisionError/, () => "0으로 나누었습니다. 나누는 값이 0이 되는 경우를 먼저 처리하십시오."],
  [/^ValueError: (?:too many|not enough) values to unpack/, () => "= 왼쪽 변수의 개수와 오른쪽 값의 개수가 다릅니다."],
  [/^ValueError: .*(?:could not (?:be )?broadcast|not aligned|mismatch in its core dimension|not have enough dimensions|inhomogeneous shape|cannot reshape array)/, shapeHint],
  [/^ValueError: (?:max|min)\(\) (?:iterable argument is empty|arg is an empty sequence)/, () => "비어 있는 목록에는 최댓값이나 최솟값이 없습니다. 비어 있는 경우를 먼저 처리하십시오."],
  [/^ValueError: (?:.+ is not in list|list\.remove\(x\): x not in list)/, () => "리스트에 없는 값을 찾거나 지우려 했습니다. in으로 먼저 확인하십시오."],
  [/^ValueError: The truth value of an array/, () => "배열 전체를 if로 판단할 수 없습니다. 조건 뒤에 .any()나 .all()을 붙이십시오."],
  [/^ValueError: invalid literal for int\(\) with base 10: (.+?)(?: \(\d+번째 줄\))?$/, (m) => `정수로 바꿀 수 없는 문자열입니다: ${m[1]}.`],
  [/^ValueError: could not convert string to float: (.+?)(?: \(\d+번째 줄\))?$/, (m) => `실수로 바꿀 수 없는 문자열입니다: ${m[1]}.`],
  [/^ValueError: math domain error/, () => "이 함수에 넣을 수 없는 값입니다. log에는 양수만, sqrt에는 0 이상인 수만 넣을 수 있습니다."],
  [/^RecursionError/, () => "함수가 자기 자신을 끝없이 호출합니다. 종료 조건이 있는지 확인하십시오."],
  [/^ModuleNotFoundError: No module named '(.+?)'/, (m) => `브라우저 실행 환경에 없는 모듈입니다: ${m[1]}.`],
];

/** "TypeError: …"처럼 오류 종류로 시작하는 문장의 설명. 아는 규칙이 없으면 빈 문자열 */
export function explainPythonError(error: string): string {
  for (const [pattern, explain] of RULES) {
    const m = error.match(pattern);
    if (m) return explain(m);
  }
  return "";
}

/** 실행기는 실행마다 main-3.py처럼 다른 파일 이름을 준다(public/pyodide-worker.js). 화면에는 모두 main.py로 보여 준다. */
const RUN_FILE = /\bmain-\d+\.py\b/g;
export const plainFileNames = (text: string) => text.replace(RUN_FILE, "main.py");

/**
 * 실행 중 오류의 트레이스백에서 학습자 코드의 줄만 남기고 설명을 붙인다.
 * 실행 환경과 라이브러리 안쪽의 줄은 고칠 수 있는 곳이 아니어서 뺀다.
 */
export function readableTraceback(text: string): string {
  const lines = text.trimEnd().split("\n");
  if (!lines[0].startsWith("Traceback")) return text;
  const kept: string[] = [];
  let mine = true;
  for (const line of lines) {
    const frame = line.match(/^ {2}File "(.+?)"/);
    if (frame) mine = /^main-\d+\.py$/.test(frame[1]);
    else if (!line.startsWith("    ")) mine = true;
    if (mine) kept.push(plainFileNames(line));
  }
  const last = kept.findLast((line) => /^\w+(?:\.\w+)*(?:Error|Exception|Interrupt|Iteration)\b/.test(line)) ?? "";
  const help = explainPythonError(last);
  return help ? `${kept.join("\n")}\n\n${help}` : kept.join("\n");
}
