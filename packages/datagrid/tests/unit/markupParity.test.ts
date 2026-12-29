// @vitest-environment node
// Solid-only (DECISIONS S22): each source file uses the class tokens and `data-*` attributes of the React file it
// ports. React's are recorded in scripts/react-markup.json, which `pnpm check:drift` keeps true, so this needs no React
// checkout. A token moved between elements of one file isn't caught.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareMarkup, extractMarkup, stringLiterals, type Markup } from '../../../../scripts/markup-parity.mjs';

const repo = fileURLToPath(new URL('../../../../', import.meta.url));
const src = join(repo, 'packages/datagrid/src');
const read = (path: string) => JSON.parse(readFileSync(join(repo, path), 'utf8')) as unknown;
const recording = read('scripts/react-markup.json') as { react: string; files: Markup };
const drift = read('scripts/core-drift.json') as { react: string };
const { waiting, words, added } = read('scripts/markup-waiting.json') as {
  /** React files whose Solid file isn't finished yet, by phase. Empty before Phase 6 ends. */
  waiting: Record<string, string[]>;
  /** React files whose tokens aren't classes, with the reason. */
  words: Record<string, string>;
  /** Classes a Solid file has on purpose and React's doesn't. They are expected, so an entry can't outlive its class. */
  added: Record<string, { classes: string[]; why: string }>;
};

const paths = readdirSync(src, { recursive: true, encoding: 'utf8' }).map((p) => p.split('\\').join('/')).filter((p) => /\.tsx?$/.test(p));
const sources = () => paths.map((path) => ({ path, text: readFileSync(join(src, path), 'utf8') }));
const open = new Set(Object.values(waiting).flat());
const finished = (files: Markup) => Object.fromEntries(Object.entries(files).filter(([path]) => !open.has(path) && !(path in words)));
const expected = (files: Markup): Markup =>
  Object.fromEntries(Object.entries(files).map(([path, m]) => [path, { ...m, classes: [...m.classes, ...(added[path]?.classes ?? [])].sort() }]));

describe('markup parity with React', () => {
  it("the recording is React's at the pinned commit", () => {
    expect(recording.react).toBe(drift.react);
    expect(recording.files['components/Body/Cell.tsx']?.classes).toEqual(expect.arrayContaining(['dg-cell', 'border-dg-border']));
  });

  it("every finished file uses React's class tokens and data attributes", async () => {
    expect(compareMarkup(expected(finished(recording.files)), finished(await extractMarkup(sources())))).toEqual([]);
  });

  it('every waiting file is one React has markup in', () => {
    expect([...open, ...Object.keys(words), ...Object.keys(added)].filter((path) => !(path in recording.files))).toEqual([]);
  });

  it('notices a dropped class', async () => {
    const react = await extractMarkup([{ path: 'a.tsx', text: '<div className="flex border-dg-border" data-dg-x="" />' }]);
    const solid = await extractMarkup([{ path: 'a.tsx', text: '<div class="flex" data-dg-x="" />' }]);
    expect(compareMarkup(react, solid)).toEqual([{ file: 'a.tsx', kind: 'classes', reactOnly: ['border-dg-border'], solidOnly: [] }]);
  });

  it('reads quoted strings and template literals, and ignores comments and other words', async () => {
    expect(stringLiterals('const b = `p-1 ${on ? \'ring-1\' : ""} m-1`;')).toEqual(expect.arrayContaining(['ring-1']));
    expect(await extractMarkup([{ path: 'a.tsx', text: '/* "hidden" */ <i class="dg-y flex notaclass" /> // "block"' }])).toEqual({
      'a.tsx': { classes: ['dg-y', 'flex'], data: [] },
    });
  });
});
