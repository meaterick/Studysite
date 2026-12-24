import { defineModule, md } from "../../kit";
import cArrays from "./c-arrays";
import cStrings from "./c-strings";
import cStringFunctions from "./c-string-functions";
import cLineInput from "./c-line-input";
import c2dArrays from "./c-2d-arrays";

export default defineModule({
  slug: "c-arrays-strings",
  track: "c",
  order: 2,
  title: "배열과 문자열",
  summary: "값 여러 개를 배열에 담아 반복으로 다루고, 끝 표시가 있는 char 배열로 글을 읽고 비교하고 이어 붙입니다. 배열을 벗어나지 않는 습관과 잘못된 입력을 걸러 내는 방법을 함께 익힙니다.",
  anchor: md`
주소록 프로그램에 이름을 적었더니 다른 사람의 전화번호가 바뀌었다. 이름을 10바이트 배열에 담도록 해 두었는데 긴 이름이 들어와 바로 뒤에 있던 전화번호를 덮어쓴 것이다. 이 모듈은 배열과 문자열을 벗어나지 않게 다루고, 자리가 모자라거나 입력이 틀렸을 때 알아차리는 방법을 다룬다.
`,
  objectives: [
    "배열의 모든 칸을 범위 안에서 돌며 합계·최댓값·개수를 구한다.",
    "문자열에 필요한 바이트 수를 계산하고 끝 표시까지 글자를 따라간다.",
    "strcmp로 비교하고, snprintf로 글을 만들며 잘렸는지 확인한다.",
    "fgets와 strtol로 한 줄을 읽고 틀린 입력을 가려낸다.",
    "2차원 배열의 가장자리를 확인하며 둘레의 칸을 다룬다.",
  ],
  checkpoint: "‘이름 개수’가 적힌 줄을 끝까지 읽어, 틀린 줄은 번호로 알리고 옳은 줄만 더하는 프로그램을 만들었다.",
  lessons: [cArrays, cStrings, cStringFunctions, cLineInput, c2dArrays],
  recall: [
    { prompt: "배열의 칸 수가 n일 때 쓸 수 있는 번호와, 벗어났을 때 C가 하는 일을 설명한다." },
    { prompt: "\"banana\"를 담는 데 필요한 바이트 수와 까닭, strlen과 sizeof의 차이를 적는다." },
    { prompt: "strcmp의 결과가 0인 뜻과, 조건에 == 0을 적는 까닭을 말한다." },
    { prompt: "snprintf가 돌려준 값으로 글이 잘렸는지 알아내는 방법을 적는다." },
    { prompt: "글이 숫자로만 되어 있는지 strtol로 확인하는 조건 두 가지를 적는다." },
  ],
});
