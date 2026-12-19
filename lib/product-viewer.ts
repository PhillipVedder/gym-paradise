import {
  ArcRotateCamera,
  Color3,
  Color4,
  CubeTexture,
  DirectionalLight,
  Engine,
  HemisphericLight,
  ImageProcessingConfiguration,
  Scene,
  Vector3,
} from '@babylonjs/core';
import { createMachineFactory } from './gym-machines.ts';
import { EQUIPMENT, type EquipmentKind } from './gym-data.ts';

export function openStudio(
  canvas: HTMLCanvasElement,
  kind: EquipmentKind,
  onReady: () => void,
) {
  const engine = new Engine(canvas, true, {
    alpha: true,
    preserveDrawingBuffer: true,
  });
  try {
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0, 0, 0, 0);
    scene.environmentTexture = CubeTexture.CreateFromPrefilteredData(
      '/environments/studio.env',
      scene,
    );
    scene.environmentIntensity = 1.2;
    scene.imageProcessingConfiguration.toneMappingEnabled = true;
    scene.imageProcessingConfiguration.toneMappingType =
      ImageProcessingConfiguration.TONEMAPPING_ACES;
    scene.imageProcessingConfiguration.contrast = 1.17;
    const fill = new HemisphericLight(
      'softbox',
      new Vector3(0.3, 1, 0.1),
      scene,
    );
    fill.intensity = 1.05;
    fill.groundColor = new Color3(0.27, 0.25, 0.38);
    const key = new DirectionalLight(
      'key',
      new Vector3(0.45, -0.84, 0.63),
      scene,
    );
    key.intensity = 3.95;
    const rim = new DirectionalLight(
      'edge',
      new Vector3(-0.34, -0.15, -0.75),
      scene,
    );
    rim.intensity = 6.15;
    rim.diffuse = new Color3(0.72, 0.69, 1);
    const front = new DirectionalLight(
      'bounce',
      new Vector3(-0.6, -0.15, 0.62),
      scene,
    );
    front.intensity = 1.75;
    const model = createMachineFactory(scene).equipment(
      kind,
      kind,
      '#4c515b',
      '#24212c',
    );
    const { min, max } = model.getHierarchyBoundingVectors(true);
    const centre = min.add(max).scale(0.5);
    const size = max.subtract(min);
    const alpha = EQUIPMENT[kind].product.angle ?? -0.94;
    const beta =
      kind === 'boxingring' || kind === 'bench' || kind === 'sled'
        ? 1.02
        : 1.26;
    const camera = new ArcRotateCamera(
      'product',
      alpha,
      beta,
      4,
      centre,
      scene,
    );
    camera.minZ = 0.02;
    camera.fov = 0.49;
    camera.lowerBetaLimit = 0.12;
    camera.upperBetaLimit = Math.PI - 0.12;
    camera.panningSensibility = 0;
    camera.wheelDeltaPercentage = 0.06;
    camera.pinchDeltaPercentage = 0.005;
    camera.inertia = 0.68;
    camera.attachControl(canvas, false);
    // Let the host editor own keyboard shortcuts. The viewer has labelled controls.
    camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
    let initial = 4;
    function reset() {
      camera.alpha = alpha;
      camera.beta = beta;
      camera.radius = initial;
      camera.inertialAlphaOffset = 0;
      camera.inertialBetaOffset = 0;
      camera.inertialRadiusOffset = 0;
    }
    function fit() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(
        2,
        Math.max(window.devicePixelRatio, 1.65),
        Math.sqrt(1152000 / (w * h)),
      );
      engine.setSize(Math.round(w * ratio), Math.round(h * ratio));
      initial =
        Math.max(
          size.y + 0.24 * Math.hypot(size.x, size.z),
          (Math.hypot(size.x, size.z) * h) / w,
        ) * 2.36;
      camera.lowerRadiusLimit = initial * 0.31;
      camera.upperRadiusLimit = initial * 1.6;
      reset();
    }
    fit();

    let ready = false;
    // A still view needs no extra render loop once controls settle.
    let frames = 3;
    const wake = () => {
      frames = 36;
    };
    const observer = new ResizeObserver(() => {
      fit();
      wake();
    });
    observer.observe(canvas);
    const inputs = [
      'pointermove',
      'pointerdown',
      'pointerup',
      'wheel',
      'keydown',
    ];
    for (const type of inputs) canvas.addEventListener(type, wake);
    scene.executeWhenReady(() => {
      if (scene.isDisposed) return;
      ready = true;
      wake();
      scene.render();
      onReady();
    });
    engine.runRenderLoop(() => {
      if (ready && frames > 0) {
        scene.render();
        frames--;
      }
    });
    function control(action: 'left' | 'right' | 'in' | 'out' | 'reset') {
      if (action === 'reset') reset();
      else if (action === 'left' || action === 'right')
        camera.alpha += action === 'left' ? -0.35 : 0.35;
      else camera.radius *= action === 'in' ? 0.84 : 1 / 0.84;
      wake();
    }
    return {
      control,
      dispose() {
        for (const type of inputs) canvas.removeEventListener(type, wake);
        observer.disconnect();
        scene.dispose();
        engine.dispose();
      },
    };
  } catch (err) {
    engine.dispose();
    throw err;
  }
}
