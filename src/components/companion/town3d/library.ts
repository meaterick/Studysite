import { Box3, Matrix4, type BufferGeometry } from "three";
import type { SourceLook } from "@/lib/companion/town";
import type { Season } from "@/lib/companion/world";
import { Mesher } from "./mesher";
import { CIVIC } from "./models/civic";
import { DECO } from "./models/deco";
import { HOMES } from "./models/homes";
import type { Model, MovingPart } from "./models/model";
import { NATURE_LIGHT, drawNature } from "./models/nature";
import { VILLAGE } from "./models/village";

// 모형 보관함. 모형은 처음 쓸 때 한 번 만들고, 같은 종류끼리 함께 쓴다.

const MODELS: Record<string, Model> = { ...HOMES, ...VILLAGE, ...CIVIC, ...DECO };

export type Part = Omit<MovingPart, "draw"> & { geometry: BufferGeometry };

export interface Shape {
  key: string;
  /** 멈춰 있는 몸통과 비치는 부분 */
  body: BufferGeometry;
  clear?: BufferGeometry;
  clearness: number;
  parts: Part[];
  smoke: NonNullable<Model["smoke"]>;
  lights: NonNullable<Model["lights"]>;
  pools: NonNullable<Model["pools"]>;
  fire: NonNullable<Model["fire"]>;
  /** 누를 수 있는 크기(움직이는 부분까지) */
  box: Box3;
}

export class Library {
  private readonly shapes = new Map<string, Shape>();
  private readonly loose = new Map<string, BufferGeometry>();

  /** 마을에 선 것의 모형. 나무와 풀은 계절과 다시 자라는 모습에 따라 다르다 */
  shape(kind: string, look: number, state: SourceLook, season: Season): Shape {
    const model = MODELS[kind];
    const variant = !model || model.draw.length > 1 ? look : 0;
    const key = model ? `${kind}/${variant}` : `${kind}/${variant}/${state}/${season}`;
    const known = this.shapes.get(key);
    if (known) return known;
    const build = (draw: (m: Mesher) => void, ground?: number) => {
      const m = new Mesher(variant * 7 + kind.length * 31 + 5);
      draw(m);
      return m.build({ ground });
    };
    const body = build((m) => (model ? model.draw(m, variant) : drawNature(m, kind, state, season, variant)));
    const clear = model?.clear && build(model.clear);
    const parts = (model?.moving ?? []).map(({ draw, ...rest }) => ({ ...rest, geometry: build(draw, 0) }));
    const box = body.boundingBox!.clone();
    if (clear) box.union(clear.boundingBox!);
    for (const p of parts) box.union(p.geometry.boundingBox!.clone().applyMatrix4(new Matrix4().makeRotationY(p.ry ?? 0).setPosition(...p.at)));
    const shape: Shape = {
      key,
      body,
      clear,
      clearness: model?.clearness ?? 0.4,
      parts,
      smoke: model?.smoke ?? [],
      lights: model?.lights ?? (NATURE_LIGHT[kind] ? [NATURE_LIGHT[kind]] : []),
      pools: model?.pools ?? [],
      fire: model?.fire ?? [],
      box,
    };
    this.shapes.set(key, shape);
    return shape;
  }

  /** 이름을 붙여 한 번만 만드는 작은 모형(주민의 몸, 도구, 장식) */
  piece(name: string, draw: (m: Mesher) => void): BufferGeometry {
    let g = this.loose.get(name);
    if (!g) {
      const m = new Mesher(name.length * 13 + 3);
      draw(m);
      this.loose.set(name, (g = m.build({ ground: 0 })));
    }
    return g;
  }

  dispose() {
    for (const s of this.shapes.values()) for (const g of [s.body, s.clear, ...s.parts.map((p) => p.geometry)]) g?.dispose();
    for (const g of this.loose.values()) g.dispose();
    this.shapes.clear();
    this.loose.clear();
  }
}
