import { AdditiveBlending, BackSide, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Points, PointsMaterial, Quaternion, ShaderMaterial, SphereGeometry, Vector3, type Texture } from "three";
import type { Season } from "@/lib/companion/world";
import { Mesher, seeded } from "./mesher";
import { townMaterial, weather } from "./materials";
import { LAND_SPAN, SEA_Y, shoreDistance } from "./terrain";
import { shoreTexture, speckTexture } from "./textures";

// 하늘·바다·빛. 한국 시각에 따라 해의 자리와 색이 바뀌고(아침 햇살, 한낮, 노을, 달밤) 밤에는 별이 뜬다.

/** 하루의 한 때: 해(밤에는 달)의 색·세기·높이·방향, 하늘과 바다의 색 */
interface Hour {
  at: number;
  sun: number;
  power: number;
  /** 해의 높이(도) */
  high: number;
  /** 해의 방향(도). 0 = 앞, 90 = 오른쪽 */
  side: number;
  sky: number;
  ground: number;
  fill: number;
  top: number;
  haze: number;
  deep: number;
  mid: number;
  shallow: number;
  night: number;
  /** 화면 밝기 */
  gain: number;
}

const HOURS: Hour[] = [
  { at: 0, sun: 0xa6beff, power: 1.45, high: 52, side: -42, sky: 0x7f96d6, ground: 0x363e68, fill: 1.62, top: 0x0d1638, haze: 0x2b3d72, deep: 0x142a55, mid: 0x1d4775, shallow: 0x3b7c97, night: 1, gain: 1.05 },
  { at: 5.2, sun: 0xa6beff, power: 1.4, high: 40, side: -52, sky: 0x869ad4, ground: 0x3a4168, fill: 1.6, top: 0x1a2650, haze: 0x59659a, deep: 0x1a3564, mid: 0x26557f, shallow: 0x4a8ba0, night: 1, gain: 1.05 },
  { at: 6.4, sun: 0xffd7ae, power: 3.3, high: 29, side: 62, sky: 0xdce0f0, ground: 0xa8998f, fill: 1.72, top: 0x7a9bd6, haze: 0xffd9bc, deep: 0x3d78a8, mid: 0x62a9bd, shallow: 0xa6dccd, night: 0.25, gain: 1.0 },
  { at: 8, sun: 0xffe3bd, power: 2.7, high: 36, side: 58, sky: 0xd6e8ff, ground: 0xa89878, fill: 1.55, top: 0x6fb0ea, haze: 0xe8f1f2, deep: 0x2c84b6, mid: 0x45b2c9, shallow: 0x93e2d4, night: 0, gain: 1.0 },
  { at: 12, sun: 0xfff3dc, power: 2.95, high: 52, side: 36, sky: 0xdcefff, ground: 0xb0a07c, fill: 1.6, top: 0x5aa8ea, haze: 0xdff1f8, deep: 0x237fb4, mid: 0x3db1ca, shallow: 0x8fe5d5, night: 0, gain: 1.0 },
  { at: 16, sun: 0xffe2b0, power: 2.85, high: 38, side: -46, sky: 0xd9e6ff, ground: 0xb09a74, fill: 1.5, top: 0x66a6e2, haze: 0xf4ecd9, deep: 0x2b7cae, mid: 0x48aac3, shallow: 0x99dfcf, night: 0, gain: 1.0 },
  { at: 18.2, sun: 0xffd3a0, power: 3.75, high: 30, side: -60, sky: 0xdfe0f0, ground: 0xb79c90, fill: 1.72, top: 0x5f7cc4, haze: 0xffc79e, deep: 0x3b6aa3, mid: 0x7a97b8, shallow: 0xe6c6ae, night: 0.25, gain: 1.0 },
  { at: 19.3, sun: 0xb3aeea, power: 1.45, high: 34, side: -50, sky: 0x8a92d4, ground: 0x4c476c, fill: 1.58, top: 0x232f66, haze: 0x7a6a9c, deep: 0x243a70, mid: 0x365e8d, shallow: 0x6f8fae, night: 0.95, gain: 1.05 },
  { at: 21, sun: 0xa6beff, power: 1.45, high: 52, side: -42, sky: 0x7f96d6, ground: 0x363e68, fill: 1.62, top: 0x0d1638, haze: 0x2b3d72, deep: 0x142a55, mid: 0x1d4775, shallow: 0x3b7c97, night: 1, gain: 1.05 },
];

