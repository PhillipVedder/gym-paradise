import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  PBRMaterial,
  type Mesh,
} from '@babylonjs/core';
import type { Parts, Point } from './machine-parts.ts';

const sides = [-1, 1];
const legends = [
  'LEG EXTENSION',
  'LEG CURL',
  'PECTORAL FLY',
  'HIP ABDUCTION',
  'DIP / CHIN',
  'LATERAL RAISE',
  'LAT PULLDOWN',
  'CROSSOVER',
  'DUAL PULLEY',
];
const step = 0.032,
  firstPlate = 0.185,
  plateCount = 20;

// A single small atlas serves the index strips and all instruction plates.
// The guide illustrations and typography are original to this catalogue.
function placard(
  base: Mesh,
  at: Point,
  w: number,
  h: number,
  yaw: number,
  index: number,
) {
  const scene = base.getScene(),
    name = 'Selector guides';
  let mat = scene.getMaterialByName(name);
  if (!mat) {
    const m = new PBRMaterial(name, scene);
    m.metallic = 0.05;
    m.roughness = 0.48;
    if (typeof document !== 'undefined') {
      const tex = new DynamicTexture(
        name,
        { width: 1024, height: 512 },
        scene,
        true,
      );
      const c = tex.getContext();
      c.fillStyle = '#15171b';
      c.fillRect(0, 0, 1024, 512);
      c.fillStyle = '#e2e4e9';
      c.font = 'bold 16px sans-serif';
      for (let i = 0; i < plateCount; i++)
        c.fillText(String(i + 1), 972, ((i + 0.74) * 512) / plateCount);
      legends.forEach((label, i) => {
        const x = (i % 3) * 320,
          y = Math.floor(i / 3) * 168;
        c.fillStyle = '#373b42';
        c.fillRect(x + 2, y + 2, 316, 164);
        c.fillStyle = '#17191c';
        c.fillRect(x + 4, y + 4, 312, 160);
        c.fillStyle = '#f0c531';
        c.fillRect(x + 14, y + 10, 27, 4);
        c.fillStyle = '#f6f7f8';
        c.font = 'bold 22px sans-serif';
        c.fillText(label, x + 14, y + 39);
        for (const j of [0, 1]) {
          const u = x + 68 + j * 136;
          const line = (...points: [number, number][]) => {
            c.beginPath();
            c.moveTo(u + points[0][0], y + points[0][1]);
            for (const [dx, dy] of points.slice(1)) c.lineTo(u + dx, y + dy);
            c.stroke();
          };
          const head = (dx: number, dy: number) => {
            c.beginPath();
            c.arc(u + dx, y + dy, 9, 0, Math.PI * 2);
            c.fill();
          };
          c.lineWidth = 7;
          c.fillStyle = '#f3f3f3';
          c.strokeStyle = '#f3f3f3';
          if (i === 1) {
            head(-34, 102);
            line([-22, 108], [1, 100], [28, 108], [46 - j * 14, 110 - j * 30]);
            line([-20, 106], [-28, 127], [-45, 127]);
            c.fillStyle = '#e68349';
            c.fillRect(u + 8, y + 97, 14, 9);
          } else if (i === 0) {
            head(0, 65);
            line([0, 81], [0, 111], [24, 113], [24 + j * 27, 144 - j * 30]);
            line([0, 84], [16, 98], [36, 94]);
            c.fillStyle = '#e68349';
            c.fillRect(u + 3, y + 106, 12, 9);
          } else {
            const lift = i === 4 ? j * 14 : 0;
            head(0, 71 - lift);
            line([0, 85 - lift], [0, 114 - lift]);
            for (const side of sides) {
              const stance = i === 3 ? 10 + j * 24 : 14;
              line(
                [0, 114 - lift],
                [side * stance, 125 - lift],
                [side * (stance + 4), 148 - lift],
              );
              const reach = i === 2 || i === 5 || i >= 7;
              const elbow = reach ? 21 + j * 11 : 21;
              line(
                [0, 86 - lift],
                [side * elbow, (reach ? 110 - j * 26 : 93 - j * 17) - lift],
                [side * (reach ? 24 + j * 24 : 33), reach ? 124 - j * 51 : 61],
              );
              c.fillStyle = '#e68349';
              c.fillRect(
                u + side * (i === 3 ? 10 : 12) - 5,
                y + (i === 3 ? 114 : 82) - lift,
                10,
                8,
              );
              c.fillStyle = '#f3f3f3';
            }
          }
        }
        c.fillStyle = '#ecc33b';
        c.fillRect(x + 134, y + 95, 25, 4);
      });
      tex.update();
      m.albedoTexture = tex;
    } else m.albedoColor = new Color3(0.024, 0.025, 0.03);
    mat = m;
  }
  const face = MeshBuilder.CreatePlane(
    'station legend',
    { width: w, height: h },
    scene,
  );
  face.parent = base.parent;
  face.material = mat;
  face.position.set(...at);
  face.rotation.y = yaw;
  const uv = face.getVerticesData('uv')!;
  for (let i = 0; i < uv.length; i += 2) {
    if (index < 0) uv[i] = (960 + uv[i] * 64) / 1024;
    else {
      uv[i] = ((index % 3) * 320 + uv[i] * 320) / 1024;
      uv[i + 1] = 1 - ((Math.floor(index / 3) + 1 - uv[i + 1]) * 168) / 512;
    }
  }
  face.setVerticesData('uv', uv);
}

