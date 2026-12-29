#!/usr/bin/env node
/**
 * Checks that every React test has its Solid twin: the same file name, the same `describe` path and title.
 *
 *   node scripts/check-test-twins.mjs [--list]
 *
 * React is read at the pinned commit in scripts/test-twins.json with `git show` (REACT_DIR, default ../react-gridwise).
 * In that file:
 *   "substitutions" – renames applied to React's titles (`useDataGrid` → `createDataGrid`);
 *   "renamedFiles"  – React's file → ours, when the name had to change;
 *   "waiting"       – by phase: files not ported yet, or `file > title` for single tests. Empty before Phase 6 ends;
 *   "notPorted"     – `file > title` → the reason there is no twin.
 * A waiting or not-ported entry whose twin exists fails too, so the lists can't go stale. It can't judge assertions:
 * review does that. --list prints how many tests each phase still waits for.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript5';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const react = resolve(process.env.REACT_DIR ?? join(root, '..', 'react-gridwise'));
const list = JSON.parse(readFileSync(join(root, 'scripts/test-twins.json'), 'utf8'));
const lib = 'packages/datagrid/';

const git = (...args) => {
  const r = spawnSync('git', ['-C', react, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed in ${react}: ${r.stderr}`);
  return r.stdout;
};

/** Every test in a file as `describe > … > title`, with `${…}` kept as written. */
function titles(name, text) {
  const file = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found = [];
  const rootName = (node) => {
    while (ts.isPropertyAccessExpression(node) || ts.isCallExpression(node) || ts.isTaggedTemplateExpression(node)) {
      node = ts.isTaggedTemplateExpression(node) ? node.tag : node.expression;
    }
    return ts.isIdentifier(node) ? node.text : '';
  };
  const visit = (node, path) => {
    if (ts.isCallExpression(node) && node.arguments.length > 1) {
      const kind = rootName(node.expression);
      const first = node.arguments[0];
      const title = ts.isStringLiteralLike(first) ? first.text : ts.isTemplateExpression(first) ? first.getText().slice(1, -1) : null;
      // `test.each(rows)('title', …)`: the inner call has no title, the outer one does.
      if (title !== null && ['it', 'test', 'describe'].includes(kind)) {
        const isGroup = kind === 'describe' || /^test\.describe\b/.test(node.expression.getText());
        if (!isGroup) return void found.push([...path, title].join(' > '));
        path = [...path, title];
      }
    }
    ts.forEachChild(node, (child) => visit(child, path));
  };
  visit(file, []);
  return found;
}

const files = git('ls-tree', '-r', '--name-only', list.react, `${lib}tests`, 'e2e')
  .split('\n')
  .filter((f) => /\.(test|spec)\.tsx?$/.test(f));
const short = (file) => (file.startsWith(lib) ? file.slice(lib.length) : file);
const rename = (text) => list.substitutions.reduce((t, [from, to]) => t.replaceAll(from, to), text);

const waitingFor = new Map(Object.entries(list.waiting).flatMap(([phase, entries]) => entries.map((e) => [e, phase])));
const reasons = new Map(Object.entries(list.notPorted));
const used = new Set();
const problems = [];
const waitingCount = {};
let twins = 0;
let total = 0;

for (const file of files) {
  const name = short(file);
  const ours = list.renamedFiles[name] ?? name;
  const path = [ours, ours.replace(/\.tsx$/, '.ts'), ours.replace(/\.ts$/, '.tsx')].map((p) => join(root, file.startsWith(lib) ? lib : '', p)).find(existsSync);
  const left = path ? titles(path, readFileSync(path, 'utf8')) : [];
  for (const title of titles(file, git('show', `${list.react}:${file}`)).map(rename)) {
    total++;
    const id = `${name} > ${title}`;
    const at = left.indexOf(title);
    const entry = [id, name].find((key) => waitingFor.has(key));
    if (entry) used.add(entry);
    if (reasons.has(id)) used.add(id);
    if (at !== -1) {
      left.splice(at, 1);
      twins++;
      if (waitingFor.has(id) || reasons.has(id)) problems.push(`${id}\n    has a twin now: remove it from test-twins.json`);
      else if (entry) problems.push(`${name}\n    is being ported: list its open tests one by one in test-twins.json ("${title}" has a twin)`);
    } else if (entry) {
      waitingCount[waitingFor.get(entry)] = (waitingCount[waitingFor.get(entry)] ?? 0) + 1;
    } else if (!reasons.has(id)) {
      problems.push(`${id}\n    has no twin`);
    }
  }
}
for (const key of [...waitingFor.keys(), ...reasons.keys()]) if (!used.has(key)) problems.push(`${key}\n    is in test-twins.json but not in React`);

if (problems.length) {
  console.error(`Test twins: ${problems.length} problem(s) against React ${list.react}\n\n${[...new Set(problems)].join('\n')}`);
  process.exit(1);
}
const open = Object.values(waitingCount).reduce((a, b) => a + b, 0);
console.log(`Test twins: ${twins} of ${total} React tests have a twin, ${open} wait for their phase, ${reasons.size} have a written reason.`);
if (process.argv.includes('--list')) console.log(waitingCount);
