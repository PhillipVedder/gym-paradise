import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  PBRMaterial,
  Vector3,
  Mesh,
  type Material,
} from '@babylonjs/core';
import type { Parts, Point } from './machine-parts.ts';

const sides = [-1, 1];

// Form one bent rail or guard with a continuous surface. Repeated short
// cylinders leave visible gaps on the outside of the bends in close-ups.
function pipe(
  anchor: Mesh,
  points: Point[],
  diameter: number,
  finish: Material,
  sides = 10,
) {
  const tube = MeshBuilder.CreateTube(
    'bent rail',
    {
      path: points.map((point) => Vector3.FromArray(point)),
      radius: diameter / 2,
      tessellation: sides,
      cap: Mesh.CAP_ALL,
    },
    anchor.getScene(),
  );
  tube.material = finish;
  tube.parent = anchor.parent;
}

function beamStand(p: Parts, z: number, span: number) {
  p.beam([-span * 0.45, 0.078, z], [span * 0.45, 0.078, z], 0.062, 0.072);
  for (const s of sides) {
    p.foot(s * (span / 2 - 0.044), z, 0.088, 0.101);
    p.part(
      [0.062, 0.07, 0.08],
      [s * (span / 2 - 0.033), 0.074, z],
      p.plates,
      0,
      0.012,
    );
  }
}

// Dedicated monochrome interval display for the smaller, battery-powered
// units. The cover, mounting arm and adjustment keys are physical parts.
function monitor(p: Parts, y: number, z: number, w: number, tilt: number) {
  const { part, plates, yellow, silver } = p;
  const at = (x: number, h: number, d: number): Point => [
    x,
    y + h * Math.cos(tilt) + d * Math.sin(tilt),
    z + h * Math.sin(tilt) - d * Math.cos(tilt),
  ];
  const body = part([w, w * 1.1, 0.055], [0, y, z], plates, tilt, 0.021);
  part(
    [w * 0.88, w * 0.75, 0.013],
    at(0, 0.105 * w, 0.028),
    silver,
    tilt,
    0.005,
  );
  for (const i of [-2, -1, 0, 1, 2])
    part(
      [w * 0.145, w * 0.11, 0.008],
      at(i * w * 0.165, -0.375 * w, 0.029),
      i === 0 ? yellow : silver,
      tilt,
    );
  const scene = body.getScene();
  const key = 'interval LCD';
  let lcd = scene.getMaterialByName(key);
  if (!lcd) {
    const material = new PBRMaterial(key, scene);
    material.albedoColor = new Color3(0.003, 0.006, 0.012);
    material.emissiveColor = new Color3(0.7, 0.82, 0.87);
    material.metallic = 0.02;
    material.roughness = 0.45;
    if (typeof document !== 'undefined') {
      const tex = new DynamicTexture(
        key,
        { width: 256, height: 224 },
        scene,
        true,
      );
      const ctx = tex.getContext();
      ctx.fillStyle = '#111a24';
      ctx.fillRect(0, 0, 256, 224);
      ctx.fillStyle = '#bbd4dc';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('TIME', 14, 25);
      ctx.fillText('WATTS', 14, 126);
      ctx.fillText('BPM', 156, 126);
      ctx.fillStyle = '#fafaff';
      ctx.font = 'bold 68px monospace';
      ctx.fillText('08:24', 12, 88);
      ctx.font = 'bold 42px monospace';
      ctx.fillText('184', 14, 173);
      ctx.fillText('126', 154, 173);
      ctx.fillStyle = '#ffcb2e';
      for (let j = 0; j < 16; j++)
        ctx.fillRect(13 + j * 14, 201 - j * 0.8, 11, 7 + j * 0.8);
      tex.update();
      material.emissiveTexture = tex;
    }
    lcd = material;
  }
  const face = MeshBuilder.CreatePlane(
    'LCD',
    { width: w * 0.826, height: w * 0.708 },
    scene,
  );
  face.parent = body.parent;
  face.position.set(...at(0, w * 0.105, 0.0355));
  face.rotation.x = tilt;
  face.material = lcd;
}

