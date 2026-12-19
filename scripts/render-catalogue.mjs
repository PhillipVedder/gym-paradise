import { build } from 'esbuild';
import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';

const bundle = await build({
  entryPoints: ['scripts/catalogue-scene.js'],
  bundle: true,
  write: false,
  format: 'iife',
});
const browser = await chromium.launch({
  channel: process.env.GYM_BROWSER_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  await mkdir('public/equipment', { recursive: true });
  const page = await browser.newPage();
  const origin = 'http://catalogue.local';
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url === origin + '/environments/studio.env')
      return route.fulfill({ path: 'public/environments/studio.env' });
    if (url === origin + '/')
      return route.fulfill({ contentType: 'text/html', body: '<body></body>' });
    return route.abort();
  });
  await page.goto(origin);
  await page.exposeFunction('saveModel', (kind, url) => {
    if (!/^[a-z]+$/.test(kind) || !url.startsWith('data:image/webp;base64,'))
      throw new Error('Invalid equipment render');
    return writeFile(
      `public/equipment/${kind}.webp`,
      Buffer.from(url.split(',')[1], 'base64'),
    );
  });
  await mkdir('public/models', { recursive: true });
  await page.exposeFunction('saveGeometry', (kind, url) => {
    if (!/^[a-z]+$/.test(kind)) throw new Error('Invalid product id');
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    if (bytes.toString('ascii', 0, 4) !== 'glTF')
      throw new Error('Invalid model');
    return writeFile(`public/models/${kind}.glb`, bytes);
  });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate(
    (only) => {
      window.only = only;
      return window.generate();
    },
    process.argv.slice(2).filter((v) => !v.startsWith('--')),
  );
} finally {
  await browser.close();
}