function stack(
  p: Parts,
  x: number,
  z: number,
  height: number,
  card: number,
  yaw = 0,
  span = 0.546,
) {
  const { part, plates, steel, yellow, silver, link } = p;
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  const at = (u: number, v: number, t: number): Point => [
    x + cos * u + sin * t,
    v,
    z + cos * t - sin * u,
  ];
  const box = (s: Point, q: Point, m = steel, r = 0) => {
    const obj = part(s, at(...q), m, 0, r);
    obj.rotation.y = yaw;
    return obj;
  };
  const tech = card === 3 || card >= 7;
  const w = span / 2;
  box([span, 0.108, 0.25], [0, 0.11, 0], steel, 0.024);
  box(
    [span - 0.067, height - 0.22, 0.055],
    [0, height * 0.5, 0.094],
    plates,
    0.018,
  );
  // Vent ribs, recessed service panel and fasteners also read in a rear view.
  box([span * 0.57, 0.363, 0.013], [0, height - 0.445, 0.123], steel, 0.005);
  box([span * 0.548, 0.35, 0.009], [0, height - 0.445, 0.13], plates);
  for (let i = 0; i < 9; i++)
    box(
      [span * 0.412, 0.009, 0.005],
      [0, height - 0.347 - i * 0.025, 0.135],
      steel,
    );
  for (const u of [-1, 1]) {
    for (const v of [0.213, height - 0.184])
      link(
        at(u * w * 0.72, v, 0.12),
        at(u * w * 0.72, v, 0.128),
        0.019,
        silver,
        0,
        6,
      );
  }
  for (const side of sides) {
    const a = side * (w - 0.04);
    box([0.094, 0.06, 0.23], [a, 0.03, 0], plates, 0.012);
    box([0.077, height - 0.134, 0.17], [a, height / 2, -0.013], steel, 0.026);
    box(
      [0.054, height - 0.26, 0.123],
      [a - side * 0.044, height / 2, 0.017],
      plates,
    );
    box([0.026, 0.036, 0.186], [a, 0.13, -0.014], silver);
    link(
      at(a * 0.49, 0.1, -0.008),
      at(a * 0.49, height - 0.08, -0.008),
      0.023,
      silver,
    );
    for (const y of [0.19, height - 0.16])
      link(at(a, y, -0.098), at(a, y, -0.107), 0.021, silver, 0, 6);
    if (tech) {
      box(
        [0.062, height - 0.34, 0.052],
        [a - side * 0.024, height / 2, -0.1],
        plates,
      );
      box(
        [0.012, 0.087, 0.008],
        [a - side * 0.017, height - 0.352, -0.129],
        yellow,
      );
    }
  }
  box(
    [span, height > 1.795 ? 0.161 : 0.129, 0.247],
    [0, height - 0.089, 0],
    steel,
    0.034,
  );
  box([span - 0.022, 0.045, 0.224], [0, height - 0.024, 0], plates, 0.017);
  box(
    [span - 0.144, height - 0.976, 0.038],
    [0, (height + 0.858) / 2, -0.092],
    plates,
    0.016,
  );
  const face = box(
    [span * 0.646, 0.175, 0.038],
    [0, height - 0.249, -0.126],
    plates,
    0.012,
  );
  placard(face, at(0, height - 0.249, -0.146), span * 0.615, 0.153, yaw, card);
  box([0.091, 0.01, 0.007], [0, height - 0.073, -0.125], silver);
  for (let i = 0; i < plateCount; i++) {
    const y = firstPlate + step * i;
    box(
      [span - 0.189, step - 0.003, 0.155],
      [0, y, -0.021],
      i === plateCount - 1 ? steel : plates,
    );
    box([0.012, 0.012, 0.003], [0, y, -0.1], steel);
  }
  placard(
    face,
    at(-0.051, firstPlate + (step * (plateCount - 1)) / 2, -0.1),
    0.057,
    step * plateCount,
    yaw,
    -1,
  );
  const pin = firstPlate + step * 11;
  link(at(0, pin, -0.098), at(0, pin, -0.147), 0.022, silver);
  link(at(0, pin, -0.139), at(0, pin, -0.173), 0.04, yellow);
  const selectorTop = firstPlate + step * plateCount;
  link(at(0, selectorTop, -0.03), at(0, height - 0.079, -0.03), 0.012, plates);
  link(
    at(0, selectorTop - 0.011, -0.03),
    at(0, selectorTop + 0.064, -0.03),
    0.038,
    silver,
  );
  link(at(0.089, 0.815, -0.044), at(0.089, 0.86, -0.044), 0.046, yellow);
}

