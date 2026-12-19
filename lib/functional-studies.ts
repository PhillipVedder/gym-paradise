import { MeshBuilder, type Material } from '@babylonjs/core';
import { numberPlate, rail } from './free-weights.ts';
import type { Parts, Point } from './machine-parts.ts';

const sides = [-1, 1];
function sphere(
  p: Parts,
  at: Point,
  width: number,
  height: number,
  depth: number,
  mat: Material,
) {
  const m = MeshBuilder.CreateSphere(
    'moulded shell',
    { diameterX: width, diameterY: height, diameterZ: depth, segments: 7 },
    p.steel.getScene(),
  );
  m.parent = p.root;
  m.material = mat;
  m.position.set(...at);
  return m;
}
function hoop(
  p: Parts,
  point: Point,
  diameter: number,
  t: number,
  mat: Material,
) {
  const m = MeshBuilder.CreateTorus(
    'rim',
    { diameter, thickness: t, tessellation: 14 },
    p.steel.getScene(),
  );
  m.parent = p.root;
  m.material = mat;
  m.position.set(...point);
  return m;
}

function dumbbells(p: Parts) {
  const { part, beam, link, axle, silver, plates, steel, foot, rubber } = p;
  for (const x of [-1.021, 0, 1.021]) {
    for (const z of [-0.194, 0.194]) foot(x, z, 0.133, 0.133);
    beam([x, 0.078, -0.228], [x, 0.078, 0.228], 0.073, 0.059);
    beam([x, 0.074, -0.194], [x, 0.795, 0.134], 0.065, 0.084);
    beam([x, 0.074, 0.211], [x, 0.596, 0.051], 0.051, 0.061);
    beam([x, 0.44, -0.184], [x, 0.44, 0.036], 0.063, 0.088);
    axle(x, 0.406, -0.045, 0.079, 0.024, silver, 6);
  }
  for (const row of [0, 1]) {
    const y = row ? 0.767 : 0.44,
      z = row ? 0.115 : -0.114;
    // Individual saddles under both end caps leave each handle exposed.
    for (const side of sides) {
      beam(
        [-1.14, y, z + side * 0.103],
        [1.14, y, z + side * 0.103],
        0.068,
        0.078,
      );
      part([2.286, 0.045, 0.014], [0, y + 0.032, z + side * 0.138], plates);
    }
    for (let i = 0; i < 10; i++) {
      const pair = Math.floor(i / 2),
        kg = 5 + pair * 2.5 + (row ? 0 : 12.5);
      const x = (i - 4.5) * 0.224;
      const radius = 0.064 + kg * 0.00131;
      const h = y + 0.047 + radius;
      link([x, h, z - 0.088], [x, h, z + 0.088], 0.031, silver);
      for (let k = -1; k <= 1; k++)
        link(
          [x, h, z + k * 0.04 - 0.002],
          [x, h, z + k * 0.04 + 0.002],
          0.032,
          steel,
          0,
          10,
        );
      for (const side of sides) {
        const f = z + side * 0.106;
        part([0.167, 0.019, 0.104], [x, y + 0.043, f], rubber);
        const end = (a: number, b: number, d: number, mat: Material, n = 20) =>
          link([x, h, z + side * a], [x, h, z + side * b], d, mat, 0, n);
        end(0.064, 0.151, radius * 2, plates);
        end(0.059, 0.068, radius * 1.88, rubber);
        end(0.151, 0.157, radius * 1.9, rubber);
        end(0.157, 0.16, radius * 1.44, steel);
        end(0.16, 0.162, radius * 1.26, plates);
      }
      numberPlate(p, kg, [x, h, z - 0.163], radius * 0.865);
    }
  }
}

