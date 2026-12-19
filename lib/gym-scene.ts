import {
  Engine,
  Camera,
  Scene,
  Color3,
  Color4,
  Vector3,
  MeshBuilder,
  StandardMaterial,
  DynamicTexture,
  Texture,
  ArcRotateCamera,
  UniversalCamera,
  HemisphericLight,
  DirectionalLight,
  PointLight,
  TransformNode,
  GlowLayer,
  ShadowGenerator,
  CubeTexture,
  ImageProcessingConfiguration,
} from '@babylonjs/core';
import {
  EQUIPMENT,
  equipmentSize,
  MAX_ITEMS,
  type PlacedItem,
  canPlace,
  walkable,
  type EquipmentKind,
  type GymLayout,
  type Mode,
} from './gym-data';
import { roomSize, designFor } from './gym-design';
import {
  createBuildNavigation,
  renderScaling,
  type BuildTool,
} from './gym-camera';
import { createGymRoom } from './gym-room';
import { createMachineFactory } from './gym-machines';
export type PlacementPreview = {
  item: PlacedItem;
  valid: boolean;
  inside: boolean;
};
type Callbacks = {
  onPlace: (item: PlacedItem) => boolean;
  onPlacementChange: (preview: PlacementPreview | null) => void;
  onDragChange: (active: boolean) => void;
  onTrashHover: (hover: boolean) => void;
  isOverTrash: (x: number, y: number) => boolean;
  onDelete: (id: string) => void;
  onSelect: (id: string | null) => void;
  onMove: (id: string, x: number, z: number) => void;
  onReady: () => void;
  onInspect?: (id: string) => void;
};
export type GymSceneApi = ReturnType<typeof createGymScene>;

