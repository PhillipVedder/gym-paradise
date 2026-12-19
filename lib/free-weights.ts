import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  PBRMaterial,
  Vector3,
  type Material,
} from '@babylonjs/core';
import type { Parts, Point } from './machine-parts.ts';

const sides = [-1, 1];

// A single atlas per scene for the weight end caps and jump-height tabs.
// The row index is addressed in local UV space, even after batching.
function numberPlate(
  p: Parts,
  value: number,
  point: Point,
  width: number,
  yaw = 0,
  pitch = 0,
) {
  const label = p.part([width, width * 0.54, 0.001], point, p.plates);
  const scene = label.getScene();
  label.rotation.set(pitch, yaw, 0);
  const values = [
    5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30, 32, 36, 40, 45, 50,
  ];
  const key = 'load and height markings';
  let ink = scene.getMaterialByName(key);
  if (!ink) {
    const mat = new PBRMaterial(key, scene);
    mat.albedoColor = Color3.White();
    mat.metallic = 0.05;
    mat.roughness = 0.6;
    if (typeof document !== 'undefined') {
      const tex = new DynamicTexture(
        key,
        { width: 512, height: 256 },
        scene,
        true,
      );
      const ctx = tex.getContext();
      ctx.fillStyle = '#15171c';
      ctx.fillRect(0, 0, 512, 256);
      ctx.font = 'bold 47px sans-serif';
      ctx.fillStyle = '#f4f3f7';
      values.forEach((n, i) => {
        const str = String(n);
        ctx.fillText(
          str,
          128 * (i % 4) + (128 - ctx.measureText(str).width) / 2,
          64 * Math.floor(i / 4) + 48,
        );
      });
      tex.update();
      mat.albedoTexture = tex;
    }
    ink = mat;
  }
  const i = values.indexOf(value);
  const uv = label.getVerticesData('uv')!;
  for (let k = 0; k < uv.length; k += 2) {
    uv[k] = (uv[k] + (i % 4)) / 4;
    uv[k + 1] = (uv[k + 1] + 3 - Math.floor(i / 4)) / 4;
  }
  label.setVerticesData('uv', uv);
  label.material = ink;
}

function rail(p: Parts, path: Point[], diameter: number, mat: Material) {
  const tube = MeshBuilder.CreateTube(
    'bent tube',
    {
      path: path.map((v) => Vector3.FromArray(v)),
      radius: diameter / 2,
      tessellation: 10,
      cap: 3,
    },
    p.steel.getScene(),
  );
  tube.parent = p.root;
  tube.material = mat;
}

function rack(p: Parts) {
  const {
    part,
    foot,
    beam,
    axle,
    grip,
    link,
    sleeve,
    plates,
    steel,
    silver,
    yellow,
  } = p;
  const front = -0.652,
    rear = 0.214,
    store = 0.574;
  for (const side of sides) {
    const x = 0.565 * side;
    beam([x, 0.078, -0.746], [x, 0.078, 0.749], 0.086, 0.088);
    for (const z of [front, rear, store]) {
      foot(x, z, 0.146, 0.171);
      beam([x, 0.069, z], [x, 2.288, z], 0.078, 0.078);
      part([0.081, 0.013, 0.081], [x, 2.294, z], plates);
      for (const y of [0.12, 0.176, 2.156, 2.211])
        axle(x, y, z, 0.099, 0.023, silver, 6);
      part([0.012, 0.156, 0.163], [x + 0.045 * side, 0.142, z], steel);
    }
    for (const z of [front, rear]) {
      for (let i = 0; i < 31; i++) {
        const y = 0.333 + 0.057 * i;
        axle(x, y, z, 0.079, 0.023, plates, 10);
        link([x, y, z - 0.04], [x, y, z + 0.04], 0.022, plates, 0, 10);
        if (i % 5 === 0)
          part([0.013, 0.004, 0.002], [x + 0.023, y, z - 0.04], silver);
      }
      part([0.111, 0.138, 0.096], [x, 0.827, z], plates, 0, 0.008);
      axle(x, 0.825, z, 0.146, 0.033, yellow);
      part([0.104, 0.144, 0.107], [x, 1.404, z], plates, 0, 0.008);
      part([0.087, 0.037, 0.16], [x, 1.35, z - 0.081], steel, 0.1, 0.005);
      part([0.088, 0.077, 0.02], [x, 1.381, z - 0.151], plates);
    }
    // Each flexible catch hangs between the front and rear posts.
    for (let i = 0; i < 10; i++) {
      const at = (k: number): Point => [
        x,
        0.84 - 0.052 * Math.sin((k * Math.PI) / 10),
        front + ((rear - front) * k) / 10,
      ];
      const v = at(i),
        w = at(i + 1);
      const strap = part(
        [0.069, 0.015, Math.hypot(w[2] - v[2], w[1] - v[1]) + 0.002],
        [x, (v[1] + w[1]) / 2, (v[2] + w[2]) / 2],
        plates,
      );
      strap.rotation.x = -Math.atan2(w[1] - v[1], w[2] - v[2]);
    }
    for (const [i, y] of [0.35, 0.802, 1.252, 1.669, 2.025].entries())
      sleeve(
        side,
        0.602,
        y,
        store,
        0.215,
        i < 2 ? 1 : 0,
        i === 0 ? 0.21 : 0.17,
      );
    beam([x, 2.195, front], [x, 2.195, store], 0.078, 0.125);
    for (const z of [front, store])
      part(
        [0.01, 0.164, 0.191],
        [x + side * 0.042, 2.191, z === front ? z + 0.047 : z - 0.048],
        steel,
      );
    link([x, 2.193, front], [side * 0.408, 2.254, front], 0.039, silver);
    grip([side * 0.403, 2.253, front], [side * 0.16, 2.253, front]);
    grip([side * 0.212, 2.253, front], [side * 0.212, 2.21, front + 0.26]);
  }
  axle(0, 2.213, front + 0.26, 1.132, 0.047, steel);
  axle(0, 2.255, front, 0.373, 0.038, steel);
  beam([-0.574, 2.157, store], [0.574, 2.157, store], 0.17, 0.081);
  beam([-0.574, 0.083, store], [0.574, 0.083, store], 0.078, 0.09);
  for (let i = -2; i <= 2; i++)
    part(
      [0.036, 0.08, 0.01],
      [i * 0.062, 2.158, store - 0.044],
      i === 0 ? yellow : silver,
    ).rotation.z = -0.31;
}

