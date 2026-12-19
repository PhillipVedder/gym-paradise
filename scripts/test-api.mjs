import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { Miniflare } from 'miniflare';
import { unstable_getMiniflareWorkerOptions } from 'wrangler';
import { config, migrate, run } from './local-worker.mjs';

// Use one immutable production bundle per test run. Wrangler's development
// proxy can restart during POST/PUT, which must never be silently retried.
const directory = await mkdtemp(join(tmpdir(), 'gym-paradise-test-'));
let worker;
try {
  await migrate(directory);
  const { workerOptions, main } = unstable_getMiniflareWorkerOptions(config);
  const root = dirname(main);
  // Vinext loads some chunks through dynamic imports. List every generated
  // JS module and keep the entry point first, as required by workerd.
  const files = await readdir(root, { recursive: true });
  const chunks = files
    .filter((file) => file.endsWith('.js'))
    .map((file) => join(root, file))
    .filter((path) => path !== main);
  worker = new Miniflare({
    ...workerOptions,
    host: '127.0.0.1',
    port: 0,
    modulesRoot: root,
    modules: [main, ...chunks].map((path) => ({ type: 'ESModule', path })),
    d1Persist: join(directory, 'v3', 'd1'),
    r2Persist: join(directory, 'v3', 'r2'),
  });
  const { origin } = await worker.ready;
  await run(
    process.execPath,
    ['--experimental-strip-types', 'tests/api-smoke.mjs'],
    {
      env: { ...process.env, GYM_TEST_ORIGIN: origin },
    },
  );
} finally {
  await worker?.dispose();
  await rm(directory, { recursive: true, force: true });
}
