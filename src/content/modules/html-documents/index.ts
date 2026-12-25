import { defineModule, md } from "../../kit";
import disclosureDialog from "./html-disclosure-dialog";
import formInputs from "./html-form-inputs";
import formValidation from "./html-form-validation";
import headMetadata from "./html-head-metadata";
import imagesMedia from "./html-images-media";
import linksPaths from "./html-links-paths";
import tables from "./html-tables";
import textContent from "./html-text-content";

export default defineModule({
  slug: "html-documents",
  track: "html",
  order: 2,
  title: "HTML로 문서 만들기",
  summary: "제목, 문단, 목록처럼 내용의 뜻에 맞는 HTML 태그를 선택하고 링크, 이미지, 표를 넣는다. 이름이나 전화번호를 입력받는 부분인 폼(form)도 만든다. 화면의 너비가 달라도, 화면의 내용을 음성으로 읽어 주는 스크린 리더로 들어도 같은 내용을 얻을 수 있는 문서를 작성한다.",
  anchor: md`
다음 안내문을 웹 페이지로 만들려면 줄마다 어떤 HTML 요소를 사용해야 하는가? 제목, 날짜와 전화번호, 준비물 목록, 코스별 시각, 신청서는 내용의 종류가 서로 다르다. 이 모듈을 마치면 줄마다 알맞은 요소를 선택하고 그 이유를 설명할 수 있다.

\`\`\`text
한강 달리기 대회 안내
신청: 3월 2일까지  ·  문의: 02-345-6789
준비물 — 운동화, 물, 번호표
코스별 출발 시각 — 5 km 9시 / 10 km 8시 30분 / 하프 8시
신청서 — 이름, 생일, 코스, 비상 연락처
\`\`\`
`,
  objectives: [
    "내용의 뜻에 맞게 문단, 목록, 인용, 코드를 나타내는 요소를 선택한다.",
    "상대 경로가 가리키는 주소를 계산하고, 텍스트만 읽어도 목적지를 알 수 있는 링크를 만든다.",
    "화면의 너비와 배율에 맞는 이미지 파일을 제공하고, 이미지마다 알맞은 대체 텍스트를 작성한다.",
    "여러 셀을 합친 표를 만든다. 입력 칸마다 `<label>`로 이름을 연결한 폼을 만들고, 폼이 서버로 보내는 값을 판정한다.",
  ],
  checkpoint: "이름, 전화번호, 코스를 입력받는 신청 폼을 만들고 다음 세 가지를 확인하면 통과다. 입력 칸마다 `<label>`로 이름이 연결되어 있다. 필수 항목이 비어 있으면 제출되지 않는다. 제출할 때 서버로 전송되는 이름과 값을 말할 수 있다.",
  lessons: [textContent, linksPaths, imagesMedia, tables, formInputs, formValidation, headMetadata, disclosureDialog],
  recall: [
    { prompt: "지금 페이지의 경로가 `/a/b/c.html`일 때 `d.html`, `../d.html`, `/d.html`이 가리키는 경로를 각각 쓰라." },
    { prompt: "`srcset`의 `800w`와 `sizes`의 `340px`이 각각 무엇을 뜻하는지 쓰라. 이미지가 340px 너비로 표시되고 화면의 배율이 2이면 너비가 몇 픽셀인 이미지가 필요한지도 쓰라." },
    { prompt: "폼을 제출해도 값이 서버로 전송되지 않는 입력 칸의 예를 세 가지 쓰라." },
    { prompt: "`required`, `pattern`, `type=\"email\"`이 각각 어떤 입력을 제출하지 못하게 하는지 쓰라. 잘못된 값인데도 통과되는 경우도 하나씩 쓰라." },
    { prompt: "삭제 확인, 자주 묻는 질문, 정렬 메뉴에 `<details>`, `popover`, `<dialog>` 가운데 알맞은 것을 하나씩 선택하고 그 이유를 쓰라." },
  ],
});