function smith(p: Parts) {
  const {
    part,
    beam,
    link,
    axle,
    joint,
    grip,
    silver,
    plates,
    foot,
    steel,
    sleeve,
    yellow,
  } = p;
  const guide = (y: number) => -0.422 + Math.tan((7 * Math.PI) / 180) * y;
  const y = 1.332,
    z = guide(y);
  axle(0, y, z, 1.48, 0.03, silver, 24);
  for (const side of sides) {
    const x = side * 0.625;
    for (const d of [-0.536, 0.492]) foot(x, d, 0.184, 0.148);
    beam([x, 0.094, -0.588], [x, 0.094, 0.535], 0.113, 0.094);
    beam([x, 0.097, 0.468], [x, 2.262, 0.454], 0.089, 0.132);
    beam([x, 0.128, -0.54], [x, 2.273, guide(2.273) - 0.116], 0.073, 0.094);
    beam([x, 2.266, -0.32], [x, 2.266, 0.52], 0.113, 0.091);
    beam([x, 0.224, 0.511], [x, 1.164, guide(1.164) + 0.122], 0.068, 0.09);
    link(
      [x, 0.095, guide(0.095)],
      [x, 2.257, guide(2.257)],
      0.046,
      silver,
      0,
      24,
    );
    beam(
      [x, 0.123, guide(0.123) + 0.118],
      [x, 2.271, guide(2.271) + 0.118],
      0.058,
      0.065,
    );
    for (let i = 0; i < 15; i++) {
      const k = 0.449 + 0.113 * i;
      axle(x + side * 0.041, k, guide(k) + 0.122, 0.151, 0.025, silver);
      axle(x + side * 0.108, k, guide(k) + 0.122, 0.016, 0.044, plates);
    }
    for (const k of [0.233, y]) {
      const pin: Point = [x, k, guide(k)];
      link(
        [x, k - 0.104, guide(k - 0.104)],
        [x, k + 0.104, guide(k + 0.104)],
        0.084,
        plates,
      );
      for (const delta of [-0.092, 0.092])
        link(
          [x, k + delta - 0.009, guide(k + delta - 0.009)],
          [x, k + delta + 0.009, guide(k + delta + 0.009)],
          0.089,
          silver,
        );
      joint(...pin, 0.14, 0.097);
    }
    for (const k of [0.34, 0.829, 1.318, 1.807])
      sleeve(
        side,
        0.663,
        k,
        0.459,
        0.324,
        k < 1 ? 1 : 0,
        k < 0.5 ? 0.181 : 0.153,
      );
    sleeve(side, 0.68, y, z, 0.414, 2);
    axle(side * 0.458, y, z, 0.183, 0.032, steel);
    axle(side * 0.314, y, z, 0.018, 0.033, plates);
    link(
      [x + side * 0.066, y, z],
      [x + side * 0.066, y + 0.052, z + 0.144],
      0.029,
      steel,
    );
    link(
      [x + side * 0.066, y + 0.052, z + 0.144],
      [x + side * 0.066, y + 0.007, z + 0.156],
      0.026,
      plates,
    );
    axle(x, 0.231, guide(0.231), 0.169, 0.039, yellow);
    // Routed cable passes over the two sheaves to a rear counterweight.
    for (const d of [guide(2.26), 0.338]) joint(x, 2.26, d, 0.127, 0.154);
    link([x, y + 0.077, z], [x, 2.297, guide(2.26) - 0.061], 0.009, plates);
    link([x, 2.332, guide(2.26)], [x, 2.332, 0.336], 0.009, plates);
    link([x, 2.27, 0.401], [x, 0.935, 0.401], 0.009, plates);
    link([x, 0.357, 0.369], [x, 1.081, 0.369], 0.073, plates);
    grip([x, 0.281, guide(0.281)], [x, 0.382, guide(0.382)]);
  }
  for (const h of [0.095, 2.21])
    beam([-0.64, h, 0.459], [0.64, h, 0.459], 0.095, 0.092);
  beam([-0.631, 2.242, -0.214], [0.631, 2.242, -0.214], 0.113, 0.087);
  part([0.304, 0.07, 0.005], [0, 2.241, -0.261], plates);
  for (const x of [-0.059, 0, 0.059])
    part([0.038, 0.011, 0.003], [x, 2.24, -0.265], silver);
}

