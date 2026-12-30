// 마을 모형을 한 장씩 찍는 사진관(브라우저에서 돈다). render.mjs가 묶어 띄우고, window.studio의 함수를 차례로 부른다.
// 마을 화면과 같은 모형·재질·빛을 쓰므로, 모형을 고친 뒤 다시 찍으면 다른 화면의 그림도 똑같이 바뀐다.

import { Box3, Group, Mesh, MeshBasicMaterial, CanvasTexture, OrthographicCamera, PCFShadowMap, PlaneGeometry, Scene, Vector3, WebGLRenderer } from "three";
import { BeanCast, restPose, type BeanPose } from "@/components/companion/town3d/beans";
import { Effects } from "@/components/companion/town3d/effects";
import { Library } from "@/components/companion/town3d/library";
import { townMaterial, weather } from "@/components/companion/town3d/materials";
import { TownScene } from "@/components/companion/town3d/scene";
import { Sky } from "@/components/companion/town3d/sky";
import { grainTexture } from "@/components/companion/town3d/textures";
import { HERO_FRAMES, type HeroFrame } from "@/components/companion/heroFrames";
import { planTown } from "@/lib/companion/life";
import { BUILD_ITEMS, nearestSpot, type TownItem } from "@/lib/companion/town";

/** 6월 어느 날 오후 1시(한국 시간) */
const NOON = Date.UTC(2026, 5, 10, 4, 0);
/** 크게 찍어 줄이면 가장자리가 곱다 */
const OVER = 3;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

const webp = (c: HTMLCanvasElement, quality: number) => c.toDataURL("image/webp", quality);