/** 한국 시각(0~24) */
export function kstHour(now: number): number {
  return ((now / 3_600_000 + 9) % 24 + 24) % 24;
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export class Sky {
  readonly group = new Group();
  readonly sun = new DirectionalLight(0xffffff, 2.8);
  readonly hemi = new HemisphereLight(0xffffff, 0xffffff, 1.5);
  /** 지금 때의 화면 밝기 */
  gain = 1;
  /** 밤의 정도(0~1) */
  night = 0;
  private readonly dome: ShaderMaterial;
  private readonly sea: ShaderMaterial;
  private readonly clouds: InstancedMesh[] = [];
  private readonly puffs: { x: number; y: number; z: number; s: number; v: number; kind: number; i: number; turn: number }[] = [];
  private flakes: Points | null = null;
  /** 날리는 것의 모양: 보송한 눈송이와 갸름한 꽃잎·낙엽 */
  private readonly flake = speckTexture(1, 0.45);
  private readonly petal = speckTexture(0.52, 0.12);
  private season: Season = "summer";
  private readonly sunDir = new Vector3(0.4, 0.8, 0.3);

  constructor(grain: Texture, shadowSize: number) {
    const shore = shoreTexture(shoreDistance, 96);
    this.sun.castShadow = shadowSize > 0;
    if (shadowSize > 0) {
      this.sun.shadow.mapSize.set(shadowSize, shadowSize);
      const c = this.sun.shadow.camera;
      const half = LAND_SPAN / 2 - 1.5;
      c.left = c.bottom = -half;
      c.right = c.top = half;
      c.near = 1;
      c.far = 110;
      this.sun.shadow.bias = -0.0006;
      this.sun.shadow.normalBias = 0.035;
      this.sun.shadow.radius = 2.2;
    }
    this.group.add(this.sun, this.sun.target, this.hemi);

    this.dome = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new Color() }, uHaze: { value: new Color() }, uSunCol: { value: new Color() }, uSun: { value: new Vector3() }, uNight: { value: 0 }, uTime: weather.uTime },
      vertexShader: /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
      fragmentShader: /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHaze;
uniform vec3 uSunCol;
uniform vec3 uSun;
uniform float uNight;
uniform float uTime;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 d = normalize(vDir);
  float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHaze, uTop, pow(h, 0.55));
  float s = max(0.0, dot(d, uSun));
  col += uSunCol * (pow(s, 24.0) * 0.28 + smoothstep(0.9975, 0.9985, s) * 0.9) * (1.0 - uNight * 0.35);
  vec2 g = vec2(atan(d.x, d.z) * 26.0, d.y * 46.0);
  vec2 c = floor(g);
  float r = hash(c);
  vec2 o = fract(g) - vec2(0.25 + 0.5 * hash(c + 3.1), 0.25 + 0.5 * hash(c + 7.7));
  float star = smoothstep(0.09 * r, 0.0, length(o)) * step(0.62, r) * smoothstep(0.02, 0.2, h);
  col += vec3(1.0, 0.96, 0.85) * star * uNight * (0.6 + 0.4 * sin(uTime * 1.7 + r * 40.0));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`,
    });
    const dome = new Mesh(new SphereGeometry(190, 32, 18), this.dome);
    dome.renderOrder = -10;
    this.group.add(dome);

    this.sea = new ShaderMaterial({
      transparent: true,
      uniforms: {
        uShore: { value: shore },
        uGrain: { value: grain },
        uTime: weather.uTime,
        uDeep: { value: new Color() },
        uMid: { value: new Color() },
        uShallow: { value: new Color() },
        uHaze: { value: new Color() },
        uSunCol: { value: new Color() },
        uSun: { value: new Vector3() },
        uNight: { value: 0 },
      },
      vertexShader: /* glsl */ `