function kettlebells(p: Parts) {
  const { link, part, foot, axle, steel, plates, rubber, silver, yellow } = p;
  for (const s of sides) {
    const x = 0.605 * s;
    for (const z of [-0.238, 0.238]) foot(x, z, 0.098, 0.133);
    rail(
      p,
      [
        [x, 0.062, -0.272],
        [x, 0.062, 0.221],
        [x, 0.071, 0.253],
        [x, 0.098, 0.273],
        [x, 0.133, 0.274],
        [x, 0.584, 0.274],
        [x, 0.616, 0.269],
        [x, 0.639, 0.244],
        [x, 0.641, 0.21],
        [x, 0.641, 0.074],
        [x, 0.622, 0.028],
        [x, 0.337, -0.254],
        [x, 0.299, -0.276],
        [x, 0.063, -0.276],
      ],
      0.072,
      steel,
    );
    for (const y of [0.285, 0.568])
      axle(x, y, y > 0.5 ? 0.213 : -0.165, 0.091, 0.023, silver, 6);
  }
  for (const row of [0, 1]) {
    const y = row ? 0.589 : 0.282,
      z = row ? 0.146 : -0.141;
    part([1.2, 0.065, 0.263], [0, y, z], steel, 0, 0.016);
    part([1.194, 0.013, 0.251], [0, y + 0.037, z], rubber);
    for (const s of sides)
      part([1.22, 0.047, 0.015], [0, y + 0.04, z + s * 0.132], plates);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.224,
        r = 0.079 + (1 - row) * 0.013 + i * 0.002;
      const h = y + 0.043;
      const body = h + r * 0.87;
      sphere(p, [x, body, z], 2 * r, 1.84 * r, 2 * r, plates);
      link([x, h, z], [x, h + 0.019, z], r * 1.16, plates);
      const top = body + r + 0.075;
      const path: Point[] = [
        [x - r * 0.62, body + 0.039, z],
        [x - r * 0.84, body + r + 0.016, z],
        [x - r * 0.8, top - 0.028, z],
        [x - r * 0.59, top - 0.007, z],
        [x - r * 0.34, top, z],
        [x + r * 0.34, top, z],
        [x + r * 0.59, top - 0.007, z],
        [x + r * 0.8, top - 0.028, z],
        [x + r * 0.84, body + r + 0.016, z],
        [x + r * 0.62, body + 0.039, z],
      ];
      rail(p, path, 0.029, plates);
      for (const side of sides)
        link(
          [x + side * r * 0.71, body + r * 0.656, z],
          [x + side * r * 0.756, body + r * 0.77, z],
          0.034,
          i % 2 ? yellow : silver,
        );
      link([x, body, z - r * 0.91], [x, body, z - r * 1.015], r * 0.82, steel);
      numberPlate(
        p,
        (row ? [5, 7.5, 10, 12.5, 15] : [17.5, 20, 25, 30, 32])[i],
        [x, body, z - r * 1.022],
        r * 0.66,
      );
    }
  }
}

function storage(p: Parts) {
  const {
    part,
    foot,
    axle,
    steel,
    plates,
    rubber,
    silver,
    yellow,
    beam,
    link,
  } = p;
  for (const s of sides) {
    const x = s * 0.592;
    for (const z of [-0.254, 0.256]) {
      foot(x, z, 0.124, 0.176);
      beam([x, 0.052, z], [x, 1.436, z], 0.066, 0.067);
      part([0.072, 0.017, 0.079], [x, 1.437, z], plates);
      for (let i = 0; i < 18; i++)
        axle(x, 0.133 + i * 0.07, z, 0.069, 0.019, plates, 8);
    }
    for (const y of [0.076, 0.515, 0.942, 1.36]) {
      beam([x, y, -0.255], [x, y, 0.255], 0.064, 0.056);
      for (const z of [-0.248, 0.248]) axle(x, y, z, 0.09, 0.025, silver, 6);
    }
  }
  for (const y of [0.139, 0.561, 0.976]) {
    part([1.154, 0.04, 0.491], [0, y, 0.01], steel, 0, 0.008);
    part([1.133, 0.011, 0.479], [0, y + 0.026, 0.01], rubber);
    for (const s of sides)
      beam(
        [-0.58, y + 0.042, s * 0.226],
        [0.58, y + 0.042, s * 0.226],
        0.049,
        0.036,
        plates,
      );
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.268,
      r = 0.115 + i * 0.004;
    sphere(
      p,
      [x, 0.593 + r, -0.07],
      r * 2,
      r * 2,
      r * 2,
      i % 2 ? rubber : plates,
    );
    for (const k of [-1, 1])
      hoop(p, [x, 0.593 + r, -0.07], r * 1.991, 0.006, silver).rotation.z =
        k * 0.76;
    hoop(p, [x, 0.593 + r, -0.07], r * 1.995, 0.007, steel);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.212;
    link([x, 0.265, -0.219], [x, 0.265, 0.224], 0.181, rubber, 0, 24);
    link([x, 0.265, -0.22], [x, 0.265, -0.222], 0.126, steel);
    link([x, 0.265, -0.223], [x, 0.265, -0.225], 0.093, plates);
    for (let j = -1; j <= 1; j++)
      hoop(p, [x, 0.265, 0.074 * j], 0.182, 0.009, plates).rotation.x =
        Math.PI / 2;
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.256;
    part([0.201, 0.127, 0.311], [x, 1.089, 0.022], plates, 0, 0.019);
    part([0.192, 0.068, 0.316], [x, 1.176, 0.022], rubber, 0, 0.016);
    part([0.054, 0.197, 0.324], [x, 1.122, 0.022], steel, 0, 0.007);
    part([0.039, 0.031, 0.005], [x, 1.147, -0.142], yellow);
  }
}

