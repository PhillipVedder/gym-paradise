import {
  Scene,
  MeshBuilder,
  Mesh,
  TransformNode,
  StandardMaterial,
  Color3,
  DynamicTexture,
  Texture,
  MirrorTexture,
  Plane,
  type AbstractMesh,
} from '@babylonjs/core';
import {
  designFor,
  fitArtwork,
  roomSize,
  turfBounds,
  WALL_SIDES,
  type WallSide,
} from './gym-design.ts';
import type { GymLayout, Mode } from './gym-data';

/** Room geometry is rebuilt only when its shape changes; textures and materials are reused. */
export function createGymRoom(scene: Scene, coarse: boolean) {
  const material = (name: string, color: string, glow = false) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = Color3.FromHexString(color);
    m.specularColor = Color3.FromHexString('#222222');
    if (glow) m.emissiveColor = m.diffuseColor;
    return m;
  };
  const structure = material('roof metal', '#22272d');
  const roof = material('ceiling panels', '#4d5056');
  const light = material('custom accent lights', '#b477ed', true);
  const white = material('neutral ceiling lights', '#dce6ef', true);
  const marking = material('track markings', '#e5e7ed');
  const turf = material('custom turf', '#422364');
  // One gradient serves both the strips and the pool of light beside each wall.
  const beamMap = new DynamicTexture(
    'cove falloff',
    { width: 4, height: 128 },
    scene,
    true,
  );
  beamMap.hasAlpha = true;
  const beamCtx = beamMap.getContext();
  for (let row = 0; row < 128; row++) {
    const power = Math.exp(-Math.abs(row - 63.5) * 0.074);
    beamCtx.fillStyle = `rgba(255,255,255,${power})`;
    beamCtx.fillRect(0, row, 4, 1);
  }
  beamMap.update();
  const spill = material('indirect light', '#000000');
  spill.diffuseTexture = beamMap;
  spill.useAlphaFromDiffuseTexture = true;
  spill.disableLighting = true;
  spill.disableDepthWrite = true;
  spill.backFaceCulling = false;
  spill.alphaMode = 2;
  const brick = new DynamicTexture(
    'brick finish',
    { width: 256, height: 256 },
    scene,
    true,
  );
  const bc = brick.getContext();
  bc.fillStyle = '#8b8b8b';
  bc.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++)
    for (let col = -1; col < 5; col++) {
      bc.fillStyle = ['#bebebe', '#b7b7b7', '#c8c8c8'][(row + col + 6) % 3];
      bc.fillRect(col * 64 + (row % 2) * 32 + 2, row * 32 + 2, 60, 28);
    }
  brick.update();
  brick.wrapU = brick.wrapV = Texture.WRAP_ADDRESSMODE;
  brick.uScale = 9;
  brick.vScale = 2;
  const concrete = new DynamicTexture(
    'wall concrete',
    { width: 128, height: 128 },
    scene,
    true,
  );
  const cc = concrete.getContext();
  let seed = 431;
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      seed = (seed * 16807) % 2147483647;
      const v = 192 + (seed % 36);
      cc.fillStyle = `rgb(${v},${v},${v})`;
      cc.fillRect(x, y, 1, 1);
    }
  concrete.update();
  concrete.wrapU = concrete.wrapV = Texture.WRAP_ADDRESSMODE;
  concrete.uScale = 8;
  concrete.vScale = 2;
  const walls = Object.fromEntries(
    WALL_SIDES.map((s) => [s, material(`${s} wall finish`, '#303139')]),
  ) as Record<WallSide, StandardMaterial>;
  const art = material('wall artwork', '#ffffff');
  art.specularColor = Color3.Black();
  art.emissiveColor = new Color3(0.17, 0.17, 0.17);
  let artSource = '';
  let artAspect = 3;
  let lastLayout: GymLayout | undefined;
  const signTexture = new DynamicTexture(
    'personal wall sign',
    { width: 2048, height: 256 },
    scene,
    false,
  );
  signTexture.hasAlpha = true;
  const sign = material('personal signage', '#ffffff', true);
  sign.diffuseTexture = signTexture;
  sign.useAlphaFromDiffuseTexture = true;
  sign.disableLighting = true;
  sign.backFaceCulling = false;
  let signKey = '';
  const glass = material('daylight glazing', '#7999b0', true);
  glass.emissiveColor = new Color3(0.25, 0.34, 0.44);
  const mirror = material('wall mirror', '#161b22');
  const reflection = new MirrorTexture(
    'room reflection',
    coarse ? 256 : 512,
    scene,
    true,
  );
  reflection.refreshRate = 1;
  reflection.level = 0.86;
  mirror.reflectionTexture = reflection;
  let roomRoot = new TransformNode('custom room', scene);
  let cutaway = new TransformNode('cutaway walls and ceiling', scene);
  let signature = '';
  let mode: Mode = 'build';
  let showCeiling = false;
  let mirrorEnabled = true;
  // Batch within each wall so orbiting never exposes the outside of a solid wall.
  let cameraX = 1,
    cameraZ = -1,
    plan = false;
  const faces = new Map<WallSide, AbstractMesh[]>();
  function refreshWalls() {
    for (const [side, parts] of faces) {
      const near =
        side === 'front'
          ? cameraZ < 0
          : side === 'back'
            ? cameraZ > 0
            : side === 'left'
              ? cameraX < 0
              : cameraX > 0;
      const visible = mode === 'explore' || (!plan && !near);
      for (const part of parts) part.setEnabled(visible);
    }
  }
  function viewFrom(x: number, z: number, topDown: boolean) {
    if (
      Math.sign(x) === cameraX &&
      Math.sign(z) === cameraZ &&
      plan === topDown
    )
      return;
    cameraX = Math.sign(x);
    cameraZ = Math.sign(z);
    plan = topDown;
    refreshWalls();
  }
  const setMode = (next: Mode) => {
    mode = next;
    cutaway.setEnabled(mode === 'explore' || showCeiling);
    for (const mesh of cutaway.getChildMeshes()) {
      const opaqueShell = mesh.material === structure || mesh.material === roof;
      mesh.visibility =
        mode === 'build' && showCeiling && opaqueShell ? 0.14 : 1;
    }
    refreshWalls();
  };
  let reflectionExcludes: AbstractMesh[] = [];
  const refreshReflections = (exclude?: AbstractMesh[]) => {
    if (exclude) reflectionExcludes = exclude;
    reflection.renderList = mirrorEnabled
      ? scene.meshes.filter(
          (m) =>
            m.material !== mirror &&
            !reflectionExcludes.includes(m) &&
            !m.name.includes('floor seam'),
        )
      : [];
  };
  function update(layout: GymLayout) {
    lastLayout = layout;
    const d = designFor(layout),
      r = roomSize(layout),
      w = r.width,
      depth = r.depth,
      h = r.height;
    for (const side of WALL_SIDES) {
      walls[side].diffuseColor = Color3.FromHexString(d.wallColors[side]);
      walls[side].diffuseTexture =
        d.wallFinish === 'brick'
          ? brick
          : d.wallFinish === 'concrete'
            ? concrete
            : null;
    }
    roof.diffuseColor = Color3.FromHexString(
      d.ceiling === 'tiles' ? '#babdc1' : '#4d5056',
    );
    light.diffuseColor = Color3.FromHexString(d.lightColor);
    light.emissiveColor = light.diffuseColor
      .toLinearSpace()
      .scale(2.4 * d.brightness);
    spill.emissiveColor = light.diffuseColor
      .toLinearSpace()
      .scale(1.1 * d.brightness);
    spill.alpha = 0.39;
    white.emissiveColor = Color3.FromHexString('#dce6ef').scale(d.brightness);
    turf.diffuseColor = Color3.FromHexString(d.turfColor);
    const src = layout.muralId
      ? `/api/media/${layout.muralId}`
      : '/art/paradise-mural.png';
    if (src !== artSource) {
      art.diffuseTexture?.dispose();
      artSource = src;
      const texture = new Texture(src, scene);
      art.diffuseTexture = texture;
      const resizeArt = () => {
        if (artSource !== src || !lastLayout || scene.isDisposed) return;
        const size = texture.getSize();
        if (size.width && size.height) {
          const ratio = size.width / size.height;
          if (Math.abs(ratio - artAspect) > 0.0001) {
            artAspect = ratio;
            signature = '';
            update(lastLayout);
          }
        }
      };
      texture.onLoadObservable.addOnce(resizeArt);
      if (texture.isReady()) queueMicrotask(resizeArt);
    }
    const nextSign = `${d.signText}:${d.signColor}`;
    if (nextSign !== signKey) {
      const sc = signTexture.getContext() as CanvasRenderingContext2D;
      sc.clearRect(0, 0, 2048, 256);
      sc.font = 'italic 800 178px "Barlow Condensed",sans-serif';
      const measured = sc.measureText(d.signText || ' ').width;
      sc.font = `italic 800 ${Math.min(178, (178 * 1950) / Math.max(1, measured))}px "Barlow Condensed",sans-serif`;
      sc.textAlign = 'center';
      sc.textBaseline = 'middle';
      sc.fillStyle = d.signColor;
      sc.fillText(d.signText, 1024, 128);
      signTexture.update();
      signKey = nextSign;
    }
    const shape = JSON.stringify([
      r,
      d.ceiling,
      d.fixtures,
      d.floorGrid,
      d.mirrorWall,
      layout.mural,
      !!layout.muralId,
      d.artWall,
      d.artWidth,
      d.artHeight,
      d.artPosition,
      artAspect,
      d.turf,
      d.turfWidth,
      d.turfLength,
      d.turfX,
      d.turfZ,
      d.sign,
      d.signWall,
      d.windows,
    ]);
    if (signature === shape) return;
    signature = shape;
    // Shared materials/textures outlive the discarded meshes.
    roomRoot.dispose(false);
    cutaway.dispose(false);
    roomRoot = new TransformNode('custom room', scene);
    cutaway = new TransformNode('cutaway walls and ceiling', scene);
    const box = (
      name: string,
      size: number[],
      pos: number[],
      mat = structure,
      parent = roomRoot,
    ) => {
      const m = MeshBuilder.CreateBox(
        name,
        { width: size[0], height: size[1], depth: size[2] },
        scene,
      );
      m.position.set(pos[0], pos[1], pos[2]);
      m.material = mat;
      m.parent = parent;
      m.isPickable = false;
      m.receiveShadows = true;
      return m;
    };
    faces.clear();
    const sideParts = new Map<Mesh, WallSide>();
    function registerWall(m: Mesh, side: WallSide) {
      sideParts.set(m, side);
      m.parent = roomRoot;
    }
    const sideWidth = (side: WallSide) =>
      side === 'front' || side === 'back' ? w : depth;
    const panel = (
      name: string,
      side: WallSide,
      pw: number,
      ph: number,
      y: number,
      mat: StandardMaterial,
      offset = 0,
      inset = 0.11,
    ) => {
      const m = MeshBuilder.CreatePlane(
        name,
        { width: pw, height: ph, sideOrientation: Mesh.DOUBLESIDE },
        scene,
      );
      if (side === 'back') m.position.set(offset, y, depth / 2 - inset);
      if (side === 'front') {
        m.position.set(-offset, y, -depth / 2 + inset);
        m.rotation.y = Math.PI;
      }
      if (side === 'left') {
        m.position.set(-w / 2 + inset, y, -offset);
        m.rotation.y = -Math.PI / 2;
      }
      if (side === 'right') {
        m.position.set(w / 2 - inset, y, offset);
        m.rotation.y = Math.PI / 2;
      }
      m.material = mat;
      registerWall(m, side);
      m.isPickable = false;
      return m;
    };
    box('floor foundation', [w + 0.2, 0.2, depth + 0.2], [0, -0.13, 0]);
    for (const side of WALL_SIDES) {
      const lateral = side === 'left' || side === 'right';
      registerWall(
        box(
          `${side} wall`,
          lateral ? [0.16, h, depth] : [w, h, 0.16],
          [
            side === 'left'
              ? -w / 2 - 0.08
              : side === 'right'
                ? w / 2 + 0.08
                : 0,
            h / 2,
            side === 'front'
              ? -depth / 2 - 0.08
              : side === 'back'
                ? depth / 2 + 0.08
                : 0,
          ],
          walls[side],
        ),
        side,
      );
      const length = sideWidth(side);
      panel('wall skirting', side, length, 0.15, 0.08, structure);
      panel('ceiling reveal', side, length, 0.34, h - 0.17, structure);
      panel('ceiling ribbon', side, length, 0.056, h - 0.34, light, 0, 0.12);
      panel('upper wash', side, length, 0.68, h - 0.34, spill, 0, 0.135);
      panel('plinth strip', side, length, 0.048, 0.15, light, 0, 0.124);
      panel('plinth wash', side, length, 0.62, 0.31, spill, 0, 0.126);
      if (side !== d.mirrorWall) {
        const bays = Math.min(24, Math.ceil(length / 4.5));
        for (let i = 0; i < bays; i++) {
          const centre = -length / 2 + ((i + 0.5) * length) / bays;
          panel(
            'column',
            side,
            0.32,
            h - 0.35,
            (h - 0.35) / 2,
            structure,
            centre,
            0.07,
          );
          panel(
            'column reveal',
            side,
            0.055,
            h * 0.73,
            h * 0.48,
            light,
            centre - 0.105,
            0.095,
          );
        }
      }
      const pool = MeshBuilder.CreateGround(
        'floor wash',
        { width: length, height: 2.75 },
        scene,
      );
      pool.position.set(
        side === 'left' ? -w / 2 : side === 'right' ? w / 2 : 0,
        0.026,
        side === 'front' ? -depth / 2 : side === 'back' ? depth / 2 : 0,
      );
      pool.rotation.y = lateral ? Math.PI / 2 : 0;
      pool.material = spill;
      pool.isPickable = false;
      registerWall(pool, side);
      // Only the inner half of the gradient belongs to the room.
      if (lateral) pool.position.x += side === 'left' ? 1.375 : -1.375;
      else pool.position.z += side === 'front' ? 1.375 : -1.375;
      const uv = pool.getVerticesData('uv')!;
      for (let i = 1; i < uv.length; i += 2)
        uv[i] = 0.5 * uv[i] + (side === 'back' || side === 'right' ? 0 : 0.5);
      pool.setVerticesData('uv', uv);
    }
    if (d.floorGrid) {
      for (let x = -w / 2 + 2; x < w / 2; x += Math.max(2, w / 120))
        box('floor seam', [0.015, 0.003, depth], [x, 0.003, 0]);
      for (let z = -depth / 2 + 2; z < depth / 2; z += Math.max(2, depth / 120))
        box('floor seam', [w, 0.003, 0.015], [0, 0.003, z]);
    }
    if (d.turf) {
      const t = turfBounds(r, d);
      box('training turf', [t.width, 0.012, t.depth], [t.x, 0.012, t.z], turf);
      for (const side of [-1, 1])
        box(
          'track boundary',
          [0.035, 0.004, t.depth],
          [t.x + side * (t.width / 2 - 0.04), 0.021, t.z],
          marking,
        );
      for (
        let z = -t.depth / 2 + 0.4;
        z < t.depth / 2 - 0.1;
        z += Math.max(1, Math.ceil(t.depth / 160))
      )
        for (const side of [-1, 1])
          box(
            'metre track marking',
            [0.24, 0.004, 0.04],
            [t.x + side * (t.width / 2 - 0.16), 0.021, t.z + z],
            marking,
          );
    }
    mirrorEnabled = d.mirrorWall !== 'none';
    if (d.mirrorWall !== 'none') {
      const side = d.mirrorWall,
        length = sideWidth(side) - 0.2,
        count = Math.min(32, Math.ceil(length / 2)),
        mh = Math.min(2.45, h * 0.42);
      for (let i = 0; i < count; i++)
        panel(
          'mirror panel',
          side,
          length / count - 0.025,
          mh,
          mh / 2 + 0.12,
          mirror,
          -length / 2 + (length / count) * (i + 0.5),
          0.14,
        );
      panel('mirror lower light', side, length, 0.035, 0.08, light, 0, 0.16);
      panel(
        'mirror upper light',
        side,
        length,
        0.045,
        mh + 0.18,
        light,
        0,
        0.16,
      );
      panel('mirror wash', side, length, 1.3, mh + 0.18, spill, 0, 0.17);
      // The room must be on the negative side of Babylon's clip plane.
      reflection.mirrorPlane =
        side === 'back'
          ? new Plane(0, 0, 1, 0.14 - depth / 2)
          : side === 'front'
            ? new Plane(0, 0, -1, 0.14 - depth / 2)
            : side === 'left'
              ? new Plane(-1, 0, 0, 0.14 - w / 2)
              : new Plane(1, 0, 0, 0.14 - w / 2);
    }
    if (layout.mural) {
      const fitted = fitArtwork(
        (sideWidth(d.artWall) - 0.3) * d.artWidth,
        h * d.artHeight,
        artAspect,
      );
      const ah = fitted.height,
        ay = ah / 2 + 0.1 + (h - ah - 0.2) * d.artPosition;
      if (!layout.muralId && d.artWidth === 1) {
        // Continue the in-house mural into the wings without stretching it.
        const spare = (sideWidth(d.artWall) - fitted.width) / 2 - 0.2;
        if (spare > 1.6 && spare <= fitted.width)
          for (const side of [-1, 1]) {
            const wing = panel(
              'mural wing',
              d.artWall,
              spare,
              ah,
              ay,
              art,
              side * (fitted.width / 2 + spare / 2 + 0.08),
              0.18,
            );
            const uv = wing.getVerticesData('uv')!;
            for (let i = 0; i < uv.length; i += 2) {
              const portion = Math.min(1, spare / fitted.width);
              uv[i] = side < 0 ? (1 - uv[i]) * portion : 1 - uv[i] * portion;
            }
            wing.setVerticesData('uv', uv);
          }
      }
      panel(
        'art frame',
        d.artWall,
        fitted.width + 0.1,
        ah + 0.1,
        ay,
        structure,
        0,
        0.175,
      );
      panel(
        'art strip',
        d.artWall,
        fitted.width,
        0.046,
        ay - ah / 2 - 0.016,
        light,
        0,
        0.186,
      );
      panel(
        'statement wall art',
        d.artWall,
        fitted.width,
        ah,
        ay,
        art,
        0,
        0.18,
      );
    }
    if (d.sign && d.signText)
      panel(
        'gym name sign',
        d.signWall,
        Math.min(12, sideWidth(d.signWall) * 0.8),
        1.2,
        h * 0.72,
        sign,
        0,
        0.22,
      );
    if (d.windows !== 'none') {
      const side = d.windows,
        length = sideWidth(side),
        count = Math.max(1, Math.min(24, Math.floor(length / 4)));
      for (let i = 0; i < count; i++) {
        const offset = -length / 2 + (length / count) * (i + 0.5);
        panel(
          'window frame',
          side,
          2.8,
          h * 0.3,
          h * 0.72,
          structure,
          offset,
          0.19,
        );
        panel(
          'daylight window',
          side,
          2.62,
          h * 0.3 - 0.16,
          h * 0.72,
          glass,
          offset,
          0.2,
        );
      }
    }
    // A visible entry gives the first-person space a point of arrival.
    panel('entry frame', 'front', 2.3, 2.65, 1.325, structure, 0, 0.14);
    panel('entry glazing', 'front', 2.08, 2.43, 1.325, glass, 0, 0.15);
    panel('entry split', 'front', 0.055, 2.45, 1.325, structure, 0, 0.17);
    if (d.ceiling !== 'open') {
      box('ceiling surface', [w, 0.12, depth], [0, h + 0.07, 0], roof, cutaway);
      const step = Math.max(d.ceiling === 'tiles' ? 1.2 : 4, depth / 100);
      for (let z = -depth / 2; z <= depth / 2; z += step)
        box(
          'ceiling transverse structure',
          [w, d.ceiling === 'tiles' ? 0.025 : 0.22, 0.045],
          [0, h - 0.09, z],
          structure,
          cutaway,
        );
      for (
        let x = -w / 2;
        x <= w / 2;
        x += Math.max(d.ceiling === 'tiles' ? 1.2 : 5, w / 100)
      )
        box(
          'ceiling longitudinal structure',
          [0.045, d.ceiling === 'tiles' ? 0.025 : 0.2, depth],
          [x, h - 0.09, 0],
          structure,
          cutaway,
        );
      if (d.ceiling === 'industrial') {
        // Corrugated roof seams and ventilation ducts provide scale overhead.
        for (let x = -w / 2; x < w / 2; x += Math.max(0.6, w / 120))
          box(
            'roof corrugation',
            [0.025, 0.04, depth],
            [x, h - 0.015, 0],
            structure,
            cutaway,
          );
        for (const x of [-w * 0.3, w * 0.3]) {
          const duct = MeshBuilder.CreateCylinder(
            'ventilation duct',
            { diameter: 0.38, height: depth - 1, tessellation: 12 },
            scene,
          );
          duct.rotation.x = Math.PI / 2;
          duct.position.set(x, h - 0.38, 0);
          duct.material = roof;
          duct.parent = cutaway;
          duct.isPickable = false;
        }
      }
    }
    const cols = Math.max(1, Math.min(12, Math.floor(w / 6))),
      rows = Math.max(1, Math.min(12, Math.floor(depth / 6)));
    for (let col = 0; col < cols; col++)
      for (let row = 0; row < rows; row++) {
        const x = -w / 2 + (w / cols) * (col + 0.5),
          z = -depth / 2 + (depth / rows) * (row + 0.5),
          y = h - 0.55;
        const fw = Math.min(4.6, w / cols - 1),
          fd = Math.min(4.6, depth / rows - 1);
        if (d.fixtures === 'frames') {
          for (const dz of [-fd / 2, fd / 2])
            box(
              'suspended LED frame',
              [fw, 0.045, 0.065],
              [x, y, z + dz],
              light,
              cutaway,
            );
          for (const dx of [-fw / 2, fw / 2])
            box(
              'suspended LED frame',
              [0.065, 0.045, fd],
              [x + dx, y, z],
              light,
              cutaway,
            );
          for (const dx of [-fw / 2, fw / 2])
            box(
              'light suspension',
              [0.014, 0.43, 0.014],
              [x + dx, h - 0.3, z],
              structure,
              cutaway,
            );
        } else if (d.fixtures === 'panels') {
          box(
            'ceiling light housing',
            [1.3, 0.07, 2.5],
            [x, h - 0.15, z],
            structure,
            cutaway,
          );
          box(
            'white light panel',
            [1.2, 0.035, 2.4],
            [x, h - 0.2, z],
            white,
            cutaway,
          );
        } else {
          box(
            'linear white light',
            [0.11, 0.045, fd],
            [x - 0.16, y, z],
            white,
            cutaway,
          );
          box(
            'linear accent light',
            [0.045, 0.04, fd],
            [x + 0.16, y, z],
            light,
            cutaway,
          );
        }
      }
    // Retain independent visibility for each wall while sharing materials.
    const groups = new Map<string, Mesh[]>();
    for (const parent of [roomRoot, cutaway]) {
      for (const m of parent.getChildMeshes() as Mesh[]) {
        const key = `${parent.uniqueId}:${sideParts.get(m) || 'base'}:${m.material?.uniqueId}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(m);
      }
    }
    for (const parts of groups.values()) {
      const first = parts[0],
        side = sideParts.get(first),
        parent = first.parent;
      const combined =
        parts.length === 1 ? first : Mesh.MergeMeshes(parts, true, true);
      if (!combined) continue;
      combined.parent = parent;
      combined.isPickable = false;
      combined.receiveShadows = combined.material !== spill;
      if (side) {
        if (!faces.has(side)) faces.set(side, []);
        faces.get(side)!.push(combined);
      }
    }
    setMode(mode);
    refreshReflections();
  }
  return {
    update,
    viewFrom,
    setMode,
    refreshReflections,
    setCeilingVisible(value: boolean) {
      showCeiling = value;
      setMode(mode);
    },
  };
}
