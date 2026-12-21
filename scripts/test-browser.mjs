import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startWorker, freePort } from './local-worker.mjs';
import { createDemoProxy } from './demo-proxy.mjs';

// Exercise production bundles with the same loopback-only identity boundary
// as the demo, keeping the developer's own local gym untouched.
const directory = await mkdtemp(join(tmpdir(), 'gym-paradise-browser-'));
let worker, proxy, browser;
try {
  worker = await startWorker(directory, await freePort());
  proxy = createDemoProxy(worker.origin);
  proxy.listen(0, '127.0.0.1');
  await once(proxy, 'listening');
  const origin = `http://127.0.0.1:${proxy.address().port}`;
  browser = await chromium.launch({
    channel: process.env.GYM_BROWSER_CHANNEL,
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--enable-unsafe-swiftshader',
    ],
  });
  const errors = [];
  for (const width of [1280, 375]) {
    const phone = width === 375;
    const page = await browser.newPage({
      viewport: { width, height: 812 },
      hasTouch: phone,
      isMobile: phone,
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (
        m.type() === 'error' &&
        /unable to compile effect|shader error|error compiling|failed to compile/i.test(
          m.text(),
        )
      )
        errors.push(m.text().slice(0, 350));
    });
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(origin))
        errors.push(`${r.status()} ${r.url()}`);
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const press = (name) => (phone ? button(name).tap() : button(name).click());
    const ready = async () => {
      await page.locator('.equipment-card:enabled').first().waitFor();
      assert.equal(await page.locator('.equipment-card').count(), 42);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    };
    // Hold the first write long enough for a second edit to outlive its debounce.
    if (!phone) {
      let release;
      const gate = new Promise((resolve) => {
        release = resolve;
      });
      let delayed = false;
      await page.route('**/api/state', async (route) => {
        if (route.request().method() === 'PUT' && !delayed) {
          delayed = true;
          await gate;
        }
        await route.continue();
      });
      await page.goto(origin);
      await ready();
      await page.locator('.gym-name').click();
      await page.locator('#gym-name').fill('Slow network');
      await page.locator('#gym-name').press('Enter');
      await page.waitForTimeout(900);
      release();
      await page.locator('.save-state', { hasText: /^Saved$/ }).waitFor();
      await page.reload();
    } else await page.goto(origin);
    await ready();
    assert.equal(
      (await page.locator('.gym-name').innerText()).trim(),
      phone ? 'First design' : 'Slow network',
    );
    const filter = page.getByLabel('Filter equipment');
    assert.equal(await page.locator('.inspect-model').count(), 42);
    await filter.selectOption('Hammer Strength');
    assert.equal(await page.locator('.inspect-model').count(), 25);
    await page.getByLabel('Search equipment').fill('linear');
    assert.equal(await page.locator('.equipment-card').count(), 1);
    await press('Inspect Linear Leg Press in 3D');
    await page.locator('.product-stage[data-state=ready]').waitFor();
    assert.match(await page.locator('.product-size').innerText(), /241 cm/);
    await press('Rotate left');
    await press('Reset model view');
    await press('Preview on gym floor');
    await page
      .locator('.placement-toolbar', { hasText: 'Linear Leg Press' })
      .waitFor();
    await press('Cancel placement');
    await page.getByLabel('Search equipment').fill('');
    await filter.selectOption('Technogym');
    assert.equal(await page.locator('.inspect-model').count(), 14);
    await page.getByLabel('Search equipment').fill('MB43');
    assert.equal(await page.locator('.equipment-card').count(), 1);
    await press('Inspect Dual cable station in 3D');
    await page.locator('.product-stage[data-state=ready]').waitFor();
    assert.match(
      await page.locator('.product-viewer').innerText(),
      /Dual Adjustable Pulley Performance/i,
    );
    await page.keyboard.press('Escape');
    await page.getByLabel('Search equipment').fill('');
    await filter.selectOption('All equipment');
    await press('Favourite Power rack');
    await press('Favourites only');
    assert.equal(await page.locator('.equipment-card').count(), 1);
    await press('Favourites only');
    await press('Style');
    const section = (title) =>
      page.locator('.custom-section summary', { hasText: title });
    await section('Wall art & signage').click();
    await press('Velocity');
    await page
      .locator('.mural-library button[aria-pressed="true"]', {
        hasText: 'Velocity',
      })
      .waitFor();
    await press('Undo last change');
    await page
      .locator('.mural-library button[aria-pressed="true"]', {
        hasText: 'Full wall',
      })
      .waitFor({ state: 'attached' });
    await press('Equipment');
    await press('Layouts');
    if (!phone) {
      await page.getByLabel('Layout name').fill('First design');
      await press('Save copy');
      await button('Delete First design').waitFor();
      await page.keyboard.press('Escape');
      await page
        .locator('.save-state', { hasText: /^Saved$/ })
        .waitFor({ state: 'attached' });
      await page.reload();
      await ready();
      await press('Layouts');
    }
    await button('Delete First design').waitFor();
    await page.getByText('Empty room', { exact: true }).click();
    await press('Plan');
    if (!phone) {
      const box = await page.locator('canvas').first().boundingBox();
      const rack = await button('Preview Power rack').boundingBox();
      await page.mouse.move(rack.x + rack.width / 2, rack.y + rack.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
        steps: 10,
      });
      await page.locator('.placement-toolbar').waitFor();
      await page.mouse.up();
      await page.locator('.selection-card').waitFor();
      await press('Undo last change');
      await page.locator('.scene-heading', { hasText: '0 pieces' }).waitFor();
    }
    if (!phone) await page.waitForTimeout(550);
    await press('Inspect Iso-Lateral Incline Press in 3D');
    await page.locator('.product-stage[data-state=ready]').waitFor();
    await press('Preview on gym floor');
    await press('Place');
    await page
      .locator('.selection-card', { hasText: 'Iso-Lateral Incline Press' })
      .waitFor();
    await press('Undo last change');
    await page.locator('.scene-heading', { hasText: '0 pieces' }).waitFor();
    await press('Preview Power rack');
    await press('Rotate preview 90 degrees');
    await press('Place');
    await page.locator('.selection-card').waitFor();
    await press('Undo last change');
    await page.locator('.scene-heading', { hasText: '0 pieces' }).waitFor();
    await press('Redo last change');
    await page.locator('.scene-heading', { hasText: '1 pieces' }).waitFor();
    await press('Explore');
    await page.locator('.joystick').waitFor();
    await press('Build');
    await press('Layouts');
    await page.locator('.layout-row button').first().click();
    await page.locator('.scene-heading', { hasText: '33 pieces' }).waitFor();
    await page
      .locator('.save-state', { hasText: /^Saved$/ })
      .waitFor({ state: 'attached' });
    if (phone) {
      await press('Layouts');
      await page.getByText('Paradise showcase', { exact: true }).click();
      await press('Load example gym');
      await page.locator('.scene-heading', { hasText: '44 pieces' }).waitFor();
      await page
        .locator('.save-state', { hasText: /^Saved$/ })
        .waitFor({ state: 'attached' });
      await page.reload();
      await ready();
      await page.locator('.scene-heading', { hasText: '44 pieces' }).waitFor();
    }
    await page.close();
    console.log(`Passed ${width}px editor flow`);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  if (proxy?.listening) {
    proxy.closeAllConnections();
    await new Promise((resolve) => proxy.close(resolve));
  }
  await worker?.close();
  await rm(directory, { recursive: true, force: true });
}