function plyobox(p: Parts) {
  const { part, plates, rubber, steel, yellow } = p;
  let bottom = 0;
  for (const h of [0.45, 0.3, 0.15]) {
    const y = bottom + h / 2;
    part([0.893, h - 0.009, 0.724], [0, y, 0], rubber, 0, 0.027);
    for (const s of sides) {
      part(
        [0.902, 0.023, 0.736],
        [0, y + s * (h * 0.5 - 0.016), 0],
        plates,
        0,
        0.01,
      );
      part([0.228, 0.081, 0.012], [0, y, 0.364 * s], steel, 0, 0.006);
      part([0.15, 0.035, 0.018], [0, y, 0.369 * s], plates, 0, 0.007);
      for (const k of sides) {
        part(
          [0.021, 0.119, 0.126],
          [0.449 * s, bottom + h - 0.061, 0.207 * k],
          plates,
          0,
          0.008,
        );
        part(
          [0.009, 0.008, 0.104],
          [0.458 * s, bottom + h - 0.099, 0.207 * k],
          yellow,
        );
      }
    }
    numberPlate(p, Math.round(h * 100), [0.29, y, -0.37], 0.172);
    part([0.885, 0.009, 0.719], [0, bottom + h - 0.0045, 0], plates, 0, 0.003);
    part([0.155, 0.014, 0.006], [-0.3, y, -0.365], yellow);
    bottom += h;
  }
  for (let i = 0; i < 22; i++)
    part([0.811, 0.002, 0.002], [0, 0.901, (i - 10.5) * 0.031], steel);
}

function sled(p: Parts) {
  const { part, link, beam, plates, steel, silver, grip, yellow } = p;
  for (const s of sides) {
    const x = s * 0.252;
    part([0.102, 0.054, 0.735], [x, 0.047, 0], steel, 0, 0.009);
    part([0.105, 0.024, 0.743], [x, 0.012, 0], plates);
    for (const f of sides) {
      beam([x, 0.04, f * 0.354], [x, 0.091, f * 0.443], 0.101, 0.063);
      link([x, 0.061, f * 0.311], [x, 0.163, f * 0.311], 0.069, plates);
    }
    link([x, 0.089, 0.311], [x, 0.643, 0.311], 0.044, steel);
    grip([x, 0.463, 0.311], [x, 0.755, 0.311], 0.047);
    link([x, 0.067, -0.311], [x, 0.397, -0.311], 0.044, steel);
  }
  for (const z of [-0.264, 0.254])
    beam([-0.254, 0.08, z], [0.254, 0.08, z], 0.069, 0.067);
  for (const y of [0.205, 0.345]) grip([-0.262, y, -0.311], [0.262, y, -0.311]);
  part([0.412, 0.041, 0.528], [0, 0.073, 0], steel, 0, 0.009);
  link([0, 0.087, 0], [0, 0.602, 0], 0.05, silver);
  link([0, 0.6, 0], [0, 0.611, 0], 0.055, yellow);
  for (let i = 0; i < 3; i++) {
    const y = 0.135 + i * 0.061;
    link([0, y - 0.029, 0], [0, y + 0.029, 0], 0.396, plates, 0, 40);
    hoop(p, [0, y + 0.023, 0], 0.376, 0.014, steel);
    link([0, y - 0.03, 0], [0, y + 0.031, 0], 0.089, silver);
  }
  hoop(p, [0, 0.079, -0.315], 0.071, 0.015, silver);
}

function punchbag(p: Parts) {
  const { link, beam, part, foot, axle, plates, silver, rubber, yellow } = p;
  const z = -0.181,
    back = 0.684;
  for (const s of sides) {
    const x = s * 0.594;
    foot(x, -0.686);
    foot(x, back);
    beam([x, 0.072, -0.72], [x, 0.072, back], 0.092, 0.076);
    beam([x, 0.079, 0.337], [0, 0.075, back], 0.062, 0.071);
    beam([x, 0.079, 0.119], [0, 1.535, back], 0.062, 0.069);
    link([x, 0.1, 0.568], [x, 0.34, 0.568], 0.046, silver);
    for (const h of [0.142, 0.191])
      link([x, h - 0.022, 0.568], [x, h + 0.022, 0.568], 0.174, plates, 0, 20);
  }
  beam([-0.602, 0.082, back], [0.602, 0.082, back], 0.087, 0.096);
  beam([0, 0.067, back], [0, 2.283, back], 0.091, 0.103);
  beam([0, 2.293, back + 0.038], [0, 2.293, z - 0.092], 0.09, 0.094);
  beam([0, 1.731, back], [0, 2.259, z + 0.13], 0.077, 0.08);
  for (const h of [1.525, 1.693, 2.286])
    axle(0, h, back, 0.119, 0.038, silver, 6);
  link([0, 2.108, z], [0, 2.282, z], 0.029, silver);
  hoop(p, [0, 2.115, z], 0.083, 0.013, silver).rotation.x = Math.PI / 2;
  link([0, 0.568, z], [0, 1.718, z], 0.35, rubber, 0, 40);
  for (const h of [0.583, 1.696]) hoop(p, [0, h, z], 0.34, 0.019, plates);
  for (const h of [0.66, 1.585])
    link([0, h - 0.029, z], [0, h + 0.029, z], 0.354, plates, 0, 36);
  for (const f of sides)
    for (const s of sides) {
      const x = s * 0.119,
        d = z + f * 0.118;
      link([x, 1.552, d], [x, 1.751, d], 0.031, plates);
      for (let i = 0; i < 12; i++) {
        const t = i / 12;
        const m = hoop(
          p,
          [x * (1 - t), 1.742 + t * 0.366, z + f * 0.118 * (1 - t)],
          0.038,
          0.007,
          silver,
        );
        m.rotation.x = Math.PI / 2;
        m.rotation.y = i % 2 ? Math.PI / 2 : 0;
      }
    }
  part([0.131, 0.078, 0.012], [0, 1.455, z - 0.168], plates, 0, 0.005);
  part([0.078, 0.011, 0.006], [0, 1.455, z - 0.176], yellow);
}

