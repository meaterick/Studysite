import assert from "node:assert/strict";
import test from "node:test";
import { makeTranslate } from "../../src/i18n/translate";

test("실행 문구를 받기 전에 그린 화면도 받은 뒤에는 채점 설명을 번역한다", async (t) => {
  // 브라우저에서 도는 코드이므로 페이지의 언어만 흉내 낸다.
  Object.assign(globalThis, { window: globalThis, document: { documentElement: { lang: "en" } } });
  t.after(() => ["window", "document"].forEach((name) => Reflect.deleteProperty(globalThis, name)));
  const { loadRuntimeMessages, trHere, trRun } = await import("../../src/i18n/client");
  const labels = makeTranslate("en", [{ "두 번째 줄": "Second line" }]);
  const failed = '두 번째 줄: "" (기대한 값 "빵 2개")';
  for (const tr of [trHere, labels]) trRun(tr, failed);
  await loadRuntimeMessages();
  assert.equal(trRun(labels, failed), 'Second line: "" (expected "빵 2개")');
  assert.equal(trRun(labels, '두 번째 줄: 아무것도 출력하지 않았습니다. (기대한 첫 줄 "빵")'), 'Second line: nothing was printed. (expected first line "빵")');
  assert.equal(trRun(trHere, "코드에서 이 이름을 찾지 못했습니다: total. 시작 코드의 이름을 바꾸거나 지우지 않았는지 확인하십시오."), "This name was not found in the code: total. Check that you did not rename or delete a name in the starter code.");
});
