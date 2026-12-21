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
  type Material,
} from '@babylonjs/core';
import {
  designFor,
  fitArtwork,
  roomSize,
  MURALS,
  WHITE_LIGHTS,
  WALL_SIDES,
  type WallSide,
} from './gym-design.ts';
import { buildCeiling } from './gym-ceiling.ts';
import { surface } from './room-lighting.ts';
import { finishMap, laneFinish, mapWall, spotTexture } from './gym-surfaces.ts';
import type { GymLayout, Mode } from './gym-data';

/** Room geometry is rebuilt only when its shape changes; textures and materials are reused. */
export function createGymRoom(scene: Scene, coarse: boolean) {
  const material = (name: string, color: string, glow = false) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = Color3.FromHexString(color);
    m.specularColor = Color3.FromHexString('#222222');
    if (glow) {
      m.emissiveColor = m.diffuseColor;
      m.disableLighting = true;
      m.metadata = { luminaire: true };
    }
    return m;
  };
  const structure = material('roof metal', '#22272d');
  const roof = surface(
    scene,
    'corrugated steel',
    'deck.webp',
    'deck-normal.webp',
    0.55,
    0.51,
    2.85,
  );
  const metal = material('brushed zinc', '#737781');
  metal.specularColor = new Color3(0.5, 0.53, 0.59);
  const trim = material('anodised aluminium', '#a5abb1');
  const black = material('recessed channel', '#111419');
  const wash = material('gallery spots', '#000000');
  wash.diffuseTexture = spotTexture(scene);
  wash.useAlphaFromDiffuseTexture = true;
  wash.disableLighting = true;
  wash.disableDepthWrite = true;
  wash.alphaMode = 1;
  const lane = laneFinish(scene);
  const light = material('custom accent lights', '#b477ed', true);
  const white = material('neutral ceiling lights', '#dce6ef', true);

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
  spill.alphaMode = 1;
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
  const concrete = finishMap('wall.webp', scene, 1.62);
  const relief = finishMap('wall-nor_gl.jpg', scene, 0.41);
  relief.gammaSpace = false;
  const walls = Object.fromEntries(
    WALL_SIDES.map((s) => [s, material(`${s} wall finish`, '#303139')]),
  ) as Record<WallSide, StandardMaterial>;
  const art = material('wall artwork', '#ffffff');
  art.specularColor = Color3.Black();
  const wings = material('painted athletes', '#ffffff');
  wings.specularColor = Color3.Black();
  wings.diffuseTexture = new Texture(MURALS.velocity.src, scene);
  for (const m of [art, wings]) {
    m.disableLighting = true;
    m.emissiveColor = Color3.White();
  }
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
  const glass = material('daylight glazing', '#7999b0');
  glass.disableLighting = true;
  const pane = new DynamicTexture(
    'frosted windows',
    { width: 32, height: 128 },
    scene,
    true,
  );
  const windowCtx = pane.getContext();
  for (let i = 0; i < 128; i++) {
    const v = i / 127,
      n = Math.floor(193 + Math.sin(2.6 * v) * 55);
    windowCtx.fillStyle = `rgb(${n - 26},${n - 11},${n})`;
    windowCtx.fillRect(0, i, 32, 1);
  }
  pane.update();
  glass.diffuseTexture = pane;
  glass.emissiveColor = new Color3(0.69, 0.77, 0.87);
  const exitMap = new DynamicTexture(
    'exit lettering',
    { width: 256, height: 96 },
    scene,
    true,
  );
  const ec = exitMap.getContext() as CanvasRenderingContext2D;
  ec.fillStyle = '#008351';
  ec.fillRect(0, 0, 256, 96);
  ec.font = 'bold 72px sans-serif';
  ec.fillStyle = '#ffffff';
  ec.textAlign = 'center';
  ec.textBaseline = 'middle';
  ec.fillText('EXIT', 128, 52);
  exitMap.update();
  const exitSign = material('exit sign', '#ffffff', true);
  exitSign.diffuseTexture = exitMap;
  const mirror = material('wall mirror', '#161b22');
  mirror.disableLighting = true;
  mirror.emissiveColor = new Color3(0.046, 0.049, 0.055);
  mirror.specularColor = Color3.Black();
  // A square low-resolution target stretches pixels across a widescreen wall.
  // Match the actual drawing buffer aspect and cap the cost on touch devices.
  const engine = scene.getEngine();
  const sizeForMirror = () => {
    const width = Math.max(1, engine.getRenderWidth(true)),
      height = Math.max(1, engine.getRenderHeight(true));
    const ratio = Math.min(
      1,
      Math.sqrt((coarse ? 630000 : 1540000) / (width * height)),
    );
    return {
      width: Math.max(1, Math.round(width * ratio)),
      height: Math.max(1, Math.round(height * ratio)),
    };
  };
  const reflection = new MirrorTexture(
    'room reflection',
    sizeForMirror(),
    scene,
    false,
  );
  const resizeObserver = engine.onResizeObservable.add(() =>
    reflection.resize(sizeForMirror()),
  );
  scene.onDisposeObservable.addOnce(() =>
    engine.onResizeObservable.remove(resizeObserver),
  );
  reflection.level = 0.99;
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
    cutaway.setEnabled(mode === 'explore' || (!plan && showCeiling));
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
    for (const mesh of cutaway.getChildMeshes()) {
      const opaqueShell = mesh.material !== light && mesh.material !== white;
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
      walls[side].emissiveColor = walls[side].diffuseColor.scale(
        0.32 * Math.sqrt(d.brightness),
      );
      walls[side].diffuseTexture =
        d.wallFinish === 'brick'
          ? brick
          : d.wallFinish === 'concrete'
            ? concrete
            : null;
      walls[side].bumpTexture = d.wallFinish === 'concrete' ? relief : null;
      walls[side].specularColor = new Color3(0.025, 0.028, 0.033);
    }
    const whitePoint = Color3.FromHexString(WHITE_LIGHTS[d.whiteLight]);
    const accent = Color3.FromHexString(d.lightColor);
    roof.scale(w, depth);
    roof.lighting.configure(r, d, 'roof');
    roof.mat.albedoColor = new Color3(0.19, 0.205, 0.235);
    roof.mat.environmentIntensity = 0.52 * Math.sqrt(d.brightness);
    lane.update(r, d);
    light.emissiveColor = Color3.Lerp(
      accent,
      accent.toLinearSpace(),
      0.74,
    ).scale(1.69 * d.accentPower * Math.sqrt(d.brightness));
    spill.emissiveColor = accent
      .toLinearSpace()
      .scale(d.accentPower * d.brightness);
    spill.alpha = 0.56;
    wash.emissiveColor = whitePoint.scale(0.64 * d.brightness);
    wash.alpha = 0.69;
    white.emissiveColor = whitePoint.scale(1.3 * Math.sqrt(d.brightness));
    art.emissiveColor = wings.emissiveColor = Color3.White().scale(
      0.9 + 0.08 * d.brightness,
    );
    const src = layout.muralId
      ? `/api/media/${layout.muralId}`
      : MURALS[d.muralStyle].src;
    if (src !== artSource) {
      art.diffuseTexture?.dispose();
      artSource = src;
      const texture = new Texture(src, scene);
      art.diffuseTexture = texture;
      texture.anisotropicFilteringLevel = 8;
      if (!layout.muralId) artAspect = 3;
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
      sc.shadowColor = d.signColor;
      sc.shadowBlur = 18;
      sc.fillStyle = d.signColor;
      sc.fillText(d.signText, 1024, 128);
      signTexture.update();
      signKey = nextSign;
    }
    const shape = JSON.stringify([
      r,
      d.ceiling,
      d.fixtures,
      d.mirrorWall,
      d.mirrorStyle,
      d.muralStyle,
      d.laneNumbers,
      d.wallFinish,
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
      mat: Material,
      offset = 0,
      inset = 0.11,
      thickness = 0,
    ) => {
      const m = thickness
        ? MeshBuilder.CreateBox(
            name,
            { width: pw, height: ph, depth: thickness },
            scene,
          )
        : MeshBuilder.CreatePlane(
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
      const shell = box(
        `${side} wall`,
        lateral ? [0.16, h, depth] : [w, h, 0.16],
        [
          side === 'left' ? -w / 2 - 0.08 : side === 'right' ? w / 2 + 0.08 : 0,
          h / 2,
          side === 'front'
            ? -depth / 2 - 0.08
            : side === 'back'
              ? depth / 2 + 0.08
              : 0,
        ],
        walls[side],
      );
      registerWall(shell, side);
      mapWall(shell, sideWidth(side), h, d.wallFinish === 'brick' ? 1.45 : 4);
      const length = sideWidth(side);
      panel('wall skirting', side, length, 0.15, 0.08, structure);
      panel('ceiling reveal', side, length, 0.34, h - 0.17, structure);
      panel('ceiling ribbon', side, length, 0.056, h - 0.34, light, 0, 0.12);
      panel('upper wash', side, length, 0.68, h - 0.34, spill, 0, 0.135);
      panel('plinth strip', side, length, 0.048, 0.15, light, 0, 0.124);
      panel('plinth wash', side, length, 0.62, 0.31, spill, 0, 0.126);
      const bays = Math.min(30, Math.max(2, Math.round(length / 4.2)));
      const artHere = layout.mural && d.artWall === side;
      for (let i = 0; i < bays; i++) {
        const mid = -length / 2 + ((i + 0.5) * length) / bays;
        const post = mid - length / (2 * bays) + 0.11;
        if (side !== d.mirrorWall) {
          panel(
            'wall pilaster',
            side,
            0.206,
            h - 0.17,
            h * 0.5,
            structure,
            post,
            0.039,
            0.076,
          );
          panel(
            'metal return',
            side,
            0.026,
            h - 0.27,
            h * 0.5,
            metal,
            post + 0.085,
            0.077,
            0.009,
          );
          if (i % 2 === 0)
            panel(
              'recessed vertical',
              side,
              0.031,
              h * 0.65,
              h * 0.46,
              light,
              post - 0.047,
              0.086,
            );
        }
        if (!artHere || side !== d.mirrorWall) {
          panel(
            'spot wash',
            side,
            length / bays,
            h * 0.84,
            h * 0.5,
            wash,
            mid,
            0.102,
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
    if (d.turf) lane.build(roomRoot, r, d);
    const mirrorHeight = Math.min(2.45, Math.max(1.94, h * 0.42));
    mirrorEnabled = d.mirrorWall !== 'none';
    if (d.mirrorWall !== 'none') {
      const side = d.mirrorWall,
        length = sideWidth(side) - 0.2,
        count = Math.min(32, Math.ceil(length / 2)),
        mh = mirrorHeight;
      const framed = d.mirrorStyle === 'framed',
        lit = d.mirrorStyle === 'lit';
      panel(
        'mirror backing',
        side,
        length,
        mh + 0.065,
        mh / 2 + 0.126,
        black,
        0,
        0.128,
      );
      for (let i = 0; i < count; i++) {
        const left = -length / 2 + (length / count) * i;
        const gap = framed ? 0.063 : lit ? 0.017 : 0.006;
        panel(
          'mirror panel',
          side,
          length / count - gap,
          mh,
          mh / 2 + 0.12,
          mirror,
          left + length / count / 2,
          0.14,
        );
        if (i > 0) {
          panel(
            'mirror bevel',
            side,
            framed ? 0.041 : 0.009,
            mh,
            mh / 2 + 0.12,
            framed ? structure : metal,
            left,
            0.146,
          );
          if (lit && i % 3 === 0) {
            panel(
              'mirror channel',
              side,
              0.081,
              mh,
              mh / 2 + 0.12,
              black,
              left,
              0.149,
            );
            panel(
              'illuminated mullion',
              side,
              0.027,
              mh - 0.08,
              mh / 2 + 0.12,
              white,
              left,
              0.154,
            );
          }
        }
      }
      for (const rail of [0.11, mh + 0.145]) {
        panel('mirror trim', side, length, 0.041, rail, metal, 0, 0.151);
        if (lit) {
          const at = rail < 1 ? rail - 0.039 : rail + 0.037;
          panel('mirror light', side, length, 0.032, at, light, 0, 0.16);
          panel('mirror wash', side, length, 1.13, at, spill, 0, 0.171);
        }
      }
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
      const wall = d.artWall;
      const span = (sideWidth(wall) - 0.36) * d.artWidth;
      const panoramic = !layout.muralId && d.muralStyle === 'club';
      // Keep the high mural setting above the mirror even in low garages.
      const clearance =
        wall === d.mirrorWall && d.artPosition >= 0.9
          ? h - 0.2 - (mirrorHeight + 0.17) / d.artPosition
          : h;
      const fitted = fitArtwork(
        span,
        Math.min(h * d.artHeight, clearance),
        artAspect,
      );
      const ah = fitted.height;
      const ay = ah / 2 + 0.1 + (h - ah - 0.2) * d.artPosition;
      const gap = 0.055;
      // Two distinct cropped portraits flank the central painting. Set the
      // UV window from the physical aspect, never squeeze it to fill the wall.
      const wingWidth = Math.min((span - fitted.width) / 2 - gap, ah * 1.5);
      const triptych = panoramic && wingWidth > 0.69 * ah;
      const total = triptych
        ? fitted.width + 2 * (wingWidth + gap)
        : fitted.width;
      panel('art recess', wall, total + 0.094, ah + 0.098, ay, black, 0, 0.171);
      panel('statement wall art', wall, fitted.width, ah, ay, art, 0, 0.18);
      if (triptych) {
        for (const s of [-1, 1]) {
          const px = s * ((fitted.width + wingWidth) / 2 + gap);
          const wing = panel(
            'athlete portrait',
            wall,
            wingWidth,
            ah,
            ay,
            wings,
            px,
            0.18,
          );
          const uv = wing.getVerticesData('uv')!;
          for (let i = 0; i < uv.length; i += 2)
            uv[i] =
              (s < 0 ? 0.25 : 0.75) + ((uv[i] - 0.5) * wingWidth) / (ah * 3);
          wing.setVerticesData('uv', uv);
        }
      }
      const bottom = ay - ah / 2 - 0.018;
      panel('gallery strip', wall, total, 0.036, bottom, light, 0, 0.186);
      panel(
        'gallery uplight',
        wall,
        total,
        Math.min(1.05, ah * 0.6),
        bottom,
        spill,
        0,
        0.19,
      );
      const lamps = Math.min(16, Math.ceil(total / 3));
      for (let i = 0; i < lamps; i++) {
        const x = total * ((i + 0.5) / lamps - 0.5);
        panel('gallery pool', wall, total / lamps, ah, ay, wash, x, 0.188);
      }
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
    if (d.mirrorWall !== 'front' && (!layout.mural || d.artWall !== 'front')) {
      panel(
        'entry frame',
        'front',
        2.34,
        2.65,
        1.325,
        structure,
        0,
        0.12,
        0.12,
      );
      panel('entry glazing', 'front', 2.12, 2.45, 1.325, glass, 0, 0.19);
      panel(
        'entry split',
        'front',
        0.062,
        2.46,
        1.325,
        structure,
        0,
        0.207,
        0.032,
      );
      panel(
        'entry transom',
        'front',
        2.2,
        0.081,
        2.22,
        structure,
        0,
        0.207,
        0.032,
      );
      panel('entry safety band', 'front', 2.12, 0.043, 1.47, metal, 0, 0.2);
      panel('kick plates', 'front', 2.12, 0.2, 0.18, trim, 0, 0.2);
      for (const offset of [-0.111, 0.111]) {
        panel(
          'door pull',
          'front',
          0.031,
          0.69,
          1.18,
          trim,
          offset,
          0.24,
          0.038,
        );
        for (const y of [0.9, 1.46])
          panel(
            'pull fixing',
            'front',
            0.035,
            0.035,
            y,
            trim,
            offset,
            0.213,
            0.066,
          );
      }
      panel(
        'exit housing',
        'front',
        0.55,
        0.225,
        2.8,
        structure,
        0,
        0.145,
        0.095,
      );
      panel('exit', 'front', 0.502, 0.188, 2.8, exitSign, 0, 0.2);
    }
    buildCeiling(cutaway, r, d, {
      deck: roof.mat,
      steel: structure,
      metal,
      trim,
      white,
      light,
      black,
    });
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
      combined.receiveShadows =
        !side && parent === roomRoot && combined.material !== spill;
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