// Bearings, pivots and end caps are visible from the side in Explore.
function roller(p: Parts, x: number, y: number, z: number, w = 0.2, d = 0.151) {
  const { axle, plates, rubber, silver } = p;
  axle(x, y, z, w, d, rubber, 28);
  axle(x, y, z, w + 0.012, d * 0.93, plates, 28);
  axle(x, y, z, w + 0.019, d * 0.77, rubber, 24);
  axle(x, y, z, w + 0.024, d * 0.4, plates, 16);
  axle(x, y, z, w + 0.026, d * 0.185, silver, 8);
}
function seat(
  p: Parts,
  x: number,
  z: number,
  y: number,
  w = 0.365,
  depth = 0.404,
) {
  const { part, beam, cushion, silver, plates, yellow, axle } = p;
  beam([x, 0.066, z], [x, y - 0.154, z], 0.1, 0.119);
  part([0.08, 0.198, 0.09], [x, y - 0.154, z], silver);
  part([0.115, 0.033, 0.126], [x, y - 0.165, z], plates, 0, 0.008);
  for (let i = 0; i < 4; i++)
    axle(x, y - 0.14 + i * 0.019, z, 0.084, 0.01, plates, 8);
  part([w * 0.68, 0.034, depth * 0.7], [x, y - 0.066, z], p.steel, 0, 0.009);
  axle(x + 0.086, y - 0.201, z, 0.123, 0.022, silver);
  axle(x + 0.156, y - 0.201, z, 0.067, 0.04, yellow);
  cushion(w, depth, [x, y, z], 0.046);
}
function wheel(p: Parts, x: number, y: number, z: number, d = 0.128) {
  const { axle, plates, steel, silver } = p;
  axle(x, y, z, 0.039, d, plates, 24);
  axle(x, y, z, 0.044, d * 0.81, steel, 24);
  axle(x, y, z, 0.053, d * 0.55, plates);
  axle(x, y, z, 0.068, d * 0.21, silver, 6);
}
function startCam(p: Parts, x: number, y: number, z: number) {
  const { axle, silver, steel, plates, yellow } = p;
  axle(x, y, z, 0.053, 0.269, plates, 32);
  axle(x, y, z, 0.059, 0.246, silver, 32);
  axle(x, y, z, 0.068, 0.18, steel, 24);
  axle(x, y, z, 0.103, 0.071, plates, 24);
  axle(x, y, z, 0.124, 0.034, silver, 6);
  for (let i = 0; i < 5; i++) {
    const angle = i * 0.435 - 0.87;
    axle(
      x,
      y + 0.103 * Math.cos(angle),
      z + 0.103 * Math.sin(angle),
      0.061,
      0.016,
      plates,
      8,
    );
  }
  axle(x + 0.053, y + 0.103, z, 0.059, 0.013, silver);
  axle(x + 0.108, y + 0.103, z, 0.064, 0.032, yellow);
}
function floorRail(p: Parts, x: number, front: number, rear: number) {
  p.beam([x, 0.082, front], [x, 0.082, rear], 0.09, 0.081);
  p.foot(x, front);
  p.foot(x, rear);
}
function legextension(p: Parts) {
  const {
    part,
    beam,
    link,
    axle,
    joint,
    grip,
    cushion,
    plates,
    silver,
    yellow,
  } = p;
  stack(p, -0.473, 0.026, 1.63, 0, -Math.PI / 2, 0.6);
  const x = 0.133;
  floorRail(p, x, -0.526, 0.506);
  beam([-0.399, 0.089, 0.253], [x, 0.089, 0.253], 0.086, 0.086);
  beam([-0.402, 0.081, -0.19], [x, 0.081, -0.306], 0.077, 0.081);
  seat(p, x, 0.008, 0.594, 0.391, 0.456);
  beam([x, 0.102, 0.273], [x, 1.071, 0.438], 0.086, 0.116);
  beam([x, 0.102, -0.057], [x, 0.447, 0.326], 0.073, 0.073);
  part([0.084, 0.066, 0.129], [x, 0.901, 0.396], silver, 0.039);
  axle(x + 0.093, 0.902, 0.409, 0.146, 0.036, yellow);
  cushion(0.321, 0.611, [x, 0.94, 0.29], -1.3);
  for (const side of sides) {
    const sx = x + side * 0.269;
    beam([x, 0.44, 0.158], [sx, 0.532, 0.119], 0.043, 0.045);
    grip([sx, 0.532, 0.128], [sx, 0.627, -0.158]);
  }
  beam([-0.152, 0.079, -0.249], [-0.152, 0.59, -0.225], 0.083, 0.082);
  startCam(p, -0.168, 0.588, -0.224);
  axle(-0.116, 0.588, -0.224, 0.15, 0.039, silver);
  beam([-0.087, 0.586, -0.224], [-0.087, 0.239, -0.294], 0.048, 0.068);
  beam([-0.087, 0.239, -0.294], [-0.087, 0.218, -0.409], 0.053, 0.07);
  link([-0.087, 0.214, -0.41], [0.417, 0.214, -0.41], 0.036, silver);
  roller(p, x + 0.036, 0.215, -0.409, 0.431, 0.174);
  joint(-0.087, 0.239, -0.294, 0.074, 0.062);
  axle(-0.031, 0.252, -0.31, 0.049, 0.032, yellow);
  link([-0.383, 0.747, -0.1], [-0.193, 0.618, -0.223], 0.014, plates);
}
function legcurl(p: Parts) {
  const { beam, link, axle, joint, grip, cushion, silver, yellow, plates } = p;
  stack(p, -0.41, -0.023, 1.4, 1, -Math.PI / 2, 0.576);
  const x = 0.124;
  floorRail(p, x, -0.708, 0.664);
  beam([-0.37, 0.082, -0.247], [x, 0.082, -0.412]);
  beam([-0.37, 0.082, 0.207], [x, 0.082, 0.358]);
  beam([x, 0.078, 0.536], [x, 0.559, 0.466], 0.082, 0.093);
  beam([x, 0.08, -0.313], [x, 0.702, 0.008], 0.076, 0.109);
  beam([x, 0.505, 0.611], [x, 0.702, 0.009], 0.077, 0.085);
  beam([x, 0.702, 0.009], [x, 0.606, -0.383], 0.077, 0.085);
  cushion(0.368, 0.604, [x, 0.692, 0.326], 0.284);
  cushion(0.394, 0.403, [x, 0.728, -0.202], -0.229);
  for (const side of sides) {
    const a = x + side * 0.285;
    link([x, 0.594, 0.416], [a, 0.565, 0.526], 0.043);
    link([a, 0.565, 0.526], [a, 0.592, 0.642], 0.043);
    grip([a, 0.592, 0.642], [a, 0.492, 0.82]);
  }
  beam([-0.137, 0.087, -0.365], [-0.137, 0.69, -0.422], 0.066, 0.079);
  startCam(p, -0.145, 0.683, -0.427);
  axle(-0.092, 0.683, -0.427, 0.219, 0.037, silver);
  beam([-0.063, 0.68, -0.425], [-0.063, 0.839, -0.704], 0.054, 0.059);
  joint(-0.063, 0.841, -0.711, 0.081, 0.069);
  axle(0.173, 0.842, -0.708, 0.507, 0.036, silver);
  roller(p, 0.174, 0.842, -0.708, 0.427, 0.184);
  axle(0.431, 0.842, -0.708, 0.023, 0.046, yellow);
  link([-0.328, 0.458, -0.246], [-0.161, 0.611, -0.402], 0.015, plates);
}

