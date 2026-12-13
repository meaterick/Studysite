import { defineLesson, md, py } from "../../kit";
import exercises from "./labs/git-branches-github";

export default defineLesson({
  id: "git-branches-github",
  title: "브랜치, 충돌 해결과 GitHub 협업",
  tier: "core",
  requires: ["git-basics"],
  goal: "브랜치 포인터와 병합 방식(fast-forward·3-way)을 구분하고, 병합 충돌 표시를 직접 해결하며 원격 저장소(fetch·pull·push)와 Pull Request 협업 절차를 적용한다.",
  why: "혼자 실험할 때도 안정된 main을 보존한 채 새 아이디어를 시험하려면 브랜치가 필수다. 팀 프로젝트와 오픈소스 기여에서는 원격 저장소 동기화, 충돌 해결, Pull Request 코드 리뷰가 표준 작업 단위가 된다.",
  body: md`
### 브랜치는 커밋을 가리키는 이름표다

Git에서 **브랜치(branch)**는 프로젝트 폴더를 통째로 복사하는 것이 아니라, 특정 커밋을 가리키는 **움직이는 포인터(이름표)**다. 현재 내가 작업 중인 브랜치를 가리키는 특수 포인터가 \`HEAD\`다.

- \`git switch -c feat/clean-data\`: 현재 커밋에서 \`feat/clean-data\` 브랜치를 만들고 \`HEAD\`를 옮긴다.
- 새 브랜치에서 커밋하면 \`feat/clean-data\` 포인터만 새 커밋으로 전진하고, \`main\`은 원래 커밋에 안전하게 남는다.
- 작업이 끝나면 \`git switch main\`으로 돌아온 뒤 \`git merge feat/clean-data\`로 합친다.

병합은 두 브랜치의 이력 관계에 따라 두 가지 방식으로 일어난다.

| 병합 방식 | 조건 | 일어나는 일 |
| --- | --- | --- |
| **Fast-forward** | \`main\`에 새 커밋이 없고 \`feat\`만 앞으로 나아감 | 새 커밋을 만들지 않고 \`main\` 포인터만 \`feat\` 위치로 앞으로 옮긴다 |
| **3-way merge** | \`main\`과 \`feat\` 양쪽 모두 새 커밋이 생김 | 공통 조상과 양쪽 끝 커밋 셋을 비교해 새로운 **병합 커밋**을 만든다 |

### 병합 충돌 읽고 해결하기

3-way 병합에서 두 브랜치가 **같은 파일의 같은 줄**을 서로 다르게 고쳤으면 Git은 어느 쪽이 맞는지 자동으로 결정하지 못하고 **충돌(merge conflict)**을 알린다. 충돌은 오류가 아니라 사람이 최종 내용을 고르라는 신호다.

충돌이 난 파일을 열면 Git이 넣은 세 가지 표시가 보인다.

\`\`\`text
lr = 0.01
<<<<<<< HEAD
batch_size = 32
=======
batch_size = 64
>>>>>>> feat/tune
epochs = 10
\`\`\`

- \`<<<<<<< HEAD\`와 \`=======\` 사이: 현재 브랜치(\`HEAD\`)의 내용이다.
- \`=======\`와 \`>>>>>>> feat/tune\` 사이: 합치려는 브랜치(\`feat/tune\`)의 내용이다.

해결 절차는 세 단계로 고정된다.

1. 남길 코드(한쪽 또는 양쪽 조합)를 결정하고 \`<<<<<<<\`, \`=======\`, \`>>>>>>>\` 세 표시 줄을 **모두 지운다**.
2. 테스트나 스크립트를 실행해 문법·동작 오류가 없는지 확인한다.
3. \`git add <해결한 파일>\`로 충돌 해결을 표시한 뒤 \`git commit\`으로 병합을 마무리한다. 병합을 아예 취소하고 싶다면 \`git merge --abort\`를 실행한다.

\`\`\`python
def resolve_first_conflict(text, keep="theirs"):
    out, mode = [], "normal"
    ours, theirs = [], []
    for line in text.splitlines():
        if line.startswith("<<<<<<<"):
            mode, ours, theirs = "ours", [], []
        elif line == "=======":
            mode = "theirs"
        elif line.startswith(">>>>>>>"):
            out.extend(ours if keep == "ours" else theirs)
            mode = "normal"
        elif mode == "ours":
            ours.append(line)
        elif mode == "theirs":
            theirs.append(line)
        else:
            out.append(line)
    return "\n".join(out)

conflict_text = "lr = 0.01\n<<<<<<< HEAD\nbatch_size = 32\n=======\nbatch_size = 64\n>>>>>>> feat/tune\nepochs = 10"
print(resolve_first_conflict(conflict_text, keep="theirs"))
\`\`\`

\`\`\`output
lr = 0.01
batch_size = 64
epochs = 10
\`\`\`

### 원격 저장소: origin, fetch, pull, push

로컬 저장소를 GitHub 같은 원격 저장소와 연결하면 보통 원격 별칭이 **\`origin\`**으로 등록된다.

| 명령 | 하는 일 |
| --- | --- |
| \`git clone <URL>\` | 원격 저장소 전체와 커밋 이력을 내려받고 \`origin\`을 자동 등록한다 |
| \`git fetch origin\` | 원격의 새 커밋 정보만 받아 온다(내 작업 브랜치는 건드리지 않는다) |
| \`git pull origin main\` | \`git fetch\`로 받아 온 뒤 현재 브랜치에 병합한다 |
| \`git push -u origin feat/x\` | 로컬 브랜치를 원격에 올리고 추적 관계를 설정한다 |

원격 저장소에 \`push\`하거나 비공개 저장소를 \`clone\`하려면 본인 인증이 필요하다. GitHub은 계정 비밀번호 인증을 중단했으므로 두 가지 방식 중 하나를 쓴다.

- **HTTPS + PAT(Personal Access Token)**: 계정 비밀번호 대신 권한 범위와 만료 기한을 제한한 토큰을 발급해 자격 증명 관리자(credential helper)에 저장한다.
- **SSH 키**: 내 컴퓨터에서 공개키·비밀키 쌍을 만들고 공개키(\`~/.ssh/id_ed25519.pub\`)만 GitHub에 등록한다. 비밀키(\`id_ed25519\`)는 외부에 절대 공유하지 않는다.

### Fork, Pull Request와 README.md

다른 사람이나 팀의 저장소에 변경을 제안할 때는 **Pull Request(PR)** 절차를 따른다.

1. 쓰기 권한이 없는 공개 저장소라면 내 GitHub 계정으로 **Fork**(복사본 생성)한 뒤 \`clone\`한다. 팀 저장소에 쓰기 권한이 있다면 바로 \`clone\`한다.
2. \`main\`에서 기능 브랜치(\`git switch -c feat/add-metrics\`)를 만들어 작업하고 커밋한다.
3. \`git push -u origin feat/add-metrics\`로 원격에 올린 뒤 GitHub에서 **Pull Request**를 연다.
4. PR 본문에 **변경 목적, 핵심 변경 파일, 테스트 실행 결과**를 적어 리뷰를 받고, 통과하면 \`main\`에 병합한다.

저장소 루트의 **\`README.md\`**는 프로젝트의 첫 화면이다. 최소한 프로젝트 목적 한 줄, 실행 환경 설치 명령(\`pip install -r requirements.txt\`), 재현 실행 명령 세 가지를 담아야 다른 사람과 미래의 자신이 몇 분 안에 코드를 실행할 수 있다.

:::warn 흔한 실수
- **충돌 표시(\`<<<<<<<\`, \`=======\`, \`>>>>>>>\`)를 지우지 않고 커밋한다.** 파이썬 파일이라면 즉시 \`SyntaxError\`가 난다. 커밋 전 \`git diff --check\`로 남은 충돌 표시가 없는지 점검한다.
- **\`main\` 브랜치에 직접 실험 코드를 쌓다가 되돌리기 어려워진다.** 새 기능이나 실험은 항상 \`git switch -c <이름>\`으로 분리한 브랜치에서 시작한다.
- **원격에 이미 공유된 커밋을 \`git push --force\`로 덮어쓴다.** 팀원의 로컬 이력과 충돌이 연쇄로 생긴다. 공유된 브랜치의 실수는 새 되돌리기 커밋을 만드는 \`git revert\`로 고친다.
- **SSH 비밀키나 PAT 토큰을 코드나 채팅에 붙여 넣는다.** 유출이 의심되면 즉시 GitHub 설정에서 해당 키·토큰을 폐기하고 새로 발급한다.
:::
`,
  checks: [
    {
      key: "c1",
      question: "`main`에서 `feat/a` 브랜치를 분기해 커밋 두 개를 쌓았고, 그사이 `main`에는 아무 커밋도 추가되지 않았다. `main`에서 `git merge feat/a`를 실행하면 어떤 일이 일어나는가?",
      choices: [
        "반드시 충돌이 발생해 수동 편집이 필요하다",
        "`main` 포인터가 `feat/a`의 최신 커밋으로 앞으로 이동하는 fast-forward 병합이 일어난다",
        "`feat/a`의 커밋 두 개가 삭제되고 `main`이 초기화된다",
        "원격 저장소에 자동으로 `push`된다",
      ],
      answer: 1,
      explanation: "`main`이 `feat/a`의 직접 조상이므로 새 병합 커밋 없이 `main` 포인터만 앞으로 이동하는 fast-forward 병합이 일어난다. 양쪽이 같은 줄을 다르게 고치지 않았으므로 충돌이 나지 않고, 커밋이 삭제되거나 자동 `push`되지도 않는다.",
    },
    {
      key: "c2",
      question: "`git fetch`와 `git pull`의 차이로 옳은 것은?",
      choices: [
        "`git fetch`는 원격 커밋을 받아 오기만 하고 내 작업 브랜치는 바꾸지 않으며, `git pull`은 받아 온 뒤 현재 브랜치에 병합한다",
        "`git fetch`는 로컬 커밋을 원격에 올리고, `git pull`은 원격 커밋을 내려받는다",
        "`git pull`은 원격 브랜치를 삭제하고, `git fetch`는 새 브랜치를 만든다",
        "두 명령은 완전히 같은 동작을 하며 이름만 다르다",
      ],
      answer: 0,
      explanation: "`git fetch`는 원격 추적 브랜치 정보만 갱신해 작업 폴더를 안전하게 유지하고, `git pull`은 `fetch` 뒤에 병합(또는 리베이스)까지 수행한다. 로컬 커밋을 올리는 명령은 `git push`이며, 브랜치 삭제나 생성과는 무관하다.",
    },
    {
      key: "c3",
      question: "병합 충돌이 발생한 파일을 열어 남길 코드를 선택한 뒤, 병합을 올바르게 끝내는 다음 절차는?",
      choices: [
        "충돌 표시 줄을 남겨 둔 채 `git push --force`를 실행한다",
        "파일을 삭제하고 저장소를 다시 `git init`한다",
        "`<<<<<<<`, `=======`, `>>>>>>>` 표시를 모두 지우고 동작을 확인한 뒤 `git add`와 `git commit`을 실행한다",
        "`git clone`으로 새 폴더에 저장소를 다시 받는다",
      ],
      answer: 2,
      explanation: "충돌 표시 세 줄을 모두 제거하고 코드가 정상 동작하는지 확인한 뒤 `git add`로 해결을 표시하고 `git commit`으로 병합 커밋을 완료해야 한다. 표시를 남기면 문법 오류가 나고, `git push --force`·`git init`·`git clone`은 충돌 해결 절차가 아니다.",
    },
    {
      key: "c4",
      question: "이미 팀원들과 원격 `main` 브랜치에 공유한 커밋에서 버그를 발견했다. 협업 이력을 망가뜨리지 않고 되돌리는 가장 안전한 방법은?",
      choices: [
        "`.git` 폴더를 지우고 새 저장소로 다시 올린다",
        "`git reset --hard HEAD~1` 후 `git push --force`로 이력을 덮어쓴다",
        "버그가 있는 커밋의 변경을 반대로 적용하는 새 커밋을 만드는 `git revert`를 쓰고 `git push`한다",
        "`.gitignore`에 해당 파일을 추가하면 과거 커밋이 사라진다",
      ],
      answer: 2,
      explanation: "`git revert`는 기존 커밋 이력을 유지하면서 반대 변경을 담은 새 커밋을 추가하므로 팀원의 로컬 저장소와 충돌하지 않는다. `push --force`나 `.git` 삭제는 공유 이력을 깨뜨리고, `.gitignore`는 이미 커밋된 이력을 지우지 못한다.",
    },
    {
      key: "c5",
      question: "GitHub 원격 저장소에 SSH 키로 인증을 설정할 때, GitHub 계정 설정에 등록해야 하는 파일은?",
      choices: [
        "비밀키 파일(`id_ed25519`)",
        "공개키 파일(`id_ed25519.pub`)",
        "프로젝트의 `.env` 파일",
        "로컬 `.git/HEAD` 파일",
      ],
      answer: 1,
      explanation: "SSH 인증에서는 공개키(`.pub`)만 GitHub에 등록하고, 비밀키(`id_ed25519`)는 내 컴퓨터에만 안전하게 보관한다. `.env`는 애플리케이션 비밀 설정 파일이고 `.git/HEAD`는 현재 체크아웃된 브랜치 참조 파일이다.",
    },
  ],
  exercises,
  predicts: [
    {
      key: "p1",
      code: py`
parents = {"c1": None, "c2": "c1", "c3": "c2", "c4": "c2"}
def chain(c):
    res = []
    while c is not None:
        res.append(c)
        c = parents[c]
    return res

print("c2" in chain("c3"))
print("c3" in chain("c4"))
`,
      expected: "True\nFalse",
      explanation: "`c3`의 조상 사슬은 `['c3', 'c2', 'c1']`이므로 `c2`가 포함된다(fast-forward 가능). 반면 `c4`의 조상 사슬은 `['c4', 'c2', 'c1']`이라 `c3`가 없어 3-way 병합이 필요하다.",
    },
    {
      key: "p2",
      code: py`
lines = [
    "x = 1",
    "<<<<<<< HEAD",
    "y = 2",
    "=======",
    "y = 3",
    ">>>>>>> feat",
]
markers = [l for l in lines if l.startswith(("<<<<<<<", "=======", ">>>>>>>"))]
print(len(markers), markers[0].split()[1])
`,
      expected: "3 HEAD",
      explanation: "충돌 구간 하나에는 시작(`<<<<<<<`), 구분(`=======`), 끝(`>>>>>>>`) 표시가 총 3줄 들어가며, 시작 표시 뒤에는 현재 브랜치인 `HEAD`가 적힌다.",
    },
  ],
  descriptive: [
    {
      key: "d1",
      question: "Fast-forward 병합과 3-way 병합이 각각 어떤 상황에서 일어나는지 설명하고, 병합 충돌이 발생했을 때 해결부터 커밋까지의 절차를 단계별로 쓰라.",
      answer: md`
Fast-forward 병합은 기준 브랜치(\`main\`)가 작업 브랜치(\`feat\`)의 직접 조상일 때, 즉 분기 이후 기준 브랜치에 새 커밋이 없을 때 일어난다. 이때는 새 커밋을 만들지 않고 기준 브랜치 포인터만 작업 브랜치 끝으로 옮긴다. 반면 두 브랜치 모두에 새 커밋이 쌓여 이력이 갈라졌다면 공통 조상과 양쪽 끝 커밋을 비교하는 3-way 병합이 일어나며 병합 커밋이 새로 생성된다. 두 브랜치가 같은 파일의 같은 줄을 다르게 고쳐 충돌이 나면, 첫째 파일을 열어 \`<<<<<<<\`, \`=======\`, \`>>>>>>>\` 사이의 양쪽 내용을 비교해 남길 코드를 정한다. 둘째 세 표시 줄을 모두 지우고 코드가 정상 동작하는지 테스트한다. 셋째 \`git add\`로 해결을 표시하고 \`git commit\`으로 병합을 마무리한다.
`,
      keyPoints: [
        "Fast-forward(기준 브랜치에 새 커밋 없음, 포인터 이동)와 3-way(양쪽 분기, 병합 커밋 생성)의 조건과 차이를 설명했다.",
        "충돌 표시 세 줄 제거, 코드 선택·동작 확인, git add와 git commit 순서를 단계별로 썼다.",
      ],
    },
  ],
  references: [
    { title: "Pro Git 2판 (한국어) — 3장 Git 브랜치", url: "https://git-scm.com/book/ko/v2/Git-%EB%B8%8C%EB%9E%9C%EC%B9%98-%EB%B8%8C%EB%9E%9C%EC%B9%98%EB%9E%80-%EB%AC%B4%EC%97%87%EC%9D%B8%EA%B0%80", note: "브랜치 포인터, fast-forward와 3-way 병합, 충돌 해결" },
    { title: "GitHub Docs — About pull requests", url: "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests", note: "Fork, 브랜치, Pull Request 협업 흐름 (영문)" },
    { title: "GitHub Docs — Connecting to GitHub with SSH", url: "https://docs.github.com/en/authentication/connecting-to-github-with-ssh", note: "SSH 공개키 등록 및 인증 안내 (영문)" },
  ],
});
