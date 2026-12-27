import { cpSync, existsSync, rmSync } from "node:fs";

const root = new URL("../../", import.meta.url);
const standalone = new URL(".next/standalone/", root);

if (!existsSync(new URL("server.js", standalone))) {
  throw new Error("Run npm run build before assembling the standalone bundle.");
}

// Next.js traces the server but leaves these directories outside standalone.
cpSync(new URL("public", root), new URL("public", standalone), { recursive: true });
cpSync(new URL(".next/static", root), new URL(".next/static", standalone), { recursive: true });
// 다른 언어의 학습 자료. 서버가 레슨을 열 때 그 언어의 파일 하나만 읽는다(src/content/localized.ts).
cpSync(new URL("translations", root), new URL("translations", standalone), { recursive: true });

// next.config.ts sets images.unoptimized=true, so sharp/@img (~38 MB) is never invoked at runtime.
for (const unused of ["node_modules/@img", "node_modules/sharp"]) {
  rmSync(new URL(unused, standalone), { recursive: true, force: true });
}
