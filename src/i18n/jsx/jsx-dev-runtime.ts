import * as runtime from "react/jsx-dev-runtime";
import { wrap } from "./jsx-runtime";

// 개발 서버(next dev)가 부르는 이름. 하는 일은 jsx-runtime.ts와 같다.
export { Fragment, type JSX } from "./jsx-runtime";
export const jsxDEV = wrap(runtime.jsxDEV as Parameters<typeof wrap>[0], ([, isStaticChildren]) => isStaticChildren === true);
