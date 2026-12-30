import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type MeshLambertMaterial } from "three";
import type { Library } from "./library";
import { townMaterial } from "./materials";
import { LIMB, drawArm, drawBean, drawFace, drawGoods, drawHelmet, drawLeg, drawTool, type BeanStyle, type GoodsKind, type ToolKind } from "./models/bean";

// 콩 주민의 몸. brain.ts가 정한 자세(BeanPose)대로 몸통·얼굴·팔다리·도구를 놓는다.
// 팔다리는 모두 한 번에 묶어 그린다.

export interface BeanPose {
  x: number;
  y: number;
  z: number;
  /** 바라보는 방향 */
  yaw: number;
  /** 몸이 뜨는 높이, 앞으로 숙임, 옆으로 기울임, 눌림(1 = 그대로) */
  bob: number;
  lean: number;
  roll: number;
  squash: number;
  /** 팔: 앞으로 든 정도(라디안)와 옆으로 벌린 정도. 머리 위로 든 팔은 음수일 때 바깥으로 벌어진다 */
  armL: [number, number];
  armR: [number, number];
  legL: number;
  legR: number;
  mood: "open" | "closed" | "happy";
  tool: ToolKind | null;
  goods: GoodsKind | null;
  /** 0이면 안 보인다(집에 들어감) */
  show: number;
}

export function restPose(): BeanPose {
  return { x: 0, y: 0, z: 0, yaw: 0, bob: 0, lean: 0, roll: 0, squash: 1, armL: [0, 0.22], armR: [0, 0.22], legL: 0, legR: 0, mood: "open", tool: null, goods: null, show: 1 };
}

/** 멀리서도 표정이 보이게 모형보다 조금 크게 그린다 */
export const GROWN = 1.2;
const ONE = new Vector3(1, 1, 1);
const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
const pos = new Vector3();
const quat = new Quaternion();
const twist = new Quaternion();
const part = new Matrix4();
const joint = new Matrix4();
const NONE = new Matrix4().makeScale(0, 0, 0);

interface Actor {
  key: string;
  root: Group;
  torso: Group;
  body: Mesh;
  face: Mesh;
  helmet: Mesh | null;
  tool: Mesh;
  goods: Mesh;
  style: BeanStyle;
}

export class BeanCast {
  readonly group = new Group();
  private readonly skin = townMaterial();
  private readonly glass = townMaterial({ opacity: 0.32 });
  private readonly limb: MeshLambertMaterial = townMaterial();
  private readonly actors = new Map<number, Actor>();
  private arms: InstancedMesh;
  private legs: InstancedMesh;

  constructor(
    private readonly lib: Library,
    private readonly most: number
  ) {
    const make = (name: string, draw: typeof drawArm) => {
      const mesh = new InstancedMesh(lib.piece(name, draw), this.limb, most * 2);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      for (let i = 0; i < most * 2; i++) {
        mesh.setMatrixAt(i, NONE);
        mesh.setColorAt(i, new Color(0xffffff));
      }
      this.group.add(mesh);
      return mesh;
    };
    this.arms = make("bean-arm", drawArm);
    this.legs = make("bean-leg", drawLeg);
    this.glass.depthWrite = false;
  }

  /** 주민의 옷차림. 바뀐 주민만 다시 만든다 */
  dress(list: readonly { id: number; style: BeanStyle }[]) {
    const seen = new Set<number>();
    for (const { id, style } of list.slice(0, this.most)) {
      seen.add(id);
      const key = `${style.kind}-${style.hero}-${style.extra}-${style.winter ? "w" : "s"}`;
      const old = this.actors.get(id);
      if (old?.key === key) continue;
      old?.root.removeFromParent();
      const root = new Group();
      const torso = new Group();
      const body = new Mesh(this.lib.piece(`bean/${key}`, (m) => drawBean(m, style)), this.skin);
      const face = new Mesh(this.face(style, "open"), this.skin);
      const helmet = style.hero === 9 ? new Mesh(this.lib.piece("helmet", drawHelmet), this.glass) : null;
      const tool = new Mesh(body.geometry, this.skin);
      const goods = new Mesh(body.geometry, this.skin);
      tool.visible = goods.visible = false;
      tool.matrixAutoUpdate = false;
      goods.position.y = 0.6;
      torso.add(body, face, goods, tool);
      if (helmet) torso.add(helmet);
      root.add(torso);
      this.group.add(root);
      this.actors.set(id, { key, root, torso, body, face, helmet, tool, goods, style });
      // 팔다리 색: 콩이는 옷에 맞춘 색(우주복은 흰 장갑과 장화), 주민은 살빛보다 조금 짙게
      const arm = new Color(style.hero === 9 ? 0xf2f5f9 : LIMB[style.kind]);
      const leg = new Color(style.hero === 9 ? 0xe07b48 : style.hero > 1 ? 0x7a5236 : LIMB[style.kind]);
      for (const k of [0, 1]) {
        this.arms.setColorAt(id * 2 + k, arm);
        this.legs.setColorAt(id * 2 + k, leg);
      }
    }
    for (const [id, a] of this.actors) {
      if (seen.has(id)) continue;
      a.root.removeFromParent();
      this.actors.delete(id);
      for (const k of [0, 1]) {
        this.arms.setMatrixAt(id * 2 + k, NONE);
        this.legs.setMatrixAt(id * 2 + k, NONE);
      }
    }
    this.arms.instanceColor!.needsUpdate = this.legs.instanceColor!.needsUpdate = true;
  }

