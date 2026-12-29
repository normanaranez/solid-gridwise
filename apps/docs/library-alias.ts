import { fileURLToPath } from 'node:url';

const lib = (path: string) => fileURLToPath(new URL(`../../packages/datagrid/src/${path}`, import.meta.url));

/** The docs and the spike pages consume the library's source directly, so edits hot-reload. */
export const libraryAlias = [
  { find: /^@gridwise\/solid\/headless$/, replacement: lib('headless.ts') },
  { find: /^@gridwise\/solid\/solid-query$/, replacement: lib('solidQuery.ts') },
  { find: /^@gridwise\/solid\/styles\.css$/, replacement: lib('styles.css') },
  { find: /^@gridwise\/solid$/, replacement: lib('index.ts') },
];
