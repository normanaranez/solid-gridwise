// Builds the Phase 1 spike pages into dist-spikes, apart from the public site. The hydration page gets its server HTML
// here. Built in development mode, because only Solid's development build reports hydration mismatches.
process.env.NODE_ENV = 'development';

const { readFileSync, writeFileSync } = await import('node:fs');
const { fileURLToPath, pathToFileURL } = await import('node:url');
const { default: tailwindcss } = await import('@tailwindcss/vite');
const { build } = await import('vite');
const { default: solid } = await import('vite-plugin-solid');
const { libraryAlias } = await import('../library-alias.ts');

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = fileURLToPath(new URL('../dist-spikes', import.meta.url));
const ssrDir = fileURLToPath(new URL('../node_modules/.tmp/spikes-server', import.meta.url));
const shared = {
  root,
  configFile: /** @type {const} */ (false),
  mode: 'development',
  logLevel: /** @type {const} */ ('warn'),
  resolve: { alias: libraryAlias },
  plugins: [solid({ ssr: true }), tailwindcss()],
};

await Promise.all([
  build({
    ...shared,
    build: { outDir, emptyOutDir: true, minify: false, rolldownOptions: { input: ['table', 'dnd', 'hydration'].map((n) => `${root}${n}.html`) } },
  }),
  build({ ...shared, build: { outDir: ssrDir, emptyOutDir: true, ssr: `${root}hydration.server.tsx` } }),
]);

const server = await import(pathToFileURL(`${ssrDir}/hydration.server.js`).href);
const page = `${outDir}/hydration.html`;
writeFileSync(page, readFileSync(page, 'utf8').replace('<!--head-->', server.head).replace('<!--app-->', () => server.app()));
