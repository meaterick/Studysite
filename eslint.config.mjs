import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/Link.tsx"],
    rules: {
      "no-restricted-imports": ["error", { paths: [{ name: "next/link", message: "@/components/Link를 쓰십시오. 링크를 미리 받지 않게 한 곳에서 정합니다." }] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Plain Node/CommonJS script run directly (PM2 config), not app source.
    "ecosystem.config.js",
    // 예전 코드 편집기(Monaco)의 복사본. 오래된 작업 폴더에 남아 있을 수 있다.
    "public/vendor/**",
  ]),
]);

export default eslintConfig;
