import type { Parts, Point } from './machine-parts.ts';

const sides = [-1, 1];
const diagonal = Math.PI / 4;

// Ridges, fixing bolts and trim are all aligned in the platform's local
// frame, so the same part can be used horizontally or on a moving sled.
function deck(
  p: Parts,
  centre: Point,
  width: number,
  length: number,
  tilt: number,
  split = false,
) {
  const { part, link, steel, silver, plates } = p;
  const at = (x: number, y: number, z: number): Point => [
    centre[0] + x,
    centre[1] + y * Math.cos(tilt) - z * Math.sin(tilt),
    centre[2] + z * Math.cos(tilt) + y * Math.sin(tilt),
  ];
  part([width, 0.056, length], centre, steel, tilt, 0.016);
  for (const h of split ? sides : [0]) {
    const w = split ? width * 0.475 : width - 0.024;
    const dx = h * width * 0.245;
    part([w, 0.019, length - 0.021], at(dx, 0.034, 0), plates, tilt, 0.008);
    const n = Math.max(3, Math.floor(length / 0.046));
    for (let i = 1; i < n; i++)
      part(
        [w - 0.069, 0.009, 0.012],
        at(dx, 0.044, length * (i / n - 0.5)),
        steel,
        tilt,
      );
    for (const sx of sides)
      for (const sz of sides) {
        const x = dx + sx * (w / 2 - 0.02),
          z = sz * (length / 2 - 0.035);
        link(at(x, 0.042, z), at(x, 0.047, z), 0.016, silver, 0, 6);
      }
  }
}

// Removable seat post with a series of visible pin positions.
function seat(p: Parts, z: number, y: number, width = 0.367) {
  const { beam, cushion, part, axle, link, plates, silver, yellow } = p;
  beam([0, 0.072, z], [0, y - 0.217, z], 0.115, 0.111);
  beam([0, y - 0.218, z], [0, y - 0.06, z], 0.078, 0.075, silver);
  for (let i = 0; i < 4; i++)
    axle(0, y - 0.172 + i * 0.026, z, 0.08, 0.012, plates, 10);
  part([0.125, 0.032, 0.118], [0, y - 0.215, z], plates, 0, 0.007);
  axle(0.067, y - 0.245, z, 0.114, 0.02);
  axle(0.145, y - 0.245, z, 0.077, 0.043, yellow);
  part([0.245, 0.034, 0.255], [0, y - 0.072, z], plates, 0, 0.012);
  link([0, y - 0.085, z], [0, y - 0.117, z - 0.226], 0.028, silver);
  axle(0, y - 0.117, z - 0.23, 0.106, 0.036, yellow);
  cushion(width, 0.36, [0, y, z], 0.054);
}

function crossFoot(p: Parts, z: number, halfWidth: number) {
  p.beam([-halfWidth, 0.091, z], [halfWidth, 0.091, z], 0.09, 0.09);
  for (const side of sides) p.foot(halfWidth * side, z);
}

