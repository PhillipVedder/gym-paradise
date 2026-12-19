import { GLTF2Export } from '@babylonjs/serializers/glTF/2.0/glTFSerializer.js';
import {
  Engine,
  Scene,
  Color4,
  Vector3,
  Color3,
  HemisphericLight,
  DirectionalLight,
  ArcRotateCamera,
  CubeTexture,
} from '@babylonjs/core';
import { createMachineFactory } from '../lib/gym-machines.ts';
import { CATALOG } from '../lib/gym-data.ts';
async function generate() {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 320;
  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: true,
    alpha: true,
  });
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 0);
  scene.environmentTexture = CubeTexture.CreateFromPrefilteredData(
    '/environments/studio.env',
    scene,
  );
  scene.environmentIntensity = 1.24;
  const sky = new HemisphericLight('sky', new Vector3(0.6, 1, -0.3), scene);
  sky.intensity = 1.9;
  const key = new DirectionalLight('key', new Vector3(0.6, -0.7, 0.6), scene);
  key.intensity = 3.8;
  const edge = new DirectionalLight(
    'edge',
    new Vector3(-0.6, -0.1, -0.6),
    scene,
  );
  edge.intensity = 6;
  edge.diffuse = new Color3(0.78, 0.71, 1);
  const cam = new ArcRotateCamera(
    'catalogue',
    -1,
    1.18,
    8,
    Vector3.Zero(),
    scene,
  );
  cam.fov = 0.47;
  cam.minZ = 0.02;
  const { equipment } = createMachineFactory(scene);
  for (const entry of CATALOG) {
    if (window.only?.length && !window.only.includes(entry.kind)) continue;
    cam.alpha = entry.product.angle ?? -0.94;
    cam.beta =
      entry.kind === 'boxingring' ||
      entry.kind === 'bench' ||
      entry.kind === 'sled'
        ? 1.015
        : 1.18;
    const root = equipment(entry.kind, entry.kind, '#636975', '#231d2c');
    const ext = root.getHierarchyBoundingVectors(true);
    const dims = ext.max.subtract(ext.min);
    cam.setTarget(ext.min.add(ext.max).scale(0.5), false, false, true);
    cam.radius =
      Math.max(
        (dims.x * Math.abs(Math.sin(cam.alpha)) +
          dims.z * Math.abs(Math.cos(cam.alpha))) /
          1.5,
        dims.y * Math.sin(cam.beta) +
          (dims.z * Math.abs(Math.sin(cam.alpha)) +
            dims.x * Math.abs(Math.cos(cam.alpha))) *
            Math.cos(cam.beta),
      ) * 2.45;
    await scene.whenReadyAsync();
    scene.render();
    scene.render();
    await window.saveModel(entry.kind, canvas.toDataURL('image/webp', 0.94));
    const output = await GLTF2Export.GLBAsync(scene, entry.kind, {
      shouldExportNode: (node) => node === root || node.isDescendantOf(root),
    });
    const blob = output.files[entry.kind + '.glb'];
    const reader = new FileReader();
    const data = new Promise((resolve, reject) => {
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
    });
    reader.readAsDataURL(blob);
    await window.saveGeometry(entry.kind, await data);
    root.dispose();
  }
  engine.dispose();
}
window.generate = generate;