function bench(p: Parts) {
  const {
    beam,
    part,
    foot,
    cushion,
    joint,
    axle,
    grip,
    silver,
    plates,
    yellow,
  } = p;
  beam([0, 0.086, -0.465], [0, 0.086, 0.576], 0.086, 0.089);
  for (const z of [-0.467, 0.506]) {
    const width = z < 0 ? 0.195 : 0.275;
    beam([-width, 0.078, z], [width, 0.078, z], 0.087, 0.085);
    for (const side of sides) foot(side * width, z, 0.077, 0.126);
  }
  for (const side of sides) {
    const x = 0.064 * side;
    beam([x, 0.147, -0.443], [x, 0.316, -0.235], 0.032, 0.082);
    beam([x, 0.307, -0.205], [x, 0.295, 0.521], 0.031, 0.065);
    beam([x, 0.132, 0.44], [x, 0.298, 0.19], 0.025, 0.064);
    joint(x, 0.295, 0.183, 0.045, 0.065);
    axle(side * 0.219, 0.065, 0.59, 0.048, 0.12, plates, 24);
    joint(side * 0.219, 0.065, 0.59, 0.055, 0.058);
    part([0.016, 0.093, 0.148], [side * 0.189, 0.087, 0.56], silver);
    axle(x, 0.124, 0.458, 0.071, 0.043, yellow);
  }
  for (let i = 0; i < 6; i++) {
    const z = 0.052 + i * 0.082;
    part([0.079, 0.064, 0.034], [0, 0.158, z], plates, -0.27, 0.008);
    axle(0, 0.159, z, 0.086, 0.024, silver, 8);
  }
  beam([0, 0.127, -0.208], [0, 0.339, -0.202], 0.081, 0.091);
  beam([0, 0.296, -0.204], [0, 0.319, -0.539], 0.061, 0.064);
  joint(0, 0.295, -0.209, 0.214, 0.094);
  axle(0.122, 0.256, -0.379, 0.111, 0.032, yellow);
  beam([0, 0.3, -0.515], [0, 0.237, -0.619], 0.032, 0.047, silver);
  grip([-0.102, 0.239, -0.634], [0.102, 0.239, -0.634]);
  cushion(0.313, 0.359, [0, 0.403, -0.411], 0, 0.106);
  cushion(0.291, 0.815, [0, 0.403, 0.205], 0, 0.106);
}

function preacher(p: Parts) {
  const { part, beam, foot, axle, joint, cushion, silver, plates, yellow } = p;
  beam([0, 0.089, -0.413], [0, 0.089, 0.291], 0.089, 0.084);
  beam([-0.364, 0.091, 0.303], [0.364, 0.091, 0.303], 0.084, 0.092);
  foot(0, -0.401, 0.232, 0.14);
  beam([0, 0.123, -0.291], [0, 0.325, -0.291], 0.102, 0.119);
  beam([0, 0.268, -0.291], [0, 0.483, -0.291], 0.067, 0.081, silver);
  for (let i = 0; i < 4; i++)
    axle(0, 0.338 + i * 0.033, -0.291, 0.071, 0.016, plates, 8);
  axle(0.107, 0.298, -0.291, 0.169, 0.041, yellow);
  cushion(0.319, 0.325, [0, 0.54, -0.293]);
  beam([0, 0.104, 0.167], [0, 0.85, 0.097], 0.094, 0.119);
  beam([0, 0.122, -0.172], [0, 0.623, 0.117], 0.071, 0.082);
  beam([-0.245, 0.83, 0.096], [0.245, 0.83, 0.096], 0.057, 0.08);
  cushion(0.603, 0.431, [0, 0.89, 0.078], 0.759, 0.115);
  for (const s of sides) {
    const x = s * 0.354;
    foot(x, 0.298, 0.138, 0.185);
    beam([x, 0.092, 0.308], [x, 0.617, 0.399], 0.074, 0.09);
    beam([x, 0.344, 0.343], [x, 0.492, 0.148], 0.043, 0.055);
    joint(x, 0.472, 0.176, 0.087, 0.069);
    for (const [h, z] of [
      [0.467, 0.171],
      [0.599, 0.397],
    ]) {
      part([0.103, 0.041, 0.146], [x, h, z], plates, 0.095, 0.01);
      part([0.103, 0.073, 0.021], [x, h + 0.022, z + 0.062], plates);
      part([0.102, 0.042, 0.022], [x, h + 0.021, z - 0.056], silver);
    }
  }
}

export const freeWeights = { smith, rack, bench, preacher };
export { numberPlate, rail };
