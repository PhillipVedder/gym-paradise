import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { NullEngine, Scene } from '@babylonjs/core';
import { PRODUCTS } from '../lib/product-catalogue.ts';
import { createMachineFactory } from '../lib/gym-machines.ts';
import { matchLabel } from '../lib/machine-match.ts';

test('reference models retain real dimensions, pick targets and mobile geometry budgets', () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const { equipment } = createMachineFactory(scene);
    for (const { kind, width, depth, product } of PRODUCTS) {
      const root = equipment(kind, kind, '#464652', '#211b29');
      const { min, max } = root.getHierarchyBoundingVectors(true);
      const dims = max.subtract(min);
      const near = (a, b) =>
        assert.ok(
          Math.abs(a - b) < 0.001,
          `${kind}: expected ${a} to match ${b}`,
        );
      near(min.y, 0);
      near(min.x + max.x, 0);
      near(min.z + max.z, 0);
      near(dims.x, width);
      near(dims.z, depth);
      if (kind === 'tgpure') assert.ok(dims.y > 0.9 && dims.y < product.height);
      else near(dims.y, product.height);
      for (const scale of root.scaling.asArray())
        assert.ok(Math.abs(1 - scale) < 0.08, kind + ' distorted');
      const parts = root.getChildMeshes();
      assert.ok(parts.length <= 6);
      assert.ok(
        parts.reduce((total, p) => total + p.getTotalIndices() / 3, 0) < 32000,
      );
      for (const part of parts) {
        assert.equal(part.metadata.itemId, kind);
        assert.ok(part.getVerticesData('position').every(Number.isFinite));
      }
      root.dispose();
      assert.equal(scene.meshes.length, 0);
    }
  } finally {
    engine.dispose();
  }
});
test('product labels rank the named model before a generic fallback', () => {
  for (const { kind, product } of PRODUCTS)
    for (const label of product.labels)
      assert.equal(matchLabel(product.maker + ' ' + label).kinds[0], kind);
  assert.deepEqual(matchLabel('ACME Ride'), { brand: '', kinds: [] });
  assert.deepEqual(matchLabel('Technogym Linear Leg Press').kinds, [
    'legpress',
  ]);
});
test('standalone glTF files contain only the chosen machine with embedded resources', async () => {
  for (const { kind } of PRODUCTS) {
    const file = await readFile(
      new URL(`../public/models/${kind}.glb`, import.meta.url),
    );
    assert.equal(file.toString('ascii', 0, 4), 'glTF');
    assert.equal(file.readUInt32LE(4), 2);
    assert.equal(file.readUInt32LE(8), file.length);
    const json = JSON.parse(
      file.toString('utf8', 20, 20 + file.readUInt32LE(12)),
    );
    assert.ok(json.nodes.some((n) => n.name === kind));
    assert.ok(json.meshes.length >= 4 && json.meshes.length <= 6);
    assert.ok(!json.cameras?.length);
    for (const ref of [...json.buffers, ...(json.images || [])])
      assert.ok(!ref.uri);
  }
});
