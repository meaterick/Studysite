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
  summary: "글의 뜻에 맞는 태그를 고르고 링크, 이미지, 표, 폼을 바르게 적는다. 화면이 넓든 좁든, 마우스를 쓰든 낭독기로 듣든 같은 내용이 전해지는 문서를 만든다.",
  anchor: md`
다음 안내문을 어떤 HTML로 적을까? 이 모듈을 마치면 줄마다 알맞은 요소를 고르고 까닭을 말할 수 있다.

\`\`\`text
한강 달리기 대회 안내
신청: 3월 2일까지  ·  문의: 02-345-6789
준비물 — 운동화, 물, 번호표
코스별 출발 시각 — 5 km 9시 / 10 km 8시 30분 / 하프 8시
신청서 — 이름, 생일, 코스, 비상 연락처
\`\`\`
`,
  objectives: [
    "내용의 뜻에 맞는 글·목록·인용·코드 요소를 고른다.",
    "상대 경로가 가리키는 주소를 계산하고 목적지를 말하는 링크를 만든다.",
    "화면의 폭과 배율에 맞는 이미지를 내놓고 대체 글을 붙인다.",
    "합친 칸이 있는 표와 이름표가 이어진 폼을 만들고, 폼이 보내는 값을 판정한다.",
  ],
  checkpoint: "이름, 전화번호, 코스를 받는 신청 폼에서 이름표가 이어지고, 필수 항목이 비면 제출되지 않으며, 서버로 어떤 이름과 값이 가는지 말할 수 있으면 통과다.",
  lessons: [textContent, linksPaths, imagesMedia, tables, formInputs, formValidation, headMetadata, disclosureDialog],
  recall: [
    { prompt: "지금 주소가 `/a/b/c.html`일 때 `d.html`, `../d.html`, `/d.html`이 가리키는 경로를 각각 적어 보라." },
    { prompt: "`srcset`의 `800w`와 `sizes`의 `340px`이 각각 무엇을 뜻하는지, 배율이 2인 화면에서 필요한 픽셀은 몇인지 적어 보라." },
    { prompt: "폼을 제출할 때 값이 가지 않는 칸 세 가지를 적어 보라." },
    { prompt: "`required`, `pattern`, `type=\"email\"`이 각각 무엇을 막고 무엇을 막지 못하는지 적어 보라." },
    { prompt: "`<details>`, `popover`, `<dialog>` 가운데 삭제 확인, 자주 묻는 질문, 정렬 메뉴에 알맞은 것을 고르고 까닭을 적어 보라." },
  ],
});