// An overhead cam is shared by the two fly arms. The outer handles stay
// vertical, while the horizontal grips sit just inboard for the reverse fly.
function pecdeck(p: Parts) {
  const {
    part,
    beam,
    link,
    axle,
    joint,
    grip,
    cushion,
    plates,
    silver,
    yellow,
  } = p;
  stack(p, 0, 0.487, 1.722, 2);
  floorRail(p, 0, -0.528, 0.52);
  beam([-0.391, 0.081, 0.338], [0.391, 0.081, 0.338], 0.084, 0.077);
  for (const s of sides) p.foot(s * 0.376, 0.338);
  seat(p, 0, -0.22, 0.49, 0.319, 0.428);
  beam([0, 0.08, 0.077], [0, 1.69, 0.114], 0.085, 0.109);
  cushion(0.267, 0.761, [0, 0.939, -0.019], -1.497, 0.104);
  beam([0, 1.669, 0.476], [0, 1.675, -0.18], 0.118, 0.097);
  beam([0, 1.394, 0.095], [0, 1.671, 0.408], 0.05, 0.066);
  beam([-0.242, 1.664, -0.158], [0.242, 1.664, -0.158], 0.065, 0.061);
  for (const s of sides) {
    const x = s * 0.191;
    link([x, 1.652, -0.163], [x, 1.708, -0.163], 0.282, plates, 0, 32);
    link([x, 1.711, -0.163], [x, 1.724, -0.163], 0.251, silver, 0, 32);
    link([x, 1.72, -0.163], [x, 1.784, -0.163], 0.071, plates);
    for (let i = 0; i < 6; i++) {
      const a = i * 0.44 - 0.72,
        z = -0.163 - 0.103 * Math.cos(a),
        u = x + s * 0.103 * Math.sin(a);
      link([u, 1.723, z], [u, 1.727, z], 0.016, plates, 0, 8);
    }
    beam([x, 1.751, -0.16], [s * 0.585, 1.689, -0.209], 0.059, 0.066);
    beam([s * 0.579, 1.689, -0.209], [s * 0.666, 1.571, -0.352], 0.059, 0.066);
    beam([s * 0.666, 1.571, -0.352], [s * 0.635, 1.079, -0.354], 0.061, 0.069);
    joint(s * 0.58, 1.688, -0.21, 0.088, 0.077);
    link([s * 0.289, 1.725, -0.194], [s * 0.289, 1.794, -0.194], 0.036, yellow);
    link([s * 0.634, 1.092, -0.354], [s * 0.612, 1.038, -0.53], 0.033, silver);
    grip([s * 0.612, 1.033, -0.53], [s * 0.612, 1.321, -0.53]);
    grip([s * 0.612, 1.315, -0.53], [s * 0.42, 1.315, -0.485]);
    link([s * 0.621, 1.314, -0.53], [s * 0.644, 1.313, -0.363], 0.027, silver);
    link([s * 0.257, 1.68, -0.112], [s * 0.125, 1.623, 0.397], 0.01, plates);
    axle(s * 0.665, 1.571, -0.352, 0.073, 0.038, silver, 6);
    part([0.014, 0.061, 0.055], [s * 0.671, 1.377, -0.354], plates);
  }
}

