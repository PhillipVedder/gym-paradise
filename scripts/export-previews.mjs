import { mkdir, writeFile } from 'node:fs/promises';
import { NullEngine, Scene } from '@babylonjs/core';
import { STLExport } from '@babylonjs/serializers/stl/stlSerializer.js';
import { createMachineFactory } from '../lib/gym-machines.ts';

// The repository viewer reads STL. The app and full catalogue keep materials
// and selection metadata separately from these four geometry-only previews.
const directory = new URL('../docs/models/', import.meta.url);
await mkdir(directory, { recursive: true });
const engine = new NullEngine();
try {
  const scene = new Scene(engine);
  const { equipment } = createMachineFactory(scene);
  for (const kind of ['smith', 'cable', 'hslinear', 'rower']) {
    const model = equipment(kind, kind, '#636975', '#231d2c');
    // Bake the root's scale and all child offsets into the exported coordinates.
    model.computeWorldMatrix(true);
    const meshes = model.getChildMeshes();
    for (const mesh of meshes) mesh.computeWorldMatrix(true);
    const data = STLExport.CreateSTL(meshes, false, kind, true);
    await writeFile(
      new URL(kind + '.stl', directory),
      new Uint8Array(data.buffer),
    );
    model.dispose();
  }
} finally {
  engine.dispose();
}
