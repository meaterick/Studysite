import type { Lang } from "./config";

// 문장을 만드는 코드가 지금 어느 언어로 그리는지 알아야 할 때 쓴다(src/lib/companion/rules.ts의 조사).
// 서버 화면은 server.ts가, 브라우저 화면은 client.tsx가 알려 준다. 이 파일은 번역을 가져오지 않으므로 어디에서나 써도 된다.
let ask: () => Lang | undefined = () => undefined;

export const setSpokenLang = (from: () => Lang | undefined) => void (ask = from);
export const spokenLang = (): Lang => ask() ?? "ko";