// Rotor in the YZ plane. The air bike exposes its blades through a wire
// safety cage. The rower and ski trainer use a vented moulded housing.
function fan(
  p: Parts,
  y: number,
  z: number,
  r: number,
  half: number,
  open = false,
) {
  const { steel, plates, silver, axle, link, part } = p;
  const hub = axle(0, y, z, 2 * half + 0.055, r * 0.25, silver, 24);
  const point = (x: number, rad: number, a: number): Point => [
    x,
    y + Math.cos(a) * r * rad,
    z + Math.sin(a) * r * rad,
  ];
  const hoop = (x: number, rad: number, d: number, finish: Material) => {
    const points = Array.from({ length: 41 }, (_, i) =>
      point(x, rad, (i * Math.PI) / 20),
    );
    pipe(hub, points, d, finish, 6);
  };
  if (open) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const blade = part(
        [half * 1.5, r * 0.76, 0.014],
        point(0, 0.53, a),
        plates,
        a,
      );
      blade.rotation.y = 0.17;
      link(point(0, 0.08, a), point(0, 0.9, a), 0.012, steel, 0, 8);
    }
    hoop(0, 0.99, 0.014, steel);
  } else {
    axle(0, y, z, half * 1.8, r * 2, plates, 40);
    axle(0, y, z, half * 2, r * 1.87, steel, 40);
    axle(0, y, z, half * 2 + 0.008, r * 1.68, plates, 40);
  }
  for (const s of sides) {
    const edge = s * (half + 0.008),
      center = s * (half + 0.03);
    hoop(edge, 0.989, 0.016, steel);
    hoop(edge, 0.838, 0.008, silver);
    if (open) hoop(s * (half + 0.019), 0.61, 0.006, steel);
    axle(center, y, z, 0.016, 0.34 * r, plates, 24);
    axle(center + s * 0.011, y, z, 0.013, 0.132 * r, silver, 6);
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI) / 14;
      link(
        point(center, 0.164, a),
        point(edge, open ? 0.979 : 0.82, a + (open ? 0 : 0.18)),
        open ? 0.004 : 0.009,
        steel,
        0,
        6,
      );
      if (open && s === 1)
        link(
          point(edge, 0.989, a),
          point(-edge, 0.989, a),
          0.0045,
          steel,
          0,
          6,
        );
    }
  }
}