function abductor(p: Parts) {
  const { part, beam, link, grip, cushion, plates, silver, yellow, steel } = p;
  stack(p, 0, -0.661, 1.498, 3, Math.PI, 0.639);
  floorRail(p, 0, -0.568, 0.706);
  beam([-0.329, 0.086, -0.634], [0.329, 0.086, -0.634], 0.079, 0.089);
  seat(p, 0, 0.246, 0.484, 0.424, 0.472);
  beam([0, 0.113, 0.423], [0, 1.082, 0.735], 0.074, 0.094);
  beam([0, 0.136, 0.285], [0, 0.495, 0.526], 0.072, 0.079);
  cushion(0.391, 0.746, [0, 0.882, 0.56], -1.234, 0.123);
  link([0, 0.228, 0.23], [0, 0.268, 0.23], 0.35, plates, 0, 36);
  link([0, 0.269, 0.23], [0, 0.279, 0.23], 0.308, silver, 0, 36);
  for (const s of sides) {
    const x = s * 0.291;
    beam([0, 0.345, 0.266], [s * 0.315, 0.362, 0.354], 0.056, 0.059);
    link([s * 0.311, 0.355, 0.348], [s * 0.329, 0.482, 0.328], 0.034);
    grip([s * 0.329, 0.482, 0.328], [s * 0.328, 0.474, 0.105]);
    // Independent knee pad pivots with two offset foot pegs each.
    beam([s * 0.087, 0.307, 0.259], [x, 0.296, -0.121], 0.059, 0.059);
    beam([x, 0.301, -0.12], [x, 0.135, -0.399], 0.059, 0.053);
    link([x, 0.264, -0.113], [x, 0.742, -0.113], 0.052, silver);
    link([x, 0.321, -0.113], [x, 0.541, -0.113], 0.074, steel);
    link([x, 0.736, -0.113], [x, 0.765, -0.113], 0.068, yellow);
    part([0.038, 0.264, 0.24], [x, 0.601, -0.113], plates, -0.11, 0.017);
    part(
      [0.095, 0.276, 0.246],
      [x - s * 0.058, 0.598, -0.113],
      p.rubber,
      -0.11,
      0.044,
    );
    link([x, 0.145, -0.392], [x, 0.09, -0.483], 0.036, silver);
    for (const [y, z] of [
      [0.11, -0.458],
      [0.189, -0.303],
    ])
      grip([x - s * 0.01, y, z], [x + s * 0.148, y, z], 0.061);
    p.joint(x, 0.288, -0.116, 0.102, 0.108);
    beam([0, 0.075, 0.642], [s * 0.257, 0.075, 0.642], 0.075, 0.067);
    p.foot(s * 0.259, 0.639);
  }
  link([0.103, 0.302, 0.136], [0.18, 0.392, -0.045], 0.029, silver);
  link([0.18, 0.392, -0.045], [0.209, 0.475, -0.109], 0.044, yellow);
}

