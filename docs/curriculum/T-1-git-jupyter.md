<!-- npm run docs:generate가 만든 문서입니다. 이 파일 대신 src/content를 고치십시오. -->
# T-1 터미널, Git과 재현 가능한 노트북

[전체 목차](README.md) · 트랙 T 개발 도구 · [모듈 원본](../../src/content/modules/git-jupyter/index.ts)

터미널 경로와 환경 변수, Git 커밋·브랜치·충돌 해결과 PR 협업, 노트북 실행 순서와 시드·환경·데이터 해시로 결과 재현하기

## 목표 문제

아무것도 설치하거나 써 본 적 없는 상태에서 출발해 프로젝트를 안전하게 관리하고 재현하는 기본 작업 흐름을 세운다. 터미널에서 상대 경로와 `PATH`·`.env`를 다루고, Git으로 관련된 변경만 커밋하며 브랜치·병합 충돌·Pull Request로 협업한다. 노트북에서는 숨은 상태를 피하기 위해 커널 초기화 후 처음부터 실행하고, 코드 커밋 해시·패키지 버전·데이터 해시·시드를 함께 남겨 다른 환경에서도 같은 결과를 다시 얻는다. Python 종합 과제와 캡스톤([7-1 신뢰할 수 있는 실험 절차](7-1-capstone-project.md#lesson-research-methods))의 실험 관리도 이 절차를 따른다.

## 학습 목표

- 상대·절대 경로와 기본 셸 명령, 환경 변수 PATH와 .env 분리의 원리를 설명한다.
- 작업 폴더·스테이징 영역·저장소의 관계를 설명하고, 커밋 메시지와 .gitignore로 변경 이력을 관리한다.
- 브랜치 포인터와 병합 방식(fast-forward·3-way)을 구분하고, 병합 충돌 해결과 Pull Request 협업을 수행한다.
- 노트북의 숨은 상태를 피하고, 시드·환경·데이터 해시를 기록해 같은 결과를 다시 얻는다.

## 완료 점검

상대 경로·.gitignore·충돌 해결·노트북 순차 실행 점검 도구를 완성하고, 초기화 후 전체 실행으로 재현성을 확인했다.

## 레슨

| 순서 | 레슨 | 구분 | 예상 시간 | 개념 |
| ---: | --- | --- | ---: | --- |
| 1 | [터미널과 파일 경로 기초](#lesson-terminal-cli-basics) | 핵심 | 40분 | — |
| 2 | [Git과 버전 관리](#lesson-git-basics) | 핵심 | 25분 | — |
| 3 | [브랜치, 충돌 해결과 GitHub 협업](#lesson-git-branches-github) | 핵심 | 40분 | — |
| 4 | [Jupyter Notebook과 재현 가능한 실행](#lesson-notebooks-reproducibility) | 핵심 | 35분 | — |

## 핵심 레슨

<a id="lesson-terminal-cli-basics"></a>

### 1. 터미널과 파일 경로 기초

핵심 · 40분 · [본문 원본](../../src/content/modules/git-jupyter/terminal-cli-basics.ts) · [실습 원본](../../src/content/modules/git-jupyter/labs/terminal-cli-basics.ts)

**학습 목표:** 터미널 프롬프트와 현재 작업 디렉터리의 구조를 설명하고, 상대·절대 경로와 기본 파일 명령·환경 변수 PATH·.env의 동작을 판별한다.

**쓰이는 곳:** Git, 파이썬 가상환경, 패키지 설치, Jupyter 실행은 모두 터미널 명령으로 시작한다. 폴더 위치와 경로 표기, 환경 변수 PATH의 원리를 익혀 두면 파일이나 명령을 찾지 못하는 초기 오류를 빠르게 진단할 수 있다.

**본문 절:** 터미널, 셸, 프롬프트 · 상대 경로와 절대 경로 · 기본 파일 명령과 운영체제별 차이 · 환경 변수, PATH와 .env

**구성:** 확인 문제 5 · 출력 예측 2 · 서술형 1 · 실습 2 · 코드 셀 2

**실습**

- `ex1` 상대·절대 경로 해석기
- `ex2` .env 설정 읽기와 PATH 명령 탐색

**서술형**

- `d1` 상대 경로와 절대 경로의 차이를 예를 들어 설명하고, 협업 프로젝트 코드에서 절대 경로 대신 상대 경로를 써야 하는 이유와 비밀 설정을 `.env` 파일로 분리하는 이유를 쓰라.

**참고 자료**

- [GNU Bash Reference Manual](https://www.gnu.org/software/bash/manual/bash.html) — POSIX 셸 명령, 경로 확장과 환경 변수 공식 문서 (영문)
- [Microsoft Learn — PowerShell 설명서](https://learn.microsoft.com/ko-kr/powershell/) — Windows PowerShell 기본 명령과 환경 변수($env:) 안내
- [Python 표준 라이브러리 — pathlib (한국어)](https://docs.python.org/ko/3/library/pathlib.html) — 운영체제에 독립적인 경로 객체 다루기

<a id="lesson-git-basics"></a>

### 2. Git과 버전 관리

핵심 · 25분 · [본문 원본](../../src/content/modules/git-jupyter/git-basics.ts) · [실습 원본](../../src/content/modules/git-jupyter/labs/git-basics.ts)

**학습 목표:** 작업 폴더·스테이징 영역·저장소의 관계를 설명하고, 변경을 기록·비교·되돌리는 Git 명령의 흐름과 .gitignore로 저장소에 넣지 않을 파일을 정한다.

**쓰이는 곳:** 실험 코드는 계속 바뀌므로 어떤 결과가 어떤 코드에서 나왔는지 기록하지 않으면 재현할 수 없다. 커밋에 코드와 설정을 함께 남기면 몇 주 뒤에도 결과를 낸 정확한 버전으로 돌아갈 수 있고, 협업 프로젝트와 캡스톤([7-1 핵심 논문과 캡스톤 설계](7-1-capstone-project.md#lesson-capstone-design))도 이 방식으로 관리한다.

**본문 절:** Git이 하는 일 · 세 영역과 커밋 · 기본 명령 · 좋은 커밋 · 브랜치와 협업 미리보기 · 저장소에 넣지 않을 파일: .gitignore

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 그림 1

**실습**

- `ex1` git status 읽기와 .gitignore 규칙

**서술형**

- `d1` `git add`, `git commit`, `git push`가 각각 무엇을 하는지 순서대로 설명하고, 커밋 메시지에 '무엇을 왜' 바꿨는지 적는 이유를 실험 기록의 관점에서 설명하라.

**참고 자료**

- [Pro Git 2판 (한국어)](https://git-scm.com/book/ko/v2) — 2장 Git의 기초, 3장 브랜치
- [GitHub Docs — Ignoring files](https://docs.github.com/en/get-started/git-basics/ignoring-files) — .gitignore 작성법 (영문)

<a id="lesson-git-branches-github"></a>

### 3. 브랜치, 충돌 해결과 GitHub 협업

핵심 · 40분 · [본문 원본](../../src/content/modules/git-jupyter/git-branches-github.ts) · [실습 원본](../../src/content/modules/git-jupyter/labs/git-branches-github.ts)

**학습 목표:** 브랜치 포인터와 병합 방식(fast-forward·3-way)을 구분하고, 병합 충돌 표시를 직접 해결하며 원격 저장소(fetch·pull·push)와 Pull Request 협업 절차를 적용한다.

**쓰이는 곳:** 혼자 실험할 때도 안정된 main을 보존한 채 새 아이디어를 시험하려면 브랜치가 필수다. 팀 프로젝트와 오픈소스 기여에서는 원격 저장소 동기화, 충돌 해결, Pull Request 코드 리뷰가 표준 작업 단위가 된다.

**본문 절:** 브랜치는 커밋을 가리키는 이름표다 · 병합 충돌 읽고 해결하기 · 원격 저장소: origin, fetch, pull, push · Fork, Pull Request와 README.md

**구성:** 확인 문제 5 · 출력 예측 2 · 서술형 1 · 실습 2 · 코드 셀 1

**실습**

- `ex1` 병합 충돌 블록 파싱과 해결
- `ex2` 브랜치 병합 방식 판별(Fast-Forward vs 3-way)

**서술형**

- `d1` Fast-forward 병합과 3-way 병합이 각각 어떤 상황에서 일어나는지 설명하고, 병합 충돌이 발생했을 때 해결부터 커밋까지의 절차를 단계별로 쓰라.

**참고 자료**

- [Pro Git 2판 (한국어) — 3장 Git 브랜치](https://git-scm.com/book/ko/v2/Git-%EB%B8%8C%EB%9E%9C%EC%B9%98-%EB%B8%8C%EB%9E%9C%EC%B9%98%EB%9E%80-%EB%AC%B4%EC%97%87%EC%9D%B8%EA%B0%80) — 브랜치 포인터, fast-forward와 3-way 병합, 충돌 해결
- [GitHub Docs — About pull requests](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests) — Fork, 브랜치, Pull Request 협업 흐름 (영문)
- [GitHub Docs — Connecting to GitHub with SSH](https://docs.github.com/en/authentication/connecting-to-github-with-ssh) — SSH 공개키 등록 및 인증 안내 (영문)

<a id="lesson-notebooks-reproducibility"></a>

### 4. Jupyter Notebook과 재현 가능한 실행

핵심 · 35분 · [본문 원본](../../src/content/modules/git-jupyter/notebooks-reproducibility.ts) · [실습 원본](../../src/content/modules/git-jupyter/labs/notebooks-reproducibility.ts)

**학습 목표:** 노트북의 기본 셀 조작과 커널 실행 순서가 결과에 주는 영향을 설명하고, 처음부터 다시 실행·시드 고정·환경과 데이터 기록으로 같은 결과를 다시 얻는다.

**쓰이는 곳:** 실험 결과는 다른 사람이 같은 코드를 실행해 같은 숫자를 얻을 수 있을 때 근거가 된다. 이 사이트의 과제는 '실행 환경 초기화 후 전체 실행'으로 재현되는지 확인하며, 모델 비교([4-3 교차검증, 시계열 검증, 하이퍼파라미터 탐색](4-3-generalization.md#lesson-cross-validation))와 연구 보고([7-1 신뢰할 수 있는 실험 절차](7-1-capstone-project.md#lesson-research-methods))도 여러 시드의 결과로 판단한다.

**본문 절:** 노트북, 셀 조작과 커널 · 숨은 상태 · 난수와 시드 · 환경과 데이터 기록 · 이 사이트와 Colab

**구성:** 확인 문제 5 · 출력 예측 1 · 서술형 1 · 실습 1 · 코드 셀 3

**실습**

- `ex1` 시드로 재현되는 데이터 분할

**서술형**

- `d1` 내 컴퓨터에서 잘 돌던 노트북을 동료가 실행했더니 숫자가 다르게 나오거나 오류가 났다. 원인이 될 수 있는 것을 세 가지 들고, 각각을 막는 방법을 설명하라.

**참고 자료**

- [Google Colab 소개](https://colab.research.google.com/notebooks/intro.ipynb) — 셀 실행, GPU 런타임 설정
- [NumPy — Random Generator](https://numpy.org/doc/stable/reference/random/generator.html) — default_rng로 시드를 가진 생성기 만들기 (영문)
- [Python 표준 라이브러리 — hashlib (한국어)](https://docs.python.org/ko/3/library/hashlib.html) — SHA-256 해시 계산

## 백지 복습

1. 상대 경로와 절대 경로의 차이를 예를 들어 쓰고, 가상환경 활성화 시 `PATH`가 어떻게 바뀌는지 설명하라.
2. `git add`, `git commit`, `git push`의 역할과 스테이징 영역이 필요한 이유를 설명하라.
3. Fast-forward 병합과 3-way 병합의 차이와, 병합 충돌 표시(`<<<<<<<`, `=======`, `>>>>>>>`)를 해결하는 절차를 쓰라.
4. 노트북에서 숨은 상태가 생기는 원인과, 같은 결과를 다시 얻기 위해 결과와 함께 기록할 네 가지를 쓰라.

## 과제: 재현 가능한 Git·노트북 점검 도구

저장 키 `git-workflow-repro` · 자기 점검 · [과제 원본](../../src/content/modules/git-jupyter/assignment.ts)

터미널 경로, `.gitignore` 비밀값 방어, Git 병합 충돌 해결, 노트북 실행 순서와 재현성 검증을 하나의 자동 점검 도구로 완성합니다. 모든 코드는 브라우저의 Python 표준 라이브러리로 실행됩니다.

**핵심** 단계 세 개(비밀값·무시 규칙 점검, 병합 충돌 해결기, 노트북 재현성 검사기)를 먼저 완료하고, **보충** 단계에서 프로젝트 운영 체크리스트를 정리합니다. 마지막으로 "실행 환경 초기화" 후 "전체 실행"으로 처음부터 같은 결과가 나오는지 스스로 확인합니다.

### 요구사항

- `filter_staged_files`가 `.gitignore` 규칙에 해당하는 파일과 민감한 비밀 파일(`.env`, `*.pem`, `id_ed25519`)을 안전하게 구분해 경고한다.
- `resolve_merge_text`가 충돌 표시(`<<<<<<<`, `=======`, `>>>>>>>`)를 완전히 제거하고 지정한 전략(`ours`/`theirs`)대로 병합 결과를 만든다.
- `audit_notebook`이 셀의 `execution_count`가 오름차순인지와 `seed`·데이터 해시 기록 여부를 판정한다.
- 실행 환경을 초기화한 뒤 전체 실행했을 때 모든 자동 테스트가 통과한다.

### 항목

| 항목 | 구분 | 셀 |
| --- | --- | --- |
| 커밋 전 .gitignore와 비밀값 점검 | 핵심 | 코드 `guard-code` |
| 병합 충돌 정리와 검증 | 핵심 | 코드 `conflict-code` |
| 노트북 실행 순서와 재현 기록 검사 | 핵심 | 코드 `repro-code` |
| 협업·재현 프로젝트 점검 보고서 | 보충 | 답안 `checklist-answer`(최소 180자) |

### 자기 점검 기준

| 기준 | 확인 내용 |
| --- | --- |
| 스테이징·비밀값 점검 | 비밀 파일(`.env`, `.pem`, `id_ed25519`)과 폴더/와일드카드 `.gitignore` 규칙을 정확히 분리한다. |
| 병합 충돌 해결기 | 충돌 표시 세 줄을 모두 제거하고 `ours`/`theirs` 선택과 해결 개수를 정확히 반환한다. |
| 노트북 재현성 검사 | 코드 셀 실행 번호의 `[1..k]` 순차성과 출력 정리·커밋·시드·데이터 해시 기록을 검증한다. |
| 운영 체크리스트 정리 | 비밀값 대응, 브랜치·PR 규칙, 재현성 점검 항목을 구체적 근거와 함께 정리한다. |

### 자동 테스트

- `guard`: 비밀 파일 차단과 .gitignore 폴더·패턴 일치
- `conflict`: 다중 충돌 구간 해결 및 표시 제거
- `repro`: 노트북 실행 번호 순차성과 재현 메타데이터 판정

### 선택 심화 문제

- `ch1` 실험 메타데이터 해시 지문 생성기
