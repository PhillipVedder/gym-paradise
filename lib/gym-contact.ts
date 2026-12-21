import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  StandardMaterial,
  Texture,
  type Scene,
  type TransformNode,
} from '@babylonjs/core';
import { EQUIPMENT, type EquipmentKind } from './gym-data.ts';

// Project the lowest faces of a new model onto its own local floor. A sharp
// layer grounds the feet, while a lower-resolution copy softens the edges.
// Downsampling works in canvas implementations without a blur filter.
function bakeContact(
  scene: Scene,
  root: TransformNode,
  width: number,
  depth: number,
) {
  const n = 128;
  const map = new DynamicTexture('base shadow', n, scene, true);
  const ctx = map.getContext() as CanvasRenderingContext2D;
  const mask = document.createElement('canvas');
  mask.width = mask.height = n;
  const pen = mask.getContext('2d')!;
  const soft = document.createElement('canvas');
  const blur = soft.getContext('2d')!;
  const centre = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  centre.addColorStop(0, '#00000088');
  centre.addColorStop(1, '#00000000');
  ctx.fillStyle = centre;
  ctx.fillRect(0, 0, n, n);

  // Child batches are merged in the unrotated machine's coordinate space.
  for (const mesh of root.getChildMeshes()) {
    const vertices = mesh.getVerticesData('position');
    const faces = mesh.getIndices();
    if (!vertices || !faces) continue;
    const p = mesh.position;
    const limit = 0.16 / root.scaling.y - p.y;
    function vertex(i: number, first = false) {
      const x = n * (0.5 + (vertices![i] + p.x) / width);
      const y = n * (0.5 - (vertices![i + 2] + p.z) / depth);
      if (first) pen.moveTo(x, y);
      else pen.lineTo(x, y);
    }
    pen.beginPath();
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i] * 3,
        b = faces[i + 1] * 3,
        c = faces[i + 2] * 3;
      if (Math.max(vertices[a + 1], vertices[b + 1], vertices[c + 1]) > limit)
        continue;
      // Use one winding so top and bottom faces don't cancel each other.
      if (
        (vertices[b] - vertices[a]) * (vertices[c + 2] - vertices[a + 2]) <=
        (vertices[b + 2] - vertices[a + 2]) * (vertices[c] - vertices[a])
      )
        continue;
      vertex(a, true);
      vertex(b);
      vertex(c);
      pen.closePath();
    }
    pen.fill();
  }
  for (const [size, opacity] of [
    [16, 0.55],
    [48, 0.68],
    [128, 0.55],
  ]) {
    soft.width = soft.height = size;
    blur.drawImage(mask, 0, 0, size, size);
    ctx.globalAlpha = opacity;
    ctx.drawImage(soft, 0, 0, n, n);
  }
  map.hasAlpha = true;
  map.wrapU = map.wrapV = Texture.CLAMP_ADDRESSMODE;
  map.update();
  const mat = new StandardMaterial('ground contact', scene);
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.diffuseTexture = map;
  mat.useAlphaFromDiffuseTexture = true;
  mat.disableLighting = true;
  mat.disableDepthWrite = true;
  return mat;
}

export function contactShadows(scene: Scene) {
  const cache = new Map<
    EquipmentKind,
    { material: StandardMaterial; users: number }
  >();
  return (root: TransformNode, kind: EquipmentKind) => {
    const spec = EQUIPMENT[kind];
    const width = (spec.width + 0.8) / root.scaling.x;
    const depth = (spec.depth + 0.8) / root.scaling.z;
    const entry = cache.get(kind) ?? {
      material: bakeContact(scene, root, width, depth),
      users: 0,
    };
    entry.users++;
    cache.set(kind, entry);
    const mesh = MeshBuilder.CreateGround(
      'ground contact',
      { width, height: depth },
      scene,
    );
    mesh.position.y = 0.026 / root.scaling.y;
    mesh.material = entry.material;
    mesh.parent = root;
    mesh.isPickable = false;
    root.onDisposeObservable.addOnce(() => {
      if (--entry.users === 0) {
        cache.delete(kind);
        entry.material.dispose(false, true);
      }
    });
  };
}