  private face(s: BeanStyle, mood: BeanPose["mood"]) {
    return this.lib.piece(`face/${s.kind}-${s.hero === 9 ? 9 : 0}/${mood}`, (m) => drawFace(m, s, mood));
  }

  pose(id: number, p: BeanPose) {
    const a = this.actors.get(id);
    if (!a) return;
    a.root.visible = p.show > 0.02;
    if (!a.root.visible) {
      for (const k of [0, 1]) {
        this.arms.setMatrixAt(id * 2 + k, NONE);
        this.legs.setMatrixAt(id * 2 + k, NONE);
      }
      return;
    }
    a.root.position.set(p.x, p.y, p.z);
    a.root.rotation.y = p.yaw;
    a.root.scale.setScalar(p.show * GROWN);
    const wide = 1 / Math.sqrt(p.squash);
    a.torso.position.y = p.bob;
    a.torso.rotation.set(p.lean, 0, p.roll);
    a.torso.scale.set(wide, p.squash, wide);
    a.root.updateMatrixWorld(true);
    const face = this.face(a.style, p.mood);
    if (a.face.geometry !== face) a.face.geometry = face;
    const torso = a.torso.matrixWorld;
    const arm = (k: 0 | 1, [lift, wing]: [number, number]) => {
      const side = k === 0 ? 1 : -1;
      quat.setFromAxisAngle(X, -lift).premultiply(twist.setFromAxisAngle(Z, side * wing));
      joint.compose(pos.set(side * 0.185, 0.27, 0.01), quat, ONE);
      part.multiplyMatrices(torso, joint);
      this.arms.setMatrixAt(id * 2 + k, part);
    };
    arm(0, p.armL);
    arm(1, p.armR);
    a.tool.visible = p.tool !== null;
    if (p.tool) {
      a.tool.geometry = this.lib.piece(`tool/${p.tool}`, (m) => drawTool(m, p.tool!));
      // 오른손(joint)에 쥔다: 손끝에서 앞으로 세운다
      a.tool.matrix.copy(joint).multiply(part.compose(pos.set(0, -0.095, 0.01), quat.setFromAxisAngle(X, Math.PI / 2 + (p.tool === "basket" ? -Math.PI / 2 : 0)), ONE));
      a.tool.matrixWorldNeedsUpdate = true;
      a.tool.updateMatrixWorld(true);
    }
    a.goods.visible = p.goods !== null;
    if (p.goods) {
      a.goods.geometry = this.lib.piece(`goods/${p.goods}`, (m) => drawGoods(m, p.goods!));
      a.goods.updateMatrixWorld(true);
    }
    for (const [k, turn] of [
      [0, p.legL],
      [1, p.legR],
    ] as const) {
      // 뛰면 발도 함께 뜨고, 앉으면 두 발이 배 앞으로 나온다
      const y = 0.1 + p.bob * (p.bob > 0 ? 0.92 : 0.35);
      joint.compose(pos.set((k === 0 ? 1 : -1) * 0.07, y, Math.max(0, turn - 0.8) * 0.22), quat.setFromAxisAngle(X, -turn), ONE);
      this.legs.setMatrixAt(id * 2 + k, part.multiplyMatrices(a.root.matrixWorld, joint));
    }
  }

  flush() {
    // 없는 주민의 팔다리는 그리지 않는다
    let last = -1;
    for (const id of this.actors.keys()) last = Math.max(last, id);
    this.arms.count = this.legs.count = (last + 1) * 2;
    this.arms.instanceMatrix.needsUpdate = this.legs.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.skin.dispose();
    this.glass.dispose();
    this.limb.dispose();
    this.arms.dispose();
    this.legs.dispose();
    this.actors.clear();
  }
}
