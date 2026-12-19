import {
  Mesh,
  MeshBuilder,
  Quaternion,
  Vector3,
  VertexData,
  Color3,
  DynamicTexture,
  PBRMaterial,
  type Material,
  type TransformNode,
} from '@babylonjs/core';

export type Point = [number, number, number];
export type Finishes = {
  steel: Material;
  silver: Material;
  rubber: Material;
  plates: Material;
  yellow: Material;
};

// All dimensions in metres. Local Y follows each beam so both ends stay
// centred on their pins even when a lever converges on more than one axis.
export function machineParts(
  root: TransformNode,
  finishes: Finishes,
  roundEdges: (m: Mesh, r: number) => void,
) {
  const { steel, silver, rubber, plates, yellow } = finishes;
  const scene = root.getScene();
  const mount = (m: Mesh, p: Point, mat: Material) => {
    m.parent = root;
    m.position.set(...p);
    m.material = mat;
    return m;
  };
  function part(
    size: Point,
    p: Point,
    mat: Material = steel,
    angle = 0,
    r = 0,
  ) {
    const mesh = MeshBuilder.CreateBox(
      'component',
      { width: size[0], height: size[1], depth: size[2] },
      scene,
    );
    if (r) roundEdges(mesh, r);
    mesh.rotation.x = angle;
    return mount(mesh, p, mat);
  }
  function link(
    a: Point,
    b: Point,
    width: number,
    mat: Material = steel,
    depth = 0,
    segments = 16,
  ) {
    const av = Vector3.FromArray(a),
      bv = Vector3.FromArray(b),
      axis = bv.subtract(av);
    const length = axis.length();
    const mesh = depth
      ? part([width, length, depth], [0, 0, 0], mat, 0, 0.007)
      : mount(
          MeshBuilder.CreateCylinder(
            'turned steel',
            { height: length, diameter: width, tessellation: segments },
            scene,
          ),
          [0, 0, 0],
          mat,
        );
    mesh.position.copyFrom(av.add(bv).scale(0.5));
    mesh.rotationQuaternion = Quaternion.FromUnitVectorsToRef(
      Vector3.Up(),
      axis.normalize(),
      new Quaternion(),
    );
    return mesh;
  }
  function beam(
    a: Point,
    b: Point,
    w = 0.064,
    d = 0.088,
    mat: Material = steel,
  ) {
    return link(a, b, w, mat, d);
  }
  function axle(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    mat: Material = silver,
    segments = 16,
  ) {
    return link([x - w / 2, y, z], [x + w / 2, y, z], d, mat, 0, segments);
  }
  function joint(
    x: number,
    y: number,
    z: number,
    length = 0.102,
    diameter = 0.105,
  ) {
    axle(x, y, z, length, diameter, plates, 24);
    axle(x, y, z, length + 0.005, diameter * 0.71, silver, 24);
    axle(x, y, z, length + 0.014, diameter * 0.38, steel, 6);
  }
  function grip(a: Point, b: Point, d = 0.036) {
    link(a, b, d, plates);
    for (const k of [0.04, 0.96]) {
      const point = (t: number) => a.map((v, i) => v + (b[i] - v) * t) as Point;
      link(point(k - 0.02), point(k + 0.02), d + 0.003, silver);
    }
  }
  function foot(x: number, z: number, w = 0.12, d = 0.15) {
    part([w, 0.042, d], [x, 0.021, z], plates, 0, 0.01);
    part([w * 0.92, 0.012, d * 0.93], [x, 0.045, z], steel);
  }
  // Vary width, rise and padding along Z. A rounded superellipse through
  // each section gives the pads a flat sitting surface and a rolled edge.
  function contour(
    p: Point,
    angle: number,
    sections: Point[],
    mat: Material = rubber,
  ) {
    const mesh = new Mesh('shaped cushion', scene);
    const positions: number[] = [],
      indices: number[] = [],
      normals: number[] = [],
      uvs: number[] = [];
    const n = 24;
    const curve = (t: number) => Math.sign(t) * Math.sqrt(Math.abs(t));
    for (const [j, [z, w, t]] of sections.entries()) {
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n;
        positions.push(
          w * 0.5 * curve(Math.cos(a)),
          t * 0.5 * curve(Math.sin(a)),
          z,
        );
        uvs.push(i / n, j / (sections.length - 1));
        if (j > 0) {
          const k = (j - 1) * n + i,
            l = (j - 1) * n + ((i + 1) % n);
          indices.push(k, k + n, l, l, k + n, l + n);
        }
      }
    }
    const end = (sections.length - 1) * n;
    for (let i = 1; i < n - 1; i++)
      indices.push(0, i, i + 1, end, end + i + 1, end + i);
    VertexData.ComputeNormals(positions, indices, normals);
    const data = new VertexData();
    Object.assign(data, { positions, indices, uvs, normals });
    data.applyToMesh(mesh);
    mesh.rotation.x = angle;
    mount(mesh, p, mat);
  }

  function cushion(w: number, l: number, p: Point, angle = 0, t = 0.095) {
    const under = (n: number): Point => [
      p[0],
      p[1] - n * Math.cos(angle),
      p[2] - n * Math.sin(angle),
    ];
    const long = l > w * 1.65;
    const profile = (w: number, t: number, l: number): Point[] => [
      [-l * 0.5, w * 0.68, t * 0.46],
      [-l * 0.492, w * 0.82, t * 0.78],
      [-l * 0.462, w * 0.94, t * 0.94],
      [-l * 0.39, w, t],
      [-l * 0.19, w * 0.98, t],
      [l * 0.14, w * (long ? 0.93 : 0.99), t],
      [l * 0.38, w * (long ? 0.9 : 0.93), t],
      [l * 0.465, w * 0.85, t * 0.96],
      [l * 0.492, w * 0.76, t * 0.8],
      [l * 0.5, w * 0.62, t * 0.52],
    ];
    contour(under(t * 0.54), angle, profile(w * 0.9, 0.025, l * 0.93), plates);
    contour(p, angle, profile(w, t, l));
    contour(
      under(t * 0.16),
      angle,
      profile(w * 1.008, 0.004, l * 0.997),
      plates,
    );
  }
  // Isolate cast weight markings on a single masked material. Two halves
  // of the texture carry the different nominal plate sizes.
  function marking(side: number, x: number, y: number, z: number, r: number) {
    const key = 'plate numerals';
    let ink = scene.getMaterialByName(key);
    if (!ink) {
      const mat = new PBRMaterial(key, scene);
      mat.albedoColor = new Color3(0.83, 0.84, 0.86);
      mat.metallic = 0.2;
      mat.roughness = 0.6;
      if (typeof document !== 'undefined') {
        const tex = new DynamicTexture(
          key,
          { width: 256, height: 256 },
          scene,
          true,
        );
        tex.hasAlpha = true;
        const ctx = tex.getContext();
        ctx.font = 'bold 92px sans-serif';
        ctx.fillStyle = 'white';
        ctx.fillText('20', 22, 97);
        ctx.fillText('10', 22, 225);
        ctx.font = 'bold 46px sans-serif';
        ctx.fillText('KG', 138, 95);
        ctx.fillText('KG', 138, 223);
        tex.update();
        mat.albedoTexture = tex;
        mat.useAlphaFromAlbedoTexture = true;
        mat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST;
      }
      ink = mat;
    }
    const surface = MeshBuilder.CreatePlane(
      'plate weight',
      { width: r * 0.46, height: r * 0.23 },
      scene,
    );
    const uv = surface.getVerticesData('uv')!;
    for (let i = 1; i < uv.length; i += 2)
      uv[i] = uv[i] / 2 + (r > 0.2 ? 0.5 : 0);
    surface.setVerticesData('uv', uv);
    surface.rotation.y = (-side * Math.PI) / 2;
    mount(surface, [x, y + r * 0.46, z], ink);
  }
  // Build the annuli as indexed strips, leaving three genuine through-grips.
  // A pair of chamfers on the rim catches narrow reflections from the room.
  function disc(
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    slotted = true,
    mat: Material = plates,
  ) {
    const mesh = new Mesh('cast plate', scene);
    const positions: number[] = [],
      indices: number[] = [],
      normals: number[] = [],
      uvs: number[] = [];
    const point = (h: number, rad: number, a: number): Point => [
      h * t,
      Math.cos(a) * rad * r,
      Math.sin(a) * rad * r,
    ];
    const quad = (a: Point, b: Point, c: Point, d: Point) => {
      const j = positions.length / 3;
      positions.push(...a, ...b, ...c, ...d);
      indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    };
    const profile = [
      [-0.5, 0.13],
      [-0.5, 0.28],
      [-0.34, 0.32],
      [-0.34, 0.59],
      [-0.34, 0.82],
      [-0.5, 0.86],
      [-0.5, 0.97],
      [-0.4, 1],
      [0.4, 1],
      [0.5, 0.97],
      [0.5, 0.86],
      [0.34, 0.82],
      [0.34, 0.59],
      [0.34, 0.32],
      [0.5, 0.28],
      [0.5, 0.13],
      [-0.5, 0.13],
    ];
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 24,
        b = ((i + 1) * Math.PI) / 24;
      const slot = slotted && i % 16 >= 4 && i % 16 < 12;
      for (let j = 1; j < profile.length; j++) {
        if (slot && (j === 4 || j === 12)) continue;
        const [h, u] = profile[j - 1],
          [k, v] = profile[j];
        quad(point(h, u, a), point(k, v, a), point(k, v, b), point(h, u, b));
      }
      if (slot) {
        for (const [h, k] of [
          [0.34, -0.34],
          [-0.34, 0.34],
        ]) {
          const q = h > 0 ? 0.59 : 0.82;
          quad(point(h, q, a), point(h, q, b), point(k, q, b), point(k, q, a));
        }
        if (i % 16 === 4 || i % 16 === 11) {
          const edge = i % 16 === 4 ? a : b,
            h = i % 16 === 4 ? 0.34 : -0.34;
          quad(
            point(h, 0.59, edge),
            point(-h, 0.59, edge),
            point(-h, 0.82, edge),
            point(h, 0.82, edge),
          );
        }
      }
    }
    VertexData.ComputeNormals(positions, indices, normals);
    const data = new VertexData();
    Object.assign(data, { positions, indices, uvs, normals });
    data.applyToMesh(mesh);
    mount(mesh, [x, y, z], mat);
    axle(x, y, z, t + 0.003, 0.29 * r, silver, 24);
  }
  function sleeve(
    side: number,
    x: number,
    y: number,
    z: number,
    length: number,
    count = 0,
    r = 0.213,
  ) {
    axle(side * (x + length / 2), y, z, length, 0.049, silver, 20);
    axle(side * (x + length), y, z, 0.009, 0.044, plates);
    axle(side * (x + 0.023), y, z, 0.042, 0.092, plates);
    for (let i = 0; i < count; i++)
      disc(side * (x + 0.071 + i * 0.052), y, z, r, 0.049);
    if (count) marking(side, side * (x + 0.089 + (count - 1) * 0.052), y, z, r);
  }
  function consolePanel(p: Point, w: number, angle: number) {
    const h = (w * 9) / 16;
    part([w + 0.03, h + 0.034, 0.042], p, plates, angle, 0.015);
    const key = 'training display';
    let display = scene.getMaterialByName(key);
    if (!display) {
      const screen = new PBRMaterial(key, scene);
      screen.metallic = 0.05;
      screen.roughness = 0.26;
      screen.emissiveColor = new Color3(0.64, 0.78, 1);
      screen.albedoColor = new Color3(0.005, 0.007, 0.012);
      if (typeof document !== 'undefined') {
        const tex = new DynamicTexture(
          key,
          { width: 512, height: 288 },
          scene,
          true,
        );
        const ctx = tex.getContext();
        ctx.fillStyle = '#0c1420';
        ctx.fillRect(0, 0, 512, 288);
        const sky = ctx.createLinearGradient(0, 0, 0, 192);
        sky.addColorStop(0, '#086794');
        sky.addColorStop(0.65, '#94cbd2');
        sky.addColorStop(1, '#26424d');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 512, 192);
        for (let j = 0; j < 3; j++) {
          ctx.beginPath();
          ctx.moveTo(0, 192);
          for (let i = 0; i <= 512; i += 4)
            ctx.lineTo(
              i,
              85 +
                j * 23 +
                Math.sin(i * 0.028 + j) * 22 +
                Math.cos(i * 0.089) * 5,
            );
          ctx.lineTo(512, 192);
          ctx.fillStyle = ['#38617a', '#143a45', '#0e2629'][j];
          ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(180, 192);
        ctx.lineTo(260, 135);
        ctx.lineTo(270, 135);
        ctx.lineTo(365, 192);
        ctx.fillStyle = '#859096';
        ctx.fill();
        ctx.fillStyle = '#f0f7ff';
        ctx.font = 'bold 36px sans-serif';
        ['24:08', '86', '218'].forEach((v, i) =>
          ctx.fillText(v, 24 + i * 176, 241),
        );
        ctx.font = 'bold 17px sans-serif';
        ctx.fillStyle = '#96bbc9';
        ['TIME', 'RPM', 'WATTS'].forEach((v, i) =>
          ctx.fillText(v, 24 + i * 176, 268),
        );
        ctx.fillStyle = '#ffce35';
        ctx.fillRect(0, 190, 284, 5);
        tex.update();
        screen.emissiveTexture = tex;
      }
      display = screen;
    }
    const face = MeshBuilder.CreatePlane(
      'screen',
      { width: w, height: h },
      scene,
    );
    mount(
      face,
      [p[0], p[1] + 0.022 * Math.sin(angle), p[2] - 0.022 * Math.cos(angle)],
      display,
    );
    face.rotation.x = angle;
  }
  return {
    root,
    steel,
    plates,
    rubber,
    silver,
    yellow,
    part,
    link,
    beam,
    axle,
    joint,
    grip,
    foot,
    cushion,
    contour,
    sleeve,
    consolePanel,
  };
}
export type Parts = ReturnType<typeof machineParts>;
