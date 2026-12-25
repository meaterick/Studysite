/** HTML·CSS 실험의 계산 규칙. 화면과 떼어 두어 tests/content/curriculum.test.ts에서 확인한다. */

// ─── 상대 경로 ─────────────────────────────────────────────────────────

export interface ResolveStep {
  name: string;
  path: string;
  note: string;
}

/** 상대 경로를 절대 주소로 바꾸는 과정. 결과는 new URL(href, base)와 같다. */
export function resolveSteps(origin: string, page: string, href: string): { steps: ResolveStep[]; result: string } {
  const [pagePath, pageQuery] = page.split("?");
  if (href.startsWith("#")) {
    return {
      steps: [{ name: "지금 주소", path: page, note: "#으로 시작하면 같은 페이지 안의 위치를 가리킨다. 경로를 계산하지 않는다." }],
      result: origin + pagePath + (pageQuery ? `?${pageQuery}` : "") + href,
    };
  }
  if (href.startsWith("?")) {
    return {
      steps: [{ name: "지금 주소", path: pagePath, note: "?로 시작하면 경로는 그대로 두고 물음표 뒤의 쿼리 문자열만 바꾼다." }],
      result: origin + pagePath + href,
    };
  }
  const steps: ResolveStep[] = [];
  let joined = href;
  if (href.startsWith("/")) {
    steps.push({ name: "기준 폴더", path: "/", note: "/로 시작하면 사이트의 최상위 폴더(/)를 기준으로 한다. 지금 주소의 폴더는 쓰지 않는다." });
  } else {
    const folder = pagePath.slice(0, pagePath.lastIndexOf("/") + 1);
    const cut = pagePath.slice(folder.length);
    steps.push({ name: "기준 폴더", path: folder, note: cut ? `마지막 / 뒤의 이름(${cut})을 지운다.` : "경로가 /로 끝나므로 지울 이름이 없다." });
    joined = folder + href;
    steps.push({ name: "이어 붙이기", path: joined, note: "기준 폴더 뒤에 링크의 href 값을 붙인다." });
  }
  const out: string[] = [];
  let climbed = false;
  for (const part of joined.split("/").slice(1)) {
    if (part === "..") {
      if (out.length === 0) climbed = true;
      out.pop();
    } else if (part !== ".") out.push(part);
  }
  const path = "/" + out.join("/");
  if (path !== joined)
    steps.push({ name: "../ 지우기", path, note: climbed ? "../마다 바로 앞의 폴더를 하나씩 지운다. 남은 폴더가 없으면 ../만 지운다." : "../와 바로 앞의 폴더를 함께 지운다." });
  return { steps, result: origin + path };
}

// ─── 이미지 후보 고르기 ─────────────────────────────────────────────────

export const IMAGE_CANDIDATES = [
  { file: "cup-400.jpg", width: 400, kb: 35 },
  { file: "cup-800.jpg", width: 800, kb: 90 },
  { file: "cup-1200.jpg", width: 1200, kb: 180 },
];

/** sizes="(min-width: 700px) 340px, 100vw"일 때 필요한 픽셀을 채우는 가장 작은 파일을 고른다. */
export function pickImage({ viewport, dpr, sizes }: { viewport: number; dpr: number; sizes: boolean }) {
  const shown = sizes && viewport >= 700 ? 340 : viewport;
  const needed = shown * dpr;
  const chosen = IMAGE_CANDIDATES.find((c) => c.width >= needed) ?? IMAGE_CANDIDATES[IMAGE_CANDIDATES.length - 1];
  return { shown, needed, chosen };
}

// ─── 폼이 보내는 값 ────────────────────────────────────────────────────

export type FieldLock = "없음" | "readonly" | "disabled";

export interface FormState {
  user: string;
  gift: boolean;
  giftValue: boolean;
  lock: FieldLock;
}

export interface FormField {
  label: string;
  html: string;
  name: string | null;
  value: string;
  sent: boolean;
  note: string;
}