function boxingring(p: Parts) {
  const { part, foot, link, beam, plates, steel, silver, rubber, yellow } = p;
  const half = 2.7432,
    ropes = 2.4384;
  part([half * 2, 0.237, half * 2], [0, 0.162, 0], plates, 0, 0.018);
  part(
    [half * 2 + 0.004, 0.036, half * 2 + 0.004],
    [0, 0.287, 0],
    rubber,
    0,
    0.013,
  );
  for (const s of sides) {
    for (const h of [0.085, 0.241]) {
      part([half * 2, 0.011, 0.008], [0, h, half * s], steel);
      part([0.008, 0.011, half * 2], [half * s, h, 0], steel);
    }
    for (let i = -3; i <= 3; i++) {
      foot(i * 0.85, s * 2.618, 0.182, 0.163);
      foot(s * 2.618, i * 0.85, 0.182, 0.163);
      for (const y of [0.158]) {
        part([0.012, 0.211, 0.013], [i * 0.781, y, s * half], steel);
        part([0.013, 0.211, 0.012], [s * half, y, i * 0.781], steel);
      }
    }
    for (const y of [0.667, 0.946, 1.219, 1.497]) {
      const mat = y > 1.4 ? rubber : y < 0.8 ? steel : silver;
      link([-ropes, y, s * ropes], [ropes, y, s * ropes], 0.043, mat);
      link([s * ropes, y, -ropes], [s * ropes, y, ropes], 0.043, mat);
    }
    for (const u of [-1.18, 1.18]) {
      part([0.072, 0.901, 0.051], [u, 1.081, s * ropes], plates, 0, 0.006);
      part([0.051, 0.901, 0.072], [s * ropes, 1.081, u], plates, 0, 0.006);
    }
    for (const f of sides) {
      const x = s * 2.636,
        z = f * 2.636;
      link([x, 0.171, z], [x, 1.63, z], 0.092, steel);
      link([x, 1.596, z], [x, 1.65, z], 0.108, plates);
      for (const y of [0.667, 0.946, 1.219, 1.497]) {
        link([x, y, z], [s * ropes, y, f * ropes], 0.027, silver);
        link(
          [s * 2.562, y, f * 2.562],
          [s * 2.459, y, f * 2.459],
          0.065,
          plates,
        );
      }
      const pad = part(
        [0.233, 1.109, 0.207],
        [s * ropes, 1.039, f * ropes],
        s * f === 1 ? rubber : steel,
        0,
        0.05,
      );
      pad.rotation.y = (s * f * Math.PI) / 4;
      for (const y of [0.565, 1.522]) {
        part(
          [0.244, 0.043, 0.218],
          [s * ropes, y, f * ropes],
          plates,
          0,
          0.009,
        ).rotation.y = (s * f * Math.PI) / 4;
      }
      part(
        [0.41, 0.003, 0.032],
        [s * 1.805, 0.309, f * 1.805],
        yellow,
      ).rotation.y = (s * f * Math.PI) / 4;
    }
  }
  for (const s of sides) {
    beam(
      [-2.13, 0.308, 2.13 * s],
      [2.13, 0.308, 2.13 * s],
      0.001,
      0.017,
      steel,
    );
    part([0.017, 0.001, 4.26], [2.13 * s, 0.308, 0], steel);
  }
}

export const functionalStudies = {
  boxingring,
  punchbag,
  plyobox,
  storage,
  sled,
  kettlebells,
  dumbbells,
};
