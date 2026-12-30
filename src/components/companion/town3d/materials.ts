import { Color, DoubleSide, MeshLambertMaterial, type IUniform, type WebGLProgramParametersWithUniforms } from "three";

// 마을 모형이 함께 쓰는 재질. 꼭짓점에 적어 둔 색(aColor)과 세 값(aFx: 흔들림·불빛·눈)을 셰이더가 읽는다.
// 시각·계절은 아래 공용 값(weather) 하나로 모든 재질에 한꺼번에 반영한다.

export const weather = {
  /** 흐른 시간(초). 움직임 줄이기 설정에서는 늘지 않는다 */
  uTime: { value: 0 } as IUniform<number>,
  /** 밤이면 1(창문과 가로등이 켜진다) */
  uNight: { value: 0 } as IUniform<number>,
  /** 겨울이면 1(위를 보는 면에 눈이 쌓인다) */
  uSnow: { value: 0 } as IUniform<number>,
  /** 바람 세기 */
  uWind: { value: 1 } as IUniform<number>,
  /** 가장자리에 도는 빛 */
  uRim: { value: new Color(0xffffff) } as IUniform<Color>,
};

type Extra = Record<string, IUniform>;

const VERTEX_HEAD = /* glsl */ `
attribute vec4 aColor;
attribute vec3 aFx;
uniform float uTime;
uniform float uWind;
varying vec3 vTint;
varying vec2 vGlowSnow;
varying float vUp;
varying vec3 vWorld;
`;

const VERTEX_MOVE = /* glsl */ `
#include <begin_vertex>
{
  vec4 at = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    at = instanceMatrix * at;
  #endif
  at = modelMatrix * at;
  float gust = sin(uTime * 0.7 + at.x * 0.12 + at.z * 0.17) * 0.5 + 0.8;
  transformed.x += aFx.x * gust * uWind * sin(uTime * 1.9 + at.x * 0.8 + at.z * 0.6);
  transformed.z += aFx.x * gust * uWind * 0.6 * cos(uTime * 1.5 + at.x * 0.5 - at.z * 0.9);
  vWorld = at.xyz;
  vTint = pow(aColor.rgb, vec3(2.2));
  vGlowSnow = aFx.yz;
  vec3 up = normal;
  #ifdef USE_INSTANCING
    up = mat3(instanceMatrix) * up;
  #endif
  vUp = normalize(mat3(modelMatrix) * up).y;
}
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform float uNight;
uniform float uSnow;
uniform vec3 uRim;
varying vec3 vTint;
varying vec2 vGlowSnow;
varying float vUp;
varying vec3 vWorld;
`;

const FRAGMENT_COLOR = /* glsl */ `
#include <color_fragment>
diffuseColor.rgb *= vTint;
float snowed = smoothstep(0.32, 0.72, vUp) * uSnow * vGlowSnow.y;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.77, 0.86), snowed);
`;

const FRAGMENT_LIGHT = /* glsl */ `
#include <emissivemap_fragment>
{
  float lamp = max(0.0, vGlowSnow.x);
  float own = max(0.0, -vGlowSnow.x);
  vec3 warm = vec3(1.0, 0.56, 0.17);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.14, 0.06), lamp * uNight);
  totalEmissiveRadiance += warm * lamp * uNight * 1.12;
  totalEmissiveRadiance += diffuseColor.rgb * own * (0.35 + uNight * 1.4);
  float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
  totalEmissiveRadiance += uRim * edge * 0.16 * (0.45 + diffuseColor.rgb);
}
`;

/** 짓는 중인 집: 자른 높이 위는 없고, 속으로 보이는 벽은 나무 널, 자른 자리 가까이의 바닥은 마루로 보인다 */
const REVEAL_COLOR = /* glsl */ `
if (vWorld.y > uReveal) discard;
if (!gl_FrontFacing) {
  if (vUp < -0.9 && vWorld.y < 0.08) discard;
  float seam = smoothstep(0.0, 0.07, abs(fract(vWorld.y * 4.5) - 0.5));
  diffuseColor.rgb = vec3(0.235, 0.135, 0.07) * (0.62 + 0.38 * seam);
} else if (vUp > 0.97 && vWorld.y > 0.3 && vWorld.y > uReveal - 0.8) {
  float board = floor(vWorld.x * 5.0);
  float gap = smoothstep(0.0, 0.08, abs(fract(vWorld.x * 5.0) - 0.5));
  diffuseColor.rgb = mix(vec3(0.42, 0.25, 0.125), vec3(0.52, 0.33, 0.175), fract(sin(board * 12.9) * 43.7)) * (0.6 + 0.4 * gap);
}
`;

function inject(shader: WebGLProgramParametersWithUniforms, extra: Extra, colorCode: string, headCode: string) {
  Object.assign(shader.uniforms, weather, extra);
  shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERTEX_HEAD}`).replace("#include <begin_vertex>", VERTEX_MOVE);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${FRAGMENT_HEAD}\n${headCode}`)
    .replace("#include <color_fragment>", `${FRAGMENT_COLOR}\n${colorCode}`)
    .replace("#include <emissivemap_fragment>", FRAGMENT_LIGHT);
}

export interface TownMaterialOptions {
  /** 유리·물처럼 비치는 재질(0~1) */
  opacity?: number;
  /** 짓는 중: 이 높이(uReveal)까지만 보인다 */
  reveal?: IUniform<number>;
  /** 물들인다(놓을 자리 그림자: 놓을 수 있으면 초록, 없으면 빨강) */
  wash?: { color: IUniform<Color>; amount: IUniform<number> };
}

/** 모형 재질. 같은 종류끼리는 셰이더를 함께 쓴다 */
export function townMaterial(opts: TownMaterialOptions = {}): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({ transparent: opts.opacity !== undefined, opacity: opts.opacity ?? 1 });
  const extra: Extra = {};
  let color = "";
  let head = "";
  if (opts.reveal) {
    extra.uReveal = opts.reveal;
    head += "uniform float uReveal;\n";
    color += REVEAL_COLOR;
    mat.side = DoubleSide;
  }
  if (opts.wash) {
    extra.uWash = opts.wash.color;
    extra.uWashAmount = opts.wash.amount;
    head += "uniform vec3 uWash;\nuniform float uWashAmount;\n";
    color += "diffuseColor.rgb = mix(diffuseColor.rgb, uWash, uWashAmount);\n";
  }
  mat.onBeforeCompile = (shader) => inject(shader, extra, color, head);
  mat.customProgramCacheKey = () => `town:${opts.reveal ? "r" : ""}${opts.wash ? "w" : ""}`;
  return mat;
}