varying vec3 vAt;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`,
      fragmentShader: /* glsl */ `
uniform sampler2D uShore;
uniform sampler2D uGrain;
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uShallow;
uniform vec3 uHaze;
uniform vec3 uSunCol;
uniform vec3 uSun;
uniform float uNight;
varying vec3 vAt;
void main() {
  vec2 p = vAt.xz;
  float far = length(p);
  vec2 at = p / 96.0 + 0.5;
  float inside = texture2D(uShore, at).r;
  float off = far > 47.0 ? 20.0 : max(0.0, -inside);
  float slow = texture2D(uGrain, p * 0.021 + vec2(uTime * 0.0035, uTime * 0.0021)).r;
  float mid = texture2D(uGrain, p * 0.052 + vec2(-uTime * 0.006, uTime * 0.0045)).g;
  float fine = texture2D(uGrain, p * 0.17 + vec2(uTime * 0.012, -uTime * 0.009)).b;
  float tiny = texture2D(uGrain, p * 0.23 + vec2(-uTime * 0.017, -uTime * 0.011)).g;
  float d = off + (slow - 0.5) * 3.0 + (mid - 0.5) * 1.6;
  vec3 col = mix(uShallow, uMid, smoothstep(0.4, 4.2, d));
  col = mix(col, uDeep, smoothstep(3.6, 12.0, d));
  col *= 0.94 + 0.12 * mid;
  float crisp = smoothstep(0.17, 0.06, length(fwidth(p)));
  float ripple = smoothstep(0.035, 0.0, abs(fine * 0.55 + tiny * 0.45 - 0.5));
  float close = smoothstep(62.0, 24.0, far);
  col = mix(col, uShallow, (ripple * 0.3 * smoothstep(24.0, 2.0, off) * close + ripple * 0.06 * close) * crisp);
  float roll = sin(off * 2.3 + uTime * 0.85 + (mid - 0.5) * 9.0);
  float foam = smoothstep(0.86, 0.97, roll + (fine - 0.5) * 0.7) * smoothstep(3.4, 0.6, off) * step(0.02, off);
  float brim = smoothstep(0.42 + 0.22 * sin(uTime * 0.85 + slow * 12.0) + (fine - 0.5) * 0.5, 0.0, off);
  float white = clamp(foam * 0.75 + brim, 0.0, 1.0);
  col = mix(col, mix(vec3(1.0), uHaze, 0.25) * (1.0 - uNight * 0.45), white * 0.9);
  vec3 toEye = normalize(cameraPosition - vAt);
  vec3 n = normalize(vec3((fine - 0.5) * 0.55 * close, 1.0, (tiny - 0.5) * 0.55 * close));
  float spec = pow(max(0.0, dot(normalize(toEye + uSun), n)), 90.0);
  col += uSunCol * spec * 0.55 * (0.25 + 0.75 * crisp);
  float fres = pow(1.0 - max(0.0, toEye.y), 4.0);
  col = mix(col, uHaze, fres * 0.55);
  col = mix(col, uHaze, smoothstep(46.0, 165.0, far));
  float alpha = mix(0.5, 1.0, smoothstep(0.0, 3.0, off));
  gl_FragColor = vec4(col, max(alpha, white));
  #include <colorspace_fragment>
}`,
    });
    const sea = new Mesh(new PlaneGeometry(380, 380), this.sea);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = SEA_Y;
    sea.renderOrder = -5;
    this.group.add(sea);
    this.buildClouds();
  }

  private buildClouds() {
    const rnd = seeded(404);
    for (let kind = 0; kind < 3; kind++) {
      const m = new Mesher(60 + kind);
      const n = 5 + kind;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1) - 0.5;
        const r = (1 - Math.abs(t) * 1.1) * 1.15 + 0.35 + m.rnd() * 0.3;
        m.ball(r * 1.15, r * 0.78, r, t * (3.6 + kind), r * 0.34, (m.rnd() - 0.5) * 1.1, 0xffffff, { seg: 9, rings: 6, dry: true, from: 0xd5e2f3, glow: 0 });
      }
      const mesh = new InstancedMesh(m.build({ ground: 0 }), townMaterial({ opacity: 0.94 }), 6);
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      this.clouds.push(mesh);
      this.group.add(mesh);
      for (let i = 0; i < 6; i++) {
        const a = ((i + kind / 3) / 6) * Math.PI * 2 + rnd() * 0.5;
        const r = 32 + rnd() * 30;
        this.puffs.push({ x: Math.sin(a) * r, y: 7 + rnd() * 9, z: Math.cos(a) * r, s: 1.0 + rnd() * 1.4, v: 0.12 + rnd() * 0.16, kind, i, turn: rnd() * 0.8 - 0.4 });
      }
    }
    this.moveClouds(0);
  }

  private moveClouds(dt: number) {
    const m = new Matrix4();
    const q = new Quaternion();
    const up = new Vector3(0, 1, 0);
    for (const p of this.puffs) {
      p.x += p.v * dt;
      if (p.x > 66) p.x = -66;
      // 섬 위를 지나갈 때는 옆으로 비켜 간다(마을을 가리지 않게)
      const r = Math.hypot(p.x, p.z);
      const push = r < 30 ? (30 - r) * Math.sign(p.z || 1) : 0;
      m.compose(new Vector3(p.x, p.y, p.z + push), q.setFromAxisAngle(up, p.turn), new Vector3(p.s, p.s * 0.85, p.s));
      this.clouds[p.kind].setMatrixAt(p.i, m);
    }
    for (const c of this.clouds) c.instanceMatrix.needsUpdate = true;
  }

  /** 지금 시각의 빛 */
  setTime(now: number) {
    const h = kstHour(now);
    let a = HOURS[HOURS.length - 1];
    let b = HOURS[0];
    let k = 0;
    for (let i = 0; i < HOURS.length; i++) {
      const next = HOURS[(i + 1) % HOURS.length];
      const end = i + 1 < HOURS.length ? next.at : 24;
      if (h >= HOURS[i].at && h < end) {
        a = HOURS[i];
        b = next;
        k = (h - a.at) / (end - a.at);
        break;
      }
    }
    const col = (key: "sun" | "sky" | "ground" | "top" | "haze" | "deep" | "mid" | "shallow", into: Color) => into.set(a[key]).lerp(new Color(b[key]), k);
    const num = (key: "power" | "high" | "side" | "fill" | "night" | "gain") => lerp(a[key], b[key], k);
    const high = (num("high") * Math.PI) / 180;
    const side = (num("side") * Math.PI) / 180;
    this.sunDir.set(Math.sin(side) * Math.cos(high), Math.sin(high), Math.cos(side) * Math.cos(high)).normalize();
    this.sun.position.copy(this.sunDir).multiplyScalar(56);
    col("sun", this.sun.color);
    this.sun.intensity = num("power");
    col("sky", this.hemi.color);
    col("ground", this.hemi.groundColor);
    this.hemi.intensity = num("fill");
    this.night = num("night");
    this.gain = num("gain");
    weather.uNight.value = this.night;
    weather.uRim.value.copy(this.hemi.color);
    const d = this.dome.uniforms;
    col("top", d.uTop.value);
    col("haze", d.uHaze.value);
    d.uSunCol.value.copy(this.sun.color);
    d.uSun.value.copy(this.sunDir);
    d.uNight.value = this.night;
    const s = this.sea.uniforms;
    col("deep", s.uDeep.value);
    col("mid", s.uMid.value);
    col("shallow", s.uShallow.value);
    col("haze", s.uHaze.value);
    s.uSunCol.value.copy(this.sun.color);
    s.uSun.value.copy(this.sunDir);
    s.uNight.value = this.night;
  }

  /** 계절마다 날리는 것: 봄 꽃잎, 여름 홀씨, 가을 낙엽, 겨울 눈 */
  setSeason(season: Season, density = 1) {
    this.season = season;
    weather.uSnow.value = season === "winter" ? 1 : 0;
    if (this.flakes) {
      this.flakes.geometry.dispose();
      (this.flakes.material as PointsMaterial).dispose();
      this.group.remove(this.flakes);
      this.flakes = null;
    }
    const count = Math.round({ spring: 90, summer: 60, autumn: 80, winter: 420 }[season] * density);
    if (count === 0) return;
    const rnd = seeded(8);
    const pos: number[] = [];
    const col: number[] = [];
    const tones = { spring: [0xffc9dc, 0xffe2ec, 0xffb3cd], summer: [0xffffff, 0xfff7dc], autumn: [0xe8963c, 0xd9643a, 0xe9c04b], winter: [0xffffff] }[season];
    for (let i = 0; i < count; i++) {
      pos.push((rnd() - 0.5) * 50, rnd() * 15, (rnd() - 0.5) * 50);
      const c = new Color(tones[Math.floor(rnd() * tones.length)]);
      col.push(c.r, c.g, c.b);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new Float32BufferAttribute(col, 3));
    const mat = new PointsMaterial({ size: { spring: 0.24, summer: 0.12, autumn: 0.24, winter: 0.15 }[season], map: season === "winter" || season === "summer" ? this.flake : this.petal, vertexColors: true, transparent: true, depthWrite: false });
    this.flakes = new Points(g, mat);
    this.flakes.frustumCulled = false;
    this.group.add(this.flakes);
  }

  tick(dt: number, t: number) {
    this.moveClouds(dt);
    if (!this.flakes) return;
    const p = this.flakes.geometry.getAttribute("position");
    const fall = { spring: 0.55, summer: 0.13, autumn: 0.55, winter: 0.9 }[this.season];
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - dt * fall * (0.7 + (i % 7) * 0.09);
      let x = p.getX(i) + dt * (0.32 + Math.sin(t * 0.9 + i) * 0.45);
      const z = p.getZ(i) + dt * Math.cos(t * 0.7 + i * 1.7) * 0.3;
      if (y < 0) y += 15;
      if (x > 25) x -= 50;
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) {
        o.geometry.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
    this.flake.dispose();
    this.petal.dispose();
    this.sun.dispose();
  }
}

/** 밤에 등불 둘레의 땅에 비치는 빛 */
export function glowMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uNight: weather.uNight, uTime: weather.uTime },
    vertexShader: /* glsl */ `
attribute vec4 aGlow;
varying vec2 vUv;
varying vec4 vGlow;
void main() {
  vUv = uv * 2.0 - 1.0;
  vGlow = aGlow;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`,
    fragmentShader: /* glsl */ `
uniform float uNight;
uniform float uTime;
varying vec2 vUv;
varying vec4 vGlow;
void main() {
  float d = 1.0 - clamp(length(vUv), 0.0, 1.0);
  float flick = 1.0 + 0.1 * vGlow.w * (sin(uTime * 9.0 + vGlow.x * 31.0) + sin(uTime * 14.3 + vGlow.y * 17.0));
  gl_FragColor = vec4(vGlow.rgb * vec3(0.86, 0.88, 0.72) * d * d * uNight * flick, 1.0);
}`,
  });
}