function treadmill(p: Parts) {
  const {
    part,
    beam,
    link,
    axle,
    foot,
    contour,
    grip,
    steel,
    plates,
    rubber,
    silver,
    yellow,
    consolePanel,
  } = p;
  // Excite+ Run. The full deck is 1.74m, with a 1.57m running surface.
  part([0.747, 0.098, 1.636], [0, 0.141, -0.013], plates, 0, 0.026);
  part([0.56, 0.035, 1.57], [0, 0.221, -0.025], rubber, 0, 0.01);
  for (const z of [-0.807, 0.76]) axle(0, 0.184, z, 0.556, 0.109, rubber, 28);
  contour(
    [0, 0.235, 0.762],
    -0.24,
    [
      [-0.079, 0.584, 0.042],
      [-0.049, 0.692, 0.096],
      [0.028, 0.707, 0.15],
      [0.079, 0.684, 0.148],
      [0.104, 0.63, 0.131],
    ],
    plates,
  );
  for (const s of sides) {
    const x = s * 0.369;
    for (const z of [-0.676, 0.65]) foot(x, z, 0.12, 0.172);
    part([0.151, 0.108, 1.46], [x, 0.087, 0.006], steel, 0, 0.025);
    contour(
      [x, 0.173, 0],
      0,
      [
        [-0.871, 0.092, 0.053],
        [-0.853, 0.143, 0.133],
        [-0.77, 0.168, 0.169],
        [0.538, 0.17, 0.172],
        [0.78, 0.168, 0.194],
        [0.849, 0.124, 0.16],
      ],
      steel,
    );
    part([0.13, 0.012, 1.341], [x, 0.262, -0.121], plates, 0, 0.005);
    for (let i = -2; i <= 2; i++)
      part([0.005, 0.004, 1.29], [x + i * 0.019, 0.269, -0.121], steel);
    for (const z of [-0.748, 0.493])
      part([0.103, 0.006, 0.028], [x, 0.27, z], yellow);
    axle(x, 0.183, -0.778, 0.17, 0.036, plates);
    axle(x, 0.183, -0.778, 0.174, 0.017, silver, 6);
    beam([x, 0.161, 0.728], [s * 0.39, 1.137, 0.478], 0.103, 0.132);
    beam(
      [s * 0.423, 0.233, 0.711],
      [s * 0.443, 1.089, 0.49],
      0.012,
      0.078,
      plates,
    );
    part([0.151, 0.139, 0.219], [x, 0.308, 0.677], plates, 0.253, 0.024);
    const elbow = part(
      [0.136, 0.145, 0.221],
      [s * 0.39, 1.117, 0.474],
      plates,
      0.125,
      0.02,
    );
    pipe(
      elbow,
      [
        [s * 0.39, 1.111, 0.544],
        [s * 0.39, 1.1, 0.398],
        [s * 0.39, 1.056, 0.293],
        [s * 0.39, 1.008, 0.224],
        [s * 0.39, 0.961, 0.112],
        [s * 0.39, 0.939, -0.085],
        [s * 0.39, 0.935, -0.181],
      ],
      0.056,
      plates,
    );
    grip([s * 0.39, 0.947, 0.018], [s * 0.39, 0.935, -0.181], 0.057);
    // Contact sensors at the two inset quick-control grips.
    link([s * 0.356, 1.076, 0.401], [s * 0.192, 1.05, 0.314], 0.039, steel);
    grip([s * 0.236, 1.059, 0.34], [s * 0.118, 1.058, 0.34], 0.04);
    axle(s * 0.164, 1.058, 0.34, 0.052, 0.0415, silver, 20);
    link(
      [s * 0.311, 1.094, 0.532],
      [s * 0.311, 1.148, 0.532],
      0.095,
      steel,
      0,
      24,
    );
    link(
      [s * 0.311, 1.125, 0.532],
      [s * 0.311, 1.151, 0.532],
      0.084,
      plates,
      0,
      24,
    );
    part([0.075, 0.02, 0.036], [s * 0.296, 1.124, 0.389], yellow, 0.182, 0.006);
  }
  part([0.761, 0.091, 0.225], [0, 1.094, 0.487], plates, 0.12, 0.028);
  beam([0, 1.098, 0.52], [0, 1.47, 0.64], 0.159, 0.09);
  part([0.417, 0.04, 0.104], [0, 1.209, 0.428], steel, 0.18, 0.012);
  part([0.093, 0.03, 0.087], [0, 1.12, 0.342], yellow, 0.183, 0.012);
  consolePanel([0, 1.435, 0.552], 0.487, 0.442);
}

