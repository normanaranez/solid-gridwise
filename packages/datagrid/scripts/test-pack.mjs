// The packed package works in brand-new apps. Packs the built library, installs the tarball into a fresh Vite app and a
// fresh SolidStart app, type-checks them with skipLibCheck: false (so the shipped .d.ts files are checked too), builds
// them and runs what they built. Covers every export condition. Run after `pnpm build`: `pnpm test:pack [--keep]`.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { JSDOM } from 'jsdom';

const pkgDir = fileURLToPath(new URL('..', import.meta.url));
const fixtures = join(pkgDir, 'tests/pack');
const root = mkdtempSync(join(tmpdir(), 'gridwise-pack-'));
const exec = promisify(execFile);
/** @param {string} cwd @param {string[]} args */
const pnpm = async (cwd, ...args) => {
  try {
    return (await exec('pnpm', args, { cwd, maxBuffer: 1 << 26 })).stdout;
  } catch (error) {
    throw new Error(`pnpm ${args.join(' ')} failed in ${cwd}\n${error.stdout}\n${error.stderr}`);
  }
};
const versions = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).devDependencies;

/** @param {string} app @param {string} tarball */
async function install(app, tarball) {
  const dir = join(root, app);
  cpSync(join(fixtures, app), dir, { recursive: true });
  cpSync(join(fixtures, 'people.tsx'), join(dir, 'src/people.tsx'));
  cpSync(join(fixtures, 'tsconfig.shared.json'), join(dir, app === 'start-app' ? 'tsconfig.shared.json' : 'tsconfig.json'));
  const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  manifest.dependencies['@gridwise/solid'] = `file:${tarball}`;
  for (const deps of [manifest.dependencies, manifest.devDependencies]) {
    for (const name of Object.keys(deps)) if (deps[name] === 'workspace') deps[name] = versions[name];
  }
  writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest, null, 2));
  // A standalone install, outside this workspace.
  writeFileSync(join(dir, 'pnpm-workspace.yaml'), 'packages: []\nallowBuilds:\n  esbuild: true\n');
  await pnpm(dir, 'install', '--ignore-workspace');
  return dir;
}

/** Runs an app bundle in a DOM, and fails on any error it throws. */
function open(/** @type {string} */ out) {
  const files = readdirSync(join(out, 'assets')).filter((f) => f.endsWith('.js'));
  // Only the Excel writer and its zip library load later; everything else is in one chunk, with one copy of Solid.
  const [entry, ...others] = files.filter((f) => !/^(export-excel|browser)-/.test(f));
  assert.deepEqual(others, [], `one chunk besides Excel's in ${out}`);
  assert.equal(files.length, 3, `Excel's two chunks are apart in ${out}`);
  const code = readFileSync(join(out, 'assets', entry), 'utf8');
  assert.doesNotMatch(code, /[;}\n]import(\{| ?["'`])/, 'nothing else loads at the start');
  const { window } = new JSDOM('<!doctype html><div id="app"></div>', { runScripts: 'outside-only', pretendToBeVisual: true });
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  // jsdom has no layout; without a size the virtualizer shows no rows.
  for (const side of ['offsetHeight', 'offsetWidth', 'clientHeight', 'clientWidth']) Object.defineProperty(window.HTMLElement.prototype, side, { get: () => 600 });
  // `eval` runs a script, not a module: without the exports for the Excel chunk, and the `import.meta` that loads it.
  window.eval(code.replaceAll('import.meta', '({})').replace(/export\{[^}]*\};?\s*(\/\/# sourceMappingURL.*)?\s*$/, ''));
  return window.document;
}

async function viteApp(/** @type {string} */ tarball) {
  const dir = await install('vite-app', tarball);
  await Promise.all([pnpm(dir, 'exec', 'tsc'), pnpm(dir, 'exec', 'vite', 'build'), pnpm(dir, 'exec', 'vite', 'build', '-c', 'vite.plain.config.ts')]);
  assert.ok(readdirSync(join(dir, 'dist/assets')).some((f) => f.endsWith('.css')), 'styles.css bundled');

  const page = open(join(dir, 'dist'));
  const cells = () => [...page.querySelectorAll('[role=gridcell]')].map((el) => el.textContent);
  assert.deepEqual(cells(), ['Ada Lovelace', 'born 1815', 'Grace Hopper', 'born 1906']);
  page.querySelector('button').click();
  assert.deepEqual(cells().slice(4), ['Alan Turing', 'born 1912'], 'the app and the grid share one Solid');

  const plain = open(join(dir, 'dist-plain'));
  assert.equal(plain.querySelector('[role=gridcell]')?.textContent, 'Ada Lovelace', 'compiled browser build');

  // Plain Node resolves the compiled server build. Solid Query is an optional peer: this app has it, the SolidStart app
  // doesn't.
  writeFileSync(
    join(dir, 'server.mjs'),
    `import { createComponent, renderToString } from 'solid-js/web';
import { DataGrid } from '@gridwise/solid';
import { createDataGrid } from '@gridwise/solid/headless';
import { createGridInfiniteQuery } from '@gridwise/solid/solid-query';
if (typeof createDataGrid !== 'function' || typeof createGridInfiniteQuery !== 'function') throw new Error('an entry is empty');
console.log(renderToString(() => createComponent(DataGrid, { data: [{ id: '1', name: 'Ada Lovelace' }], getRowId: (p) => p.id, columns: [{ accessorKey: 'name' }] })));`,
  );
  assert.match((await exec('node', ['server.mjs'], { cwd: dir })).stdout, /role="gridcell"[\s\S]*Ada Lovelace/, 'compiled server build');
  console.log('vite app: ok');
}

async function startApp(/** @type {string} */ tarball) {
  const dir = await install('start-app', tarball);
  await Promise.all([pnpm(dir, 'exec', 'tsc'), pnpm(dir, 'exec', 'vite', 'build')]);
  const entry = join(dir, 'dist/server/entry-server.js');
  const { default: server } = await import(pathToFileURL(entry).href);
  const response = await server.fetch(new Request('http://localhost/'));
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /role="grid"/);
  assert.match(html, /Grace Hopper[\s\S]*born 1906/);
  console.log('SolidStart app: ok');
}

try {
  await pnpm(pkgDir, 'pack', '--pack-destination', root);
  const tarball = join(root, readdirSync(root).find((f) => f.endsWith('.tgz')));
  const files = (await exec('tar', ['-tzf', tarball])).stdout.trim().split('\n').map((f) => f.replace(/^package\//, ''));
  for (const file of ['LICENSE', 'README.md', 'package.json', 'dist/styles.css']) assert.ok(files.includes(file), `${file} is packed`);
  assert.deepEqual(files.filter((f) => /^(src|tests|scripts)\//.test(f)), [], 'only the build is packed');
  // Settled, not all: the cleanup below must not pull the folder from under the other app.
  const results = await Promise.allSettled([viteApp(tarball), startApp(tarball)]);
  const failed = results.filter((r) => r.status === 'rejected').map((r) => r.reason);
  if (failed.length) throw failed.length === 1 ? failed[0] : new AggregateError(failed, failed.map((e) => e.message).join('\n\n'));
  console.log('packed package: ok');
} finally {
  if (process.argv.includes('--keep')) console.log(`kept ${root}`);
  else rmSync(root, { recursive: true, force: true });
}
