import {
  MeshBuilder,
  type Material,
  type TransformNode,
} from '@babylonjs/core';
import { lightingGrid, type RoomSize, type GymDesign } from './gym-design.ts';

// Lengths in metres. Trusses run across the building, services along it.
// The rebuild groups these parts by finish, independent of bay count.
export function buildCeiling(
  parent: TransformNode,
  room: RoomSize,
  d: GymDesign,
  finishes: {
    deck: Material;
    steel: Material;
    metal: Material;
    trim: Material;
    white: Material;
    light: Material;
    black: Material;
  },
) {
  const { width: w, depth: l, height: h } = room;
  const { deck, steel, metal, trim, white, light, black } = finishes;
  const scene = parent.getScene();
  const rig = lightingGrid(room, d.fixtures);
  const { columns, rows, dx, dz, y, width: fw, length: fd } = rig;
  const k = Math.min(1, h / 6);
  function part(
    mat: Material,
    name: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
  ) {
    const mesh = MeshBuilder.CreateBox(name, { width, height, depth }, scene);
    mesh.parent = parent;
    mesh.isPickable = false;
    mesh.material = mat;
    mesh.position.set(x, y, z);
    return mesh;
  }
  function pipe(
    mat: Material,
    x: number,
    y: number,
    z: number,
    diameter: number,
    len: number,
  ) {
    const tube = MeshBuilder.CreateCylinder(
      'duct',
      { diameter, height: len, tessellation: 20 },
      scene,
    );
    tube.parent = parent;
    tube.isPickable = false;
    tube.material = mat;
    tube.position.set(x, y, z);
    tube.rotation.x = Math.PI / 2;
    return tube;
  }
  const count = (span: number, pitch: number, max = 64) =>
    Math.min(max, Math.max(1, Math.round(span / pitch)));
  const centres = (span: number, n: number) =>
    Array.from({ length: n }, (_, i) => ((i + 0.5) * span) / n - span / 2);
  const industrial = d.ceiling === 'industrial';
  if (d.ceiling !== 'open') {
    part(industrial ? deck : trim, 'soffit', 0, h + 0.065, 0, w, 0.12, l);
    const n = count(l, industrial ? 3.65 : 1.2, 100),
      m = count(w, industrial ? 0.85 : 0.6, 100);
    for (let i = 0; i <= n; i++) {
      const z = l * (i / n - 0.5);
      if (industrial) {
        part(steel, 'web', 0, h - 0.126 * k, z, w, 0.24 * k, 0.064);
        for (const offset of [0.037, 0.243])
          part(steel, 'flange', 0, h - offset * k, z, w, 0.035 * k, 0.192);
        part(metal, 'edge', 0, h - 0.23 * k, z + 0.098, w, 0.017, 0.009);
      } else part(steel, 'tee', 0, h - 0.014, z, w, 0.026, 0.016);
    }
    for (let i = 0; i <= m; i++) {
      const x = w * (i / m - 0.5);
      part(
        steel,
        'purlin',
        x,
        h - 0.034,
        0,
        industrial ? 0.041 : 0.016,
        0.069,
        l,
      );
    }
    if (industrial) {
      const joints = centres(l - 1, count(l, 2.25, 32));
      for (const s of [-1, 1]) {
        const x = w * 0.311 * s,
          yy = h - 0.485 * k;
        pipe(metal, x, yy, 0, 0.425 * k, l - 0.36);
        for (const z of joints) {
          pipe(steel, x, yy, z, 0.45 * k, 0.05);
          pipe(trim, x, yy, z - 0.032, 0.452 * k, 0.016);
          part(
            steel,
            'hanger',
            x + 0.22 * k,
            h - 0.31 * k,
            z,
            0.022,
            0.6 * k,
            0.034,
          );
        }
        for (let i = 0; i < 3; i++)
          pipe(
            i === 2 ? metal : steel,
            x + s * (0.42 + 0.112 * i),
            yy + 0.07 * k,
            0,
            (i ? 0.06 : 0.1) * k,
            l - 0.21,
          );
        // Long cable trays and pairs of circular air outlets in folded housings.
        const tx = w * s * 0.14;
        for (const offset of [-0.12, 0.12])
          part(
            steel,
            'cable tray',
            tx + offset,
            h - 0.385 * k,
            0,
            0.037,
            0.137 * k,
            l - 0.1,
          );
        for (const z of centres(l - 0.9, count(l, 0.58)))
          part(steel, 'rung', tx, h - 0.44 * k, z, 0.24, 0.025, 0.055);
        for (const z of centres(l - 2, count(l, 8.8, 6))) {
          part(metal, 'diffuser', x, yy - 0.29 * k, z, 1.03, 0.4 * k, 0.68);
          for (const offset of [-0.244, 0.244])
            for (const dir of [-1, 1]) {
              pipe(
                trim,
                x + offset,
                yy - 0.29 * k,
                z + dir * 0.35,
                0.322 * k,
                0.04,
              );
              pipe(
                black,
                x + offset,
                yy - 0.29 * k,
                z + dir * 0.37,
                0.248 * k,
                0.02,
              );
              pipe(
                steel,
                x + offset,
                yy - 0.29 * k,
                z + dir * 0.385,
                0.158 * k,
                0.022,
              );
            }
        }
      }
    }
  }
  const corners = [-1, 1];
  function lens(
    x: number,
    z: number,
    lx: number,
    lz: number,
    mat: Material,
    level = y,
  ) {
    part(
      black,
      'lamp extrusion',
      x,
      level + 0.052,
      z,
      lx + 0.032,
      0.086,
      lz + 0.032,
    );
    part(mat, 'diffuser lens', x, level, z, lx, 0.038, lz);
  }
  for (let a = 0; a < columns; a++)
    for (let b = 0; b < rows; b++) {
      const x = dx * (a + 0.5) - w / 2,
        z = dz * (b + 0.5) - l / 2;
      if (d.fixtures === 'panels') {
        lens(x, z, fw, fd, white);
        part(steel, 'panel divider', x, y - 0.022, z, fw, 0.009, 0.025);
      } else if (d.fixtures === 'strips') {
        lens(x - 0.18, z, 0.107, fd, white);
        lens(x + 0.18, z, 0.068, fd, light);
      } else {
        for (const [trimBy, mat] of [
          [0, white],
          [0.46, light],
        ] as const) {
          const halfX = fw / 2 - trimBy,
            halfZ = fd / 2 - trimBy;
          for (const s of corners) {
            lens(x + halfX * s, z, 0.076, 2 * halfZ + 0.074, mat);
            lens(x, z + halfZ * s, 2 * halfX - 0.076, 0.076, mat);
          }
        }
      }
      if (d.ceiling !== 'open') {
        for (const sx of corners)
          for (const sz of corners) {
            const px = x + (sx * fw) / 2,
              pz = z + (sz * fd) / 2;
            part(steel, 'suspension', px, (h + y) / 2, pz, 0.019, h - y, 0.019);
            if (d.fixtures === 'frames') {
              const link = part(
                black,
                'lamp bracket',
                px - sx * 0.23,
                y + 0.078,
                pz - sz * 0.23,
                0.058,
                0.054,
                0.72,
              );
              link.rotation.y = (sx * sz * Math.PI) / 4;
            }
          }
      }
    }
  // Lower wall grazing spots with a visible short barrel and a recessed lens.
  for (const s of corners) {
    const x = (w / 2 - 0.63) * s;
    part(steel, 'lighting rail', x, h - 0.36 * k, 0, 0.069, 0.073, l - 0.22);
    for (const z of centres(l, count(l, 4.2, 22))) {
      for (const [mat, offset, diameter, len] of [
        [black, 0.516, 0.162, 0.255],
        [white, 0.641, 0.123, 0.016],
      ] as const) {
        const lamp = pipe(
          mat,
          x + s * (offset - 0.516) * 0.42,
          h - offset * k,
          z,
          diameter,
          len * k,
        );
        lamp.rotation.set(0, 0, 0.44 * s);
      }
    }
  }
}