function stairs(p: Parts) {
  const {
    part,
    link,
    beam,
    foot,
    consolePanel,
    axle,
    steel,
    plates,
    yellow,
    rubber,
    silver,
  } = p;
  // Excite+ Climb. The split lower tread sits 265 mm above the floor.
  part([0.694, 0.125, 1.137], [0, 0.125, 0.011], plates, 0, 0.027);
  part([0.61, 0.683, 0.411], [0, 0.488, 0.445], steel, 0, 0.03);
  for (let i = 0; i < 3; i++) {
    const y = 0.265 + 0.203 * i,
      z = -0.467 + 0.271 * i;
    part([0.578, 0.192, 0.052], [0, y - 0.114, z - 0.103], plates);
    for (let j = 0; j < 7; j++)
      part([0.463, 0.008, 0.009], [0, y - 0.06 - j * 0.02, z - 0.133], steel);
    for (const s of sides) {
      const x = s * 0.144;
      part([0.284, 0.043, 0.257], [x, y - 0.022, z], rubber, 0, 0.008);
      for (let j = 0; j < 8; j++)
        part([0.262, 0.006, 0.006], [x, y, z + 0.101 - j * 0.026], steel);
      part([0.16, 0.006, 0.016], [x, y, z - 0.112], yellow);
    }
  }
  for (const s of sides) {
    const x = 0.323 * s;
    for (const z of [-0.491, 0.487]) foot(x, z, 0.104, 0.175);
    part([0.13, 0.098, 1.133], [x, 0.082, 0.024], steel, 0, 0.027);
    beam([x, 0.155, -0.57], [x, 0.91, 0.41], 0.116, 0.264, steel);
    // Nested angular panels enclose the return path of the step chain.
    for (let i = 0; i < 8; i++) {
      const center = -0.355 + i * 0.114,
        h = 0.224 + i * 0.081;
      part([0.111, h, 0.126], [x, 0.091 + h / 2, center], plates, 0, 0.014);
    }
    beam([x, 0.164, -0.124], [x, 0.548, 0.329], 0.115, 0.218, steel);
    beam([x, 0.183, 0.414], [x, 0.846, 0.43], 0.112, 0.31, plates);
    beam(
      [s * 0.382, 0.173, -0.545],
      [s * 0.382, 0.885, 0.378],
      0.007,
      0.07,
      plates,
    );
    const post = part(
      [0.122, 0.255, 0.223],
      [x, 0.846, 0.417],
      plates,
      0,
      0.024,
    );
    part([0.112, 0.042, 0.238], [x, 0.156, -0.491], plates, 0, 0.012);
    axle(x, 0.301, -0.375, 0.132, 0.033, silver, 6);
    for (let j = 0; j < 8; j++)
      part(
        [0.009, 0.018, 0.135],
        [s * 0.378, 0.228 + j * 0.043, 0.426],
        steel,
        0.16,
      );
    pipe(
      post,
      [
        [x, 0.794, 0.529],
        [x, 1.449, 0.445],
        [x, 1.509, 0.41],
        [x, 1.529, 0.35],
        [x, 1.507, 0.25],
        [x, 1.239, -0.153],
        [x, 1.169, -0.3],
        [x, 1.152, -0.412],
        [x, 1.145, -0.454],
      ],
      0.051,
      plates,
    );
    link([x, 0.284, -0.41], [x, 1.15, -0.415], 0.043, steel);
    link([x, 1.372, 0.06], [x, 1.274, -0.099], 0.052, silver);
    link([x, 1.449, 0.445], [s * 0.175, 1.442, 0.222], 0.037, steel);
    p.grip([s * 0.183, 1.442, 0.226], [s * 0.094, 1.54, 0.168], 0.039);
    part(
      [0.042, 0.037, 0.038],
      [s * 0.184, 1.458, 0.222],
      yellow,
      0.068,
      0.008,
    );
  }
  part([0.595, 0.193, 0.257], [0, 0.804, 0.314], plates, 0.22, 0.028);
  beam([0, 0.656, 0.492], [0, 1.798, 0.441], 0.104, 0.136);
  part([0.524, 0.072, 0.141], [0, 1.444, 0.4], steel, 0.19, 0.018);
  part([0.297, 0.058, 0.09], [0, 1.573, 0.362], plates, 0.26, 0.017);
  for (const s of sides) {
    const x = s * 0.188;
    link([x, 1.439, 0.396], [x, 1.501, 0.396], 0.109, steel, 0, 24);
    link([x, 1.498, 0.396], [x, 1.504, 0.396], 0.092, plates, 0, 24);
  }
  consolePanel([0, 1.787, 0.379], 0.355, 0.424);
}