function hack(p: Parts) {
  const {
    part,
    beam,
    link,
    axle,
    foot,
    cushion,
    sleeve,
    joint,
    grip,
    plates,
    silver,
    yellow,
  } = p;
  crossFoot(p, -0.87, 0.413);
  crossFoot(p, 0.952, 0.413);
  deck(p, [0, 0.315, -0.808], 0.872, 0.677, diagonal);
  beam([-0.366, 0.889, -0.064], [0.366, 0.889, -0.064], 0.093, 0.097);
  beam([-0.366, 1.266, 0.313], [0.366, 1.266, 0.313], 0.087, 0.103);
  beam([0, 0.54, -0.436], [0, 1.316, 0.34], 0.099, 0.082);
  cushion(0.412, 0.838, [0, 0.922, -0.147], -diagonal, 0.098);
  cushion(0.255, 0.218, [0, 1.305, 0.236], -diagonal, 0.106);
  beam([-0.365, 1.418, 0.732], [0.365, 1.418, 0.732], 0.092, 0.098);
  for (const s of sides) {
    const x = s * 0.359;
    foot(x, -1);
    beam([x, 0.092, -1.013], [x, 0.092, 0.995], 0.086, 0.099);
    beam([x, 0.117, 0.986], [x, 1.437, 0.739], 0.086, 0.116);
    beam([x, 0.117, -0.548], [x, 1.438, 0.773], 0.075, 0.106);
    beam([x, 0.105, 0.478], [x, 0.841, 0.847], 0.071, 0.091);
    beam([x, 0.094, -0.989], [x, 0.5, -1.005], 0.062, 0.084);
    link([x, 0.235, -0.639], [x, 1.48, 0.606], 0.058, silver, 0, 24);
    for (const z of [-0.634, 0.605]) {
      beam([x, 0.77 + z, z + 0.111], [x, 0.87 + z, z], 0.093, 0.095, plates);
      joint(x, 0.87 + z, z, 0.109, 0.076);
    }
    for (const y of [0.391, 0.962]) sleeve(s, 0.395, y, 1.009 - y * 0.186, 0.3);
    link([x, 0.765, -0.109], [x, 1.145, 0.271], 0.115, plates, 0, 24);
    beam([x, 0.937, 0.066], [x, 1.09, -0.089], 0.075, 0.095);
    sleeve(s, 0.391, 1.088, -0.084, 0.38, 1);
    for (const z of [-0.292, -0.163, -0.034]) {
      part(
        [0.074, 0.061, 0.084],
        [s * 0.411, 0.684 + z, z],
        plates,
        -diagonal,
        0.009,
      );
      axle(s * 0.423, 0.678 + z, z, 0.072, 0.022, silver, 6);
    }
    // Yoke extends towards the athlete from the sloping backrest.
    beam([s * 0.239, 1.258, 0.31], [s * 0.239, 1.445, 0.123], 0.075, 0.076);
    cushion(0.141, 0.312, [s * 0.239, 1.29, 0.156], diagonal, 0.11);
    link([s * 0.239, 1.44, 0.124], [s * 0.414, 1.418, 0.084], 0.038, silver);
    grip([s * 0.414, 1.418, 0.084], [s * 0.414, 1.24, -0.09]);
    link([s * 0.475, 1.082, -0.089], [s * 0.471, 1.205, -0.146], 0.023, silver);
    axle(s * 0.46, 1.208, -0.149, 0.069, 0.029, yellow);
  }
}

function calf(p: Parts) {
  const {
    beam,
    cushion,
    link,
    axle,
    joint,
    grip,
    part,
    plates,
    silver,
    yellow,
  } = p;
  crossFoot(p, -0.532, 0.317);
  crossFoot(p, 0.542, 0.235);
  beam([0, 0.103, -0.548], [0, 0.103, 0.546], 0.123, 0.104);
  beam([0, 0.124, 0.507], [0, 0.444, 0.37], 0.098, 0.102);
  beam([0, 0.132, 0.106], [0, 0.428, 0.347], 0.066, 0.079);
  part([0.241, 0.046, 0.233], [0, 0.446, 0.344], plates, 0, 0.012);
  cushion(0.358, 0.339, [0, 0.519, 0.341], 0.096, 0.089);
  joint(0, 0.298, 0.432, 0.278, 0.112);
  beam([0, 0.298, 0.432], [0, 0.427, -0.395], 0.097, 0.091);
  axle(0, 0.419, -0.36, 0.295, 0.09, plates);
  for (const s of sides) {
    const x = 0.137 * s;
    deck(p, [x, 0.203, -0.163], 0.221, 0.14, -0.232);
    beam([x, 0.18, -0.166], [s * 0.03, 0.084, -0.16], 0.073, 0.068);
    p.sleeve(s, 0.125, 0.42, -0.362, 0.289, 1);
    cushion(0.172, 0.257, [s * 0.111, 0.676, -0.069], 0.07, 0.103);
    part([0.154, 0.029, 0.206], [s * 0.111, 0.735, -0.07], plates, 0.07, 0.01);
    link([s * 0.099, 0.767, -0.113], [s * 0.123, 0.908, -0.218], 0.032, silver);
    grip([s * 0.123, 0.903, -0.214], [s * 0.181, 1.079, -0.207]);
    axle(s * 0.144, 0.524, -0.286, 0.124, 0.04, plates);
  }
  beam([0, 0.375, -0.149], [0, 0.591, -0.178], 0.102, 0.108);
  beam([0, 0.569, -0.174], [0, 0.771, -0.19], 0.071, 0.07, silver);
  for (let i = 0; i < 5; i++)
    axle(0, 0.607 + 0.032 * i, -0.177 - i * 0.003, 0.072, 0.013, plates, 8);
  beam([0, 0.764, -0.183], [0, 0.764, 0.04], 0.073, 0.061);
  beam([-0.185, 0.77, -0.075], [0.185, 0.77, -0.075], 0.056, 0.049);
  axle(0.06, 0.563, -0.173, 0.128, 0.03, silver);
  axle(0.14, 0.563, -0.173, 0.057, 0.047, yellow);
  // A hinged kickstand holds the weighted lever at rest.
  beam([0, 0.131, -0.49], [0, 0.411, -0.33], 0.052, 0.064);
  joint(0, 0.141, -0.48, 0.225, 0.081);
  link([0.096, 0.135, -0.479], [0.23, 0.836, -0.308], 0.027, silver);
  grip([0.23, 0.84, -0.308], [0.231, 1.089, -0.248]);
  axle(0.231, 1.087, -0.25, 0.046, 0.037, yellow);
}