function assisted(p: Parts) {
  const { part, beam, link, axle, joint, grip, cushion, plates, silver } = p;
  stack(p, 0, 0.449, 1.887, 4);
  beam([-0.413, 0.089, 0.414], [0.413, 0.089, 0.414], 0.08, 0.081);
  beam([-0.399, 1.712, 0.418], [0.399, 1.712, 0.418], 0.081, 0.079);
  for (const s of sides) {
    const x = s * 0.385;
    floorRail(p, x, -0.507, 0.487);
    beam([x, 0.089, 0.411], [x, 2.126, 0.131], 0.087, 0.107);
    beam([x, 0.125, -0.263], [x, 0.818, 0.307], 0.079, 0.084);
    beam([x, 1.702, 0.18], [x, 1.702, 0.418], 0.058, 0.076);
    beam([x, 2.118, 0.129], [x, 2.16, -0.321], 0.064, 0.078);
    beam([x, 1.792, 0.171], [x, 2.143, -0.281], 0.063, 0.064);
    link([x, 2.139, -0.286], [s * 0.31, 2.149, -0.459], 0.036, silver);
    grip([s * 0.226, 2.15, -0.459], [s * 0.38, 2.15, -0.459]);
    grip([s * 0.38, 2.15, -0.459], [s * 0.551, 2.072, -0.454]);
    grip([s * 0.227, 2.149, -0.459], [s * 0.227, 2.143, -0.239]);
    beam([x, 1.205, 0.262], [x, 1.19, -0.205], 0.065, 0.066);
    joint(x, 1.201, -0.198, 0.098, 0.077);
    link([x, 1.186, -0.202], [s * 0.309, 1.187, -0.282], 0.04, silver);
    grip([s * 0.309, 1.187, -0.282], [s * 0.309, 1.187, -0.534], 0.043);
    link([s * 0.193, 0.183, 0.194], [s * 0.193, 1.589, 0.194], 0.041, silver);
    beam([x, 0.206, 0.386], [s * 0.168, 0.206, 0.167], 0.077, 0.071);
    beam([x, 1.56, 0.21], [s * 0.174, 1.56, 0.195], 0.066, 0.066);
    link([s * 0.193, 0.616, 0.194], [s * 0.193, 0.847, 0.194], 0.073, plates);
    beam([s * 0.194, 0.697, 0.194], [s * 0.194, 0.698, -0.332], 0.052, 0.063);
    joint(s * 0.194, 0.703, 0.119, 0.071, 0.077);
    for (const i of [0, 1]) {
      const z = -0.44 + i * 0.259,
        y = 0.253 + i * 0.225;
      beam([x, 0.116, z], [x, y, z], 0.072, 0.082);
      part([0.25, 0.048, 0.223], [x, y, z], plates, 0, 0.017);
      for (let j = -3; j <= 3; j++)
        part([0.208, 0.008, 0.011], [x, y + 0.027, z + j * 0.026], silver);
    }
  }
  axle(0, 2.145, -0.456, 0.587, 0.036);
  axle(0, 2.15, -0.288, 0.824, 0.057, p.steel);
  axle(0, 2.123, 0.116, 0.779, 0.059, p.steel);
  cushion(0.466, 0.53, [0, 0.782, -0.164]);
  beam([-0.189, 0.673, 0.153], [0.189, 0.673, 0.153], 0.067, 0.064);
  wheel(p, 0, 1.958, 0.349, 0.143);
  beam([0, 1.791, 0.442], [0, 2.106, 0.121]);
  link([0, 0.675, 0.156], [0, 1.951, 0.278], 0.013, plates);
  link([0, 1.951, 0.419], [0, 1.702, 0.435], 0.013, plates);
}

function lateral(p: Parts) {
  const { beam, link, joint, cushion, grip, silver, plates } = p;
  stack(p, 0, 0.391, 1.4, 5);
  floorRail(p, 0, -0.478, 0.422);
  beam([-0.35, 0.09, 0.343], [0.35, 0.09, 0.343], 0.088, 0.084);
  seat(p, 0, -0.311, 0.489, 0.353, 0.352);
  beam([0, 0.11, 0.205], [0, 1.182, 0.155], 0.083, 0.097);
  beam([-0.337, 1.18, 0.136], [0.337, 1.18, 0.136], 0.055, 0.059);
  beam([0, 1.206, 0.152], [0, 1.245, 0.367]);
  cushion(0.231, 0.36, [0, 0.933, 0.008], -1.67, 0.105);
  beam([0, 0.94, 0.15], [0, 0.94, 0.013]);
  for (const s of sides) {
    p.foot(s * 0.35, 0.348);
    const x = s * 0.245;
    link([x, 1.173, 0.071], [x, 1.173, 0.187], 0.172, plates, 0, 24);
    link([x, 1.173, 0.067], [x, 1.173, 0.055], 0.119, silver, 0, 24);
    link([x, 1.173, 0.122], [x, 1.173, -0.225], 0.042, silver);
    beam([x, 1.173, -0.225], [s * 0.388, 0.878, -0.232], 0.049, 0.061);
    joint(x, 1.173, -0.225, 0.073, 0.081);
    joint(s * 0.391, 0.872, -0.232, 0.078, 0.071);
    roller(p, s * 0.356, 0.875, -0.233, 0.167, 0.131);
    link([s * 0.41, 0.869, -0.237], [s * 0.376, 0.981, -0.016], 0.029, silver);
    grip([s * 0.376, 0.974, -0.012], [s * 0.276, 1.094, 0.021], 0.035);
    link([x, 1.151, 0.186], [x, 0.78, 0.334], 0.013, plates);
  }
}