function rower(p: Parts) {
  const {
    part,
    link,
    beam,
    axle,
    joint,
    grip,
    contour,
    plates,
    silver,
    yellow,
    steel,
    rubber,
  } = p;
  beamStand(p, -1.142, 0.362);
  beamStand(p, 0.932, 0.629);
  beam([0, 0.077, -1.143], [0, 0.343, -1.076], 0.071, 0.104);
  beam([0, 0.308, -1.19], [0, 0.308, 0.626], 0.092, 0.128);
  part([0.112, 0.117, 0.073], [0, 0.317, -1.175], plates, 0, 0.02);
  // Twin polished strips and two pairs of seat rollers.
  for (const s of sides) {
    part([0.022, 0.013, 1.519], [s * 0.043, 0.382, -0.375], silver, 0, 0.006);
    part([0.016, 0.024, 1.433], [s * 0.048, 0.303, -0.368], plates);
    const x = s * 0.064;
    part([0.022, 0.112, 0.192], [x, 0.398, -0.404], steel, 0, 0.008);
    for (const z of [-0.469, -0.34]) joint(x, 0.413, z, 0.052, 0.065);
    beam([s * 0.17, 0.084, 0.932], [s * 0.109, 0.491, 0.964], 0.059, 0.069);
    beam([s * 0.204, 0.088, 0.931], [s * 0.087, 0.319, 0.39], 0.059, 0.083);
    joint(s * 0.224, 0.078, 0.995, 0.04, 0.095);
    const toe = s * 0.145;
    beam([toe, 0.341, 0.507], [0, 0.307, 0.476], 0.066, 0.079);
    part([0.139, 0.054, 0.334], [toe, 0.345, 0.395], plates, -0.778, 0.017);
    part([0.116, 0.023, 0.297], [toe, 0.373, 0.374], rubber, -0.778, 0.011);
    for (let j = -3; j <= 3; j++)
      part(
        [0.091, 0.005, 0.012],
        [toe, 0.389 + j * 0.024, 0.365 + j * 0.024],
        steel,
        -0.778,
      );
    part([0.146, 0.074, 0.032], [toe, 0.28, 0.25], steel, -0.778, 0.011);
    part([0.14, 0.021, 0.057], [toe, 0.456, 0.371], plates, -0.778, 0.006);
    for (const edge of sides)
      part(
        [0.015, 0.089, 0.056],
        [toe + 0.065 * edge, 0.421, 0.396],
        plates,
        -0.778,
      );
    part(
      [0.042, 0.023, 0.041],
      [toe + s * 0.046, 0.463, 0.369],
      yellow,
      -0.778,
      0.005,
    );
  }
  contour(
    [0, 0.491, -0.407],
    0.024,
    [
      [-0.115, 0.19, 0.024],
      [-0.103, 0.281, 0.064],
      [-0.064, 0.309, 0.088],
      [0.017, 0.3, 0.069],
      [0.081, 0.239, 0.062],
      [0.105, 0.169, 0.045],
      [0.109, 0.132, 0.019],
    ],
    rubber,
  );
  fan(p, 0.592, 0.932, 0.279, 0.088);
  beam([0, 0.315, 0.395], [0, 0.571, 0.895], 0.11, 0.187);
  beam([0, 0.72, 0.862], [0, 1.06, 0.688], 0.066, 0.077);
  beam([0, 1.046, 0.692], [0, 1.147, 0.553], 0.063, 0.067);
  joint(0, 1.042, 0.684, 0.084, 0.057);
  part([0.146, 0.116, 0.218], [0, 0.607, 0.623], plates, -0.22, 0.017);
  axle(0, 0.627, 0.627, 0.173, 0.105, steel);
  axle(0, 0.627, 0.627, 0.187, 0.071, yellow);
  link([0, 0.624, 0.553], [0, 0.64, 0.367], 0.011, plates, 0, 8);
  for (const s of sides) {
    link([s * 0.054, 0.607, 0.543], [s * 0.073, 0.63, 0.358], 0.017, silver);
    link([0, 0.64, 0.367], [s * 0.138, 0.64, 0.382], 0.033, steel);
    grip([s * 0.086, 0.64, 0.372], [s * 0.235, 0.64, 0.404], 0.04);
  }
  monitor(p, 1.174, 0.527, 0.185, 0.365);
}

