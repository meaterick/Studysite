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
  order: 6,
  title: "웹 보안",
  summary: "사용자가 쓴 글, 쿠키, 다른 출처의 요청에서 생기는 구멍을 이해하고 화면과 서버에서 막는다.",
  anchor: md`
댓글 하나 때문에 읽은 사람의 화면에서 코드가 실행되고, 이벤트 버튼을 눌렀더니 다른 사이트의 비밀번호가 바뀐다. 공격은 정상적인 기능이 뜻하지 않게 쓰이면서 일어난다. 공격이 이루어지는 과정을 따라가며 어느 곳에서 막아야 하는지 정한다.
`,
  objectives: [
    "사용자가 쓴 글이 코드로 실행되는 자리를 찾고, 넣는 자리에 맞는 방법으로 보여 준다.",
    "세션 쿠키의 속성과 기한을 정하고, 로그인·로그아웃할 때 서버가 할 일을 설명한다.",
    "두 주소가 같은 출처인지 판정하고, CORS 오류의 원인을 응답 헤더에서 찾는다.",
    "바꾸는 요청마다 출처와 권한을 확인하고, 받은 값에서 필요한 칸만 골라 저장한다.",
  ],
  checkpoint: "태그와 위험한 주소가 든 댓글을 안전하게 보여 주고, 다른 출처의 요청과 남의 자료를 막는 서버 함수를 만들어 실습 항목을 모두 통과했다.",
  lessons: [xssEscaping, cookiesSessions, sameOriginCors, csrfSafeRequests, contentSecurityPolicy],
  recall: [
    { prompt: "XSS가 이루어지는 과정을 순서대로 쓰고, script 태그만 지우는 방법이 부족한 까닭을 쓰라." },
    { prompt: "로그인 쿠키에 적을 속성 세 가지와 각각이 막는 것을 쓰라." },
    { prompt: "출처를 이루는 세 가지를 쓰고, https://a.example과 다른 출처인 주소를 세 개 만들어 보라." },
    { prompt: "허락하는 헤더가 없는 다른 출처에 GET과 DELETE를 보냈을 때 서버에 도착하는 것이 무엇인지 쓰라." },
    { prompt: "인증과 인가의 차이를 쓰고, 주문 조회 API에서 남의 주문이 보이지 않게 하는 방법을 쓰라." },
  ],
  assignment,
});