// Both converging presses have independent workarms. The bench press pivots
// above the handles. The shoulder press works from pivots behind the seat.
function press(p: Parts, overhead: boolean) {
  const {
    beam,
    part,
    cushion,
    link,
    axle,
    sleeve,
    joint,
    grip,
    plates,
    silver,
    yellow,
  } = p;
  const post = overhead ? 0.382 : 0.451;
  const top = overhead ? 1.811 : 1.79;
  const rear = overhead ? 0.589 : 0.524;
  const seatZ = overhead ? -0.247 : -0.056;
  crossFoot(p, rear, post);
  crossFoot(p, overhead ? -0.581 : -0.531, 0.169);
  beam([0, 0.098, overhead ? -0.585 : -0.54], [0, 0.098, rear], 0.109, 0.11);
  seat(p, seatZ, 0.526);
  beam([0, 0.175, seatZ], [0, 0.175, seatZ + 0.291], 0.071, 0.082);
  const angle = overhead ? 0.454 : 0.147;
  const spine = (u: number, offset: number): Point => [
    0,
    0.512 + u * Math.cos(angle),
    seatZ + 0.16 + offset + u * Math.sin(angle),
  ];
  beam(spine(-0.465, 0.13), spine(0.997, 0.13), 0.079, 0.102);
  beam(spine(0.332, 0.13), [0, 0.12, rear], 0.078, 0.099);
  cushion(0.336, 0.693, spine(0.397, 0.028), angle - Math.PI / 2);
  cushion(0.264, 0.225, spine(0.87, 0.028), angle - Math.PI / 2);
  beam([-post, top - 0.173, rear], [post, top - 0.173, rear], 0.074, 0.104);
  part([0.242, 0.094, 0.013], [0, top - 0.173, rear - 0.056], plates);
  part([0.085, 0.013, 0.008], [0, top - 0.173, rear - 0.066], silver);
  for (const s of sides) {
    const x = s * post;
    beam([x, 0.094, rear], [x, top, rear], 0.088, 0.109);
    part([0.091, 0.018, 0.116], [x, top, rear], plates);
    beam([x, 0.108, rear], [0, 0.094, -0.421], 0.081, 0.089);
    beam([x, 0.134, rear], [0, 0.474, seatZ + 0.257], 0.061, 0.083);
    for (const y of overhead
      ? [0.258, 0.675, 1.08, 1.493]
      : [0.3, 0.818, 1.345]) {
      sleeve(s, post + 0.036, y, rear, 0.265);
      axle(x, y + 0.065, rear, 0.104, 0.026, silver, 6);
    }
    const end: Point = [
      x,
      overhead ? 1.349 : 1.038,
      overhead ? -0.352 : -0.172,
    ];
    const pivot: Point = [x, top - 0.046, overhead ? rear - 0.134 : -0.028];
    beam([x, top - 0.056, rear], pivot, 0.087, 0.101);
    joint(...pivot, 0.172, 0.145);
    if (overhead) {
      beam(pivot, [x, 1.351, 0.109], 0.075, 0.108);
      beam([x, 1.356, 0.127], end, 0.082, 0.112);
      beam([x, 1.314, -0.32], [x, 1.114, -0.314], 0.071, 0.083);
      beam([x, 0.867, rear], [x, 1.028, -0.314], 0.054, 0.066);
      link([x, 1.041, -0.316], [x, 1.102, -0.316], 0.063, plates);
      sleeve(s, post + 0.041, end[1], end[2], 0.33, 1);
    } else {
      beam(pivot, end, 0.084, 0.1);
      beam([x, 1.279, -0.127], [x, 1.211, -0.347], 0.075, 0.095);
      beam([x, 0.802, rear], [x, 0.859, -0.17], 0.055, 0.075);
      beam(end, [x, 0.934, -0.17], 0.081, 0.083);
      link([x, 0.875, -0.172], [x, 0.944, -0.168], 0.058, plates);
      sleeve(s, post + 0.034, 1.218, -0.343, 0.359, 1);
    }
    const handY = overhead ? 1.119 : 1.023;
    grip([x, handY, end[2]], [s * 0.159, handY + 0.037, end[2] - 0.045], 0.037);
    axle(x, handY, end[2], 0.098, 0.035, plates);
    axle(x, overhead ? 1.013 : 0.851, end[2] + 0.071, 0.069, 0.025, yellow);
  }
}