function bike(p: Parts) {
  const {
    part,
    beam,
    link,
    axle,
    joint,
    grip,
    plates,
    yellow,
    silver,
    steel,
    rubber,
    contour,
  } = p;
  beamStand(p, -0.618, 0.657);
  beamStand(p, 0.479, 0.724);
  beam([0, 0.083, -0.634], [0, 0.083, 0.452], 0.083, 0.086);
  beam([0, 0.107, -0.576], [0, 0.465, -0.273], 0.083, 0.09);
  beam([0, 0.117, -0.267], [0, 0.69, 0.051], 0.079, 0.099);
  beam([0, 0.338, -0.132], [0, 0.805, -0.374], 0.086, 0.085);
  beam([0, 0.644, -0.296], [0, 0.691, 0.037], 0.078, 0.073);
  // Adjustable post, saddle carriage and seat rails.
  beam([0, 0.757, -0.351], [0, 1.014, -0.48], 0.062, 0.063, silver);
  for (let i = 0; i < 6; i++)
    axle(0, 0.811 + 0.031 * i, -0.377 - 0.0156 * i, 0.064, 0.012, plates, 8);
  part([0.106, 0.052, 0.103], [0, 0.788, -0.366], plates, 0.475, 0.008);
  axle(0.079, 0.765, -0.354, 0.102, 0.032, yellow);
  part([0.062, 0.053, 0.25], [0, 1.01, -0.49], silver, 0, 0.007);
  part([0.091, 0.073, 0.092], [0, 1.016, -0.499], steel, 0, 0.009);
  axle(0, 1.014, -0.499, 0.131, 0.025, yellow);
  contour(
    [0, 1.102, -0.516],
    0.042,
    [
      [-0.16, 0.111, 0.031],
      [-0.142, 0.2, 0.073],
      [-0.086, 0.233, 0.097],
      [-0.01, 0.166, 0.079],
      [0.049, 0.1, 0.062],
      [0.118, 0.071, 0.056],
      [0.15, 0.053, 0.038],
      [0.157, 0.02, 0.017],
    ],
    rubber,
  );
  for (const s of sides)
    pipe(
      part([0.024, 0.022, 0.056], [s * 0.023, 1.043, -0.505], steel),
      [
        [s * 0.042, 1.071, -0.597],
        [s * 0.024, 1.039, -0.541],
        [s * 0.024, 1.039, -0.475],
        [s * 0.031, 1.086, -0.397],
      ],
      0.012,
      silver,
      8,
    );
  // The open fan has a protective cage on both faces and across its edge.
  fan(p, 0.415, 0.369, 0.329, 0.116, true);
  axle(0, 0.415, 0.369, 0.464, 0.036, silver);
  axle(0, 0.347, -0.137, 0.191, 0.21, plates, 32);
  joint(0, 0.347, -0.137, 0.251, 0.101);
  beam([0.107, 0.35, -0.139], [0.107, 0.413, 0.367], 0.04, 0.118, plates);
  beam([0, 0.649, 0.033], [0, 1.249, 0.096], 0.065, 0.078);
  for (const s of sides) {
    const x = s * 0.171,
      k = 0.347 + s * 0.114,
      z = -0.137 - s * 0.106;
    const base = beam(
      [s * 0.237, 0.074, 0.472],
      [x, 0.413, 0.369],
      0.058,
      0.076,
    );
    beam([x, 0.413, 0.369], [s * 0.101, 0.659, 0.058], 0.062, 0.059);
    axle(s * 0.229, 0.417, 0.369, 0.102, 0.052, plates);
    axle(s * 0.244, 0.083, 0.533, 0.038, 0.074, plates);
    joint(x, 0.8, 0.047, 0.095, 0.092);
    link([s * 0.032, 0.798, 0.047], [x, 0.798, 0.047], 0.066, steel);
    // Crank linkage connects the pedals to the opposite moving grips.
    beam([s * 0.127, 0.347, -0.137], [s * 0.127, k, z], 0.025, 0.039, silver);
    axle(s * 0.191, k, z, 0.17, 0.024, silver);
    part([0.122, 0.034, 0.112], [s * 0.227, k, z], plates, 0, 0.008);
    for (let j = -2; j <= 2; j++)
      part(
        [0.109, 0.008, 0.008],
        [s * 0.227, k + 0.018, z + j * 0.021],
        silver,
      );
    link([s * 0.15, k, z], [x, 0.376, 0.131 + 0.07 * s], 0.024, silver);
    joint(x, 0.376, 0.131 + 0.07 * s, 0.05, 0.062);
    const end = 0.015 - 0.089 * s;
    pipe(
      base,
      [
        [x, 0.376, 0.131 + 0.07 * s],
        [x, 0.8, 0.047],
        [s * 0.193, 1.054, end],
        [s * 0.221, 1.138, end - 0.02],
        [s * 0.245, 1.189, end - 0.054],
        [s * 0.256, 1.231, end - 0.128],
        [s * 0.256, 1.232, end - 0.303],
      ],
      0.046,
      steel,
    );
    grip(
      [s * 0.256, 1.232, end - 0.113],
      [s * 0.256, 1.232, end - 0.31],
      0.049,
    );
    link(
      [s * 0.191, 1.054, end],
      [s * 0.207, 1.245, end - 0.015],
      0.038,
      plates,
    );
  }
  monitor(p, 1.282, 0.074, 0.178, 0.32);
}

