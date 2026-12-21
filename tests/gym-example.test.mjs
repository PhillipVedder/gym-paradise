import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { traceShowcase } from '../scripts/showcase-paths.mjs';
import { illustrateShowcase } from '../scripts/illustrate-showcase.mjs';
import assert from 'node:assert/strict';
import { EXAMPLE_LAYOUT } from '../lib/gym-example.ts';
import {
  CATALOG,
  MAX_ITEMS,
  validateLayout,
  walkable,
} from '../lib/gym-data.ts';
import { portableLayout } from '../lib/gym-records.ts';

await test('showcase includes every equipment type, fits the room and round-trips as a portable layout', () => {
  const layout = validateLayout(structuredClone(EXAMPLE_LAYOUT));
  assert.deepEqual(
    new Set(layout.items.map((i) => i.kind)),
    new Set(CATALOG.map((e) => e.kind)),
  );
  assert.equal(layout.items.filter((i) => i.kind === 'bench').length, 3);
  assert.ok(
    layout.items.length < MAX_ITEMS,
    'Leave room to customise the example',
  );
  assert.deepEqual(
    validateLayout(JSON.parse(JSON.stringify(portableLayout(layout)))),
    layout,
  );
});

await test('showcase has a clear central walkway and every piece is reachable from the entrance', () => {
  const { items, room } = EXAMPLE_LAYOUT;
  for (let z = -17; z <= 17; z += 0.5)
    for (const x of [-1.5, 0, 1.5])
      assert.ok(
        walkable(x, z, items, room),
        `Central walkway blocked at ${x}, ${z}`,
      );
  const { routes } = traceShowcase(EXAMPLE_LAYOUT);
  for (const item of items) {
    const path = routes.get(item.id);
    assert.ok(path, `${item.kind} cannot be reached`);
    assert.deepEqual(path[0], [0, -17]);
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i],
        [px, pz] = path[i - 1];
      assert.equal(Math.abs(px - x) + Math.abs(pz - z), 0.5);
      assert.ok(walkable(x, z, items, room));
    }
  }
});
await test('the portfolio floor plan follows the tested showcase layout', async () => {
  const svg = await readFile(
    new URL('../docs/images/routes.svg', import.meta.url),
    'utf8',
  );
  assert.ok(
    svg === illustrateShowcase(),
    'Run npm run render:previews to update the floor plan',
  );
});