function hipthrust(p: Parts) {
  const {
    beam,
    link,
    grip,
    axle,
    joint,
    cushion,
    sleeve,
    part,
    plates,
    rubber,
    silver,
    yellow,
  } = p;
  crossFoot(p, -0.78, 0.346);
  crossFoot(p, 0.77, 0.344);
  deck(p, [0, 0.216, -0.56], 0.755, 0.58, Math.PI / 12, true);
  // Hip pad rocks on two pivot blocks under paired half-round back pads.
  beam([-0.37, 0.493, 0.566], [0.37, 0.493, 0.566], 0.084, 0.085);
  beam([0, 0.24, 0.057], [0, 0.513, 0.561], 0.087, 0.084);
  beam([-0.363, 0.269, 0.115], [0.363, 0.269, 0.115], 0.084, 0.075);
  cushion(0.441, 0.45, [0, 0.351, 0.19], -0.431, 0.081);
  for (const s of sides) {
    const x = 0.342 * s;
    beam([x, 0.092, -0.774], [x, 0.092, 0.769], 0.08, 0.099);
    beam([x, 0.092, 0.751], [x, 0.976, 0.627], 0.078, 0.104);
    beam([x, 0.137, 0.379], [x, 0.546, 0.694], 0.062, 0.072);
    beam([x, 0.092, -0.745], [x, 0.249, -0.754], 0.074, 0.08);
    beam([x, 0.513, 0.692], [x, 0.246, 0.104], 0.071, 0.095);
    beam([x, 0.243, 0.134], [x, 0.327, -0.166], 0.073, 0.088);
    joint(x, 0.513, 0.69, 0.153, 0.143);
    joint(x, 0.32, -0.145, 0.109, 0.083);
    sleeve(s, 0.383, 0.326, -0.161, 0.355, 1);
    for (const y of [0.288, 0.843])
      sleeve(s, 0.378, y, 0.766 - y * 0.14, 0.305);
    for (const z of [-0.085, 0.108])
      axle(s * 0.44, 0.09, z, 0.183, 0.025, silver);
    link([x, 0.096, -0.074], [x, 0.673, -0.019], 0.047, silver);
    grip([x, 0.677, -0.018], [x, 0.619, 0.222]);
    axle(x, 0.423, -0.046, 0.072, 0.033, yellow);
    beam([x, 0.63, 0.69], [s * 0.187, 0.533, 0.562], 0.081, 0.094);
    beam([s * 0.176, 0.466, 0.537], [s * 0.176, 0.729, 0.69], 0.067, 0.065);
    // End caps sit inside the left and right pad segments.
    for (const y of [0.594, 0.739]) {
      const z = 0.494 + (y - 0.594) * 0.69;
      axle(s * 0.138, y, z, 0.245, 0.163, rubber, 24);
      axle(s * 0.262, y, z, 0.009, 0.104, plates);
      axle(s * 0.272, y, z, 0.011, 0.03, silver, 6);
    }
    // Wide fabric loops drape into the seat instead of hovering above it.
    const route: Point[] = [
      [s * 0.325, 0.279, 0.072],
      [s * 0.24, 0.417, 0.057],
      [s * 0.158, 0.45, 0.055],
      [s * 0.046, 0.414, 0.054],
    ];
    for (let i = 1; i < route.length; i++)
      beam(route[i - 1], route[i], 0.014, 0.105, plates);
  }
  part([0.122, 0.035, 0.114], [0, 0.414, 0.057], silver, 0, 0.008);
  part([0.069, 0.016, 0.054], [0, 0.436, 0.061], yellow);
}

