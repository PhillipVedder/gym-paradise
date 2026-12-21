// Geometry/lifecycle tests use Babylon's NullEngine. No browser or GPU rendering.
import test from 'node:test';
import assert from 'node:assert/strict';
import { NullEngine, Scene, Vector3 } from '@babylonjs/core';
import { createGymRoom } from '../lib/gym-room.ts';
import { DEFAULT_LAYOUT, validateLayout } from '../lib/gym-data.ts';
import { DEFAULT_DESIGN, DESIGN_PRESETS } from '../lib/gym-design.ts';
function fixture() {
  const engine = new NullEngine();
  // Text drawing is irrelevant to mesh bounds; supply the minimal offscreen drawing surface.
  engine.createCanvas = (width, height) => ({
    width,
    height,
    getContext: () => ({
      fillRect() {},
      clearRect() {},
      fillText() {},
      measureText: (text) => ({ width: text.length * 70 }),
    }),
  });
  const scene = new Scene(engine);
  const room = createGymRoom(scene, true);
  return { engine, scene, room };
}
await test('room presets build finite geometry, with a bounded mesh count, at every supported size', () => {
  const { scene, room, engine } = fixture();
  try {
    for (const preset of DESIGN_PRESETS)
      for (const size of [
        { width: 6, depth: 6, height: 3.5 },
        { width: 500, depth: 500, height: 10 },
      ]) {
        const layout = validateLayout({
          ...DEFAULT_LAYOUT,
          items: [],
          room: size,
          design: structuredClone(preset.design),
        });
        room.update(layout);
        assert.ok(
          scene.meshes.length < 70,
          `Room has ${scene.meshes.length} meshes`,
        );
        for (const mesh of scene.meshes) {
          mesh.computeWorldMatrix(true);
          const bounds = mesh.getBoundingInfo().boundingBox;
          for (const n of [
            ...bounds.minimumWorld.asArray(),
            ...bounds.maximumWorld.asArray(),
          ])
            assert.ok(Number.isFinite(n));
          assert.ok(bounds.maximumWorld.x <= size.width / 2 + 0.3);
          assert.ok(bounds.minimumWorld.x >= -size.width / 2 - 0.3);
          assert.ok(bounds.maximumWorld.z <= size.depth / 2 + 0.3);
          assert.ok(bounds.minimumWorld.z >= -size.depth / 2 - 0.3);
        }
        assert.equal(
          scene.transformNodes.length,
          2,
          'Previous room nodes must be disposed',
        );
      }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
await test('recolouring retains geometry; architecture changes replace it without leaking resources', () => {
  const { scene, room, engine } = fixture();
  try {
    const layout = {
      ...DEFAULT_LAYOUT,
      design: structuredClone(DEFAULT_DESIGN),
    };
    room.update(layout);
    const meshes = [...scene.meshes],
      materials = scene.materials.length,
      textures = scene.textures.length;
    room.update({
      ...layout,
      design: {
        ...layout.design,
        lightColor: '#ff7700',
        wallColors: { ...layout.design.wallColors, left: '#456789' },
      },
    });
    assert.deepEqual(scene.meshes, meshes);
    for (let i = 0; i < 12; i++)
      room.update({
        ...layout,
        design: {
          ...layout.design,
          ceiling: i % 2 ? 'tiles' : 'industrial',
          mirrorWall: i % 2 ? 'right' : 'back',
        },
      });
    assert.equal(scene.materials.length, materials);
    assert.equal(scene.textures.length, textures);
    const mirror = scene.getMaterialByName('wall mirror').reflectionTexture;
    assert.ok(mirror.renderList.every((m) => !m.isDisposed()));
    room.setMode('build');
    assert.equal(
      scene.getTransformNodeByName('cutaway walls and ceiling').isEnabled(),
      false,
    );
    room.setMode('explore');
    assert.equal(
      scene.getTransformNodeByName('cutaway walls and ceiling').isEnabled(),
      true,
    );
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
await test('each selectable mirror clips against its own wall and excludes itself from reflections', () => {
  const { scene, room, engine } = fixture();
  try {
    for (const side of ['back', 'left', 'right', 'front', 'none']) {
      room.update({
        ...DEFAULT_LAYOUT,
        design: { ...structuredClone(DEFAULT_DESIGN), mirrorWall: side },
      });
      const mat = scene.getMaterialByName('wall mirror'),
        texture = mat.reflectionTexture;
      assert.ok(texture.renderList.every((m) => m.material !== mat));
      if (side === 'none') assert.equal(texture.renderList.length, 0);
      else
        assert.ok(
          texture.mirrorPlane.signedDistanceTo(new Vector3(0, 1.7, 0)) < 0,
          'Babylon discards positive clip distances. The room centre must survive the mirror pass.',
        );
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

await test('orbit cuts away the near walls, plan clears every wall and Explore restores them', () => {
  const { engine, scene, room } = fixture();
  try {
    room.update(DEFAULT_LAYOUT);
    const visible = (side) =>
      scene.meshes
        .find((mesh) => mesh.material?.name === side + ' wall finish')
        .isEnabled();
    room.viewFrom(1, -1, false);
    assert.ok(
      visible('back') &&
        !visible('front') &&
        !visible('right') &&
        visible('left'),
    );
    room.viewFrom(-1, 1, false);
    assert.ok(
      !visible('back') &&
        visible('front') &&
        visible('right') &&
        !visible('left'),
    );
    room.viewFrom(1, 1, true);
    assert.ok(['left', 'right', 'front', 'back'].every((s) => !visible(s)));
    room.setMode('explore');
    assert.ok(['left', 'right', 'front', 'back'].every(visible));
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

await test('low ceilings keep the high mural clear of the glass and Plan always hides the roof', () => {
  const { scene, engine, room } = fixture();
  try {
    const layout = {
      ...DEFAULT_LAYOUT,
      items: [],
      mural: true,
      room: { width: 14, depth: 10, height: 3.5 },
      design: structuredClone(DEFAULT_DESIGN),
    };
    room.update(layout);
    function box(name) {
      const m = scene.meshes.find((m) => m.material?.name === name);
      m.computeWorldMatrix(true);
      return m.getBoundingInfo().boundingBox;
    }
    const glass = box('wall mirror'),
      art = box('wall artwork');
    assert.ok(glass.maximumWorld.y > 1.8);
    assert.ok(art.minimumWorld.y > glass.maximumWorld.y);
    assert.ok(
      Math.abs(art.extendSizeWorld.x / art.extendSizeWorld.y - 3) < 0.001,
    );
    const reflection = scene
      .getMaterialByName('wall mirror')
      .reflectionTexture.getSize();
    assert.ok(
      Math.abs(
        reflection.width / reflection.height -
          engine.getRenderWidth() / engine.getRenderHeight(),
      ) < 0.01,
    );
    assert.ok(reflection.width * reflection.height <= 631000);
    const shell = scene.getTransformNodeByName('cutaway walls and ceiling');
    room.setCeilingVisible(true);
    assert.ok(shell.isEnabled());
    room.viewFrom(0, 1, true);
    assert.equal(shell.isEnabled(), false);
    room.setMode('explore');
    assert.ok(shell.isEnabled());
    room.update({
      ...layout,
      design: { ...layout.design, muralStyle: 'velocity' },
    });
    assert.equal(
      scene.getMaterialByName('wall artwork').diffuseTexture.url,
      '/art/velocity.webp',
    );
    room.update({ ...layout, muralId: 'private-image' });
    assert.equal(
      scene.getMaterialByName('wall artwork').diffuseTexture.url,
      '/api/media/private-image',
    );
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
await test('floor finish scales in metres and reuses maps after switching finishes', async () => {
  const { scene, engine } = fixture();
  try {
    const { createFloor } = await import('../lib/room-lighting.ts');
    const floor = createFloor(scene);
    const r = { width: 8, depth: 12, height: 4 };
    const concrete = floor(r, DEFAULT_DESIGN, 'concrete');
    assert.equal(concrete.albedoTexture.uScale, 2);
    assert.equal(concrete.bumpTexture.vScale, 3);
    const count = scene.textures.length;
    const rubber = floor(r, DEFAULT_DESIGN, 'rubber');
    const next = floor({ ...r, width: 16 }, DEFAULT_DESIGN, 'concrete');
    assert.equal(next, concrete);
    assert.equal(next.metallicTexture.uScale, 4);
    assert.equal(next.bumpTexture.uScale, 4);
    assert.notEqual(rubber, concrete);
    assert.equal(count, scene.textures.length);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
