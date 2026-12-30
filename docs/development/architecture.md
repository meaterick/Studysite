# 기술 구조와 저장소 지도

[문서 홈](../README.md) · [사이트 동작](site-guide.md)

## 스택

- Next.js 16 (App Router, Server Actions, Turbopack)
- TypeScript, Tailwind CSS 4
- 데이터는 서버의 `DATA_DIR`(기본 `data/`)에 둡니다. 계정·학습 기록·콩 마을·오류 제보·운영 설정은 SQLite DB
  `aegis.db`에, 과제 작업 공간 초안은 `drafts/<사용자 id>/<과제 키>.json`에 저장합니다. 초안이 없으면
  `src/lib/submissionStore.ts`가 이전 방식으로 제출한 마지막 노트북(`uploads/<제출 id>/`)을 읽습니다.
  브라우저에만 저장하는 것과 계정을 삭제할 때 지우는 범위는 [데이터 저장소](../operations/data.md)에 정리했습니다.
- 학습 코드는 학습자의 브라우저에서만 실행합니다. Python은 Pyodide 워커(`public/pyodide-worker.js`)가, C는 Clang으로 WebAssembly를 만들어 돌리는 워커(`public/c-worker.js`)가 맡습니다.
  C 프로그램에는 `src/lib/cRuntime.ts`를 함께 연결해 메모리를 잘못 쓴 줄을 찾고, 키보드 입력과 파일은 워커의 메모리에서 흉내 냅니다.
  JavaScript는 실행할 때마다 새로 여는 워커(`public/js-worker.js`)가, 화면이 있는 HTML·CSS·JavaScript는 출처가 없는 프레임(`public/web-sandbox.html`)이 맡습니다. 두 파일은 `src/lib/jsHarness.ts`의 실행 코드를 받아 돌리는 껍데기이고, 프레임에는 이 사이트의 쿠키·저장소·화면에 닿을 권한이 없습니다.
  Python 코드 셀은 페이지에서 하나의 이름공간을, 과제 작업 공간은 과제마다 별도의 이름공간을 씁니다. C와 웹 셀은 셀마다 따로 실행합니다. 웹 프로젝트는 모든 셀을 이어 한 화면으로 열고, C 프로젝트는 모든 셀을 함께 컴파일해 한 프로그램으로 실행합니다.
  화면은 모든 언어를 `src/lib/codeRuntime.ts`로 똑같이 다룹니다. C 컴파일러(약 22MB)는 C 셀이나 실습을 처음 실행할 때 내려받고, 브라우저가 1년 동안 보관합니다.
  코드 편집기(CodeMirror 6, `src/components/editor/`)는 사이트의 스크립트에 들어 있어 외부 주소에서 받지 않습니다.
- 남용 방지: 계정별 요청 빈도 제한(학습 기록·작업 공간 저장·오류 제보·콩 마을)과 IP별 검색 제한(`src/lib/rateLimit.ts`),
  디스크 여유 512MB 미만이면 큰 쓰기 거절(`src/lib/diskGuard.ts`), Content-Security-Policy.
  화면에는 요청마다 새로 만드는 정책(`src/proxy.ts`)을, 그 밖의 응답에는 `next.config.ts`의 정책을 붙입니다.
  학습 코드의 실행 환경을 제한하기 위해, Python·C 워커는 고정한 버전의 실행기를 받는 주소 외의 네트워크 요청·스크립트 로드·하위 워커 생성이 막혀 있고, JavaScript 워커와 화면 프레임은 모든 네트워크 연결이 막혀 있습니다(`next.config.ts`의 CSP). 실행기의 버전을 올릴 때는 워커 파일과 CSP를 함께 바꿉니다. `test:security:http`가 두 곳이 같은지 확인합니다.
  JavaScript 워커와 화면 프레임은 브라우저가 하루 동안 보관하므로, 두 파일이나 그 응답 헤더를 바꾸면 `src/lib/jsRunner.ts`의 주소 끝 번호를 올립니다.
  코딩 실습과 본문 코드 셀에서 고친 코드는 브라우저 IndexedDB에만 저장되고, 서버에는 채점 결과(통과 항목 수)와 힌트 사용 기록만 남습니다.

## 콘텐츠가 화면이 되는 과정

