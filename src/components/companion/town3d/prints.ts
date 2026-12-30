import { CircleGeometry, Color, CustomBlending, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, SrcColorFactor, Vector3, ZeroFactor } from "three";

// 눈 위의 발자국. 콩이 걸은 자리에 한 발씩 찍히고, 눈이 메워 조금씩 사라진다.

const MOST = 260;
/** 다 메워질 때까지의 시간(초) */
const LIFE = 32;
/** 한 걸음(칸) */
const STRIDE = 0.17;
const UP = new Vector3(0, 1, 0);
const NONE = new Matrix4().makeScale(0, 0, 0);
const DEEP = new Color(0xb4c4e2);
const WHITE = new Color(0xffffff);

export class Prints {
  readonly mesh: InstancedMesh;
  private readonly age = new Float32Array(MOST).fill(LIFE);
  private readonly walkers = new Map<number, { x: number; z: number; side: number }>();
  private next = 0;
  private wait = 0;

  constructor() {
    // 밑의 눈빛에 곱해 어둡게만 한다(흰색이면 아무것도 바뀌지 않는다)
    const mat = new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mesh = new InstancedMesh(new CircleGeometry(1, 10).rotateX(-Math.PI / 2), mat, MOST);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
    for (let i = 0; i < MOST; i++) {
      this.mesh.setMatrixAt(i, NONE);
      this.mesh.setColorAt(i, WHITE);
    }
  }

  /** 걷는 콩의 자리를 따라가며 한 걸음마다 찍는다 */
  follow(id: number, x: number, y: number, z: number, yaw: number) {
    const w = this.walkers.get(id);
    if (!w) {
      this.walkers.set(id, { x, z, side: 1 });
      return;
    }
    const far = Math.hypot(x - w.x, z - w.z);
    if (far < STRIDE) return;
    Object.assign(w, { x, z, side: -w.side });
    // 배에서 내리거나 집에서 나오며 자리를 건너뛰었으면 그 사이에는 찍지 않는다
    if (far > STRIDE * 4) return;
    const i = this.next;
    this.next = (this.next + 1) % MOST;
    this.age[i] = 0;
    const at = new Vector3(x + Math.cos(yaw) * 0.062 * w.side, y + 0.012, z - Math.sin(yaw) * 0.062 * w.side);
    this.mesh.setMatrixAt(i, new Matrix4().compose(at, new Quaternion().setFromAxisAngle(UP, yaw), new Vector3(0.04, 1, 0.06)));
    this.mesh.setColorAt(i, DEEP);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.mesh.visible = true;
  }

  tick(dt: number) {
    if (!this.mesh.visible) return;
    this.wait += dt;
    if (this.wait < 0.25) return;
    const tone = new Color();
    let left = 0;
    for (let i = 0; i < MOST; i++) {
      if (this.age[i] >= LIFE) continue;
      this.age[i] += this.wait;
      const k = Math.min(1, this.age[i] / LIFE);
      if (k >= 1) this.mesh.setMatrixAt(i, NONE);
      else left++;
      this.mesh.setColorAt(i, tone.copy(DEEP).lerp(WHITE, k * k));
    }
    this.wait = 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.mesh.visible = left > 0;
  }

  clear() {
    this.age.fill(LIFE);
    this.walkers.clear();
    for (let i = 0; i < MOST; i++) this.mesh.setMatrixAt(i, NONE);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = false;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshBasicMaterial).dispose();
    this.mesh.dispose();
  }
}
