import { defineModule, md } from "../../kit";
import terminalCliBasics from "./terminal-cli-basics";
import gitBasics from "./git-basics";
import gitBranchesGithub from "./git-branches-github";
import notebooksReproducibility from "./notebooks-reproducibility";
import assignment from "./assignment";

export default defineModule({
  slug: "git-jupyter",
  track: "devtools",
  order: 1,
  title: "터미널, Git과 재현 가능한 노트북",
  summary: "터미널 경로와 환경 변수, Git 커밋·브랜치·충돌 해결과 PR 협업, 노트북 실행 순서와 시드·환경·데이터 해시로 결과 재현하기",
  anchor: md`
아무것도 설치하거나 써 본 적 없는 상태에서 출발해 프로젝트를 안전하게 관리하고 재현하는 기본 작업 흐름을 세운다. 터미널에서 상대 경로와 \`PATH\`·\`.env\`를 다루고, Git으로 관련된 변경만 커밋하며 브랜치·병합 충돌·Pull Request로 협업한다. 노트북에서는 숨은 상태를 피하기 위해 커널 초기화 후 처음부터 실행하고, 코드 커밋 해시·패키지 버전·데이터 해시·시드를 함께 남겨 다른 환경에서도 같은 결과를 다시 얻는다. Python 종합 과제와 캡스톤([[lesson:research-methods]])의 실험 관리도 이 절차를 따른다.
`,
  objectives: [
    "상대·절대 경로와 기본 셸 명령, 환경 변수 PATH와 .env 분리의 원리를 설명한다.",
    "작업 폴더·스테이징 영역·저장소의 관계를 설명하고, 커밋 메시지와 .gitignore로 변경 이력을 관리한다.",
    "브랜치 포인터와 병합 방식(fast-forward·3-way)을 구분하고, 병합 충돌 해결과 Pull Request 협업을 수행한다.",
    "노트북의 숨은 상태를 피하고, 시드·환경·데이터 해시를 기록해 같은 결과를 다시 얻는다.",
  ],
  checkpoint: "상대 경로·.gitignore·충돌 해결·노트북 순차 실행 점검 도구를 완성하고, 초기화 후 전체 실행으로 재현성을 확인했다.",
  lessons: [terminalCliBasics, gitBasics, gitBranchesGithub, notebooksReproducibility],
  assignment,
  recall: [
    { key: "r1", prompt: "상대 경로와 절대 경로의 차이를 예를 들어 쓰고, 가상환경 활성화 시 `PATH`가 어떻게 바뀌는지 설명하라.", hint: "`..`, 프로젝트 이식성, `.venv/bin` 우선 탐색" },
    { key: "r2", prompt: "`git add`, `git commit`, `git push`의 역할과 스테이징 영역이 필요한 이유를 설명하라.", hint: "작업 폴더·스테이징·로컬 저장소·원격 저장소" },
    { key: "r3", prompt: "Fast-forward 병합과 3-way 병합의 차이와, 병합 충돌 표시(`<<<<<<<`, `=======`, `>>>>>>>`)를 해결하는 절차를 쓰라.", hint: "표시 제거, 동작 확인, `git add`, `git commit`" },
    { key: "r4", prompt: "노트북에서 숨은 상태가 생기는 원인과, 같은 결과를 다시 얻기 위해 결과와 함께 기록할 네 가지를 쓰라.", hint: "커널 실행 순서, 코드·패키지·데이터 해시·시드" },
  ],
});
