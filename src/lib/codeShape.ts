/** 여러 칸을 띄워 줄을 맞춘 글(표, 배열) */
const ALIGNED = /\S {2,}\S/;
/** 선 문자로 그린 그림 */
const DRAWN = /[\u2500-\u257f]/;

/** 줄을 바꾸면 모양이 무너지는 글인지 본다. 이런 글은 옆으로 넘겨 본다. */
export const keepsColumns = (row: string) => ALIGNED.test(row);
/** 휴대폰에서만 줄을 바꾸는 글에서 함께 보는 것. 그림도 옆으로 넘겨 본다. */
export const keepsShape = (row: string) => ALIGNED.test(row) || DRAWN.test(row);

const isWide = (c: string) => /[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7a3\uff00-\uffef]/.test(c);
/** 고정폭 글꼴로 몇 칸을 차지하는지. 한글은 화면 글꼴로 나오므로 한 칸 반쯤이다. */
export const columnsOf = (row: string) => [...row].reduce((n, c) => n + (isWide(c) ? 1.6 : 1), 0);

/** 긴 이름과 주소(17자 이상)를 줄을 바꿔도 읽기 쉬운 자리에서 나눈다: 빗금, 점, 밑줄 따위의 뒤와 이어 쓴 낱말의 대문자 앞. 파일의 확장자는 떼지 않는다. */
export const breakable = (text: string): string[] =>
  text
    .replace(/\S{17,}/g, (word) =>
      word.replace(/(\S{3}(?:[/_=&?-]+(?=[^\s/._=&?-]\S{2})|\.(?=[^\s/._=&?-]\S{4})))/g, "$1\n").replace(/([a-z0-9]{2})(?=[A-Z][a-z]{2})/g, "$1\n"),
    )
    .split("\n");