function tbar(p: Parts) {
  const {
    beam,
    axle,
    part,
    link,
    sleeve,
    joint,
    grip,
    cushion,
    silver,
    plates,
    yellow,
  } = p;
  crossFoot(p, 0.782, 0.381);
  crossFoot(p, -0.508, 0.367);
  beam([0, 0.09, 0.784], [0, 0.09, -0.5], 0.106, 0.105);
  beam([0, 0.109, 0.318], [0, 0.692, -0.02], 0.104, 0.113);
  beam([0, 0.092, -0.444], [0, 0.521, 0.069], 0.073, 0.099);
  beam([0, 0.509, 0.075], [0, 0.836, -0.105], 0.078, 0.08, silver);
  for (let i = 0; i < 6; i++)
    axle(0, 0.67 + i * 0.026, -0.008 - i * 0.015, 0.084, 0.016, plates, 8);
  part([0.12, 0.036, 0.128], [0, 0.655, 0], plates, -0.534, 0.009);
  axle(0.079, 0.633, 0.017, 0.078, 0.039, yellow);
  // Athlete faces the near end of the machine, standing behind this pad.
  cushion(0.351, 0.373, [0, 0.835, -0.066], 0.695, 0.094);
  for (const s of sides) {
    const x = 0.34 * s;
    beam([x, 0.089, 0.778], [x, 0.303, 0.733], 0.077, 0.096);
    beam([x, 0.095, 0.473], [x, 0.284, 0.738], 0.065, 0.075);
    joint(x, 0.305, 0.737, 0.164, 0.124);
    beam([x, 0.308, 0.74], [x, 0.508, -0.649], 0.076, 0.087);
    beam([x, 0.089, -0.508], [x, 0.432, -0.508], 0.066, 0.075);
    part([0.099, 0.054, 0.103], [x, 0.444, -0.509], plates, 0, 0.009);
    sleeve(s, 0.377, 0.504, -0.639, 0.378, 1);
    sleeve(s, 0.377, 0.426, -0.083, 0.291);
    sleeve(s, 0.382, 0.091, 0.781, 0.267);
    beam([x, 0.464, -0.364], [x, 0.707, -0.377], 0.075, 0.074);
    beam([x, 0.512, -0.616], [x, 0.653, -0.372], 0.044, 0.055);
    axle(x, 0.701, -0.372, 0.12, 0.058, silver);
    for (const dx of [-0.089, 0.089])
      grip([x + dx, 0.661, -0.458], [x + dx, 0.733, -0.278]);
    for (const [y, z] of [
      [0.661, -0.458],
      [0.733, -0.278],
    ])
      grip([x - 0.098, y, z], [x + 0.098, y, z]);
    link([x, 0.701, -0.372], [x, 0.733, -0.278], 0.032, silver);
    link([x, 0.701, -0.372], [x, 0.661, -0.458], 0.032, silver);
    joint(x, 0.519, -0.406, 0.087, 0.065);
  }
}

function pullover(p: Parts) {
  const {
    beam,
    part,
    axle,
    sleeve,
    cushion,
    joint,
    link,
    plates,
    silver,
    yellow,
    rubber,
  } = p;
  crossFoot(p, 0.552, 0.413);
  crossFoot(p, -0.687, 0.293);
  beam([0, 0.091, -0.683], [0, 0.091, 0.559], 0.102, 0.103);
  seat(p, -0.229, 0.475);
  beam([0, 0.227, -0.229], [0, 0.23, -0.131], 0.101, 0.092);
  beam([0, 0.116, -0.22], [0, 1.277, 0.463], 0.087, 0.096);
  cushion(0.356, 0.697, [0, 0.835, 0.115], -Math.PI / 3);
  cushion(0.261, 0.207, [0, 1.24, 0.351], -Math.PI / 3);
  beam([-0.412, 1.161, 0.554], [0.412, 1.161, 0.554], 0.067, 0.074);
  axle(0, 1.386, -0.405, 0.657, 0.043, silver, 24);
  axle(0, 1.382, -0.402, 0.432, 0.054, plates, 24);
  for (const s of sides) {
    const x = s * 0.409;
    beam([x, 0.101, 0.553], [x, 1.269, 0.553], 0.086, 0.097);
    beam([x, 0.129, 0.535], [s * 0.294, 0.094, -0.686], 0.065, 0.094);
    beam([x, 0.36, 0.554], [x, 1.096, 0.23], 0.073, 0.085);
    beam([x, 1.254, 0.556], [x, 1.098, 0.226], 0.082, 0.094);
    for (const y of [0.296, 0.831]) sleeve(s, 0.445, y, 0.555, 0.31);
    joint(x, 1.091, 0.225, 0.167, 0.161);
    // The forearm bar pivots with the elbow cups. No hand grip is required.
    beam([x, 1.099, 0.228], [x, 1.241, -0.324], 0.068, 0.09);
    beam([x, 1.242, -0.322], [s * 0.31, 1.388, -0.406], 0.063, 0.078);
    beam([x, 1.083, 0.214], [x, 0.749, -0.167], 0.083, 0.094);
    beam([x, 0.763, -0.168], [x, 1.22, -0.302], 0.062, 0.073);
    sleeve(s, 0.45, 0.763, -0.169, 0.359, 1);
    axle(s * 0.333, 1.215, -0.309, 0.251, 0.063, silver);
    axle(s * 0.266, 1.215, -0.309, 0.181, 0.162, rubber, 24);
    axle(s * 0.167, 1.215, -0.309, 0.018, 0.132, plates, 24);
    joint(s * 0.327, 1.388, -0.407, 0.087, 0.082);
    link([s * 0.169, 0.382, -0.176], [s * 0.147, 0.533, -0.246], 0.034, silver);
    beam(
      [s * 0.146, 0.531, -0.251],
      [s * 0.031, 0.546, -0.251],
      0.014,
      0.084,
      plates,
    );
  }
  part([0.08, 0.026, 0.091], [0, 0.546, -0.251], silver, 0, 0.007);
  part([0.044, 0.012, 0.043], [0, 0.566, -0.249], yellow);
}