1. 모듈 원본(`src/content/modules/<slug>/`)은 `defineModule`·`defineLesson`·`defineExercises`·`defineAssignment`(`src/content/kit.ts`)로 작성한 상수입니다. 본문은 `md` 태그, 코드는 `py`·`c`·`js`·`html`·`css` 태그로 써서 백슬래시를 그대로 둡니다.
2. `src/content/course.ts`가 빌드 때 원본을 화면용 구조로 바꿉니다. 모듈 번호("2-3", "X-1")를 붙이고, 본문을 블록으로 파싱하며(`src/content/markdown.ts`), `[[lesson:id]]` 참조를 "모듈 번호 + 레슨 제목" 링크로 바꾸고, 본문 분량과 문항 수로 예상 학습 시간을 계산합니다. 레슨 사이의 선수관계는 개념의 선수관계(`src/content/curriculum/concepts.ts`)에서 계산합니다.
3. 레슨 화면(`/learn/[field]/[module]/[lesson]`)은 본문을 서버에서 그리고, `src/components/lesson/SplitLessonWorkspace.tsx`가 본문과 워크벤치(코딩 실습·출력 예측·확인 문제·자유 실행)를 나란히 놓습니다. 프로젝트 화면은 `src/components/assignment/ProjectPage.tsx`가 맡습니다.
4. 진행 규칙(진도, 레슨 완료, 모듈 완료)은 `src/lib/study.ts` 한곳에 있어 학습자 화면, 서버 액션, 운영자 통계가 같은 함수를 씁니다.
5. 정답·해설·모범답안·모범 코드는 활동별 공개 조건에 따라 내려보냅니다. 과제의 자기 점검 기준은 작업 공간에 표시합니다.

## 화면을 가볍게 유지하는 규칙

서버 컴포넌트가 가져온 클라이언트 컴포넌트는 그 화면에 그리지 않아도 스크립트에 들어갑니다. 페이지와 API 라우트는 따로 묶이므로, 둘이 같은 파일을 가져오면 서버가 그 파일을 두 번 읽습니다. 그래서 다음을 지킵니다.

- **화면 이동 링크는 `src/components/Link.tsx`를 씁니다.** `next/link`를 그대로 쓰면 화면에 보이는 링크마다 서버에 요청이 나가 레슨 하나를 여는 부담이 두 배가 됩니다. ESLint가 확인합니다.
- **조작하는 그림은 `src/components/diagrams/lazy.tsx`를 거쳐 등록합니다.** `index.tsx`가 직접 가져오면 실험이 없는 레슨도 모든 실험의 스크립트를 받습니다. 크게 보기 단추가 있는 그림의 틀(`src/components/DiagramFigure.tsx`)도 같은 이유로 `diagrams/` 밖에 둡니다. `test:curriculum`이 확인합니다.
- **한 줄 글만 그리는 화면은 `src/components/Inline.tsx`를, 언어 이름만 필요한 화면은 `src/lib/codeLabels.ts`를 씁니다.** `MarkdownBlocks.tsx`와 `src/lib/codeRuntime.ts`는 코드 셀과 실행 도구를 함께 가져옵니다.
- **번역은 필요한 만큼만 읽습니다.** 실험의 문구는 그 실험이 있는 화면에서만 받고, 학습 자료의 번역은 여는 레슨의 파일만 읽습니다. 한국어 화면은 번역을 받지 않습니다. 구조와 갱신 방법은 [다국어 화면과 번역](translation.md)에 있습니다.
- **API 라우트는 학습 자료(`src/content/course.ts`, `catalog.ts`)를 직접 가져오지 않습니다.** 페이지가 읽어 둔 것을 `src/lib/sharedSearch.ts`로 함께 씁니다. 직접 가져오면 학습 자료 전체가 메모리에 한 벌 더 올라갑니다.

## 휴대폰 화면 규칙

화면은 세 폭에서 바뀝니다.

| 폭 | 바뀌는 것 |
| --- | --- |
| 1,024px(`lg`) 미만 | 레슨의 본문과 워크벤치, 프로젝트의 본문과 목차를 한 번에 하나만 보이고 화면 아래에서 전환합니다. |
| 768px(`md`) 미만 | 메뉴가 머리글에서 화면 아래(`MobileTabBar.tsx`)로 옮겨 가고, 창(`Modal.tsx`)은 아래에서 올라오며, 편집기의 긴 줄은 다음 줄로 이어집니다. |
| 640px(`sm`) 미만 | 카드 목록은 한 상자 안의 줄(`.phone-list`), 여러 열의 표는 항목별로 묶은 줄(`.stack-table`)이 되고, 코드·그림·표는 화면 끝까지 넓어집니다(`.bleed`). |

새 화면을 만들거나 고칠 때는 다음을 지킵니다. 클래스는 모두 `src/app/globals.css`에 있습니다.