export function createGymScene(
  canvas: HTMLCanvasElement,
  callbacks: Callbacks,
) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const engine = new Engine(
    canvas,
    true,
    {
      preserveDrawingBuffer: true,
      stencil: true,
      powerPreference: 'high-performance',
    },
    false,
  );
  const updateResolution = () =>
    engine.setHardwareScalingLevel(
      renderScaling(canvas.clientWidth, canvas.clientHeight, devicePixelRatio),
    );
  updateResolution();
  const scene = new Scene(engine);
  scene.environmentTexture = CubeTexture.CreateFromPrefilteredData(
    '/environments/studio.env',
    scene,
  );
  scene.environmentIntensity = 1.08;
  scene.clearColor = new Color4(0.07, 0.08, 0.095, 1);
  scene.ambientColor = new Color3(0.3, 0.3, 0.35);
  scene.imageProcessingConfiguration.exposure = 1.1;
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.toneMappingType =
    ImageProcessingConfiguration.TONEMAPPING_ACES;
  scene.imageProcessingConfiguration.contrast = 1.15;
  const hemi = new HemisphericLight(
    'ceiling fill',
    new Vector3(0, 1, 0),
    scene,
  );
  hemi.intensity = 1.15;
  hemi.groundColor = new Color3(0.25, 0.24, 0.3);
  const key = new DirectionalLight(
    'soft daylight',
    new Vector3(-0.4, -1, 0.5),
    scene,
  );
  key.position.set(4, 12, -6);
  key.intensity = 2.5;
  key.shadowMinZ = 1;
  key.shadowMaxZ = 55;
  key.autoCalcShadowZBounds = true;
  const shadows = new ShadowGenerator(coarse ? 1024 : 2048, key);
  shadows.usePercentageCloserFiltering = true;
  shadows.filteringQuality = coarse
    ? ShadowGenerator.QUALITY_LOW
    : ShadowGenerator.QUALITY_MEDIUM;
  shadows.bias = 0.001;
  shadows.normalBias = 0.03;
  shadows.setDarkness(0.13);
  const rim = new PointLight('violet wash', new Vector3(0, 4, 10), scene);
  rim.diffuse = new Color3(0.65, 0.3, 1);
  rim.intensity = 1.4;
  rim.range = 20;
  const cool = new PointLight('cyan wash', new Vector3(8, 4, -5), scene);
  cool.diffuse = new Color3(0.14, 0.48, 1);
  cool.intensity = 0.8;
  cool.range = 16;
  const glow = new GlowLayer('light bloom', scene, {
    blurKernelSize: 32,
    mainTextureRatio: coarse ? 0.25 : 0.4,
  });
  glow.intensity = 0.55;
  const material = (
    name: string,
    color: string,
    spec = 0.12,
    emission?: string,
  ) => {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = Color3.FromHexString(color);
    m.specularColor = new Color3(spec, spec, spec);
    if (emission) m.emissiveColor = Color3.FromHexString(emission);
    return m;
  };
  const { equipment, finish, steel, rubber, equipmentFinishes } =
    createMachineFactory(scene, shadows);
  const floorMat = material('rubber flooring', '#d0d1d6', 0.08);
  const noise = new DynamicTexture(
    'subtle rubber finish',
    { width: 256, height: 256 },
    scene,
    true,
  );
  const ctx = noise.getContext();
  let seed = 317;
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      seed = (seed * 16807) % 2147483647;
      const n = 225 + (seed % 12);
      ctx.fillStyle = `rgb(${n},${n + 1},${n + 4})`;
      ctx.fillRect(x, y, 1, 1);
    }
  noise.update();
  noise.wrapU = noise.wrapV = Texture.WRAP_ADDRESSMODE;
  noise.anisotropicFilteringLevel = 8;
  noise.uScale = 18;
  noise.vScale = 22;
  floorMat.diffuseTexture = noise;
  const floor = MeshBuilder.CreateGround(
    'gym floor',
    { width: 1, height: 1 },
    scene,
  );
  floor.material = floorMat;
  floor.receiveShadows = true;
  // A contact gradient anchors thin feet to the ground even on low-resolution shadow maps.
  const occlusion = new DynamicTexture('contact shadow', 128, scene, true);
  const shadowContext = occlusion.getContext() as CanvasRenderingContext2D;
  const falloff = shadowContext.createRadialGradient(64, 64, 0, 64, 64, 64);
  falloff.addColorStop(0, '#05020ede');
  falloff.addColorStop(0.48, '#05020e9c');
  falloff.addColorStop(1, '#05020e00');
  shadowContext.fillStyle = falloff;
  shadowContext.fillRect(0, 0, 128, 128);
  occlusion.update();
  const shadowMaterial = material('ambient occlusion', '#000000', 0);
  occlusion.hasAlpha = true;
  shadowMaterial.diffuseTexture = occlusion;
  shadowMaterial.useAlphaFromDiffuseTexture = true;
  shadowMaterial.disableLighting = true;
  shadowMaterial.disableDepthWrite = true;
  const objects = new Map<string, TransformNode>();
  let layout: GymLayout;
  let mode: Mode = 'build';
  let selected: string | null = null;
  const room = createGymRoom(scene, coarse);
  const buildCam = new ArcRotateCamera(
    'layout camera',
    -Math.PI / 2.5,
    0.64,
    34,
    new Vector3(0, 0, 1),
    scene,
  );
  buildCam.lowerRadiusLimit = 3;
  buildCam.upperRadiusLimit = 47;
  buildCam.lowerBetaLimit = 0.001;
  buildCam.upperBetaLimit = 1.38;
  buildCam.pinchPrecision = 50;
  buildCam.wheelPrecision = 16;
  buildCam.panningSensibility = 75;
  buildCam.inertia = 0;
  buildCam.inputs.clear();
  const navigation = createBuildNavigation(buildCam, scene, canvas, () =>
    roomSize(layout),
  );
  let buildTool: BuildTool = 'orbit';
  let previousView:
    | { alpha: number; beta: number; radius: number; target: Vector3 }
    | undefined;
  function frameRoom() {
    const { width, depth } = roomSize(layout);
    const aspect = Math.max(
      0.15,
      canvas.clientWidth / Math.max(1, canvas.clientHeight),
    );
    const plan = buildTool === 'plan';
    buildCam.setTarget(
      new Vector3(0, 0, plan ? 0 : depth * 0.105),
      false,
      false,
      true,
    );
    buildCam.alpha = plan ? -Math.PI / 2 : -1.13;
    buildCam.beta = plan ? 0.001 : 1.07;
    buildCam.upperRadiusLimit = Math.max(width, depth, width / aspect) * 2.5;
    buildCam.radius = plan
      ? Math.max(depth, width / aspect) * 1.34
      : Math.max(width, depth) * (aspect < 1 ? 0.92 : 0.83);
    previousView = undefined;
  }
  // Use camera radius as the plan scale so pointer-centred zoom and panning
  // share the same world coordinates in both projections.
  function syncProjection() {
    if (buildTool !== 'plan') return;
    const h = buildCam.radius * 0.45,
      w = h * engine.getAspectRatio(buildCam);
    buildCam.orthoLeft = -w;
    buildCam.orthoRight = w;
    buildCam.orthoTop = h;
    buildCam.orthoBottom = -h;
  }
  buildCam.onViewMatrixChangedObservable.add(syncProjection);
  let spaceDown = false;
  const walkCam = new UniversalCamera(
    'walk camera',
    new Vector3(1.7, 1.72, -9),
    scene,
  );
  walkCam.minZ = 0.08;
  walkCam.fov = 1.05;
  walkCam.setTarget(new Vector3(1.7, 1.72, 5));
  walkCam.inputs.clear();
  scene.activeCamera = buildCam;

  const selectionMat = material('selection', '#b374fa', 0, '#6c3693');
  selectionMat.alpha = 0.25;
  const footprint = MeshBuilder.CreateGround(
    'selected footprint',
    { width: 1, height: 1 },
    scene,
  );
  footprint.material = selectionMat;
  footprint.position.y = 0.036;
  footprint.isPickable = false;
  footprint.setEnabled(false);
  const keys = new Set<string>();
  let joystick = { x: 0, y: 0 };
  let looking: {
    id: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: number;
  } | null = null;
  let dragging: {
    id: string;
    pointerId: number;
    x: number;
    z: number;
    lastX: number;
    lastZ: number;
    valid: boolean;
    inside: boolean;
    clientX: number;
    clientY: number;
  } | null = null;
  let preview: PlacementPreview | null = null;
  let previewNode: TransformNode | null = null;
  let previewPointer: {
    id: number;
    x: number;
    y: number;
    itemX: number;
    itemZ: number;
  } | null = null;
  let previewKey = '';
  const previewMat = material('placement guide', '#6de4b0', 0, '#246641');
  previewMat.alpha = 0.32;
  const previewFootprint = MeshBuilder.CreateGround(
    'placement footprint',
    { width: 1, height: 1 },
    scene,
  );
  previewFootprint.material = previewMat;
  previewFootprint.isPickable = false;
  previewFootprint.setEnabled(false);
  const insideCanvas = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  function previewChanged() {
    const value = JSON.stringify(preview);
    if (value !== previewKey) {
      previewKey = value;
      callbacks.onPlacementChange(
        preview ? { ...preview, item: { ...preview.item } } : null,
      );
    }
  }
  function refreshPreview() {
    if (!preview || !previewNode) return;
    preview.valid =
      preview.inside &&
      layout.items.length < MAX_ITEMS &&
      canPlace(preview.item, layout.items, roomSize(layout));
    previewNode.position.set(preview.item.x, 0, preview.item.z);
    previewNode.rotation.y = preview.item.rotation;
    const e = EQUIPMENT[preview.item.kind];
    previewFootprint.scaling.set(e.width + 0.3, 1, e.depth + 0.3);
    previewFootprint.position.set(preview.item.x, 0.03, preview.item.z);
    previewFootprint.rotation.y = preview.item.rotation;
    previewMat.diffuseColor = Color3.FromHexString(
      preview.valid ? '#6de4b0' : '#ed657e',
    );
    previewMat.emissiveColor = previewMat.diffuseColor.scale(0.25);
    previewFootprint.setEnabled(true);
    previewChanged();
  }
  function cancelPlacement() {
    previewPointer = null;
    if (previewNode) {
      for (const mesh of previewNode.getChildMeshes())
        shadows.removeShadowCaster(mesh);
      previewNode.dispose(false);
    }
    previewNode = null;
    preview = null;
    previewFootprint.setEnabled(false);
    previewChanged();
    callbacks.onTrashHover(false);
    room.refreshReflections([footprint, previewFootprint]);
  }
  function updatePlacement(clientX: number, clientY: number) {
    if (!preview) return;
    const overTrash = callbacks.isOverTrash(clientX, clientY);
    callbacks.onTrashHover(overTrash);
    preview.inside = insideCanvas(clientX, clientY) && !overTrash;
    if (preview.inside) {
      const point = navigation.ground(clientX, clientY);
      if (point) {
        preview.item.x = Math.round(point.x * 2) / 2;
        preview.item.z = Math.round(point.z * 2) / 2;
      } else preview.inside = false;
    }
    refreshPreview();
  }
  function confirmPlacement() {
    if (!preview?.valid) return false;
    const item = { ...preview.item };
    // Validate again against the latest saved layout before committing a single history entry.
    if (
      !canPlace(item, layout.items, roomSize(layout)) ||
      layout.items.length >= MAX_ITEMS
    )
      return false;
    if (!callbacks.onPlace(item)) return false;
    cancelPlacement();
    return true;
  }
  function cancelMove() {
    if (!dragging) return;
    const item = layout.items.find((i) => i.id === dragging!.id);
    const node = objects.get(dragging.id);
    if (node && item) {
      node.position.set(item.x, 0, item.z);
      for (const m of node.getChildMeshes()) m.visibility = 1;
    }
    dragging = null;
    callbacks.onDragChange(false);
    callbacks.onTrashHover(false);
    select(selected);
  }
  function select(id: string | null) {
    selected = id;
    selectionMat.diffuseColor = Color3.FromHexString('#b374fa');
    const item = layout?.items.find((i) => i.id === id);
    footprint.setEnabled(!!item && mode === 'build');
    if (item) {
      const e = equipmentSize(item);
      footprint.scaling.set(e.width + 0.35, 1, e.depth + 0.35);
      footprint.position.set(item.x, 0.036, item.z);
      footprint.rotation.y = item.rotation;
    }
  }
  const api = {
    setLayout(next: GymLayout) {
      cancelMove();
      const previousSize = layout ? roomSize(layout) : null;
      layout = next;
      const size = roomSize(next),
        design = designFor(next);
      floor.scaling.set(size.width, 1, size.depth);
      noise.uScale = size.width * 0.8;
      noise.vScale = size.depth * 0.8;
      floorMat.diffuseColor = Color3.FromHexString(design.floorColor);
      floorMat.specularColor =
        next.floor === 'concrete'
          ? new Color3(0.3, 0.3, 0.3)
          : new Color3(0.08, 0.08, 0.08);
      rim.diffuse = Color3.FromHexString(design.lightColor).toLinearSpace();
      rim.position.set(0, size.height * 0.65, size.depth * 0.38);
      cool.position.set(
        size.width * 0.35,
        size.height * 0.65,
        -size.depth * 0.2,
      );
      cool.diffuse =
        design.fixtures === 'panels'
          ? Color3.White()
          : new Color3(0.14, 0.48, 1);
      hemi.intensity = 0.55 * design.brightness;
      key.intensity = 1.08 * design.brightness;
      rim.intensity = 1.48 * design.brightness;
      cool.intensity = 0.66 * design.brightness;
      room.update(next);
      buildCam.upperRadiusLimit =
        Math.max(
          size.width,
          size.depth,
          size.width / engine.getAspectRatio(buildCam),
        ) * 2.5;
      buildCam.maxZ = Math.max(1000, buildCam.upperRadiusLimit * 3);
      walkCam.maxZ = Math.max(1000, Math.max(size.width, size.depth) * 3);
      if (
        !previousSize ||
        previousSize.width !== size.width ||
        previousSize.depth !== size.depth
      ) {
        frameRoom();
      }
      const ids = new Set(next.items.map((i) => i.id));
      for (const [id, node] of objects)
        if (!ids.has(id)) {
          for (const mesh of node.getChildMeshes())
            shadows.removeShadowCaster(mesh);
          node.dispose(false);
          objects.delete(id);
        }
      for (const item of next.items) {
        let node = objects.get(item.id);
        const frame = item.frameColor || design.frameColor,
          upholstery = item.upholsteryColor || design.upholsteryColor;
        if (
          node &&
          (node.metadata?.kind !== item.kind ||
            node.metadata?.legacyFit !== item.legacyFit)
        ) {
          for (const mesh of node.getChildMeshes())
            shadows.removeShadowCaster(mesh);
          node.dispose(false);
          objects.delete(item.id);
          node = undefined;
        }
        if (!node) {
          node = equipment(item.kind, item.id, frame, upholstery);
          const { width, depth } = equipmentSize(item);
          if (item.legacyFit) {
            node.scaling.scaleInPlace(width / EQUIPMENT[item.kind].width);
            node.metadata.legacyFit = true;
          }
          const shade = MeshBuilder.CreateGround(
            'ground contact',
            {
              width: (width * 1.6) / node.scaling.x,
              height: (depth * 1.6) / node.scaling.z,
            },
            scene,
          );
          shade.position.y = 0.026 / node.scaling.y;
          shade.material = shadowMaterial;
          shade.parent = node;
          shade.isPickable = false;
          objects.set(item.id, node);
        }
        if (
          node.metadata.frame !== frame ||
          node.metadata.upholstery !== upholstery
        ) {
          for (const mesh of node.getChildMeshes()) {
            if (mesh.metadata?.finish === 'frame')
              mesh.material = finish(steel, frame);
            if (mesh.metadata?.finish === 'upholstery')
              mesh.material = finish(rubber, upholstery);
          }
          node.metadata.frame = frame;
          node.metadata.upholstery = upholstery;
        }
        node.position.set(item.x, 0, item.z);
        node.rotation.y = item.rotation;
      }
      const usedMaterials = new Set(scene.meshes.map((m) => m.material));
      for (const [key, mat] of equipmentFinishes)
        if (!usedMaterials.has(mat)) {
          mat.dispose();
          equipmentFinishes.delete(key);
        }
      if (!walkable(walkCam.position.x, walkCam.position.z, next.items, size))
        positionWalker();
      select(selected);
      if (preview) refreshPreview();
      room.refreshReflections([
        footprint,
        previewFootprint,
        ...(previewNode?.getChildMeshes() || []),
      ]);
    },
    setMode(next: Mode) {
      cancelMove();
      cancelPlacement();
      navigation.clear();
      spaceDown = false;
      mode = next;
      keys.clear();
      joystick = { x: 0, y: 0 };
      looking = null;
      buildCam.detachControl();
      room.setMode(next);
      scene.activeCamera = next === 'build' ? buildCam : walkCam;
      if (
        next === 'explore' &&
        layout &&
        !walkable(
          walkCam.position.x,
          walkCam.position.z,
          layout.items,
          roomSize(layout),
        )
      )
        positionWalker();
      select(selected);
    },
    select,
    setCeilingVisible: (value: boolean) => room.setCeilingVisible(value),
    joystick(x: number, y: number) {
      joystick = { x, y };
    },
    resetView() {
      if (mode === 'build') {
        frameRoom();
      } else {
        positionWalker();
        walkCam.rotation.set(0, 0, 0);
      }
    },
    focusItem(id: string) {
      const item = layout.items.find((piece) => piece.id === id);
      if (!item) return;
      buildCam.setTarget(new Vector3(item.x, 0, item.z), false, false, true);
      buildCam.radius = Math.max(9, EQUIPMENT[item.kind].width * 2.3);
    },
    zoom(delta: number) {
      navigation.zoom(Math.exp(delta * 0.08));
    },
    setBuildTool(tool: BuildTool) {
      cancelMove();
      if (buildTool === tool) return;
      const wasPlan = buildTool === 'plan';
      buildTool = tool;
      if (tool === 'plan') {
        const view = {
          alpha: buildCam.alpha,
          beta: buildCam.beta,
          radius: buildCam.radius,
          target: buildCam.target.clone(),
        };
        buildCam.mode = Camera.ORTHOGRAPHIC_CAMERA;
        frameRoom();
        previousView = view;
      } else if (wasPlan) {
        buildCam.mode = Camera.PERSPECTIVE_CAMERA;
        if (previousView) {
          const { target, alpha, beta, radius } = previousView;
          buildCam.setTarget(target, false, false, true);
          Object.assign(buildCam, { alpha, beta, radius });
        } else frameRoom();
      }
      navigation.setTool(tool);
    },
    startPlacement(
      kind: EquipmentKind,
      options: Partial<
        Pick<PlacedItem, 'collectionId' | 'frameColor' | 'upholsteryColor'>
      > = {},
    ) {
      if (layout.items.length >= MAX_ITEMS) return false;
      cancelMove();
      cancelPlacement();
      navigation.clear();
      const d = designFor(layout),
        r = canvas.getBoundingClientRect();
      const at =
        navigation.ground(r.left + r.width / 2, r.top + r.height / 2) ||
        buildCam.target;
      const item: PlacedItem = {
        id: `item-${crypto.randomUUID()}`,
        kind,
        x: Math.round(at.x * 2) / 2,
        z: Math.round(at.z * 2) / 2,
        rotation: 0,
        ...options,
      };
      previewNode = equipment(
        kind,
        'placement-preview',
        options.frameColor || d.frameColor,
        options.upholsteryColor || d.upholsteryColor,
      );
      for (const mesh of previewNode.getChildMeshes()) {
        mesh.isPickable = false;
        mesh.visibility = 0.48;
        mesh.receiveShadows = false;
        shadows.removeShadowCaster(mesh);
      }
      preview = { item, inside: true, valid: false };
      refreshPreview();
      select(null);
      canvas.focus({ preventScroll: true });
      return true;
    },
    updatePlacement,
    confirmPlacement,
    cancelPlacement,
    rotatePlacement() {
      if (preview) {
        preview.item.rotation =
          (preview.item.rotation + Math.PI / 2) % (Math.PI * 2);
        refreshPreview();
      }
    },
    nudgePlacement(dx: number, dz: number) {
      if (preview) {
        preview.inside = true;
        preview.item.x += dx;
        preview.item.z += dz;
        refreshPreview();
      }
    },
    async capture() {
      const selectedGuide = footprint.isEnabled(),
        placingGuide = previewFootprint.isEnabled();
      footprint.setEnabled(false);
      previewFootprint.setEnabled(false);
      previewNode?.setEnabled(false);
      try {
        scene.render();
        return await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/png'),
        );
      } finally {
        footprint.setEnabled(selectedGuide);
        previewFootprint.setEnabled(placingGuide);
        previewNode?.setEnabled(true);
      }
    },
    dispose() {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', visibility);
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('contextmenu', contextMenu);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', pointerUp);
      canvas.removeEventListener('pointercancel', pointerCancel);
      observer.disconnect();
      engine.stopRenderLoop();
      scene.dispose();
      engine.dispose();
    },
  };
  function positionWalker() {
    if (!layout) return;
    const size = roomSize(layout);
    for (let z = -size.depth / 2 + 1; z < size.depth / 2 - 0.5; z += 0.5)
      for (let x = 0; x < size.width; x += 0.5) {
        const candidateX =
          x === 0 ? 0 : (Math.ceil(x) * (x % 1 === 0 ? 1 : -1)) / 2;
        if (walkable(candidateX, z, layout.items, size)) {
          walkCam.position.set(candidateX, 1.72, z);
          return;
        }
      }
  }
  function pointerDown(e: PointerEvent) {
    canvas.focus({ preventScroll: true });
    if (mode === 'explore') {
      if (!looking) {
        looking = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          startX: e.clientX,
          startY: e.clientY,
          moved: 0,
        };
        canvas.setPointerCapture(e.pointerId);
      }
      return;
    }
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (preview) {
      if (previewPointer && previewPointer.id !== e.pointerId) {
        preview.item.x = previewPointer.itemX;
        preview.item.z = previewPointer.itemZ;
        preview.inside = true;
        refreshPreview();
        navigation.down(
          new PointerEvent('pointerdown', {
            pointerId: previewPointer.id,
            clientX: previewPointer.x,
            clientY: previewPointer.y,
          }),
          true,
        );
        navigation.down(e, true);
        previewPointer = null;
      } else if (
        navigation.active ||
        buildTool === 'pan' ||
        spaceDown ||
        e.button === 1 ||
        e.button === 2 ||
        e.shiftKey
      ) {
        navigation.down(e, true);
      } else {
        if (e.pointerType === 'touch')
          previewPointer = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            itemX: preview.item.x,
            itemZ: preview.item.z,
          };
        else updatePlacement(e.clientX, e.clientY);
      }
      return;
    }
    if (dragging && dragging.pointerId !== e.pointerId) {
      const first = dragging;
      cancelMove();
      navigation.down(
        new PointerEvent('pointerdown', {
          pointerId: first.pointerId,
          clientX: first.clientX,
          clientY: first.clientY,
        }),
        true,
      );
      navigation.down(e, true);
      return;
    }
    if (navigation.active) {
      cancelMove();
      navigation.down(e, spaceDown);
      return;
    }
    const isPan =
      buildTool === 'pan' ||
      spaceDown ||
      e.button === 1 ||
      e.button === 2 ||
      e.shiftKey;
    if (!isPan && e.button === 0) {
      const r = canvas.getBoundingClientRect();
      const hit = scene.pick(
        e.clientX - r.left,
        e.clientY - r.top,
        (m) => !!m.metadata?.itemId && m.isPickable,
      );
      const id = hit?.pickedMesh?.metadata?.itemId as string | undefined;
      if (id) {
        callbacks.onSelect(id);
        select(id);
        const item = layout.items.find((i) => i.id === id),
          point = navigation.ground(e.clientX, e.clientY);
        if (item && point) {
          dragging = {
            id,
            pointerId: e.pointerId,
            x: point.x - item.x,
            z: point.z - item.z,
            lastX: item.x,
            lastZ: item.z,
            valid: true,
            inside: true,
            clientX: e.clientX,
            clientY: e.clientY,
          };
          callbacks.onDragChange(true);
        }
        return;
      }
    }
    if (!isPan && selected) {
      callbacks.onSelect(null);
      select(null);
    }
    navigation.down(e, isPan);
  }
  function pointerMove(e: PointerEvent) {
    if (mode === 'explore' && looking?.id === e.pointerId) {
      looking.moved += Math.hypot(e.clientX - looking.x, e.clientY - looking.y);
      walkCam.rotation.y += (e.clientX - looking.x) * 0.004;
      walkCam.rotation.x = Math.max(
        -1.1,
        Math.min(1.1, walkCam.rotation.x + (e.clientY - looking.y) * 0.003),
      );
      looking.x = e.clientX;
      looking.y = e.clientY;
    } else if (mode === 'build' && preview) {
      if (navigation.active) navigation.move(e);
      else {
        if (previewPointer?.id === e.pointerId) {
          previewPointer.x = e.clientX;
          previewPointer.y = e.clientY;
        }
        updatePlacement(e.clientX, e.clientY);
      }
    } else if (dragging?.pointerId === e.pointerId) {
      dragging.clientX = e.clientX;
      dragging.clientY = e.clientY;
      const overTrash = callbacks.isOverTrash(e.clientX, e.clientY);
      callbacks.onTrashHover(overTrash);
      dragging.inside = insideCanvas(e.clientX, e.clientY) && !overTrash;
      const point = navigation.ground(e.clientX, e.clientY),
        item = layout.items.find((i) => i.id === dragging!.id);
      if (!point || !item) return;
      const x = Math.round((point.x - dragging.x) * 2) / 2,
        z = Math.round((point.z - dragging.z) * 2) / 2;
      dragging.valid =
        dragging.inside &&
        canPlace({ ...item, x, z }, layout.items, roomSize(layout));
      if (dragging.inside) {
        objects.get(item.id)?.position.set(x, 0, z);
        dragging.lastX = x;
        dragging.lastZ = z;
        footprint.position.set(x, 0.036, z);
        selectionMat.diffuseColor = Color3.FromHexString(
          dragging.valid ? '#b374fa' : '#ed657e',
        );
      }
      for (const mesh of objects.get(item.id)?.getChildMeshes() || [])
        mesh.visibility = 0.6;
    } else if (mode === 'build') navigation.move(e);
  }
  function pointerUp(e: PointerEvent) {
    if (previewPointer?.id === e.pointerId) previewPointer = null;
    if (looking?.id === e.pointerId) {
      if (looking.moved < 8) {
        const r = canvas.getBoundingClientRect();
        const hit = scene.pick(
          e.clientX - r.left,
          e.clientY - r.top,
          (m) => !!m.metadata?.itemId,
        );
        if (hit?.pickedMesh && hit.distance < 5)
          callbacks.onInspect?.(hit.pickedMesh.metadata.itemId);
      }
      looking = null;
    }
    if (mode === 'build' && preview && !navigation.active) {
      updatePlacement(e.clientX, e.clientY);
      if (callbacks.isOverTrash(e.clientX, e.clientY)) cancelPlacement();
    }
    if (dragging?.pointerId === e.pointerId) {
      const finished = { ...dragging },
        remove = callbacks.isOverTrash(e.clientX, e.clientY);
      cancelMove();
      if (remove) callbacks.onDelete(finished.id);
      else if (finished.valid && finished.inside)
        callbacks.onMove(finished.id, finished.lastX, finished.lastZ);
    }
    navigation.up(e.pointerId);
    if (canvas.hasPointerCapture(e.pointerId))
      canvas.releasePointerCapture(e.pointerId);
  }
  function pointerCancel(e: PointerEvent) {
    looking = null;
    cancelMove();
    navigation.clear();
    if (preview) cancelPlacement();
    if (canvas.hasPointerCapture(e.pointerId))
      canvas.releasePointerCapture(e.pointerId);
  }
  function wheel(e: WheelEvent) {
    if (mode !== 'build') return;
    e.preventDefault();
    const factor = Math.exp(
      Math.max(-1, Math.min(1, e.deltaY * (e.deltaMode === 1 ? 0.03 : 0.0015))),
    );
    navigation.zoom(factor, e.clientX, e.clientY);
    if (preview) updatePlacement(e.clientX, e.clientY);
  }
  function contextMenu(e: Event) {
    e.preventDefault();
  }
  function keyDown(e: KeyboardEvent) {
    if (e.code === 'Escape') {
      cancelPlacement();
      cancelMove();
      navigation.clear();
      return;
    }
    if (
      !document.querySelector('[role="dialog"]') &&
      preview &&
      !(e.target as HTMLElement).closest('input,textarea,select')
    ) {
      if (e.code === 'Enter') {
        // Keep native activation on Place, Rotate and Cancel buttons.
        if ((e.target as HTMLElement).closest('button,a,[role="button"]'))
          return;
        e.preventDefault();
        confirmPlacement();
        return;
      }
      if (e.code === 'KeyR') {
        e.preventDefault();
        api.rotatePlacement();
        return;
      }
      const delta = {
        ArrowLeft: [-0.5, 0],
        ArrowRight: [0.5, 0],
        ArrowUp: [0, 0.5],
        ArrowDown: [0, -0.5],
      }[e.code];
      if (delta) {
        e.preventDefault();
        api.nudgePlacement(delta[0], delta[1]);
        return;
      }
    }
    if (
      document.querySelector('[role="dialog"]') ||
      (e.target as HTMLElement).closest('input,textarea,select,[role="menu"]')
    )
      return;
    if (
      mode === 'build' &&
      e.code === 'Space' &&
      !(e.target as HTMLElement).closest('button')
    ) {
      spaceDown = true;
      e.preventDefault();
      return;
    }
    if (
      mode === 'explore' &&
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ].includes(e.code)
    ) {
      e.preventDefault();
      keys.add(e.code);
    }
  }
  function keyUp(e: KeyboardEvent) {
    if (e.code === 'Space') spaceDown = false;
    keys.delete(e.code);
  }
  function clearInputs() {
    cancelMove();
    cancelPlacement();
    navigation.clear();
    spaceDown = false;
    keys.clear();
    joystick = { x: 0, y: 0 };
    looking = null;
  }
  function visibility() {
    clearInputs();
    if (document.hidden) engine.stopRenderLoop();
    else engine.runRenderLoop(render);
  }
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('contextmenu', contextMenu);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerCancel);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', visibility);
  function render() {
    const dialog = document.querySelector('[role="dialog"]');
    if (dialog) {
      keys.clear();
      joystick = { x: 0, y: 0 };
      // The opaque product stage has its own camera. Avoid drawing a second scene behind it.
      if (dialog.classList.contains('product-viewer')) return;
    }
    if (mode === 'explore' && layout) {
      const dt = Math.min(engine.getDeltaTime() / 1000, 0.045);
      const forward =
        (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
        (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
        joystick.y;
      const strafe =
        (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + joystick.x;
      const len = Math.max(1, Math.hypot(forward, strafe));
      const yaw = walkCam.rotation.y;
      const dx =
          ((Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * dt * 3) / len,
        dz =
          ((Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * dt * 3) / len;
      let { x, z } = walkCam.position;
      if (walkable(x + dx, z, layout.items, roomSize(layout))) x += dx;
      if (walkable(x, z + dz, layout.items, roomSize(layout))) z += dz;
      walkCam.position.x = x;
      walkCam.position.z = z;
      if (keys.has('ArrowLeft')) walkCam.rotation.y -= dt * 1.5;
      if (keys.has('ArrowRight')) walkCam.rotation.y += dt * 1.5;
    }
    if (mode === 'build')
      room.viewFrom(
        Math.cos(buildCam.alpha),
        Math.sin(buildCam.alpha),
        buildTool === 'plan',
      );
    scene.render();
  }
  const observer = new ResizeObserver(() => {
    updateResolution();
    engine.resize();
    if (layout && buildTool === 'plan') syncProjection();
  });
  observer.observe(canvas);
  engine.runRenderLoop(render);
  scene.executeWhenReady(callbacks.onReady);
  return api;
}
