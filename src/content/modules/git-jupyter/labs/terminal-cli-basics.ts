import { defineExercises, md, py } from "../../../kit";

export default defineExercises([
  {
    key: "ex1",
    title: "상대·절대 경로 해석기",
    prompt: md`

현재 작업 디렉터리(\`cwd\`)와 이동할 경로(\`target\`)를 받아 최종 절대 경로를 구하는 \`resolve_posix_path(cwd, target, home="/home/user")\`를 작성합니다.

- \`target\`이 \`"~"\`이면 \`home\`, \`"~/"\`로 시작하면 \`home\` 아래 경로로 바꿉니다.
- \`target\`이 \`"/"\`로 시작하면 절대 경로로 취급하고, 그렇지 않으면 \`cwd\` 뒤에 이어 붙입니다.
- \`"."\`과 빈 조각(\`""\`)은 무시하고, \`".."\`은 상위 폴더로 한 단계 올라갑니다. 최상위 루트(\`"/"\`)에서 \`".."\`을 만나도 \`"/"\`에 머뭅니다.
- 최종 결과는 \`"/"\`로 시작하고, 루트가 아닌 한 끝에 \`"/"\`를 붙이지 않습니다.
`,
    starter: py`
def resolve_posix_path(cwd, target, home="/home/user"):
    """cwd와 target을 합쳐 정규화된 POSIX 절대 경로를 돌려준다."""
    if target == "~":
        raw = home
    elif target.startswith("~/"):
        raw = home + "/" + target[2:]
    elif target.startswith("/"):
        raw = target
    else:
        raw = cwd + "/" + target

    parts = []
    for piece in raw.split("/"):
        # TODO: 빈 문자열과 "."은 건너뜁니다.
        # TODO: ".."이면 parts가 비어 있지 않을 때 마지막 요소를 꺼냅니다.
        # TODO: 그 밖의 폴더·파일 이름은 parts에 추가합니다.
        pass
    return "/" + "/".join(parts)

print(resolve_posix_path("/home/user/app/src", "../data/raw.csv"))
print(resolve_posix_path("/home/user/app", "~/docs/./readme.md"))
print(resolve_posix_path("/tmp", "../../../etc"))
`,
    tests: py`
@test("상대 경로에서 ..으로 부모 폴더 이동")
def _():
    got = resolve_posix_path("/home/user/app/src", "../data/raw.csv")
    assert got == "/home/user/app/data/raw.csv", f"결과: {got}"

@test("현재 폴더(.)와 중복 슬래시 정리")
def _():
    got = resolve_posix_path("/home/user/app", "./src//utils/./io.py")
    assert got == "/home/user/app/src/utils/io.py", f"결과: {got}"

@test("홈 디렉터리(~) 확장")
def _():
    assert resolve_posix_path("/var/log", "~", home="/Users/kim") == "/Users/kim"
    assert resolve_posix_path("/var/log", "~/work/../data", home="/Users/kim") == "/Users/kim/data"

@test("절대 경로는 cwd를 무시한다")
def _():
    got = resolve_posix_path("/home/user/app", "/opt/tools/bin")
    assert got == "/opt/tools/bin", f"결과: {got}"

@test("루트(/) 위로 올라가도 /에 머문다")
def _():
    assert resolve_posix_path("/tmp", "../../../") == "/"
    assert resolve_posix_path("/tmp", "../../../etc") == "/etc"
`,
    hints: [
      "`if piece == \"\" or piece == \".\": continue`로 빈 조각과 현재 폴더 표기를 건너뜁니다.",
      "`elif piece == \"..\":` 안에서 `if parts: parts.pop()`을 실행하면 루트 위로 넘치지 않습니다.",
      "나머지 경우는 `else: parts.append(piece)`로 경로 조각을 쌓습니다.",
    ],
    solution: py`
def resolve_posix_path(cwd, target, home="/home/user"):
    """cwd와 target을 합쳐 정규화된 POSIX 절대 경로를 돌려준다."""
    if target == "~":
        raw = home
    elif target.startswith("~/"):
        raw = home + "/" + target[2:]
    elif target.startswith("/"):
        raw = target
    else:
        raw = cwd + "/" + target

    parts = []
    for piece in raw.split("/"):
        if piece == "" or piece == ".":
            continue
        elif piece == "..":
            if parts:
                parts.pop()
        else:
            parts.append(piece)
    return "/" + "/".join(parts)

print(resolve_posix_path("/home/user/app/src", "../data/raw.csv"))
print(resolve_posix_path("/home/user/app", "~/docs/./readme.md"))
print(resolve_posix_path("/tmp", "../../../etc"))
`,
  },
  {
    key: "ex2",
    title: ".env 설정 읽기와 PATH 명령 탐색",
    prompt: md`

터미널 환경 설정에 자주 쓰이는 두 가지 동작을 파이썬 함수로 작성합니다.

1. \`parse_env(text)\`: \`.env\` 파일 문자열을 읽어 \`{키: 값}\` 딕셔너리를 돌려줍니다.
   - 빈 줄과 앞뒤 공백을 제거했을 때 \`#\`으로 시작하는 주석 줄은 건너뜁니다.
   - \`=\`가 들어 있는 줄만 첫 번째 \`=\`를 기준으로 \`키\`와 \`값\`으로 나눕니다(값 안에 \`=\`가 들어 있을 수 있습니다).
   - 키와 값의 앞뒤 공백을 없애고, 값이 양쪽 모두 같은 따옴표(\`"\` 또는 \`'\`)로 감싸여 있으면 바깥 따옴표 한 쌍을 벗깁니다.
2. \`which_command(command, path_var, fs_bins)\`: \`path_var\`(\`":"\`로 구분된 폴더 목록)를 왼쪽부터 차례대로 살펴 \`fs_bins\`(딕셔너리: \`{폴더: [실행 파일 이름, ...]}\`)에 \`command\`가 처음 나타나는 위치 \`f"{폴더}/{command}"\`를 돌려줍니다. 없으면 \`None\`입니다.
`,
    starter: py`
def parse_env(text):
    """KEY=VALUE 형식의 .env 문자열을 딕셔너리로 파싱한다."""
    env = {}
    for raw_line in text.splitlines():
        line = raw_line.strip()
        # TODO: 빈 줄, # 주석 줄, "="가 없는 줄을 건너뜁니다.
        # TODO: 첫 번째 "="로 key와 value를 나누고 양쪽 공백과 바깥 따옴표를 정리해 env에 저장합니다.
    return env

def which_command(command, path_var, fs_bins):
    """PATH 순서대로 command 실행 파일의 전체 경로를 찾는다."""
    # TODO: path_var를 ":"로 나누어 순서대로 검사합니다.
    return None

sample_env = """
# 로컬 개발 설정
APP_ENV=development
API_TOKEN="abc=123=xyz"
PORT = 8080
"""
print(parse_env(sample_env))

bins = {
    "/proj/.venv/bin": ["python", "pip"],
    "/usr/bin": ["python", "git", "ls"],
}
print(which_command("python", "/proj/.venv/bin:/usr/bin", bins))
print(which_command("git", "/proj/.venv/bin:/usr/bin", bins))
`,
    tests: py`
@test("parse_env: 주석·빈 줄 무시와 일반 KEY=VALUE 파싱")
def _():
    text = "# comment\n\nHOST=localhost\nPORT = 5432\n"
    assert parse_env(text) == {"HOST": "localhost", "PORT": "5432"}

@test("parse_env: 값 안의 = 보존과 바깥 따옴표 제거")
def _():
    text = 'API_TOKEN="abc=123=xyz"\nGREETING=\'hello world\'\n'
    got = parse_env(text)
    assert got == {"API_TOKEN": "abc=123=xyz", "GREETING": "hello world"}, f"결과: {got}"

@test("parse_env: 빈 따옴표는 빈 문자열이고, 짝이 맞지 않는 따옴표는 그대로 둔다")
def _():
    got = parse_env('EMPTY=""\nBROKEN="abc\n  # 주석\nMIXED="x\'\n')
    assert got == {"EMPTY": "", "BROKEN": '"abc', "MIXED": '"x\''}, f"결과: {got}"

@test("which_command: PATH 앞쪽 폴더가 우선한다")
def _():
    bins = {"/proj/.venv/bin": ["python"], "/usr/bin": ["python", "git"]}
    assert which_command("python", "/proj/.venv/bin:/usr/bin", bins) == "/proj/.venv/bin/python"
    assert which_command("python", "/usr/bin:/proj/.venv/bin", bins) == "/usr/bin/python"

@test("which_command: 없는 명령은 None")
def _():
    bins = {"/usr/bin": ["ls"]}
    assert which_command("git", "/usr/bin", bins) is None
`,
    hints: [
      "`parse_env`에서는 `if not line or line.startswith(\"#\") or \"=\" not in line: continue`로 대상이 아닌 줄을 거른 뒤 `key, value = line.split(\"=\", 1)`을 씁니다.",
      "바깥 따옴표 제거는 `if len(value) >= 2 and value[0] == value[-1] and value[0] in ('\"', \"'\"): value = value[1:-1]`로 처리합니다.",
      "`which_command`에서는 `for folder in path_var.split(\":\"):`를 돌며 `if command in fs_bins.get(folder, []): return f\"{folder}/{command}\"`를 돌려줍니다.",
    ],
    solution: py`
def parse_env(text):
    """KEY=VALUE 형식의 .env 문자열을 딕셔너리로 파싱한다."""
    env = {}
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
            value = value[1:-1]
        env[key] = value
    return env

def which_command(command, path_var, fs_bins):
    """PATH 순서대로 command 실행 파일의 전체 경로를 찾는다."""
    for folder in path_var.split(":"):
        if command in fs_bins.get(folder, []):
            return f"{folder}/{command}"
    return None

sample_env = """
# 로컬 개발 설정
APP_ENV=development
API_TOKEN="abc=123=xyz"
PORT = 8080
"""
print(parse_env(sample_env))

bins = {
    "/proj/.venv/bin": ["python", "pip"],
    "/usr/bin": ["python", "git", "ls"],
}
print(which_command("python", "/proj/.venv/bin:/usr/bin", bins))
print(which_command("git", "/proj/.venv/bin:/usr/bin", bins))
`,
  },
]);
