// 한국 IP 대역 목록(src/lib/security/geo-kr.json)을 APNIC 할당 통계로 다시 만든다.
// 운영 서버는 이 목록을 기본값으로 쓰고, 매주 APNIC에서 새 목록을 받아 스스로 갱신한다(geo.ts).
// 이 스크립트는 저장소의 기본 목록을 새로 고칠 때만 쓴다.
//   npm run geo:update              APNIC에서 내려받아 만든다
//   npm run geo:update -- <파일>    내려받아 둔 delegated-apnic-latest 파일로 만든다
import fs from "node:fs";
import path from "node:path";

const { APNIC_URL, geoListProblem, geoListStats, parseDelegated } = await import("../../src/lib/security/geoData.ts");

const target = path.join(process.cwd(), "src/lib/security/geo-kr.json");
const file = process.argv[2];
let text;
if (file) {
  text = fs.readFileSync(file, "utf8");
} else {
  const response = await fetch(APNIC_URL, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`APNIC 응답 ${response.status}`);
  text = await response.text();
}

const list = parseDelegated(text, "KR");
const previous = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, "utf8")) : undefined;
const problem = geoListProblem(list, previous);
if (problem) {
  console.error(`목록을 바꾸지 않았습니다: ${problem}`);
  process.exit(1);
}

const lines = [
  "{",
  `  "source": ${JSON.stringify(list.source)},`,
  `  "country": ${JSON.stringify(list.country)},`,
  `  "sourceDate": ${JSON.stringify(list.sourceDate)},`,
  '  "ipv4": [',
  list.ipv4.map(([start, end]) => `    [${start}, ${end}]`).join(",\n"),
  "  ],",
  '  "ipv6": [',
  list.ipv6.map(([prefix, length]) => `    [${JSON.stringify(prefix)}, ${length}]`).join(",\n"),
  "  ]",
  "}",
  "",
];
fs.writeFileSync(target, lines.join("\n"));
const stats = geoListStats(list);
console.log(`KR · 기준일 ${list.sourceDate} · IPv4 대역 ${stats.ipv4Ranges}개(주소 ${stats.ipv4Addresses.toLocaleString()}개) · IPv6 ${stats.ipv6Prefixes}개 → ${path.relative(process.cwd(), target)}`);
