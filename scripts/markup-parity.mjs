/**
 * The grid's markup vocabulary, file by file: every class token (Tailwind utilities and the `dg-*` component
 * classes) and every `data-*` attribute name the library's source uses. React's, extracted from its source at the
 * pinned commit, is recorded in scripts/react-markup.json (CI has no React checkout); `tests/unit/markupParity.test.ts`
 * extracts the Solid source's the same way and compares, and `pnpm check:drift` re-extracts React's to keep the
 * recording true (`--write` rewrites it).
 *
 * Extraction, the same for both sides:
 * - comments are dropped (prose would pass for classes: "hidden");
 * - class candidates are the whitespace-separated words of every string literal: quoted strings and the static parts
 *   of template literals (their `${…}` parts are lexed as code);
 * - a word is a class when Tailwind compiles it against the library's stylesheet, or when it looks like a `dg-*`
 *   component class;
 * - `data-*` names are matched anywhere in the code (markup, selectors, `closest(...)`).
 * Files are paths under `src/`; files ending in `.css` are left out (the stylesheet itself is a copied file under the
 * drift check), and so are files with no tokens.
 *
 * Comparing: file by file, because a Solid file has the path and name of the React file it ports (S25).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = join(repo, 'packages', 'datagrid');

let designSystem;
/** Tailwind's design system for the library's stylesheet (its `@theme` makes `bg-dg-header` a class). */
async function loadDesignSystem() {
  if (designSystem) return designSystem;
  const require = createRequire(join(pkg, 'package.json'));
  const tailwind = await import(require.resolve('tailwindcss'));
  const { __unstable__loadDesignSystem } = tailwind.default ?? tailwind;
  const stylesheet = join(pkg, 'src', 'styles.css');
  designSystem = await __unstable__loadDesignSystem(readFileSync(stylesheet, 'utf8'), {
    base: dirname(stylesheet),
    loadStylesheet: async (id) => {
      const path = require.resolve(id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  return designSystem;
}

function stripComments(text) {
  // `//` after a colon or backslash is a URL or an escape, not a comment.
  return text
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1');
}

/** The text of every string literal in `text`. Single quotes end at the line's end, so an apostrophe spoils one line. */
export function stringLiterals(text) {
  const out = [];
  let i = 0;
  const literal = (value) => {
    out.push(value);
  };
  const template = () => {
    let part = '';
    while (i < text.length) {
      const c = text[i];
      if (c === '\\') {
        part += text.slice(i, i + 2);
        i += 2;
      } else if (c === '`') {
        i++;
        break;
      } else if (c === '$' && text[i + 1] === '{') {
        out.push(part);
        part = ' ';
        i += 2;
        code(true);
      } else {
        part += c;
        i++;
      }
    }
    out.push(part);
  };
  const code = (inBraces) => {
    let depth = 0;
    while (i < text.length) {
      const c = text[i];
      if (inBraces && c === '{') depth++;
      if (inBraces && c === '}') {
        if (depth === 0) {
          i++;
          return;
        }
        depth--;
      }
      if (c === '`') {
        i++;
        template();
        continue;
      }
      if (c === '"' || c === "'") {
        const rest = text.slice(i + 1);
        const end = rest.search(c === '"' ? /(?<!\\)"/ : /(?<!\\)'|\n/);
        if (end !== -1 && rest[end] === c) {
          literal(rest.slice(0, end));
          i += end + 2;
          continue;
        }
      }
      i++;
    }
  };
  code(false);
  return out;
}

/**
 * `files`: `{ path, text }` with paths relative to `src/`. Returns `{ [path]: { classes, data } }`, both sorted, for
 * every file that has a token.
 */
export async function extractMarkup(files) {
  const ds = await loadDesignSystem();
  const byFile = new Map();
  for (const { path, text } of files) {
    if (path.endsWith('.css')) continue;
    const words = new Set();
    const data = new Set();
    const code = stripComments(text);
    for (const s of stringLiterals(code)) for (const w of s.split(/\s+/)) if (w) words.add(w);
    for (const m of code.matchAll(/\bdata-[a-z][a-z0-9-]*/g)) data.add(m[0]);
    byFile.set(path, { words, data });
  }
  const result = {};
  for (const path of [...byFile.keys()].sort()) {
    const { words, data } = byFile.get(path);
    const list = [...words];
    const css = list.length ? ds.candidatesToCss(list) : [];
    const classes = list.filter((w, i) => css[i] || /^dg-[a-z][a-z-]*$/.test(w));
    if (classes.length || data.size) result[path] = { classes: classes.sort(), data: [...data].sort() };
  }
  return result;
}

/** File-by-file differences: `[{ file, kind, reactOnly, solidOnly }]`, empty when the two match. */
export function compareMarkup(react, solid) {
  const out = [];
  for (const file of [...new Set([...Object.keys(react), ...Object.keys(solid)])].sort()) {
    for (const kind of ['classes', 'data']) {
      const r = new Set(react[file]?.[kind] ?? []);
      const s = new Set(solid[file]?.[kind] ?? []);
      const reactOnly = [...r].filter((x) => !s.has(x));
      const solidOnly = [...s].filter((x) => !r.has(x));
      if (reactOnly.length || solidOnly.length) out.push({ file, kind, reactOnly, solidOnly });
    }
  }
  return out;
}