function beltsquat(p: Parts) {
  const {
    beam,
    part,
    link,
    axle,
    sleeve,
    joint,
    grip,
    plates,
    silver,
    yellow,
  } = p;
  crossFoot(p, -0.9, 0.441);
  crossFoot(p, 0.89, 0.441);
  deck(p, [0, 0.308, -0.404], 0.968, 1.045, 0, true);
  // Central lever, belt anchor lugs and chain.
  beam([0, 0.207, -0.422], [0, 0.112, 0.819], 0.094, 0.089);
  beam([0, 0.184, -0.406], [0, 0.354, -0.406], 0.035, 0.097, silver);
  for (let i = 0; i < 4; i++) {
    const z = -0.52 + i * 0.08;
    part([0.032, 0.037, 0.063], [0, 0.356, z], plates);
    axle(0, 0.356, z, 0.036, 0.018, silver, 12);
  }
  for (let i = 0; i < 6; i++) {
    const q = i * 0.044;
    const v: Point = i % 2 ? [0.027, 0.019, 0.01] : [0.01, 0.019, 0.027];
    for (const s of sides) {
      link(
        [0, 0.362 + q, -0.44],
        [s * v[0], 0.383 + q, -0.44 + s * v[2]],
        0.009,
        silver,
        0,
        8,
      );
      link(
        [s * v[0], 0.383 + q, -0.44 + s * v[2]],
        [0, 0.409 + q, -0.44],
        0.009,
        silver,
        0,
        8,
      );
    }
  }
  part([0.13, 0.059, 0.093], [0, 0.641, -0.44], yellow, 0, 0.012);
  axle(0, 0.641, -0.44, 0.144, 0.026, silver);
  // The belt hangs from the two support hooks, keeping its chain taut.
  for (const s of sides) {
    const path: Point[] = [
      [s * 0.046, 0.641, -0.44],
      [s * 0.139, 0.679, -0.363],
      [s * 0.199, 0.768, -0.221],
      [s * 0.222, 0.862, -0.166],
      [s * 0.279, 0.899, -0.132],
    ];
    for (let i = 1; i < path.length; i++)
      beam(path[i - 1], path[i], 0.019, 0.103, plates);
    link([s * 0.137, 0.684, -0.354], [s * 0.155, 0.707, -0.323], 0.069, silver);
  }
  beam([-0.433, 0.209, 0.337], [0.433, 0.209, 0.337], 0.089, 0.094);
  beam([-0.433, 0.308, -0.157], [0.433, 0.308, -0.157], 0.085, 0.09);
  beam([-0.412, 1.238, 0.282], [0.412, 1.238, 0.282], 0.084, 0.081);
  for (const s of sides) {
    const x = 0.429 * s;
    beam([x, 0.09, -0.896], [x, 0.09, 0.896], 0.082, 0.088);
    for (const z of [-0.831, -0.422, 0.014]) {
      beam([x, 0.093, z], [x, 0.288, z], 0.077, 0.074);
      axle(s * 0.484, 0.178, z, 0.17, 0.029, silver);
    }
    beam([x, 0.092, 0.893], [x, 1.235, 0.279], 0.08, 0.089);
    beam([x, 0.117, 0.163], [x, 1.209, 0.284], 0.08, 0.095);
    beam([x, 0.127, 0.781], [x, 0.426, -0.157], 0.077, 0.089);
    joint(x, 0.137, 0.782, 0.143, 0.112);
    beam([x, 0.385, -0.146], [x, 0.239, 0.33], 0.058, 0.062);
    sleeve(s, 0.46, 0.419, -0.161, 0.333, 1);
    sleeve(s, 0.459, 0.269, 0.331, 0.215);
    for (const y of [0.472, 1.023])
      sleeve(s, 0.466, y, 0.934 - y * 0.533, 0.276);
    joint(x, 1.245, 0.279, 0.12, 0.109);
    link([x, 1.237, 0.28], [s * 0.332, 1.242, -0.078], 0.047, silver);
    grip([s * 0.332, 1.242, -0.078], [s * 0.332, 1.237, -0.397], 0.045);
    axle(s * 0.362, 0.632, 0.231, 0.171, 0.046, plates);
    link([s * 0.321, 0.632, 0.233], [s * 0.278, 0.904, -0.125], 0.024, silver);
    axle(s * 0.279, 0.907, -0.131, 0.094, 0.044, yellow);
  }
}