function pulldown(p: Parts) {
  const { beam, link, grip, silver, plates, yellow, axle } = p;
  stack(p, 0, 0.542, 1.715, 6);
  floorRail(p, 0, -0.635, 0.584);
  beam([-0.339, 0.089, 0.54], [0.339, 0.089, 0.54], 0.072, 0.083);
  seat(p, 0, -0.398, 0.481, 0.347, 0.399);
  beam([0, 0.072, -0.064], [0, 0.573, -0.064], 0.079, 0.085);
  beam([0, 0.487, -0.064], [0, 0.668, -0.074], 0.056, 0.063, silver);
  axle(0.088, 0.539, -0.073, 0.127, 0.036, yellow);
  axle(0, 0.667, -0.08, 0.581, 0.043, silver);
  beam([0, 2.174, 0.514], [0, 2.18, -0.28], 0.059, 0.085);
  wheel(p, 0, 2.154, -0.276, 0.144);
  wheel(p, 0, 2.154, 0.527, 0.144);
  for (const s of sides) {
    const x = s * 0.199;
    p.foot(s * 0.336, 0.542);
    roller(p, s * 0.144, 0.668, -0.081, 0.221, 0.139);
    beam([x, 1.271, 0.557], [x, 2.152, 0.525], 0.079, 0.098);
    beam([x, 1.642, 0.536], [s * 0.037, 2.161, -0.061], 0.054, 0.056);
    beam([x, 2.17, 0.524], [0, 2.179, 0.532], 0.078, 0.095);
    link([0, 1.764, -0.347], [s * 0.219, 1.764, -0.347], 0.029, silver);
    grip([s * 0.216, 1.765, -0.347], [s * 0.409, 1.689, -0.343]);
  }
  link([0, 1.612, 0.597], [0, 2.155, 0.597], 0.011, plates);
  link([0, 2.225, 0.537], [0, 2.225, -0.283], 0.011, plates);
  link([0, 2.155, -0.347], [0, 1.818, -0.347], 0.011, plates);
  link([0, 1.824, -0.347], [0, 1.755, -0.347], 0.021, silver);
  link([0, 1.894, -0.347], [0, 1.834, -0.347], 0.058, plates);
}