- **누르는 요소는 터치 기기에서 높이 40px 이상으로 둡니다.** `.btn`, `.chip`, `.tab`은 저절로 커집니다. 따로 만든 요소는 `pointer-coarse:`로 키웁니다.
- **가장 작은 글자는 `text-2xs`입니다.** 넓은 화면에서 11px, 휴대폰과 터치 기기에서 12px입니다. 입력란의 글자는 터치 기기에서 16px입니다. 아이폰은 그보다 작은 입력란을 누르면 화면을 확대합니다.
- **화면 전체가 옆으로 밀리지 않게 합니다.** 줄일 수 없는 표, 수식, 메뉴는 `.scroll-x`로 감싸 그 안에서만 넘깁니다. 넘길 내용이 남은 쪽에는 그늘이 보입니다.
- **표에서 낱말을 가운데에서 끊지 않습니다.** 레슨 본문의 표(`.lesson-table`)는 화면보다 넓으면 첫 열을 붙여 둔 채 옆으로 넘기고, 긴 이름과 주소는 빗금이나 점 뒤, 대문자 앞에서만 줄을 바꿉니다(`src/lib/codeShape.ts`의 `breakable`). 실험 안의 표는 머리칸에 `diagrams/controls.tsx`의 `thClass`를 씁니다.
- **새 실험은 폭 330 안팎으로 그립니다.** 조작하는 그림은 화면 폭에 맞춰 줄어들므로, 넓게 그리면 글자를 읽을 수 없습니다. `DiagramFrame.tsx`의 `NARROW`를 틀에 넘기면 넓은 화면에서도 지나치게 커지지 않습니다. 조작하지 않는 넓은 그림은 원래 크기로 두고 옆으로 넘기거나 크게 봅니다.
- **화면 위에 띄우는 창은 `Modal.tsx`를 씁니다.** 머리글처럼 배경을 흐리게 한 요소 안에서 `position: fixed`로 만든 창은 그 요소만 덮습니다.
- **화면 아래에 붙이는 요소는 `env(safe-area-inset-bottom)`을 더합니다.** 화면 키보드 위에 붙일 때는 `useKeyboardInset.ts`가 넣는 `--keyboard-inset`을 씁니다. 키보드가 올라와도 브라우저는 고정 요소의 자리를 옮기지 않습니다.

## 파일의 역할과 배치 기준