function row(p: Parts) {
  const {
    beam,
    cushion,
    link,
    axle,
    joint,
    sleeve,
    grip,
    part,
    plates,
    silver,
    yellow,
  } = p;
  crossFoot(p, -0.464, 0.251);
  crossFoot(p, 0.516, 0.39);
  beam([0, 0.092, -0.487], [0, 0.092, 0.503], 0.102, 0.111);
  seat(p, -0.321, 0.511);
  deck(p, [0, 0.219, 0.248], 0.58, 0.435, -0.583, true);
  beam([0, 0.111, 0.098], [0, 0.916, -0.024], 0.091, 0.108);
  beam([0, 0.092, 0.508], [0, 0.601, 0.036], 0.086, 0.117);
  part([0.109, 0.139, 0.218], [0, 0.92, 0.023], plates, 0.037, 0.022);
  beam([0, 0.917, -0.144], [0, 0.912, 0.192], 0.064, 0.077, silver);
  axle(0.104, 0.905, 0.041, 0.118, 0.032, yellow);
  cushion(0.248, 0.343, [0, 0.96, -0.171], 1.714, 0.097);
  for (const s of sides) {
    const x = s * 0.338;
    beam([x, 0.094, 0.528], [x, 1.191, 0.435], 0.085, 0.112);
    beam([x, 0.096, 0.492], [s * 0.227, 0.088, -0.459], 0.076, 0.089);
    beam([x, 0.981, 0.445], [s * 0.351, 0.116, 0.145], 0.067, 0.081);
    beam([x, 1.175, 0.436], [s * 0.391, 1.175, 0.239], 0.09, 0.105);
    part([0.101, 0.048, 0.127], [x, 1.179, 0.441], plates, 0, 0.016);
    joint(x, 1.157, 0.232, 0.174, 0.158);
    beam([s * 0.396, 1.163, 0.234], [s * 0.381, 0.559, 0.119], 0.072, 0.105);
    beam([s * 0.386, 0.569, 0.124], [s * 0.381, 0.579, -0.268], 0.075, 0.097);
    beam([s * 0.391, 0.811, 0.16], [s * 0.381, 0.582, -0.174], 0.054, 0.069);
    sleeve(s, 0.412, 0.579, -0.268, 0.273, 1);
    part([0.098, 0.049, 0.1], [s * 0.388, 0.617, 0.088], plates, 0, 0.013);
    link([s * 0.395, 0.538, 0.045], [s * 0.353, 0.907, 0.059], 0.051, silver);
    link([s * 0.35, 0.901, 0.061], [s * 0.224, 0.85, 0.041], 0.038, silver);
    grip([s * 0.225, 0.841, 0.044], [s * 0.207, 1.098, 0.029], 0.04);
    grip([s * 0.227, 1.117, 0.029], [s * 0.435, 1.061, 0.073], 0.039);
    link([s * 0.209, 1.091, 0.029], [s * 0.232, 1.112, 0.029], 0.04, silver);
    // A gold witness mark identifies the lever pivot.
    axle(s * 0.427, 1.157, 0.232, 0.018, 0.035, yellow);
  }
  beam([-0.348, 1.226, 0.426], [0.348, 1.226, 0.426], 0.073, 0.074);
}

