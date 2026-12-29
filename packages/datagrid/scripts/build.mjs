// Builds the package three times from one source: JSX preserved (the `solid` condition: the app's own Solid compiler
// finishes it for the browser or the server), compiled for the browser, and compiled for the server. Then the types
// and the stylesheet.
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import solid from 'vite-plugin-solid';

const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const external = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)];
const run = (bin, ...args) => execFileSync('pnpm', ['exec', bin, ...args], { cwd: root, stdio: 'inherit' });

const entry = { index: 'src/index.ts', headless: 'src/headless.ts', solidQuery: 'src/solidQuery.ts' };

/** @param {string} dir @param {{ plugins?: import('vite').PluginOption[]; jsx?: 'preserve' }} options */
const bundle = (dir, { plugins = [], jsx }) =>
  build({
    root,
    configFile: false,
    logLevel: 'warn',
    plugins,
    ...(jsx ? { oxc: { jsx } } : {}),
    build: {
      outDir: `dist/${dir}`,
      emptyOutDir: true,
      sourcemap: true,
      minify: false,
      target: 'es2022',
      lib: { entry, formats: ['es'] },
      rolldownOptions: {
        external: (id) => external.some((dep) => id === dep || id.startsWith(`${dep}/`)),
        output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: `[name].${jsx ? 'jsx' : 'js'}` },
      },
    },
  });

rmSync(new URL('../dist', import.meta.url), { recursive: true, force: true });
await Promise.all([
  bundle('source', { jsx: 'preserve' }),
  // `hydratable` in both compiled builds: their markup has to match when a server-rendered page hydrates.
  bundle('browser', { plugins: [solid({ solid: { generate: 'dom', hydratable: true } })] }),
  bundle('server', { plugins: [solid({ solid: { generate: 'ssr', hydratable: true } })] }),
]);
run('tsc', '-p', 'tsconfig.build.json');
run('tailwindcss', '-i', 'src/styles.css', '-o', 'dist/styles.css', '--minify');
