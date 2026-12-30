// 마을 모형으로 다른 화면에 쓸 그림을 찍는다: 짓기 목록(items), 콩이의 동작(hero), 첫 화면의 마을(landing).
// 모형이나 옷차림을 고쳤으면 다시 찍는다. Playwright와 Chromium이 있어야 한다.
//
// 사용: node scripts/town/render.mjs [items] [hero] [landing]   (비우면 모두)

import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { chromium } = createRequire(import.meta.url)("playwright");
const what = process.argv.length > 2 ? process.argv.slice(2) : ["items", "hero", "landing"];
const ERAS = 9;

const { outputFiles } = await build({
  entryPoints: [path.join(root, "scripts/town/studio.ts")],
  bundle: true,
  write: false,
  format: "iife",
  target: "es2022",
  alias: { "@": path.join(root, "src") },
  logLevel: "error",
});

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
page.on("pageerror", (e) => {
  throw e;
});
page.on("console", (m) => {
  if (m.type() === "error") console.error(m.text());
});
await page.setContent("<body></body>");
await page.addScriptTag({ content: outputFiles[0].text });

let bytes = 0;
function save(file, dataUrl) {
  const to = path.join(root, "public/sprites", file);
  mkdirSync(path.dirname(to), { recursive: true });
  writeFileSync(to, Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64"));
  bytes += statSync(to).size;
}

if (what.includes("items")) {
  const all = await page.evaluate(() => window.studio.items(160));
  for (const [kind, url] of Object.entries(all)) save(`items/${kind}.webp`, url);
  console.log(`짓기 그림 ${Object.keys(all).length}개`);
}
if (what.includes("hero")) {
  for (let era = 1; era <= ERAS; era++) save(`hero/era-${era}.webp`, await page.evaluate((e) => window.studio.hero(e, 120, 144), era));
  console.log(`콩이 그림 ${ERAS}벌`);
}
if (what.includes("landing")) {
  save("town-phone.webp", await page.evaluate(() => window.studio.landing(780, 520, 2, true)));
  save("town-wide.webp", await page.evaluate(() => window.studio.landing(1200, 800, 1.5, false)));
  console.log("첫 화면 그림 2장");
}
await browser.close();
console.log(`모두 ${(bytes / 1024).toFixed(0)}KB`);
