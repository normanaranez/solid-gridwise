import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import mdx from '@mdx-js/rollup';
import rehypeShiki from '@shikijs/rehype';
import tailwindcss from '@tailwindcss/vite';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';
import { libraryAlias } from './library-alias.ts';
import { seoPages } from './scripts/seo-pages.ts';

const libPackage: { version: string; homepage: string } = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../packages/datagrid/package.json', import.meta.url)), 'utf8'),
);
const siteUrl = libPackage.homepage.replace(/\/?$/, '/');

export default defineConfig({
  base: process.env.DOCS_BASE ?? '/',
  // Shown in the docs header; always matches the library's package.json.
  define: {
    __LIB_VERSION__: JSON.stringify(libPackage.version),
    __SITE_URL__: JSON.stringify(siteUrl),
  },
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        // MDX leaves its JSX for Solid's compiler, which the .mdx extension below sends it to.
        jsx: true,
        providerImportSource: fileURLToPath(new URL('./src/components/mdxComponents.tsx', import.meta.url)),
        // Solid sets attributes by their HTML names.
        elementAttributeNameCase: 'html',
        stylePropertyNameCase: 'css',
        remarkPlugins: [remarkGfm],
        rehypePlugins: [
          rehypeSlug,
          [rehypeShiki, { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: 'light' }],
        ],
      }),
    },
    solid({ extensions: ['.mdx'] }),
    tailwindcss(),
    // Per-route HTML, sitemap and 404 page for the deployed site (the package's homepage).
    seoPages(siteUrl),
  ],
  resolve: { alias: libraryAlias },
});
