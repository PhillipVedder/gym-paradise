import {
  DynamicTexture,
  StandardMaterial,
  Texture,
  Color3,
  MeshBuilder,
  type Mesh,
  type Scene,
  type TransformNode,
} from '@babylonjs/core';
import type { GymDesign, RoomSize } from './gym-design.ts';
import { turfBounds } from './gym-design.ts';
import { surface } from './room-lighting.ts';

// Use metres in UV space so walls of different lengths can share one finish.
export function mapWall(
  mesh: Mesh,
  width: number,
  height: number,
  pitch: number,
) {
  const uv = mesh.getVerticesData('uv')!;
  for (let k = 0; k < uv.length; k += 2) {
    uv[k] *= width / pitch;
    uv[k + 1] *= height / pitch;
  }
  mesh.setVerticesData('uv', uv);
}
export function finishMap(file: string, scene: Scene, level = 1) {
  const tex = new Texture('/finishes/' + file, scene);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  tex.level = level;
  return tex;
}

// Bake the soft wall spots and cove gradients, one small map shared by
// the four elevations. A gutter on each edge prevents a bright wrap seam.
export function spotTexture(scene: Scene) {
  const t = new DynamicTexture(
    'downlight cone',
    { width: 128, height: 128 },
    scene,
    true,
  );
  t.hasAlpha = true;
  const ctx = t.getContext();
  for (let y = 0; y < 128; y++) {
    const v = y / 128,
      width = 0.14 + 0.53 * v;
    for (let x = 0; x < 128; x++) {
      const u = (x - 63.5) / 128;
      const a =
        Math.exp(-3.7 * (u / width) ** 2) * Math.min(1, 19 * v) * (1 - v) ** 2;
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  t.update();
  return t;
}

export function laneFinish(scene: Scene) {
  const grass = surface(
    scene,
    'custom turf',
    'grass.webp',
    'grass-normal.webp',
    0.93,
    0.02,
    0.9,
  );
  const ink = new StandardMaterial('stencilled rubber inlay', scene);
  const texture = new DynamicTexture(
    'track stencil atlas',
    { width: 1024, height: 1024 },
    scene,
    true,
  );
  const ctx = texture.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  // First atlas cell is solid white for ticks and rails.
  ctx.fillRect(0, 0, 90, 90);
  ctx.font = '900 50px sans-serif';
  for (let i = 1; i <= 100; i++) {
    ctx.fillText(
      String(i * 5),
      93 * (i % 11) + 46,
      93 * Math.floor(i / 11) + 48,
      88,
    );
  }
  texture.hasAlpha = true;
  texture.update();
  texture.anisotropicFilteringLevel = 8;
  ink.diffuseTexture = texture;
  ink.useAlphaFromDiffuseTexture = true;
  ink.specularColor = Color3.Black();
  ink.diffuseColor = new Color3(0.77, 0.76, 0.78);
  ink.transparencyMode = StandardMaterial.MATERIAL_ALPHATEST;
  function update(r: RoomSize, d: GymDesign) {
    const t = turfBounds(r, d);
    grass.scale(t.width, t.depth);
    grass.lighting.configure(r, d, 'turf');
    grass.mat.albedoColor = Color3.FromHexString(d.turfColor)
      .toLinearSpace()
      .scale(2.85);
    grass.mat.environmentIntensity = 0.52 * Math.sqrt(d.brightness);
  }
  function build(parent: TransformNode, r: RoomSize, d: GymDesign) {
    const t = turfBounds(r, d);
    function stripe(
      x: number,
      z: number,
      width: number,
      depth: number,
      cell = 0,
    ) {
      const m = MeshBuilder.CreateGround(
        'lane marking',
        { width, height: depth },
        scene,
      );
      m.material = ink;
      m.isPickable = false;
      m.position.set(x, 0.021, z);
      m.parent = parent;
      const uv = m.getVerticesData('uv')!;
      for (let k = 0; k < uv.length; k += 2) {
        // A constant sample avoids bleeding from adjacent numbers on thin lines.
        if (!cell) {
          uv[k] = 0.04;
          uv[k + 1] = 0.96;
          continue;
        }
        uv[k] = (93 * (cell % 11) + 5 + uv[k] * 83) / 1024;
        uv[k + 1] =
          1 - (93 * Math.floor(cell / 11) + 5 + (1 - uv[k + 1]) * 83) / 1024;
      }
      m.setVerticesData('uv', uv);
    }
    const mat = MeshBuilder.CreateGround(
      'training turf',
      { width: t.width, height: t.depth },
      scene,
    );
    mat.position.set(t.x, 0.016, t.z);
    mat.material = grass.mat;
    mat.isPickable = false;
    mat.parent = parent;
    for (const s of [-1, 1]) {
      const x = t.x + s * (t.width / 2 - 0.041);
      stripe(x, t.z, 0.041, t.depth);
      for (let i = 0; i < t.depth - 0.22; i++) {
        const z = t.z - t.depth / 2 + 0.14 + i;
        const major = i % 5 === 0;
        const tick =
          i === 0
            ? t.width / 2 - 0.04
            : Math.min(0.32 * t.width, major ? 0.36 : 0.17);
        stripe(x - (s * tick) / 2, z, tick, major ? 0.067 : 0.049);
        if (
          major &&
          d.laneNumbers &&
          i > 0 &&
          i < t.depth - 0.6 &&
          (t.width >= 1.65 || s < 0)
        ) {
          stripe(
            x - s * Math.min(0.28, t.width * 0.24),
            z + 0.262,
            0.378,
            0.4,
            i / 5,
          );
        }
      }
    }
  }
  return { update, build };
}