function skierg(p: Parts) {
  const {
    part,
    foot,
    beam,
    link,
    grip,
    joint,
    axle,
    contour,
    plates,
    steel,
    rubber,
    yellow,
  } = p;
  for (const s of sides)
    for (const z of [-0.488, 0.491]) foot(s * 0.23, z, 0.098, 0.131);
  contour(
    [0, 0.071, 0],
    0,
    [
      [-0.59, 0.481, 0.031],
      [-0.573, 0.56, 0.051],
      [-0.536, 0.6, 0.062],
      [0.522, 0.6, 0.062],
      [0.565, 0.56, 0.05],
      [0.59, 0.509, 0.032],
    ],
    steel,
  );
  part([0.55, 0.012, 0.73], [0, 0.104, -0.18], rubber, 0, 0.008);
  for (const s of sides) {
    for (let j = 0; j < 4; j++)
      part(
        [0.006, 0.002, 0.584],
        [s * (0.202 + j * 0.015), 0.111, -0.182],
        plates,
      );
    axle(s * 0.191, 0.121, 0.519, 0.063, 0.093, plates);
    beam([s * 0.179, 0.104, 0.366], [s * 0.103, 0.513, 0.353], 0.051, 0.073);
    beam([s * 0.181, 0.104, 0.168], [s * 0.118, 0.381, 0.34], 0.051, 0.059);
  }
  fan(p, 0.379, 0.336, 0.24, 0.108);
  axle(0, 0.379, 0.336, 0.313, 0.093, yellow);
  axle(0, 0.379, 0.336, 0.315, 0.044, plates);
  beam([0, 0.253, 0.503], [0, 1.852, 0.344], 0.12, 0.124);
  beam([0, 0.514, 0.316], [0, 1.812, 0.329], 0.074, 0.069, plates);
  for (const s of sides) {
    beam([s * 0.038, 1.803, 0.345], [s * 0.186, 2.102, 0.157], 0.065, 0.086);
    joint(s * 0.19, 2.111, 0.148, 0.08, 0.114);
    beam(
      [s * 0.052, 0.661, 0.47],
      [s * 0.052, 1.791, 0.348],
      0.018,
      0.129,
      steel,
    );
    const x = s * 0.19;
    link([s * 0.05, 1.714, 0.279], [x, 2.126, 0.1], 0.009, plates, 0, 8);
    link([x, 2.122, 0.097], [x, 1.777, 0.083], 0.009, plates, 0, 8);
    link([x, 1.793, 0.084], [x, 1.75, 0.081], 0.03, yellow);
    grip([x, 1.756, 0.081], [s * 0.219, 1.578, 0.046], 0.036);
    link([s * 0.219, 1.584, 0.046], [s * 0.221, 1.563, 0.042], 0.052, yellow);
  }
  part([0.158, 0.122, 0.165], [0, 1.805, 0.349], plates, 0, 0.014);
  beam([0, 1.203, 0.361], [0, 1.264, 0.181], 0.079, 0.094);
  monitor(p, 1.299, 0.171, 0.174, 0.24);
  part([0.172, 0.022, 0.067], [0, 1.189, 0.134], steel, 0.184, 0.008);
  part([0.122, 0.022, 0.112], [0, 1.513, 0.299], yellow, 0.09, 0.005);
}

