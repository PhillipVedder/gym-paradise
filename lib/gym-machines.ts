import {
  Color3,
  Mesh,
  PBRMaterial,
  TransformNode,
  Vector3,
  VertexData,
  type Geometry,
  type Material,
  type Scene,
  type ShadowGenerator,
} from '@babylonjs/core';
import { EQUIPMENT, type EquipmentKind } from './gym-data.ts';
import { builders } from './equipment-models.ts';
import { machineParts } from './machine-parts.ts';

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
  // Repeated stations share GPU buffers. Keep only geometry and offsets here.
  // Placement, finish and pick state belong to each individual mesh.
  type Batch = { geometry: Geometry; offset: Vector3; material: Material };
  const models = new Map<
    EquipmentKind,
    { scale: Vector3; batches: Batch[]; users: number }
  >();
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
    function bind(mesh: Mesh, mat: Material) {
      mesh.parent = root;
      mesh.material =
        mat === steel ? frameMaterial : mat === rubber ? padMaterial : mat;
      mesh.metadata = {
        itemId: id,
        finish: mat === steel ? 'frame' : mat === rubber ? 'upholstery' : null,
      };
      mesh.receiveShadows = true;
      shadows?.addShadowCaster(mesh);
    }
    root.onDisposeObservable.addOnce(() => {
      const model = models.get(kind);
      if (model && --model.users === 0) models.delete(kind);
    });
    const model = models.get(kind);
    if (model) {
      model.users++;
      root.scaling.copyFrom(model.scale);
      for (const { geometry, offset, material } of model.batches) {
        const copy = new Mesh(kind, scene);
        geometry.applyToMesh(copy);
        copy.position.copyFrom(offset);
        bind(copy, material);
      }
      return root;
    }
    builders[kind](
      machineParts(root, { steel, rubber, silver, plates, yellow }, softenPad),
    );
    const pieces = root.getChildMeshes() as Mesh[];
    const groups = new Map<Material, Mesh[]>();
    for (const m of pieces) {
      const mat = m.material as Material;
      if (!groups.has(mat)) groups.set(mat, []);
      groups.get(mat)!.push(m);
    }
    const batches: Batch[] = [];
    for (const [material, parts] of groups) {
      const merged = Mesh.MergeMeshes(parts, true, true);
      if (merged?.geometry) {
        bind(merged, material);
        batches.push({
          geometry: merged.geometry,
          offset: merged.position,
          material,
        });
      }
    }
    // Keep every visual within its declared collision footprint.
    const ext = root.getHierarchyBoundingVectors(true);
    const e = EQUIPMENT[kind];
    const dx = ext.max.x - ext.min.x,
      dz = ext.max.z - ext.min.z;

    for (const mesh of root.getChildMeshes()) {
      mesh.position.y -= ext.min.y;
      mesh.position.x -= (ext.min.x + ext.max.x) / 2;
      mesh.position.z -= (ext.min.z + ext.max.z) / 2;
    }
    const dy = ext.max.y - ext.min.y;
    // Rack specifications exclude the accessories resting on their top shelves.
    const posedHeight =
      kind === 'tgpure' || kind === 'kettlebells' || kind === 'dumbbells';
    root.scaling.set(
      e.width / dx,
      posedHeight ? 1 : e.product.height / dy,
      e.depth / dz,
    );

    models.set(kind, { scale: root.scaling.clone(), batches, users: 1 });
    return root;
  }

  return { equipment, finish, steel, rubber, equipmentFinishes };
}