function legpress(p: Parts) {
  const {
    beam,
    part,
    cushion,
    link,
    axle,
    joint,
    sleeve,
    grip,
    plates,
    silver,
    yellow,
  } = p;
  crossFoot(p, -0.857, 0.405);
  crossFoot(p, 1.221, 0.411);
  beam([0, 0.134, -0.677], [0, 0.35, -0.578], 0.114, 0.119);
  beam([0, 0.113, -1.174], [0, 0.099, -0.39], 0.116, 0.108);
  beam([0, 0.117, -1.15], [0, 0.772, -1.327], 0.092, 0.098);
  beam([0, 0.09, -1.149], [0, 0.339, -0.589], 0.104, 0.108);
  beam([0, 0.311, -0.532], [0, 0.816, -1.282], 0.103, 0.091);
  joint(0, 0.352, -0.602, 0.357, 0.132);
  cushion(0.465, 0.469, [0, 0.416, -0.524], -0.21);
  cushion(0.463, 0.707, [0, 0.62, -0.916], 0.622, 0.111);
  cushion(0.337, 0.243, [0, 0.897, -1.302], 0.622, 0.113);
  // Two parallel inclined guide rods flank the centre grab handle.
  const railY = (z: number) => z + 0.378;
  beam([-0.442, 1.393, 1.189], [0.442, 1.393, 1.189], 0.089, 0.099);
  beam([-0.399, 0.937, 0.558], [0.399, 0.937, 0.558], 0.129, 0.117);
  deck(p, [0, 1.112, 0.331], 0.879, 0.75, -3 * diagonal, true);
  link([0, 1.175, 0.492], [0, 1.39, 0.198], 0.042, silver);
  grip([0, 1.39, 0.198], [0, 1.371, -0.174], 0.043);
  for (const s of sides) {
    const x = 0.407 * s;
    beam([x, 0.089, -0.961], [x, 0.092, 1.273], 0.09, 0.093);
    beam([x, 0.1, 1.271], [x, 1.398, 1.182], 0.097, 0.114);
    beam([x, 0.124, -0.107], [x, 1.396, 1.165], 0.084, 0.099);
    beam([x, 0.119, 0.628], [x, 0.992, 1.213], 0.072, 0.081);
    link([x, 0.162, -0.216], [x, 1.453, 1.075], 0.052, silver, 0, 24);
    for (const z of [-0.204, 1.059]) {
      const y = railY(z);
      beam([x, y, z], [x, y - 0.058, z + 0.08], 0.112, 0.105, plates);
      joint(x, y, z, 0.124, 0.11);
    }
    link(
      [x, railY(0.381), 0.381],
      [x, railY(0.738), 0.738],
      0.116,
      plates,
      0,
      24,
    );
    for (const z of [0.411, 0.698]) joint(x, railY(z), z, 0.131, 0.11);
    beam([x, 0.857, 0.478], [x, 1.132, 0.359], 0.077, 0.095);
    beam([x, 1.044, 0.676], [x, 1.132, 0.359], 0.081, 0.101);
    sleeve(s, 0.457, 0.966, 0.546, 0.323, 1);
    beam([s * 0.268, 0.101, -0.864], [s * 0.268, 0.493, -0.801], 0.044, 0.066);
    grip([s * 0.268, 0.496, -0.8], [s * 0.268, 0.532, -0.52]);
    link([s * 0.286, 0.129, -0.798], [s * 0.268, 0.499, -0.503], 0.028, silver);
    axle(s * 0.269, 0.5, -0.503, 0.099, 0.044, yellow);
    beam([x, 0.104, -0.546], [x, 0.546, -0.263], 0.047, 0.073);
    link([x, 0.541, -0.262], [x, 0.626, -0.517], 0.033, silver);
    grip([x, 0.624, -0.516], [x, 0.538, -0.74]);
    // Five indexed travel-limit positions on each runner.
    for (let i = 0; i < 5; i++) {
      const z = 0.004 + i * 0.072;
      axle(s * 0.454, z + 0.231, z, 0.017, 0.029, plates, 8);
    }
    axle(s * 0.471, 0.367, 0.148, 0.056, 0.044, yellow);
    part(
      [0.055, 0.057, 0.104],
      [s * 0.459, 0.397, 0.154],
      plates,
      -diagonal,
      0.009,
    );
  }
}

export const plateStudies = {
  hack,
  shoulder: (p: Parts) => press(p, true),
  calf,
  hipthrust,
  tbar,
  pullover,
  beltsquat,
  chest: (p: Parts) => press(p, false),
  legpress,
  row,
};
