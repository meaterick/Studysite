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
  summary: "서버가 보내거나 사용자가 입력한 문자열·수·날짜의 형식을 검사하고, 필요한 값을 추출해 계산과 표시에 알맞은 자료로 바꾼다.",
  anchor: md`
온라인 상점의 서버(요청을 받아 데이터를 보내는 컴퓨터)가 주문 기록을 보냈다. 전화번호는 \`010-1234-5678\`과 \`01012345678\`처럼 형식이 서로 다르고, 금액은 수가 아니라 \`"12,000원"\`이라는 문자열이다. 주소가 없는 주문도 있다. 주문 시각은 세계 공통의 기준 시각인 협정 세계시(UTC)로 기록되어 있어 서울 시각과 9시간 차이가 난다.

이 기록으로 "서울 날짜로 어제 주문한 사람마다 합계 금액이 얼마인가"를 구하려 한다. 이 모듈에서는 형식을 검사하고, 문자열에서 수를 추출하고, 값이 없는 경우를 처리하고, 시각을 서울 날짜로 바꾸는 방법을 배운다.
`,
  objectives: [
    "문자열을 화면에 보이는 문자를 기준으로 세고 자른다. 정규식(문자열의 형식을 나타내는 표기)으로 형식을 검사하고 필요한 부분을 추출한다.",
    "소수와 큰 정수의 계산에서 오차가 생기는 경우를 구분하고, 금액을 정수로 계산하며, 문자열로 입력된 수는 형식을 확인한 뒤 변환한다.",
    "객체 안에 객체가 있는 자료에서 값이 없거나 null인 경우까지 처리해 필요한 값을 읽고, 원본을 바꾸지 않으면서 객체를 합친다.",
    "Map(키와 값을 짝지어 저장하는 자료형)과 Set(중복 없이 값을 저장하는 자료형)으로 개수를 세고, 자료를 묶고, 두 목록을 비교한다.",
    "시각(한 순간)과 날짜(달력의 하루)를 구분해 저장하고, 시간대와 나라에 맞는 형식으로 표시한다.",
  ],
  checkpoint: "주문 기록 한 줄을 정규식으로 읽어 이름, 금액(정수), 주문 시각으로 나누는 함수를 만들었다. 서울 날짜별 합계 금액을 Map으로 구하고, 형식이 맞지 않는 줄은 따로 모았다.",
  lessons: [stringsUnicode, regex, numbersPrecision, destructuringSpread, mapSet, datesIntl],
  recall: [
    { prompt: "문자열의 `length`가 화면에 보이는 문자의 개수와 다를 수 있는 이유를 쓰라. 두 값이 다른 문자열의 예를 두 개 들고, 화면에 보이는 문자를 세는 방법도 쓰라." },
    { prompt: "정규식으로 입력 전체의 형식을 검사할 때 `^`(문자열의 시작)와 `$`(문자열의 끝)를 빠뜨리면 어떤 잘못된 입력이 통과하는지 예를 들어 설명하라." },
    { prompt: "10,000원을 세 사람이 나누어 낼 때 한 사람이 낼 금액을 정수로 계산하는 과정을 쓰고, 남는 1원을 어떻게 처리할지 설명하라." },
    { prompt: "값이 `undefined`, `null`, `0`일 때 구조 분해의 기본값, `??`, `||`가 각각 원래 값을 쓰는지 기본값을 쓰는지 표로 정리하라." },
    { prompt: "`\"2027-01-16\"`과 `\"2027-01-16T00:00\"`을 `new Date`에 전달하면 각각 어느 시간대의 시각으로 해석되는지 쓰라. 같은 코드를 서울과 뉴욕에서 실행한 결과도 비교하라." },
  ],
});