export function formFields({ user, gift, giftValue, lock }: FormState): FormField[] {
  return [
    { label: "이름", html: `<input name="user" value="${user}">`, name: "user", value: user, sent: true, note: "name과 값을 보낸다" },
    { label: "쿠폰 번호", html: '<input id="coupon" value="SPRING">', name: null, value: "SPRING", sent: false, note: "name이 없다" },
    { label: "크기", html: '<select name="size"> … <option value="m" selected>보통</option>', name: "size", value: "m", sent: true, note: "표시된 문구가 아니라 value를 보낸다" },
    {
      label: "선물 포장",
      html: `<input type="checkbox" name="gift"${giftValue ? ' value="yes"' : ""}${gift ? " checked" : ""}>`,
      name: "gift",
      value: giftValue ? "yes" : "on",
      sent: gift,
      note: gift ? (giftValue ? "value를 보낸다" : "value가 없으면 on을 보낸다") : "체크하지 않았다",
    },
    {
      label: "회원 등급",
      html: `<input name="member" value="silver"${lock === "없음" ? "" : ` ${lock}`}>`,
      name: "member",
      value: "silver",
      sent: lock !== "disabled",
      note: lock === "disabled" ? "disabled 칸은 보내지 않는다" : lock === "readonly" ? "readonly 칸은 보낸다" : "name과 값을 보낸다",
    },
    { label: "남길 말", html: '<textarea name="memo"></textarea>', name: "memo", value: "", sent: true, note: "비어도 name은 보낸다" },
  ];
}

/** 폼이 보내는 글. 빈칸은 +, 한글은 %와 16진수로 바뀐다. */
export const formBody = (fields: FormField[]) => new URLSearchParams(fields.filter((f) => f.sent && f.name).map((f): [string, string] => [f.name!, f.value])).toString();

// ─── 명도 대비 ─────────────────────────────────────────────────────────

export type Rgb = [red: number, green: number, blue: number];

/** hsl(색상 채도% 명도%)를 화면에 칠해지는 0~255의 값으로 바꾼다. */
export function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
  const s = saturation / 100;
  const l = lightness / 100;
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [channel(0), channel(8), channel(4)];
}