/** 밑에 깔리는 옅은 그늘 */
function shade() {
  const c = canvas(128, 128);
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  r.addColorStop(0, "rgba(24,30,52,.42)");
  r.addColorStop(0.55, "rgba(24,30,52,.2)");
  r.addColorStop(1, "rgba(24,30,52,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const mesh = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
  mesh.renderOrder = -1;
  return mesh;
}

/** 빛만 있고 배경은 비치는 방 */
function room(w: number, h: number) {
  const renderer = new WebGLRenderer({ canvas: canvas(w, h), alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h, false);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const lib = new Library();
  const grain = grainTexture();
  const sky = new Sky(grain, 2048);
  sky.setSeason("summer");
  sky.setTime(NOON);
  scene.add(sky.sun, sky.sun.target, sky.hemi);
  weather.uWind.value = 0;
  weather.uTime.value = 4;
  const effects = new Effects(lib, grain);
  effects.setNight(0);
  scene.add(effects.group);
  const under = shade();
  scene.add(under);
  return { renderer, scene, lib, effects, under, sky };
}

/** 비스듬히 내려다보는 카메라. box가 화면에 꼭 들어가게 맞춘다 */
function aim(box: Box3, yaw: number, pitch: number, w: number, h: number, fill: number) {
  const eye = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const mid = box.getCenter(new Vector3());
  eye.position.set(mid.x + Math.sin(yaw) * Math.cos(pitch) * 60, mid.y + Math.sin(pitch) * 60, mid.z + Math.cos(yaw) * Math.cos(pitch) * 60);
  eye.lookAt(mid);
  eye.updateMatrixWorld(true);
  const view = eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
  const seen = new Box3();
  const p = new Vector3();
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) seen.expandByPoint(p.set(x, y, z).applyMatrix4(view));
  const span = Math.max((seen.max.x - seen.min.x) / w, (seen.max.y - seen.min.y) / h) / fill;
  const cx = (seen.min.x + seen.max.x) / 2;
  const cy = (seen.min.y + seen.max.y) / 2;
  Object.assign(eye, { left: cx - (span * w) / 2, right: cx + (span * w) / 2, top: cy + (span * h) / 2, bottom: cy - (span * h) / 2 });
  eye.updateProjectionMatrix();
  return eye;
}

function shrink(from: HTMLCanvasElement, w: number, h: number) {
  const c = canvas(w, h);
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(from, 0, 0, w, h);
  return c;
}

/** 짓기 목록에 쓰는 모형 사진(정사각형) */
function items(size: number): Record<string, string> {
  const px = size * OVER;
  const { renderer, scene, lib, effects, under } = room(px, px);
  const solid = townMaterial();
  const out: Record<string, string> = {};
  for (const def of BUILD_ITEMS) {
    const shape = lib.shape(def.kind, 0, "ready", "summer");
    const group = new Group();
    const add = (mesh: Mesh) => {
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    add(new Mesh(shape.body, solid));
    for (const p of shape.parts) {
      const m = add(new Mesh(p.geometry, solid));
      m.position.set(...p.at);
      m.rotation.y = p.ry ?? 0;
      if (p.motion === "clock-h") m.rotateZ(1.05);
      if (p.motion === "clock-m") m.rotateZ(-1.05);
    }
    if (shape.clear) {
      const glass = add(new Mesh(shape.clear, townMaterial({ opacity: shape.clearness })));
      glass.castShadow = false;
      glass.renderOrder = 3;
    }
    effects.set({
      smoke: [],
      lights: [],
      fires: shape.fire.map(([x, y, z, k]) => ({ x, y, z, size: k })),
      pools: shape.pools.map(([x, z, rx, rz, y]) => ({ x, y, z, rx, rz, turn: 0 })),
    });
    scene.add(group);
    const box = shape.box.clone();
    for (const [x, y, z, k] of shape.fire) box.expandByPoint(new Vector3(x, y + k * 0.7, z));
    const [w, d] = [box.max.x - box.min.x, box.max.z - box.min.z];
    under.position.set((box.min.x + box.max.x) / 2, 0.002, (box.min.z + box.max.z) / 2);
    under.scale.set(w * 1.45 + 0.1, 1, d * 1.45 + 0.1);
    // 작은 것은 조금 작게 찍어 크기 차이가 느껴지게 한다
    const big = Math.max(w, d, box.max.y);
    const fill = 0.7 + 0.24 * Math.min(1, Math.max(0, (big - 0.5) / 3));
    renderer.render(scene, aim(box, 0.62, 0.5, px, px, fill));
    out[def.kind] = webp(shrink(renderer.domElement, size, size), 0.86);
    group.removeFromParent();
  }
  renderer.dispose();
  return out;
}

const POSES: Record<HeroFrame, Partial<BeanPose>> = {
  idle: {},
  blink: { mood: "closed" },
  "walk-1": { yaw: 1.05, legL: 0.62, legR: -0.62, armL: [-0.56, 0.24], armR: [0.56, 0.24], lean: 0.07 },
  "walk-2": { yaw: 1.05, legL: 0.08, legR: 0.08, armL: [0, 0.24], armR: [0, 0.24], lean: 0.07, bob: 0.03 },
  "walk-3": { yaw: 1.05, legL: -0.62, legR: 0.62, armL: [0.56, 0.24], armR: [-0.56, 0.24], lean: 0.07 },
  "walk-4": { yaw: 1.05, legL: 0.08, legR: 0.08, armL: [0, 0.24], armR: [0, 0.24], lean: 0.07, bob: 0.03 },
  "read-1": { yaw: 0.62, bob: -0.065, legL: 1.42, legR: 1.42, armR: [1.15, -0.1], armL: [0.9, -0.2], tool: "book", lean: 0.06 },
  "read-2": { yaw: 0.62, bob: -0.065, legL: 1.42, legR: 1.42, armR: [1.2, -0.1], armL: [1.25, -0.2], tool: "book", lean: 0.09, mood: "closed" },
  "cheer-1": { armL: [2.75, -0.72], armR: [2.75, -0.72], mood: "happy" },
  "cheer-2": { armL: [2.75, -0.95], armR: [2.75, -0.95], mood: "happy", bob: 0.12, squash: 1.04 },
  "sleep-1": { yaw: 0.5, bob: -0.065, legL: 1.42, legR: 1.42, armL: [0.45, 0.16], armR: [0.45, 0.16], mood: "closed", lean: 0.15, roll: 0.08 },
  "sleep-2": { yaw: 0.5, bob: -0.068, legL: 1.42, legR: 1.42, armL: [0.45, 0.2], armR: [0.45, 0.2], mood: "closed", lean: 0.19, roll: 0.08, squash: 0.965 },
};

/** 콩이의 동작을 한 줄로 늘어놓은 그림. 시대마다 옷차림이 다르다 */
function hero(era: number, w: number, h: number): string {
  const [pw, ph] = [w * OVER, h * OVER];
  const { renderer, scene, lib, under } = room(pw, ph);
  const cast = new BeanCast(lib, 1);
  scene.add(cast.group);
  cast.dress([{ id: 0, style: { kind: 0, hero: era, extra: 0, winter: false } }]);
  const out = canvas(w * HERO_FRAMES.length, h);
  const g = out.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  // 모든 동작을 같은 크기로 찍는다: 폭 0.95칸, 높이 1.14칸
  const eye = new OrthographicCamera(-0.475, 0.475, 0.57, -0.57, 0.1, 40);
  const pitch = 0.2;
  eye.position.set(0, 0.5 + Math.sin(pitch) * 10, Math.cos(pitch) * 10);
  eye.lookAt(0, 0.5, 0);
  under.scale.set(0.72, 1, 0.62);
  under.position.set(0, 0.004, 0.02);
  HERO_FRAMES.forEach((name, i) => {
    cast.pose(0, { ...restPose(), yaw: 0.34, ...POSES[name] });
    cast.flush();
    renderer.render(scene, eye);
    g.drawImage(renderer.domElement, i * w, 0, w, h);
  });
  renderer.dispose();
  return webp(out, 0.88);
}

/** 첫 화면(로그인 전)에 걸어 둘 마을 사진: 콩이가 일으킨 작은 읍내. close면 휴대폰에서 보기 좋게 가까이 찍는다 */
async function landing(w: number, h: number, scale: number, close: boolean): Promise<string> {
  const wish: [kind: string, x: number, z: number, r: number][] = [
    ["campfire", 0, 0.5, 0],
    ["log", -1.8, 1.4, 1],
    ["log", 1.9, 1.6, 3],
    ["house-b", -4.4, -4.6, 0],
    ["cottage-a", 0.2, -5.4, 0],
    ["bakery", 4.6, -4.2, 0],
    ["windmill", 8.6, -6.8, 0],
    ["cottage-b", 7.6, -0.6, 3],
    ["well", 3.6, 0.6, 0],
    ["stall-a", -3.6, 0.2, 1],
    ["stall-b", -4.4, 3, 1],
    ["hut-a", -8, -1.6, 1],
    ["hut-b", -8.2, 2.2, 1],
    ["beanfield", 6.2, 4.6, 0],
    ["deco-pond", 1.6, 5.6, 0],
    ["deco-swing", -2.4, 6.6, 0],
    ["clocktower", -9.6, -5.2, 0],
    ["noticeboard", 2.6, -2.2, 0],
    ["deco-lamp", -1.8, -2.4, 0],
    ["deco-lamp", 5.4, 1.8, 0],
    ["deco-flowers", -2.6, -2.4, 0],
    ["deco-flowers", 1.6, -3, 0],
    ["deco-flowers", 4.4, 2.6, 0],
    ["deco-bench", -0.4, 3.6, 0],
    ["tent", -6.4, 6, 1],
    ["tree-round", 9.4, 3, 0],
    ["tree-pine", -10.6, 0.4, 0],
    ["tree-round", -0.4, -8.6, 0],
    ["tree-round", 4.8, -7.6, 0],
    ["wildflowers", -4.8, 5.4, 0],
    ["wildflowers", 3.6, 7.4, 0],
    ["deco-fence", 6.2, 6.8, 0],
    ["deco-fence", 4, 6.8, 0],
    ["signpost", 0.6, 8.6, 0],
  ];
  const items: TownItem[] = [];
  for (const [kind, x, z, r] of wish) {
    const at = nearestSpot(items, kind, x, z, r, undefined, 4);
    if (at) items.push({ id: items.length + 1, kind, ...at });
  }
  const now = Date.UTC(2026, 4, 12, 1, 20);
  const plan = planTown({ items, era: 5, now, seed: 4207 });
  const c = canvas(w * scale, h * scale);
  document.body.appendChild(c);
  const nothing = () => undefined;
  const scene = new TownScene(c, { frame: nothing, word: nothing, landed: nothing, woke: nothing, step: nothing, gathered: nothing }, false);
  scene.resize(w * scale, h * scale);
  scene.setPlan(plan, { sleepy: false, hide: null });
  scene.setTime(now);
  const yaw = 0.52;
  scene.camera.jump(close ? { x: 0.2, z: -0.3, yaw, span: 11.6 } : { x: -0.3, z: -0.7, yaw, span: 16.4 });
  // 주민들이 제자리를 찾아가 일하는 모습이 되게 시간을 흘려보낸 뒤 한 장 찍는다
  const inner = scene as unknown as { step(dt: number): void; renderer: WebGLRenderer; props: { shadowDirty: boolean }; shadowAt: number };
  const draw = inner.renderer.render;
  inner.renderer.render = nothing;
  for (let i = 0; i < 260; i++) inner.step(0.05);
  inner.renderer.render = draw;
  // 콩이는 모닥불 앞에서 손을 흔든다
  const hero = [...scene.crew.beans.values()].find((b) => b.v.hero);
  if (hero) Object.assign(hero, { x: 0.75, z: 2.15, y: 0, yaw, mode: "act", act: "wave", poi: null, job: null, task: null, up: false, path: [], glide: null, show: 1, face: null, blink: 9, until: Infinity });
  inner.props.shadowDirty = true;
  inner.shadowAt = -1;
  inner.step(0.0001);
  const out = shrink(c, w, h);
  scene.dispose();
  c.remove();
  return webp(out, 0.82);
}

declare global {
  interface Window {
    studio: { items: typeof items; hero: typeof hero; landing: typeof landing };
  }
}
window.studio = { items, hero, landing };
