import { defineModule, md } from "../../kit";
import xssEscaping from "./xss-escaping";
import cookiesSessions from "./cookies-sessions";
import sameOriginCors from "./same-origin-cors";
import csrfSafeRequests from "./csrf-safe-requests";
import contentSecurityPolicy from "./content-security-policy";
import assignment from "./assignment";

export default defineModule({
  slug: "web-security",
  track: "web",
  order: 4,
  title: "웹 보안",
  summary: "사용자가 작성한 텍스트나 다른 사이트에서 보낸 요청을 이용한 공격이 이루어지는 과정을 배우고, 화면과 서버에서 공격을 차단하는 코드를 작성한다.",
  anchor: md`
게시판의 댓글을 읽었을 뿐인데, 읽은 사람의 브라우저에서 공격자가 작성한 코드가 실행된다. 이벤트 페이지의 버튼을 눌렀더니, 로그인해 둔 다른 사이트의 비밀번호가 바뀐다. 두 공격은 모두 댓글 표시와 로그인 유지라는 정상적인 기능을 악용한다.

이 모듈에서는 두 공격이 이루어지는 과정을 단계별로 확인한다. 그다음 어느 단계에서 무엇을 검사해야 공격을 차단할 수 있는지 정하고, 화면과 서버의 코드에 적용한다.
`,
  objectives: [
    "사용자가 작성한 텍스트가 코드로 실행되는 위치를 찾고, 위치에 맞는 방법으로 안전하게 표시한다.",
    "세션 쿠키(로그인한 사용자를 구분하려고 브라우저가 저장하는 값)의 속성과 유효 기간을 정하고, 로그인·로그아웃할 때 서버가 할 일을 설명한다.",
    "두 주소의 출처(프로토콜, 도메인, 포트)가 같은지 판정한다. CORS(다른 출처의 응답을 읽도록 서버가 허용하는 규칙) 오류의 원인을 응답 헤더에서 찾는다.",
    "데이터를 바꾸는 요청마다 요청의 출처와 사용자의 권한을 확인하고, 전달받은 값 가운데 허용한 항목만 저장한다.",
  ],
  checkpoint: "HTML 태그나 위험한 주소가 포함된 댓글을 안전하게 표시했다. 다른 출처에서 보낸 요청과 다른 사용자의 자료를 조회하는 요청을 거절하는 서버 함수를 만들었고, 실습의 채점 항목을 모두 통과했다.",
  lessons: [xssEscaping, cookiesSessions, sameOriginCors, csrfSafeRequests, contentSecurityPolicy],
  recall: [
    { prompt: "XSS 공격이 이루어지는 과정을 순서대로 쓰고, 입력에서 `<script>` 태그만 지우는 방법으로는 공격을 막을 수 없는 이유를 쓰라." },
    { prompt: "로그인에 사용하는 쿠키에 지정할 속성을 세 가지 쓰고, 각 속성이 막는 문제를 쓰라." },
    { prompt: "출처를 이루는 세 가지를 쓰고, `https://a.example`과 출처가 다른 주소를 세 개 만들어 각각 무엇이 다른지 쓰라." },
    { prompt: "CORS를 허용하는 헤더로 응답하지 않는 다른 출처의 서버에 `fetch`로 GET 요청과 DELETE 요청을 각각 보냈다. 두 경우에 서버에 실제로 도착하는 요청이 무엇인지 쓰라." },
    { prompt: "인증과 인가의 차이를 쓰고, 주문을 조회하는 API에서 다른 사용자의 주문이 조회되지 않게 하는 방법을 쓰라." },
  ],
  assignment,
});
