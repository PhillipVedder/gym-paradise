import {
  Color3,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Quaternion,
  TransformNode,
  Vector3,
  VertexData,
  type Material,
  type Scene,
  type ShadowGenerator,
} from '@babylonjs/core';
import { EQUIPMENT, type EquipmentKind } from './gym-data.ts';
import { buildExtraEquipment } from './equipment-models.ts';
import { machineParts, type Parts } from './machine-parts.ts';
import { isProduct, type ProductKind } from './product-catalogue.ts';
import { incline, row, legPress } from './hammer-strength.ts';
import { skillmill, pureBench, ride } from './technogym.ts';

const builders: Record<ProductKind, (p: Parts) => void> = {
  hsincline: incline,
  hsrow: row,
  hslinear: legPress,
  tgskillmill: skillmill,
  tgpure: pureBench,
  tgride: ride,
};

// Split each face into a small border and a flat centre, then project
// the border onto a rounded box. All pads are merged by finish afterwards.
function softenPad(mesh: Mesh, radius = 0.045) {
  const half = mesh.getBoundingInfo().boundingBox.extendSize;
  const r = Math.min(radius, half.x * 0.55, half.y * 0.55, half.z * 0.55);
  if (r < 0.002) return;
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [],
    uvs: number[] = [];
  const extent = half.asArray();
  for (let axis = 0; axis < 3; axis++)
    for (const sign of [-1, 1]) {
      const u = (axis + 1) % 3,
        v = (axis + 2) % 3;
      const steps = (k: number) => [
        -extent[k],
        -extent[k] + r * 0.43,
        -extent[k] + r,
        extent[k] - r,
        extent[k] - r * 0.43,
        extent[k],
      ];
      const start = positions.length / 3;
      for (const y of steps(v))
        for (const x of steps(u)) {
          const point = [0, 0, 0];
          point[axis] = sign * extent[axis];
          point[u] = x;
          point[v] = y;
          const core = point.map((n, i) =>
            Math.max(-extent[i] + r, Math.min(extent[i] - r, n)),
          );
          const normal = Vector3.FromArray(point)
            .subtract(Vector3.FromArray(core))
            .normalize();
          normals.push(...normal.asArray());
          positions.push(
            ...Vector3.FromArray(core).add(normal.scale(r)).asArray(),
          );
          uvs.push(0.5 + x / (2 * extent[u]), 0.5 + y / (2 * extent[v]));
        }
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++) {
          const a = start + i * 6 + j;
          const face = [a, a + 6, a + 1, a + 1, a + 6, a + 7];
          indices.push(...(sign > 0 ? face : face.reverse()));
        }
    }
  const data = new VertexData();
  Object.assign(data, { positions, indices, normals, uvs });
  data.applyToMesh(mesh);
}

