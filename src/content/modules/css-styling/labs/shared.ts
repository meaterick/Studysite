import { js } from "../../../kit";

/** 채점 코드에 넣는 색 계산. 어떤 형식으로 적은 색이든 화면에 칠해지는 rgb로 바꾸어 비교한다. */
export const COLORS = js`
// 색을 흰 점 위에 칠해 rgb 세 수로 읽는다. 반투명한 색은
// 흰색과 섞인 결과가 나온다.
const rgb = (color) => {
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  for (const c of ["white", color]) { g.fillStyle = c; g.fillRect(0, 0, 1, 1); }
  return Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3));
};
const luminance = (color) => {
  const [r, g, b] = rgb(color).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round((light + 0.05) / (dark + 0.05) * 100) / 100;
};
const hue = (color) => {
  const [r, g, b] = rgb(color);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  if (d === 0) return null;
  return Math.round(((max === r ? (g - b) / d + 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) % 360);
};
// 두 색을 srgb에서 섞는다. part는 앞 색의 몫이다.
const mix = (a, b, part) => rgb(a).map((v, i) => Math.round(v * part + rgb(b)[i] * (1 - part)));
const sameColor = (actual, expected, note) => {
  const got = rgb(actual), want = Array.isArray(expected) ? expected : rgb(expected);
  ok(got.every((v, i) => Math.abs(v - want[i]) <= 2), note + "\n지금 색 = rgb(" + got.join(", ") + ") (기대한 색 rgb(" + want.join(", ") + "))");
};
`;
