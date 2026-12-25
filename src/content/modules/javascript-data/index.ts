import { defineModule, md } from "../../kit";
import datesIntl from "./js-dates-intl";
import destructuringSpread from "./js-destructuring-spread";
import mapSet from "./js-map-set";
import numbersPrecision from "./js-numbers-precision";
import regex from "./js-regex";
import stringsUnicode from "./js-strings-unicode";

export default defineModule({
  slug: "javascript-data",
  track: "javascript",
  order: 2,
  title: "자료 다루기",
  summary: "글, 정규식, 수, 구조 분해, Map과 Set, 날짜를 다루며 밖에서 들어온 자료를 정확하게 읽고 바꾼다.",
  anchor: md`
서버가 보낸 주문 기록이 있다. 전화번호는 적은 모양이 제각각이고, 금액은 \`"12,000원"\`이라는 글이며, 어떤 주문에는 주소가 없고, 주문한 때는 세계 시각으로 적혀 있다. 이 자료로 "서울에서 어제 주문한 사람마다 합계가 얼마인가"를 구하려면 무엇을 어떤 순서로 확인하고 바꿔야 하는가?
`,
  objectives: [
    "글을 보이는 글자의 단위로 세고 자르며, 정규식으로 모양을 검사하고 필요한 부분을 꺼낼 수 있다.",
    "소수와 큰 정수의 오차를 예측하고, 금액을 정수로 계산하며 글로 들어온 수를 엄격하게 읽을 수 있다.",
    "빠지거나 null인 값이 있는 겹친 객체에서 값을 꺼내고, 원본을 바꾸지 않고 합칠 수 있다.",
    "Map과 Set으로 세고, 묶고, 두 목록을 비교할 수 있다.",
    "시각과 날짜를 구분해 저장하고, 시간대와 나라에 맞게 보여 줄 수 있다.",
  ],
  checkpoint: "주문 기록 한 줄을 정규식으로 읽어 이름, 금액(정수), 주문한 때로 나누고, 서울의 날짜마다 합계를 Map으로 구하고, 읽을 수 없는 줄을 따로 모으는 함수를 만들 수 있으면 통과다.",
  lessons: [stringsUnicode, regex, numbersPrecision, destructuringSpread, mapSet, datesIntl],
  recall: [
    { prompt: "`length`가 세는 것과 사람이 세는 글자는 왜 다른가? 차이가 나는 글을 두 개 적고 보이는 글자를 세는 방법을 쓰라." },
    { prompt: "정규식으로 입력을 검사할 때 `^`와 `$`를 빠뜨리면 무엇이 통과하는가? 예를 들어 설명하라." },
    { prompt: "10,000원을 세 사람이 나누는 계산을 적고, 남은 1원을 어떻게 처리했는지 설명하라." },
    { prompt: "구조 분해의 기본값, `??`, `||`가 `undefined`, `null`, `0`을 다루는 방식을 표로 정리하라." },
    { prompt: "`\"2027-01-16\"`과 `\"2027-01-16T00:00\"`을 `new Date`로 읽을 때의 차이를 서울과 뉴욕의 예로 설명하라." },
  ],
});