export function createMachineFactory(scene: Scene, shadows?: ShadowGenerator) {
  const pbr = (
    name: string,
    color: string,
    metallic: number,
    roughness: number,
  ) => {
    const m = new PBRMaterial(name, scene);
    m.albedoColor = Color3.FromHexString(color).toLinearSpace();
    m.metallic = metallic;
    m.roughness = roughness;
    return m;
  };
  const steel = pbr('powder coated graphite', '#3f454e', 0.42, 0.29),
    rubber = pbr('stitched upholstery', '#12161d', 0.045, 0.53),
    silver = pbr('brushed steel', '#c4ccd1', 0.9, 0.23),
    plates = pbr('rubber coated plates', '#25292f', 0.12, 0.47),
    yellow = pbr('adjustment handles', '#ffbe3b', 0.25, 0.42);
  const box = (
    name: string,
    size: number[],
    pos: number[],
    mat: Material,
    parent?: TransformNode,
  ) => {
    const m = MeshBuilder.CreateBox(
      name,
      { width: size[0], height: size[1], depth: size[2] },
      scene,
    );
    m.position.set(pos[0], pos[1], pos[2]);
    m.material = mat;
    if (parent) m.parent = parent;
    return m;
  };
  const beam = (
    name: string,
    a: number[],
    b: number[],
    width: number,
    mat: Material,
    parent?: TransformNode,
    round = false,
  ) => {
    const av = Vector3.FromArray(a),
      bv = Vector3.FromArray(b);
    const dir = bv.subtract(av);
    const mesh = round
      ? MeshBuilder.CreateCylinder(
          name,
          { height: dir.length(), diameter: width, tessellation: 12 },
          scene,
        )
      : MeshBuilder.CreateBox(
          name,
          { width, height: dir.length(), depth: width },
          scene,
        );
    mesh.position.copyFrom(av.add(bv).scale(0.5));
    dir.normalize();
    const dot = Vector3.Dot(Vector3.Up(), dir);
    if (dot < 0.9999) {
      const axis =
        dot < -0.9999
          ? Vector3.Right()
          : Vector3.Cross(Vector3.Up(), dir).normalize();
      mesh.rotationQuaternion = Quaternion.RotationAxis(
        axis,
        Math.acos(Math.max(-1, Math.min(1, dot))),
      );
    }
    mesh.material = mat;
    if (parent) mesh.parent = parent;
    return mesh;
  };
  const plate = (
    pos: number[],
    diameter: number,
    thickness: number,
    parent: TransformNode,
    axis: 'x' | 'z' = 'x',
  ) => {
    const m = MeshBuilder.CreateCylinder(
      'weight plate',
      { height: thickness, diameter, tessellation: 20 },
      scene,
    );
    m.position.set(...(pos as [number, number, number]));
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    else m.rotation.x = Math.PI / 2;
    m.material = plates;
    m.parent = parent;
    const cap = MeshBuilder.CreateCylinder(
      'plate hub',
      {
        height: thickness + 0.015,
        diameter: diameter * 0.23,
        tessellation: 12,
      },
      scene,
    );
    cap.position.copyFrom(m.position);
    cap.rotation.copyFrom(m.rotation);
    cap.material = silver;
    cap.parent = parent;
    if (diameter >= 0.32) {
      for (const side of [-1, 1]) {
        const ring = MeshBuilder.CreateTorus(
          'moulded plate edge',
          {
            diameter: diameter * 0.81,
            thickness: 0.016,
            tessellation: 24,
          },
          scene,
        );
        ring.rotation.copyFrom(m.rotation);
        ring.position.copyFrom(m.position);
        ring.position[axis] += thickness * 0.5 * side;
        ring.parent = parent;
        ring.material = plates;
      }
    }
  };
  const equipmentFinishes = new Map<string, PBRMaterial>();
  function finish(base: PBRMaterial, color: string) {
    const key = `${base.name}:${color}`;
    let mat = equipmentFinishes.get(key);
    if (!mat) {
      mat = base.clone(key)!;
      mat.albedoColor = Color3.FromHexString(color).toLinearSpace();
      equipmentFinishes.set(key, mat);
    }
    return mat;
  }
  function equipment(
    kind: EquipmentKind,
    id: string,
    frame: string,
    upholstery: string,
  ) {
    const frameMaterial = finish(steel, frame),
      padMaterial = finish(rubber, upholstery);
    const root = new TransformNode(id, scene);
    root.metadata = { kind, frame, upholstery };
    const b = (size: number[], p: number[], m: Material = steel) =>
      box('frame', size, p, m, root);
    const bar = (
      a: number[],
      v: number[],
      w = 0.09,
      m: Material = steel,
      round = false,
    ) => beam('support', a, v, w, m, root, round);
    const seat = (y = 0.65, z = -0.35) => {
      b([0.53, 0.16, 0.65], [0, y, z], rubber);
      bar([0, 0.15, z], [0, y, z], 0.12);
    };
    const stack = (x: number, z: number, height = 1.8) => {
      for (const side of [-1, 1]) {
        b([0.08, height + 0.14, 0.44], [x + side * 0.34, height / 2 + 0.09, z]);
        b([0.048, 0.08, 0.47], [x + side * 0.34, height + 0.14, z], silver);
      }
      b([0.8, 0.14, 0.44], [x, height + 0.21, z]);
      b([0.43, 0.17, 0.04], [x, height - 0.01, z - 0.18], rubber);
      b([0.24, 0.028, 0.02], [x, height - 0.01, z - 0.207], yellow);
      b([0.5, height, 0.25], [x, height / 2 + 0.12, z], steel);
      for (let y = 0.28; y < height - 0.2; y += 0.1)
        b([0.47, 0.072, 0.32], [x, y, z], plates);
      for (const side of [-1, 1])
        bar(
          [x + side * 0.29, 0.12, z],
          [x + side * 0.29, height + 0.2, z],
          0.036,
          silver,
          true,
        );
      b([0.09, 0.04, 0.12], [x, height * 0.5, z - 0.22], yellow);
    };
    if (isProduct(kind)) {
      builders[kind](
        machineParts(
          root,
          { steel, rubber, silver, plates, yellow },
          softenPad,
        ),
      );
    } else if (
      buildExtraEquipment(kind, {
        scene,
        root,
        b,
        bar,
        seat,
        stack,
        plate,
        steel,
        rubber,
        silver,
        plates,
        yellow,
      })
    ) {
    } else if (kind === 'bench') {
      bar([0, 0.17, -0.72], [0, 0.17, 0.66], 0.13);
      bar([-0.4, 0.12, -0.6], [0.4, 0.12, -0.6], 0.12);
      bar([-0.4, 0.12, 0.6], [0.4, 0.12, 0.6], 0.12);
      seat(0.5, -0.53);
      const back = b([0.47, 0.15, 1.0], [0, 0.75, 0.12], rubber);
      back.rotation.x = -0.55;
      bar([0, 0.2, 0.45], [0, 0.9, 0.43], 0.1);
      b([0.18, 0.05, 0.1], [0.18, 0.45, -0.32], yellow);
    } else if (kind === 'rack') {
      for (const x of [-0.86, 0.86])
        for (const z of [-0.76, 0.76]) {
          b([0.11, 2.65, 0.11], [x, 1.35, z]);
          b([0.3, 0.06, 0.28], [x, 0.06, z]);
          for (let y = 0.65; y < 2.2; y += 0.15)
            b([0.015, 0.036, 0.045], [x + 0.065, y, z], silver);
        }
      for (const z of [-0.76, 0.76])
        bar([-0.86, 2.64, z], [0.86, 2.64, z], 0.1);
      for (const x of [-0.86, 0.86]) {
        bar([x, 0.48, -0.8], [x, 0.48, 0.8], 0.075, silver);
        bar([x, 2.65, -0.76], [x, 2.65, 0.76], 0.1);
      }
      for (const x of [-0.86, 0.86]) {
        b([0.15, 0.13, 0.35], [x, 1.58, -0.27], yellow);
        for (const y of [0.52, 1.04, 1.56]) {
          bar([x, y, 0.76], [x, y, 0.48], 0.055, silver, true);
          plate([x, y, 0.61], 0.435, 0.14, root, 'z');
        }
      }
      bar([-1, 1.65, -0.2], [1, 1.65, -0.2], 0.05, silver, true);
      for (const x of [-0.86, 0.86]) {
        plate([x, 1.65, -0.2], 0.49, 0.11, root);
        plate([x, 1.65, -0.2], 0.35, 0.16, root);
      }
    } else if (kind === 'dumbbells') {
      for (const x of [-1.65, 1.65]) {
        bar([x, 0.08, -0.28], [x, 1.02, 0.25], 0.08);
        bar([x, 0.08, 0.33], [x, 0.75, -0.2], 0.08);
        b([0.5, 0.05, 0.8], [x, 0.04, 0]);
      }
      for (const y of [0.53, 0.96]) {
        const z = y > 0.7 ? 0.16 : -0.17;
        b([3.7, 0.06, 0.38], [0, y, z]);
        for (let i = 0; i < 9; i++) {
          const x = -1.58 + i * 0.395;
          bar(
            [x, y + 0.12, z - 0.2],
            [x, y + 0.12, z + 0.2],
            0.04,
            silver,
            true,
          );
          plate([x, y + 0.12, z - 0.17], 0.16 + i * 0.014, 0.1, root, 'z');
          plate([x, y + 0.12, z + 0.17], 0.16 + i * 0.014, 0.1, root, 'z');
        }
      }
    } else if (kind === 'cable') {
      for (const x of [-1.45, 1.45]) {
        b([0.65, 0.1, 1.15], [x, 0.1, 0]);
        stack(x, 0.22, 2.1);
        bar([x, 0, -0.42], [x, 2.5, -0.42], 0.09);
        bar([x, 2.5, -0.42], [x, 2.5, 0.4], 0.09);
        bar([x, 2.26, -0.4], [x, 1.3, -0.55], 0.018, silver, true);
        b([0.17, 0.14, 0.18], [x, 1.5, -0.46], yellow);
        bar(
          [x - 0.12, 1.15, -0.57],
          [x + 0.12, 1.15, -0.57],
          0.04,
          rubber,
          true,
        );
      }
      bar([-1.5, 2.5, -0.35], [1.5, 2.5, -0.35], 0.13);
      bar([-0.55, 2.44, -0.43], [0.55, 2.44, -0.43], 0.04, silver, true);
    } else if (kind === 'legpress') {
      for (const x of [-0.8, 0.8]) {
        bar([x, 0.13, -1.2], [x, 0.13, 1.2], 0.15);
        bar([x, 0.23, -0.8], [x, 1.8, 1.1], 0.075, silver, true);
        bar([x, 0.14, 1.1], [x, 1.8, 1.1], 0.1);
      }
      seat(0.43, -0.85);
      const back = b([0.62, 0.13, 0.83], [0, 0.64, -0.7], rubber);
      back.rotation.x = -0.68;
      const sled = b([1.15, 0.13, 0.72], [0, 1.18, 0.27], steel);
      sled.rotation.x = -0.68;
      bar([-1, 1.05, 0.3], [1, 1.05, 0.3], 0.06, silver, true);
      for (const x of [-0.89, 0.89]) {
        plate([x, 1.05, 0.3], 0.55, 0.17, root);
        plate([x, 1.05, 0.3], 0.42, 0.23, root);
      }
    } else {
      b([1.35, 0.13, 1.55], [0, 0.12, 0]);
      seat(0.65, -0.38);
      if (kind === 'pulldown') {
        stack(0, 0.69, 1.65);
        for (const x of [-0.48, 0.48])
          bar([x, 0.16, 0.66], [x, 2.5, 0.66], 0.09);
        bar([0, 2.5, 0.7], [0, 2.5, -0.2], 0.12);
        bar([0, 2.5, -0.2], [0, 2.1, -0.2], 0.016, silver, true);
        bar([-0.65, 2, -0.2], [0, 2.13, -0.2], 0.036, silver, true);
        bar([0, 2.13, -0.2], [0.65, 2, -0.2], 0.036, silver, true);
        bar([-0.35, 0.9, -0.38], [0.35, 0.9, -0.38], 0.16, rubber, true);
      } else if (kind === 'chest') {
        const back = b([0.5, 0.15, 0.98], [0, 1.12, 0.27], rubber);
        back.rotation.x = -1.35;
        for (const side of [-1, 1]) {
          bar([side * 0.72, 0.15, 0.75], [side * 0.72, 1.95, 0.5], 0.12);
          bar([side * 0.72, 1.9, 0.5], [side * 0.87, 1.05, -0.65], 0.095);
          bar(
            [side * 0.87, 1.05, -0.65],
            [side * 0.4, 1.05, -0.65],
            0.04,
            silver,
            true,
          );
          bar(
            [side * 0.4, 0.93, -0.65],
            [side * 0.4, 1.16, -0.65],
            0.055,
            rubber,
            true,
          );
          bar(
            [side * 0.6, 1.3, 0.3],
            [side * 1.05, 1.3, 0.3],
            0.05,
            silver,
            true,
          );
          plate([side * 0.99, 1.3, 0.3], 0.5, 0.12, root);
        }
        bar([-0.72, 1.92, 0.5], [0.72, 1.92, 0.5], 0.1);
      } else {
        const chest = b([0.5, 0.14, 0.55], [0, 1.14, 0.02], rubber);
        chest.rotation.x = 0.4;
        for (const side of [-1, 1]) {
          bar([side * 0.6, 0.16, 0.6], [side * 0.6, 1.55, 0.6], 0.12);
          bar([side * 0.6, 1.5, 0.6], [side * 0.6, 0.9, -0.47], 0.09);
          bar(
            [side * 0.6, 0.9, -0.47],
            [side * 0.25, 0.9, -0.47],
            0.045,
            silver,
            true,
          );
          plate([side * 0.67, 0.75, 0.45], 0.45, 0.12, root);
        }
      }
    }
    // Rounded edges catch the overhead strips on the seats and backrests.
    for (const mesh of root.getChildMeshes() as Mesh[]) {
      if (mesh.name === 'frame' && mesh.material === rubber) softenPad(mesh);
    }
    const pieces = root.getChildMeshes() as Mesh[];
    for (const piece of pieces) {
      if (piece.material === steel) piece.material = frameMaterial;
      if (piece.material === rubber) piece.material = padMaterial;
    }
    const groups = new Map<Material, Mesh[]>();
    for (const m of pieces) {
      const mat = m.material as Material;
      if (!groups.has(mat)) groups.set(mat, []);
      groups.get(mat)!.push(m);
    }
    for (const parts of groups.values()) {
      const finishRole =
        parts[0].material === frameMaterial
          ? 'frame'
          : parts[0].material === padMaterial
            ? 'upholstery'
            : null;
      const merged = Mesh.MergeMeshes(parts, true, true);
      if (merged) {
        merged.parent = root;
        merged.metadata = { itemId: id, finish: finishRole };
        merged.receiveShadows = true;
        shadows?.addShadowCaster(merged);
      }
    }
    // Keep every visual within its declared collision footprint.
    const ext = root.getHierarchyBoundingVectors(true);
    const e = EQUIPMENT[kind];
    const dx = ext.max.x - ext.min.x,
      dz = ext.max.z - ext.min.z;
    const scale = Math.min(1, (e.width - 0.05) / dx, (e.depth - 0.05) / dz);
    for (const mesh of root.getChildMeshes()) {
      mesh.position.y -= ext.min.y;
      mesh.position.x -= (ext.min.x + ext.max.x) / 2;
      mesh.position.z -= (ext.min.z + ext.max.z) / 2;
    }
    if (e.product) {
      const dy = ext.max.y - ext.min.y;
      // The Pure bench is posed below its fully raised height.
      root.scaling.set(
        e.width / dx,
        kind === 'tgpure' ? 1 : e.product.height / dy,
        e.depth / dz,
      );
    } else root.scaling.setAll(scale);
    return root;
  }

  return { equipment, finish, steel, rubber, equipmentFinishes };
}