| 위치 | 역할 | 편집 기준 |
| --- | --- | --- |
| `src/app/` | App Router 페이지·레이아웃·API·아이콘 | Next.js 파일 규약에 따라 유지 |
| `src/components/` | 공통 UI와 account/assignment/companion/diagrams/editor/field/lab/lesson/progress/security 등 기능별 UI | 재사용 UI는 공통, 기능 전용 UI는 해당 하위 폴더 |
| `src/content/modules/<slug>/` | 모듈 하나: `index.ts`(목표 문제·학습 목표·레슨 순서·백지 복습), 레슨 파일(본문·확인 문제·출력 예측·서술형·참고 자료), `labs/`(코딩 실습), `assignment.ts`(과제) | 레슨 id·문항 key·과제 키·셀 id는 저장된 기록과 연결되므로 바꾸지 않음 |
| `src/content/curriculum/` | 트랙(선택 분야 표시 포함), 필수 개념과 선수관계, 기본 일정, 예전 주소 대응표 | 개념 id는 안정 키 |
| `src/content/catalog.ts`, `src/lib/routes.ts` | 분야 16개의 소개와 권장 선수 분야, 분야에 속한 모듈과 화면 주소 | 모든 모듈은 정확히 한 분야에 속함 |
| `src/content/course.ts`, `markdown.ts`, `searchIndex.ts`, `kit.ts`, `tiers.ts`, `types.ts` | 화면용 구조 생성·조회, 본문 파서, 검색 목록, 작성 도우미, 레슨 구분, 타입 | 콘텐츠 원본과 화면 사이의 경계 |
| `src/i18n/`, `translations/` | 언어 주소, 화면 문구의 번역(`src/i18n/messages/`), 학습 자료의 번역(`translations/`) | JSON 파일은 직접 고치지 않고 `scripts/i18n/`의 명령으로 저장 |
| `src/lib/` | 인증·DB·학습·과제·보안 등 서버/공용 로직 | 기존 import와 서버/클라이언트 경계를 지킴 |
| `src/instrumentation.ts`, `src/proxy.ts` | 시작 시 계측과 요청 경계 | 프레임워크 진입점 |
| `src/components/Brand.tsx`, `src/app/icon.svg`·`favicon.ico`·`apple-icon.png`, `public/brand/` | 상표와 탭·홈 화면 아이콘 | 도형이나 색은 모두 함께 바꾸고, 새 파일은 `src/app/manifest.ts`와 `src/proxy.ts`의 `PUBLIC_STATIC_PATHS`에 등록 |
| `public/images/` | 레슨에 쓰는 교육 이미지(로그인한 사용자만 열람)와 예전 상표 `aegis-*` | URL을 사용하는 외부 설정도 고려 |
| `public/pyodide-worker.js`, `public/c-worker.js`, `public/js-worker.js`, `public/web-sandbox.html` | 격리된 브라우저 Python·C·JavaScript·HTML 실행 | 실행 시간·네트워크 제한 유지 |
| `public/sprites/` | 콩 마을의 3D 모형을 미리 찍은 그림(홈·레슨·첫 화면·짓기 목록) | `node scripts/town/render.mjs`로 다시 찍음. [콩 마을](village.md) 참고 |
| `scripts/content/` | 콘텐츠 검증·실습 검증·참조 과제 | npm 명령으로 실행 |
| `scripts/i18n/` | 번역할 글 추출, 번역 검사와 저장, 번역 지침 | [다국어 화면과 번역](translation.md) |
| `scripts/town/` | 콩 마을의 모형으로 그림 찍기 | Playwright와 Chromium이 있는 곳에서 실행 |
| `scripts/docs/` | 커리큘럼 문서(`docs/curriculum/`) 생성·문서 링크 검사 | 원본과 문서의 동기화 보장 |
| `scripts/security/` | 격리 벤치마크·HTTP 스모크 검사 | 운영 데이터와 분리 |
| `scripts/deploy/` | standalone 번들 조립, 배포, nginx, 로그 회전, 호스트 수집 | PR 검사와 배포에서 같은 번들 조립 명령 사용 |
| `tests/` | 커리큘럼·콩 마을·보안 회귀 검사 | 관련 검사 명령으로 실행 |
| `docs/` | 학습 목차·개발·기여·운영·과거 검토 | [문서 홈](../README.md)에서 탐색 |
| `.github/workflows/` | PR 검증과 main 배포 | 새 명령·경로를 함께 갱신 |
| 루트 설정 파일 | 의존성·Next·TS·ESLint·PM2·환경 예제·에이전트 규칙 | 도구가 읽는 규약 위치 유지 |

## 생성물과 영속 데이터

`node_modules/`, `.next/`, 로컬 `data/`, `.env.local`, `*.tsbuildinfo`는 생성물 또는 개인 데이터로 Git에서 제외합니다. `package-lock.json`은 재현 가능한 설치에 필요하므로 추적합니다. 커리큘럼 문서(`docs/curriculum/`)와 콩 마을 그림(`public/sprites/`)은 스크립트가 만들지만 함께 추적합니다.

## 변경 시 확인

| 변경 범위 | 확인 명령 |
| --- | --- |
| 문서 | `npm run docs:check`로 커리큘럼 생성 결과와 내부 링크 확인 |
| 커리큘럼 원본 | `npm run docs:generate`로 목차·모듈 문서·개념 색인·집계표 생성 후 `npm run docs:check`, `npm run validate:content`, `npm run test:curriculum` |
| TypeScript와 UI | `npm run lint`, `npm run typecheck`, `npm run build` |
| 콩 마을 | `npm run test:companion`. 모형이나 옷차림을 고쳤으면 `node scripts/town/render.mjs`로 그림도 다시 찍음 |
| 번역 | `npm run test:i18n`. 빠진 화면 문구는 `npm run i18n:messages`로 확인 |
| 실습과 과제 코드 | `npm run check:labs` |
| 학습자료 품질 감사 | `npm run audit:content`, `npm run audit:comments`. 채점 절차는 [개념 감사 안내](../../.claude/skills/concept-auditor/SKILL.md) 참고 |
| 인증·운영·보안 | `npm run test:security`, `npm run test:security:python`. HTTP 검사와 조립 순서는 [standalone 번들](#standalone-번들) 참고 |

## standalone 번들

Next.js 빌드가 만든 `.next/standalone/`에 `public/`과 `.next/static/`을 복사하는 작업은 PR 검사와 OCI 배포에서 같은 명령으로 실행합니다.

```bash
npm run build
npm run bundle:standalone
npm run test:security:http
```

로컬에서 번들을 직접 띄울 때는 `npm run start:standalone`을 사용합니다. 운영 서버의 실행 환경과 배포 흐름은 [배포 안내](../operations/deployment.md)를 참고하세요.
