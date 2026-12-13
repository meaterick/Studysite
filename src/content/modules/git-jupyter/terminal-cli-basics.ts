import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/terminal-cli-basics";

export default defineLesson({
  id: "terminal-cli-basics",
  title: "터미널과 파일 경로 기초",
  tier: "core",
  requires: [],
  goal: "터미널 프롬프트와 현재 작업 디렉터리의 구조를 설명하고, 상대·절대 경로와 기본 파일 명령·환경 변수 PATH·.env의 동작을 판별한다.",
  why: "Git, 파이썬 가상환경, 패키지 설치, Jupyter 실행은 모두 터미널 명령으로 시작한다. 폴더 위치와 경로 표기, 환경 변수 PATH의 원리를 익혀 두면 파일이나 명령을 찾지 못하는 초기 오류를 빠르게 진단할 수 있다.",
  body: md`
### 터미널, 셸, 프롬프트

컴퓨터에서 파일을 다루는 방식은 두 가지다. macOS의 Finder나 Windows의 파일 탐색기처럼 마우스로 아이콘을 누르는 방식을 **GUI(그래픽 사용자 인터페이스)**라 하고, 글자로 명령을 입력하는 방식을 **CLI(명령줄 인터페이스)**라 한다.

- **터미널(terminal)**: 명령을 입력하고 결과를 글자로 보는 창이다.
- **셸(shell)**: 터미널에 입력한 명령을 해석해 운영체제에 전달하는 프로그램이다(macOS·Linux의 \`zsh\`·\`bash\`, Windows의 \`PowerShell\`).
- **프롬프트(prompt)**: \`min@laptop:~/project$ \`나 \`PS C:\\Users\\min\\project> \`처럼 명령 입력을 기다리는 앞부분 표시다. 프롬프트에는 보통 지금 서 있는 폴더인 **현재 작업 디렉터리(current working directory, cwd)**가 함께 나타난다.

이 사이트의 코드 셀은 브라우저 안의 파이썬으로 동작해 셸 명령을 직접 실행하지 않는다. 대신 아래 파이썬 코드로 경로 해석과 환경 변수 탐색의 규칙을 확인한다.

### 상대 경로와 절대 경로

운영체제는 폴더와 파일을 최상위 **루트(root)**에서 뻗어 나가는 트리 구조로 관리한다. macOS·Linux의 루트는 \`/\`이고, Windows는 드라이브마다 \`C:\\\`처럼 루트를 둔다.

- **절대 경로(absolute path)**: 루트부터 목적지까지 전체 경로를 적는다(예: \`/home/min/project/data/train.csv\`). 어느 폴더에서 실행해도 같은 파일을 가리키지만, 사용자 이름이나 폴더 구조가 다른 컴퓨터에서는 경로가 깨진다.
- **상대 경로(relative path)**: 현재 작업 디렉터리를 기준으로 위치를 적는다. 프로젝트 폴더 안에서 \`data/train.csv\`처럼 적으면 다른 컴퓨터로 옮겨도 그대로 동작한다.

현재 작업 디렉터리가 \`/home/min/project/src\`일 때 주요 경로 표기의 해석은 다음과 같다.

| 표기 | 뜻 | \`/home/min/project/src\` 기준 해석 |
| --- | --- | --- |
| \`.\` | 현재 폴더 | \`/home/min/project/src\` |
| \`..\` | 한 단계 위(부모) 폴더 | \`/home/min/project\` |
| \`../data/train.csv\` | 부모 폴더 아래의 \`data/train.csv\` | \`/home/min/project/data/train.csv\` |
| \`~\` | 현재 사용자의 홈 디렉터리(\`/home/min\`) | \`/home/min\` |
| \`/etc/hosts\` | 루트(\`/\`)에서 시작하는 절대 경로 | \`/etc/hosts\` |

\`\`\`python
from pathlib import PurePosixPath

def resolve_path(cwd, target, home="/home/min"):
    if target == "~":
        raw = PurePosixPath(home)
    elif target.startswith("~/"):
        raw = PurePosixPath(home) / target[2:]
    elif target.startswith("/"):
        raw = PurePosixPath(target)
    else:
        raw = PurePosixPath(cwd) / target

    parts = []
    for part in raw.parts:
        if part in ("/", "."):
            continue
        if part == "..":
            if parts:
                parts.pop()
        else:
            parts.append(part)
    return "/" + "/".join(parts)

cwd = "/home/min/project/src"
for target in [".", "../data/train.csv", "../../notes.md", "~/datasets", "/etc/hosts"]:
    print(f"{target:<18} -> {resolve_path(cwd, target)}")
\`\`\`

\`\`\`output
.                  -> /home/min/project/src
../data/train.csv  -> /home/min/project/data/train.csv
../../notes.md     -> /home/min/notes.md
~/datasets         -> /home/min/datasets
/etc/hosts         -> /etc/hosts
\`\`\`

### 기본 파일 명령과 운영체제별 차이

터미널에서 프로젝트를 다루기 위해 매일 쓰는 명령은 일곱 가지다.

| 명령 | 하는 일 | 사용 예 |
| --- | --- | --- |
| \`pwd\` | 현재 작업 디렉터리의 전체 경로 출력 | \`pwd\` |
| \`ls\` | 현재 폴더의 파일·폴더 목록 보기 | \`ls\`, \`ls -la\` |
| \`cd\` | 작업 디렉터리 이동 | \`cd src\`, \`cd ..\`, \`cd ~\` |
| \`mkdir\` | 새 폴더 만들기(\`-p\`는 중간 폴더까지 생성) | \`mkdir -p data/raw\` |
| \`cp\` | 파일 복사(폴더는 \`-r\` 옵션 추가) | \`cp a.py b.py\`, \`cp -r src backup\` |
| \`mv\` | 파일 이동 또는 이름 바꾸기 | \`mv old.py new.py\` |
| \`rm\` | 파일 삭제(폴더는 \`-r\`, 강제 삭제는 \`-rf\`) | \`rm temp.log\` |

터미널의 \`rm\`은 GUI의 휴지통을 거치지 않고 파일을 즉시 지운다. 특히 \`rm -rf <폴더>\`는 확인 질문 없이 하위 파일까지 모두 삭제하므로 실행 전에 \`pwd\`와 \`ls <폴더>\`로 대상을 먼저 점검한다.

macOS·Linux(\`bash\`/\`zsh\`)와 Windows(\`PowerShell\`)는 기본 명령 이름이 비슷하지만 옵션과 환경 변수 문법이 다르다.

| 작업 | macOS · Linux (\`bash\` / \`zsh\`) | Windows (\`PowerShell\`) |
| --- | --- | --- |
| 숨김 파일 포함 목록 | \`ls -la\` | \`ls -Force\` |
| 폴더 재귀 삭제 | \`rm -rf build\` | \`Remove-Item -Recurse -Force build\` |
| \`PATH\` 출력 | \`echo $PATH\` | \`echo $env:PATH\` |
| 실행 파일 위치 확인 | \`which python\` | \`Get-Command python\` |
| 가상환경 활성화 | \`source .venv/bin/activate\` | \`.venv\\Scripts\\Activate.ps1\` |

### 환경 변수, PATH와 .env

**환경 변수(environment variable)**는 셸이 실행하는 프로그램에 전달하는 \`키=값\` 설정이다. 그중 **\`PATH\`**는 \`python\`이나 \`git\`처럼 이름만 입력했을 때 셸이 실행 파일을 찾아보는 폴더 목록이다. macOS·Linux는 콜론(\`:\`), Windows는 세미콜론(\`;\`)으로 폴더를 구분하며 왼쪽부터 순서대로 탐색한다.

프로젝트의 파이썬 가상환경(\`.venv\`)을 활성화하면 \`.venv/bin\`(Windows는 \`.venv\\Scripts\`) 폴더가 \`PATH\`의 맨 앞에 붙는다. 그래서 \`python\`을 입력하면 시스템 파이썬보다 가상환경의 파이썬이 먼저 선택된다.

\`\`\`python
fs_bins = {
    "/home/min/project/.venv/bin": ["python", "pip", "pytest"],
    "/usr/local/bin": ["git", "python"],
    "/usr/bin": ["ls", "cat", "python"],
}

def find_command(cmd, path_var):
    for folder in path_var.split(":"):
        if cmd in fs_bins.get(folder, []):
            return f"{folder}/{cmd}"
    return None

system_path = "/usr/local/bin:/usr/bin"
venv_path = "/home/min/project/.venv/bin:" + system_path
print("시스템 PATH:", find_command("python", system_path))
print("가상환경 활성화:", find_command("python", venv_path))
print("git 위치:", find_command("git", venv_path))
\`\`\`

\`\`\`output
시스템 PATH: /usr/local/bin/python
가상환경 활성화: /home/min/project/.venv/bin/python
git 위치: /usr/local/bin/git
\`\`\`

API 키나 비밀번호 같은 민감한 설정은 소스 코드에 직접 적지 않고 프로젝트 루트의 **\`.env\`** 파일에 \`KEY=VALUE\` 형식으로 분리해 둔다. 코드에서는 실행 시 환경 변수로 읽어 쓰고, \`.env\` 파일 자체는 다음 레슨([[lesson:git-basics]])의 \`.gitignore\`로 저장소에서 제외한다.

:::warn 흔한 실수
- **공백이 있는 폴더 이름을 따옴표 없이 입력한다.** \`cd my project\`는 인자가 둘로 나뉘어 오류가 난다. \`cd "my project"\`처럼 따옴표로 감싸거나 폴더 이름에 공백 대신 하이픈(\`-\`)과 밑줄(\`_\`)을 쓴다.
- **\`rm -rf\` 대상 경로를 확인하지 않고 실행한다.** 휴지통에 남지 않으므로 실행 전 \`pwd\`와 \`ls\`로 지울 대상을 먼저 확인한다.
- **가상환경을 활성화하지 않고 \`python\`이나 \`pip\`을 실행한다.** \`PATH\`에서 시스템 파이썬이 먼저 잡혀 패키지가 다른 위치에 설치된다. \`which python\`(PowerShell은 \`Get-Command python\`)으로 실제 경로를 확인한다.
- **\`.env\` 파일에 적은 비밀값을 코드나 공개 저장소에 그대로 올린다.** \`.env\`는 로컬에만 두고, 팀원에게는 값 없는 예시 파일(\`.env.example\`)만 공유한다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "현재 작업 디렉터리가 `/home/dev/app/src`일 때, 상대 경로 `../data/raw.csv`가 가리키는 경로는?",
      choices: [
        "`/home/dev/app/src/data/raw.csv`",
        "`/home/dev/data/raw.csv`",
        "`/home/dev/app/data/raw.csv`",
        "`/data/raw.csv`",
      ],
      answer: 2,
      explanation: "`..`은 부모 폴더로 한 단계 올라가므로 `/home/dev/app/src`에서 `..`은 `/home/dev/app`이 되고, 그 아래 `data/raw.csv`를 붙이면 `/home/dev/app/data/raw.csv`다. `/home/dev/app/src/data/raw.csv`는 `./data/raw.csv`의 결과이고, `/home/dev/data/raw.csv`는 두 단계 올라간 `../../data/raw.csv`이며, `/data/raw.csv`는 루트에서 시작하는 절대 경로다.",
    },
    {
      key: "c2",
      question: "파이썬 가상환경(`.venv`)을 활성화한 뒤 터미널에 `python`을 입력하면 시스템 파이썬 대신 가상환경의 파이썬이 실행되는 이유는?",
      choices: [
        "시스템 파이썬 실행 파일이 자동으로 삭제되기 때문이다",
        "가상환경이 현재 폴더의 모든 `.py` 파일을 시스템 폴더로 옮기기 때문이다",
        "셸이 폴더 이름의 알파벳 순서로 실행 파일을 고르기 때문이다",
        "가상환경의 실행 파일 폴더가 환경 변수 `PATH`의 맨 앞에 추가되기 때문이다",
      ],
      answer: 3,
      explanation: "셸은 `PATH`에 나열된 폴더를 왼쪽부터 순서대로 검색한다. 가상환경을 활성화하면 `.venv/bin`(Windows는 `.venv\\Scripts`)이 `PATH` 맨 앞에 붙어 시스템 파이썬보다 먼저 선택된다. 시스템 파이썬을 삭제하거나 `.py` 파일을 옮기지 않으며, 알파벳 순이 아니라 `PATH`에 적힌 순서를 따른다.",
    },
    {
      key: "c3",
      question: "`my reports`라는 이름의 폴더로 이동하려는데 `cd my reports`를 실행하자 인자가 너무 많다는 오류가 났다. 올바른 해결 방법은?",
      choices: [
        "`cd \"my reports\"`처럼 경로를 따옴표로 감싸 실행한다",
        "`cd .. my reports`처럼 부모 경로를 앞에 덧붙인다",
        "`mkdir my reports`로 폴더를 새로 만든다",
        "`rm my reports`로 폴더 이름의 공백을 제거한다",
      ],
      answer: 0,
      explanation: "셸은 공백을 인자 구분자로 해석하므로 공백이 들어간 경로는 따옴표로 묶어 하나의 인자로 전달한다. `cd .. my reports`는 공백으로 나뉜 인자가 더 늘어나고, `mkdir my reports`는 `my`와 `reports` 폴더 두 개를 만들며, `rm`은 공백 제거가 아니라 삭제 명령이다.",
    },
    {
      key: "c4",
      question: "터미널에서 임시 출력 폴더 `build`를 정리하려고 한다. 실수로 중요한 파일을 지우는 사고를 줄이는 가장 안전한 절차는?",
      choices: [
        "루트 폴더로 이동해 `rm -rf *`를 실행한다",
        "확인 없이 `rm -rf build`를 먼저 실행한 뒤 휴지통에서 내용을 점검한다",
        "`mv build /`로 폴더를 루트로 옮긴 뒤 이름을 바꾼다",
        "`pwd`로 현재 위치를 확인하고 `ls build`로 안의 파일을 점검한 뒤 삭제한다",
      ],
      answer: 3,
      explanation: "터미널의 `rm`은 휴지통을 거치지 않고 즉시 삭제하므로 `pwd`와 `ls`로 위치와 내용을 먼저 확인하는 것이 안전하다. 루트에서 `rm -rf *`를 실행하면 시스템 파일 전체가 위험하고, `rm`으로 지운 파일은 휴지통에 남지 않으며, `mv build /`는 삭제가 아니라 이동 시도다.",
    },
    {
      key: "c5",
      question: "Windows PowerShell과 macOS·Linux의 `bash`/`zsh`에서 환경 변수 `PATH` 값을 출력하는 명령의 짝으로 옳은 것은?",
      choices: [
        "PowerShell: `echo $PATH` / bash·zsh: `echo $env:PATH`",
        "PowerShell: `pwd PATH` / bash·zsh: `ls PATH`",
        "PowerShell: `echo $env:PATH` / bash·zsh: `echo $PATH`",
        "PowerShell: `cd $PATH` / bash·zsh: `cat $PATH`",
      ],
      answer: 2,
      explanation: "PowerShell은 환경 변수 앞에 `$env:`를 붙여 `echo $env:PATH`로 출력하고, `bash`/`zsh`는 `$PATH`를 써 `echo $PATH`로 출력한다. 두 표기를 반대로 쓰면 빈 값이 나오며, `pwd`·`ls`·`cd`·`cat`은 각각 현재 폴더 출력, 목록 조회, 이동, 파일 내용 출력 명령이다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
parts = ["home", "min", "project", "src"]
for step in ["..", "data", ".", "..", "models", "v1"]:
    if step == ".":
        continue
    elif step == "..":
        parts.pop()
    else:
        parts.append(step)
print("/" + "/".join(parts))
`,
      expected: "/home/min/project/models/v1",
      explanation: "`..`으로 `src`를 꺼낸 뒤 `data`를 넣고, `.`은 건너뛰며, 다시 `..`으로 `data`를 꺼낸다. 마지막으로 `models`와 `v1`을 붙여 `/home/min/project/models/v1`이 된다.",
    },
    {
      key: "p2",
      code: py`
bins = {"/venv/bin": ["python"], "/usr/bin": ["python", "git"]}
path = "/venv/bin:/usr/bin"
for cmd in ("python", "git", "node"):
    found = next((f"{d}/{cmd}" for d in path.split(":") if cmd in bins.get(d, [])), "NOT_FOUND")
    print(cmd, found)
`,
      expected: "python /venv/bin/python\ngit /usr/bin/git\nnode NOT_FOUND",
      explanation: "`python`은 `PATH` 맨 앞의 `/venv/bin`에서 바로 찾는다. `git`은 `/venv/bin`에 없어 다음 폴더인 `/usr/bin`에서 찾고, `node`는 어느 폴더에도 없어 `NOT_FOUND`가 출력된다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "상대 경로와 절대 경로의 차이를 예를 들어 설명하고, 협업 프로젝트 코드에서 절대 경로 대신 상대 경로를 써야 하는 이유와 비밀 설정을 `.env` 파일로 분리하는 이유를 쓰라.",
      answer: md`
절대 경로는 \`/home/min/project/data/train.csv\`처럼 최상위 루트부터 전체 위치를 적고, 상대 경로는 \`data/train.csv\`나 \`../data/train.csv\`처럼 현재 작업 디렉터리를 기준으로 위치를 적는다. 팀원마다 운영체제와 사용자 폴더 이름이 다르므로 코드에 내 컴퓨터의 절대 경로를 넣으면 다른 환경에서 \`FileNotFoundError\`가 난다. 반면 프로젝트 루트 기준 상대 경로를 쓰면 저장소를 어느 위치에 복제해도 그대로 동작한다. API 키나 비밀번호를 소스 코드 대신 \`.env\` 파일에 분리해 두면 코드가 공유되거나 버전 관리될 때 비밀값이 노출되는 사고를 막고, 환경마다 다른 설정을 코드 수정 없이 바꿀 수 있다.
`,
      keyPoints: [
        "절대 경로(루트 기준)와 상대 경로(현재 작업 디렉터리 기준)의 차이를 예로 들어 설명했다.",
        "다른 컴퓨터·운영체제에서 경로가 깨지지 않도록 프로젝트에 상대 경로를 쓰는 이유를 설명했다.",
        "비밀값 노출 방지와 환경별 설정 분리를 위해 .env 파일을 사용하는 이유를 설명했다.",
      ],
    },
  ],
  references: [
    { title: "GNU Bash Reference Manual", url: "https://www.gnu.org/software/bash/manual/bash.html", note: "POSIX 셸 명령, 경로 확장과 환경 변수 공식 문서 (영문)" },
    { title: "Microsoft Learn — PowerShell 설명서", url: "https://learn.microsoft.com/ko-kr/powershell/", note: "Windows PowerShell 기본 명령과 환경 변수($env:) 안내" },
    { title: "Python 표준 라이브러리 — pathlib (한국어)", url: "https://docs.python.org/ko/3/library/pathlib.html", note: "운영체제에 독립적인 경로 객체 다루기" },
  ],
});