function slidingPulley(
  p: Parts,
  x: number,
  z: number,
  height: number,
  exit: number,
) {
  const { part, link, axle, silver, yellow, plates, steel } = p;
  const start = 0.255,
    end = height - 0.198;
  part([0.065, height - 0.196, 0.071], [x, height * 0.5, z], silver, 0, 0.011);
  for (let i = 0; i < 36; i++) {
    const y = start + ((end - start) * i) / 35;
    part([0.016, 0.015, 0.003], [x, y, z - 0.036], plates);
  }
  link(
    [x - 0.039, 0.171, z - 0.025],
    [x - 0.039, height - 0.136, z - 0.025],
    0.009,
    plates,
  );
  link(
    [x + 0.039, 0.171, z - 0.025],
    [x + 0.039, height - 0.136, z - 0.025],
    0.009,
    plates,
  );
  wheel(p, x, height - 0.121, z, 0.119);
  wheel(p, x, 0.18, z, 0.119);
  part([0.137, 0.212, 0.125], [x, exit, z], plates, 0, 0.015);
  part([0.104, 0.071, 0.137], [x, exit, z], steel);
  axle(x, exit + 0.073, z, 0.169, 0.035, yellow);
  link(
    [x, exit + 0.068, z - 0.093],
    [x, exit - 0.068, z - 0.093],
    0.071,
    silver,
  );
  part([0.079, 0.054, 0.115], [x, exit, z - 0.124], plates);
  wheel(p, x, exit, z - 0.169, 0.116);
  const eye = z - 0.225;
  link([x, exit, eye], [x, exit - 0.113, eye], 0.012, plates);
  link([x, exit - 0.089, eye], [x, exit - 0.137, eye], 0.048, plates);
  link([x, exit - 0.13, eye], [x, exit - 0.19, eye], 0.016, silver);
  for (const s of sides) {
    link(
      [x, exit - 0.182, eye],
      [x + s * 0.099, exit - 0.306, eye],
      0.016,
      plates,
    );
    axle(x + s * 0.085, exit - 0.307, eye, 0.026, 0.039, yellow);
  }
  axle(x, exit - 0.306, eye, 0.203, 0.027, silver);
  axle(x, exit - 0.306, eye, 0.145, 0.035, plates);
}
function cableStation(p: Parts, wide: boolean) {
  const { part, beam, link, grip, plates, silver, yellow } = p;
  const y = wide ? 2.41 : 2.324;
  const outer = wide ? 1.591 : 0.556;
  const guide = wide ? 1.198 : 0.649;
  const front = wide ? -0.003 : -0.304;
  const rear = wide ? 0.108 : 0.417;
  const cap = y - 0.134;
  // Both stations share a height-adjustable exit and two independent stacks.
  // The open span has separate feet so the centre remains clear of rails.
  for (const side of sides) {
    const x = side * outer,
      g = side * guide;
    stack(p, x, rear, y - 0.043, wide ? 7 : 8, 0, wide ? 0.501 : 0.52);
    for (const a of [-1, 1]) {
      const u = x + a * 0.156;
      part([0.124, 0.047, 0.139], [u, 0.024, wide ? 0.295 : 0.515], plates);
      part([0.124, 0.047, 0.139], [u, 0.024, wide ? -0.295 : -0.513], plates);
      beam(
        [u, 0.085, wide ? 0.291 : 0.51],
        [u, 0.085, wide ? -0.292 : -0.514],
        0.087,
        0.082,
      );
    }
    beam([g, 0.087, front], [x, 0.088, rear], 0.082, 0.097);
    beam([g, cap, front], [x, cap, rear], 0.09, 0.116);
    if (!wide) {
      beam([g, 0.099, front], [x + side * 0.153, 0.094, front], 0.077, 0.081);
      beam([g, cap, front], [g, cap - 0.277, rear], 0.04, 0.056);
      part([0.095, 0.035, 0.166], [g, y - 0.067, front], plates, 0, 0.012);
    } else {
      beam([g, 0.109, front], [g, 0.274, front], 0.084, 0.081);
      part(
        [0.228, 0.126, 0.139],
        [g + side * 0.022, y - 0.09, front],
        plates,
        0,
        0.022,
      );
    }
    slidingPulley(p, g, front, y, wide ? 1.748 : 1.307);
    part(
      [0.026, 0.117, 0.121],
      [x - side * 0.028, y - 0.066, rear],
      plates,
      0,
      0.012,
    );
    link([g, y - 0.063, front], [x, y - 0.063, rear], 0.009, plates);
    if (wide) {
      link([g, 0.141, front], [x, 0.141, rear], 0.009, plates);
      beam(
        [g, cap - 0.296, front],
        [g - side * 0.253, cap, front],
        0.047,
        0.059,
      );
    } else {
      // Diagonal tubular outriggers brace the freestanding model.
      beam(
        [side * 0.727, 0.15, -0.462],
        [side * 0.741, 0.66, 0.347],
        0.048,
        0.064,
      );
      part([0.035, 0.105, 0.056], [side * 0.44, 1.019, 0.297], yellow);
    }
  }
  if (!wide) {
    for (const h of [0.12, 1.035, cap])
      beam([-outer, h, rear], [outer, h, rear], 0.068, 0.093);
    beam([-0.37, 1.037, 0.402], [-0.138, 1.68, 0.402], 0.046, 0.061);
    beam([0.37, 1.037, 0.402], [0.138, 1.68, 0.402], 0.046, 0.061);
    part([0.327, 0.534, 0.064], [0, 1.702, 0.396], plates, 0, 0.024);
    for (let i = 0; i < 3; i++)
      part(
        [0.211 - i * 0.026, 0.009, 0.007],
        [0, 1.771 - i * 0.04, 0.363],
        silver,
      );
    for (const side of sides) {
      link(
        [side * 0.141, 1.035, 0.39],
        [side * 0.141, 1.132, 0.246],
        0.025,
        silver,
      );
      link(
        [side * 0.141, 1.132, 0.246],
        [side * 0.141, 1.176, 0.246],
        0.025,
        silver,
      );
    }
  }
  beam([-guide, cap, front], [guide, cap, front], 0.099, 0.104);
  for (const side of sides) {
    if (wide) {
      link(
        [side * 0.333, cap, front],
        [side * 0.333, cap - 0.144, front - 0.164],
        0.031,
        silver,
      );
      grip(
        [0, cap - 0.144, front - 0.164],
        [side * 0.425, cap - 0.144, front - 0.164],
      );
    } else {
      link(
        [side * 0.277, cap, front],
        [side * 0.277, cap + 0.017, front - 0.226],
        0.037,
        silver,
      );
      grip(
        [side * 0.285, cap + 0.017, front - 0.226],
        [side * 0.509, cap - 0.044, front - 0.226],
      );
      grip(
        [side * 0.277, cap + 0.017, front - 0.226],
        [side * 0.11, cap + 0.017, front - 0.226],
      );
    }
  }
}
export const selectorStudies = {
  legextension,
  legcurl,
  pecdeck,
  abductor,
  assisted,
  lateral,
  pulldown,
  crossover: (p: Parts) => cableStation(p, true),
  cable: (p: Parts) => cableStation(p, false),
};