function elliptical(p: Parts) {
  const {
    part,
    link,
    beam,
    axle,
    grip,
    joint,
    consolePanel,
    plates,
    steel,
    silver,
    rubber,
    yellow,
    contour,
  } = p;
  beamStand(p, -0.817, 0.653);
  beamStand(p, 0.925, 0.697);
  part([0.205, 0.094, 1.768], [0, 0.108, 0.025], steel, 0, 0.027);
  // Rear flywheel, belt shroud, two crank phases and the forward mast.
  axle(0, 0.425, -0.691, 0.337, 0.793, plates, 48);
  axle(0, 0.425, -0.691, 0.363, 0.713, steel, 48);
  axle(0, 0.425, -0.691, 0.372, 0.651, plates, 48);
  axle(0, 0.425, -0.691, 0.386, 0.568, steel, 48);
  axle(0, 0.425, -0.691, 0.404, 0.537, plates, 48);
  contour(
    [0, 0.225, 0.314],
    0.036,
    [
      [-0.625, 0.213, 0.241],
      [-0.509, 0.287, 0.251],
      [0.163, 0.212, 0.153],
      [0.462, 0.287, 0.246],
      [0.689, 0.339, 0.266],
      [0.752, 0.236, 0.199],
      [0.773, 0.211, 0.097],
    ],
    steel,
  );
  beam([0, 0.16, 0.88], [0, 1.523, 0.557], 0.125, 0.183);
  beam([0, 0.27, 0.83], [0, 1.514, 0.526], 0.131, 0.104, plates);
  part([0.205, 0.106, 0.159], [0, 0.374, 0.813], steel, 0.26, 0.022);
  part([0.118, 0.158, 0.127], [0, 0.839, 0.636], plates, 0.24, 0.015);
  link([0, 0.909, 0.595], [0, 0.922, 0.591], 0.096, steel, 0, 24);
  link([0, 0.913, 0.594], [0, 0.924, 0.591], 0.081, plates, 0, 24);
  axle(0, 1.128, 0.671, 0.556, 0.067, steel);
  for (const s of sides) {
    const x = s * 0.232,
      y = 0.392 + 0.126 * s,
      z = -0.681 - 0.149 * s;
    const crank = beam([x, 0.425, -0.691], [x, y, z], 0.039, 0.088, steel);
    joint(x, 0.425, -0.691, 0.089, 0.138);
    joint(x, y, z, 0.071, 0.098);
    const hinge = 0.704 - 0.148 * s;
    beam([x, y, z], [x, 0.196, hinge], 0.056, 0.071);
    joint(x, 0.196, hinge, 0.098, 0.079);
    // Trailing footboards ride on opposite ends of the crank rotation.
    const toe = -0.012 - 0.148 * s,
      rise = y + ((0.196 - y) * (toe - z)) / (hinge - z);
    const tilt = Math.atan((y - 0.196) / (hinge - z));
    part([0.194, 0.042, 0.49], [x, rise + 0.048, toe], plates, tilt, 0.018);
    part([0.166, 0.019, 0.431], [x, rise + 0.079, toe], rubber, tilt, 0.008);
    for (let j = -5; j <= 5; j++)
      part(
        [0.14, 0.006, 0.014],
        [
          x,
          rise + 0.092 - 0.032 * j * Math.sin(tilt),
          toe + 0.032 * j * Math.cos(tilt),
        ],
        steel,
        tilt,
      );
    part(
      [0.19, 0.07, 0.044],
      [x, rise + 0.074 + 0.216 * Math.sin(tilt), toe - 0.216 * Math.cos(tilt)],
      plates,
      tilt,
      0.009,
    );
    part(
      [0.079, 0.015, 0.035],
      [x, rise + 0.095 - 0.159 * Math.sin(tilt), toe + 0.159 * Math.cos(tilt)],
      yellow,
      tilt,
      0.003,
    );
    const top = 0.576 + 0.155 * s;
    joint(x, 1.128, 0.671, 0.119, 0.119);
    pipe(
      crank,
      [
        [x, 0.196, hinge],
        [x, 0.592, 0.666 - 0.104 * s],
        [x, 1.128, 0.671],
        [s * 0.254, 1.291, top],
        [s * 0.289, 1.425, top - 0.062],
        [s * 0.292, 1.599, top - 0.092],
      ],
      0.063,
      steel,
    );
    grip(
      [s * 0.288, 1.416, top - 0.062],
      [s * 0.294, 1.644, top - 0.105],
      0.065,
    );
    pipe(
      crank,
      [
        [0, 1.263, 0.636],
        [s * 0.153, 1.263, 0.51],
        [s * 0.147, 1.313, 0.413],
        [s * 0.102, 1.418, 0.368],
      ],
      0.039,
      plates,
    );
    link([s * 0.144, 1.317, 0.415], [s * 0.113, 1.393, 0.379], 0.04, silver);
    part([0.042, 0.043, 0.041], [s * 0.102, 1.42, 0.365], yellow, 0.265, 0.009);
  }
  part([0.313, 0.052, 0.133], [0, 1.405, 0.548], steel, 0.108, 0.012);
  consolePanel([0, 1.574, 0.553], 0.355, 0.401);
}

export const cardioStudies = {
  treadmill,
  rower,
  bike,
  stairs,
  elliptical,
  skierg,
};