/** WCAG의 상대 휘도. 검정이 0, 흰색이 1이다. */
export function luminance(color: Rgb): number {
  const [r, g, b] = color.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 두 색의 명도 대비. 같은 색이면 1, 흰색과 검정이면 21이다. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

export const TEXT_COLORS = [
  { name: "회색", hue: 0, saturation: 0 },
  { name: "파랑", hue: 220, saturation: 90 },
  { name: "초록", hue: 142, saturation: 70 },
  { name: "노랑", hue: 45, saturation: 100 },
] as const;

export const BACKGROUNDS: { name: string; css: string; color: Rgb }[] = [
  { name: "흰색", css: "#ffffff", color: [255, 255, 255] },
  { name: "어두운 남색", css: "#0f172a", color: [15, 23, 42] },
];

// ─── 겹친 선언 가운데 이기는 쪽 ─────────────────────────────────────────

export const CASCADE_SELECTORS = [
  { text: "#main .title", specificity: [1, 1, 0] },
  { text: ":where(#main) .title", specificity: [0, 1, 0] },
  { text: ".title", specificity: [0, 1, 0] },
  { text: "h2", specificity: [0, 0, 1] },
  { text: "style 속성", specificity: null },
] as const;

export type CascadeSelector = (typeof CASCADE_SELECTORS)[number]["text"];
export type CascadeLayer = "밖" | "lib" | "app";

export interface Declaration {
  selector: CascadeSelector;
  /** @layer lib, app;으로 순서를 정했다고 본다. "밖"은 레이어에 넣지 않은 규칙이다. */
  layer: CascadeLayer;
  important: boolean;
}

export interface CascadeStep {
  name: string;
  a: string;
  b: string;
  /** 이 비교에서 이긴 쪽. 같으면 null이고, 앞에서 이미 갈렸으면 undefined다. */
  winner?: "A" | "B" | null;
}

/** 두 선언을 정해진 순서로 비교한다. B가 A보다 나중에 적혀 있다. */
export function compareDeclarations(a: Declaration, b: Declaration): { steps: CascadeStep[]; winner: "A" | "B"; decidedBy: string } {
  const specificity = (d: Declaration) => CASCADE_SELECTORS.find((s) => s.text === d.selector)!.specificity;
  const attached = (d: Declaration) => specificity(d) === null;
  const layer = (d: Declaration) => (attached(d) ? "해당 없음" : d.layer === "밖" ? "레이어 밖" : d.layer);
  // 보통은 뒤의 레이어가 이기고 레이어 밖이 가장 세다. !important끼리는 거꾸로다.
  const layerRank = (d: Declaration) => (attached(d) ? 0 : { lib: 1, app: 2, 밖: 3 }[d.layer]) * (d.important ? -1 : 1);
  const weight = (d: Declaration) => (specificity(d) ?? []).reduce<number>((sum, n) => sum * 100 + n, 0);
  const rows: [name: string, a: string, b: string, difference: number][] = [
    ["!important", a.important ? "있음" : "없음", b.important ? "있음" : "없음", Number(a.important) - Number(b.important)],
    ["style 속성", attached(a) ? "맞음" : "아님", attached(b) ? "맞음" : "아님", Number(attached(a)) - Number(attached(b))],
    ["레이어", layer(a), layer(b), layerRank(a) - layerRank(b)],
    ["명시도", specificity(a)?.join("-") ?? "해당 없음", specificity(b)?.join("-") ?? "해당 없음", weight(a) - weight(b)],
    ["작성 순서", "먼저", "나중", -1],
  ];
  const decided = rows.findIndex((row) => row[3] !== 0);
  return {
    steps: rows.map(([name, left, right, difference], i) => ({
      name,
      a: left,
      b: right,
      ...(i <= decided && { winner: i < decided ? null : difference > 0 ? ("A" as const) : ("B" as const) }),
    })),
    winner: rows[decided][3] > 0 ? "A" : "B",
    decidedBy: `${decided + 1}. ${rows[decided][0]}`,
  };
}

// ─── 쌓임 맥락 ─────────────────────────────────────────────────────────

export interface StackingInput {
  parentZ: number | "auto";
  parentOpacity: number;
  childZ: number;
  siblingZ: number;
}

/** 부모와 그 자식, 부모의 형제를 아래에서 위의 순서로 늘어놓는다. 셋 다 position이 있다. */
export function paintOrder({ parentZ, parentOpacity, childZ, siblingZ }: StackingInput): { order: ("부모" | "자식" | "옆 상자")[]; context: boolean } {
  const context = parentZ !== "auto" || parentOpacity < 1;
  const parentLevel = parentZ === "auto" ? 0 : parentZ;
  // 부모가 묶음을 만들면 자식은 부모와 함께 움직이고, 아니면 자식이 옆 상자와 직접 비교된다.
  const items = [
    { name: "부모" as const, level: parentLevel },
    { name: "자식" as const, level: context ? parentLevel : childZ },
    { name: "옆 상자" as const, level: siblingZ },
  ];
  return { order: items.toSorted((a, b) => a.level - b.level).map((i) => i.name), context };
}

// ─── 격자의 열 ─────────────────────────────────────────────────────────

/** repeat(auto-fill 또는 auto-fit, minmax(min, 1fr))이 만드는 열의 수와 너비 */
export function gridTracks({ width, min, gap, items, fit }: { width: number; min: number; gap: number; items: number; fit: boolean }) {
  const made = Math.max(1, Math.floor((width + gap) / (min + gap)));
  const columns = fit ? Math.min(made, items) : made;
  const track = Math.max(min, (width - (columns - 1) * gap) / columns);
  return { made, columns, track, rows: Math.ceil(items / columns), overflow: Math.max(0, columns * track + (columns - 1) * gap - width) };
}

// ─── 시간 곡선 ─────────────────────────────────────────────────────────

export const EASINGS = [
  { name: "linear", points: [0, 0, 1, 1] },
  { name: "ease", points: [0.25, 0.1, 0.25, 1] },
  { name: "ease-in", points: [0.42, 0, 1, 1] },
  { name: "ease-out", points: [0, 0, 0.58, 1] },
  { name: "ease-in-out", points: [0.42, 0, 0.58, 1] },
] as const;

/** cubic-bezier(x1, y1, x2, y2)에서 지난 시간의 비율 t에 해당하는 진행 정도 */
export function easingProgress([x1, y1, x2, y2]: readonly [number, number, number, number], t: number): number {
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (at(x1, x2, middle) < t) low = middle;
    else high = middle;
  }
  return at(y1, y2, (low + high) / 2);
}
