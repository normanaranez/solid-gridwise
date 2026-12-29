# GridWise for SolidJS (`@gridwise/solid`): design

**Status:** waiting for the owner's approval.

## 1. What this is

`@gridwise/react` 4.15.0 is a data grid built on TanStack Table, TanStack Virtual, dnd-kit and Tailwind. Vue, Angular and Svelte ports exist. This project adds SolidJS: the same grid, the same features, the same docs, with an API that feels normal in Solid.

It is done when:

- every row of [FEATURE_PARITY.md](../../FEATURE_PARITY.md) is ticked with a test, or has a written reason in [DECISIONS.md](../../DECISIONS.md);
- all 584 library tests and 117 e2e tests of React have a twin with the same name, or a written reason;
- a layout saved by the React grid loads in the Solid grid unchanged;
- the packed package works in a new Vite app and a new SolidStart app;
- the docs site has React's 47 pages at the same addresses.

**Not in scope:** features React doesn't have, Solid 2, changes to the sibling repos before Phase 7.

**A failure even if it works:** a default, event, key or ARIA attribute that silently differs from React; per-row work that grows with the number of rows; a feature marked done without its test.

## 2. Constraints

The brief sets them; [CLAUDE.md](../../../CLAUDE.md) holds the working rules. The ones that shape the design:

- React at `460aa07` decides behaviour. Framework-free logic comes from `@gridwise/core` and is never copied.
- Solid 1, and only the official Solid adapters. A gap is closed by a thin wrapper. If a wrapper can't match React, work stops and the owner decides.
- No change to the public API beyond the brief without the owner's yes.

## 3. Approaches considered

| Approach | For | Against |
| --- | --- | --- |
| **A. Rewrite each React file in Solid, file by file (chosen)** | Uses Solid's fine-grained updates; each file has an obvious twin, so later React changes are easy to port; worked for Vue and Svelte | Every hook needs thought |
| B. Run React's source through a compatibility layer | Little new code | Ships a React runtime; not a Solid component; can't use the official adapters |
| C. Move all grid logic into core first, then write thin views | Less duplicate work in the long run | Rewrites four working grids first; core has no TanStack types by design |

The brief already chose A. The table records why it holds up.

## 4. Repo layout

```
solid-gridwise/
├─ packages/datagrid/        @gridwise/solid
│  ├─ src/                   same folders and file names as React
│  │  ├─ index.ts  headless.ts  solidQuery.ts  types.ts  styles.css
│  │  ├─ DataGrid.tsx
│  │  ├─ core/               useDataGrid.ts (createDataGrid), createGridTable.ts, columns.ts, features.ts
│  │  ├─ components/         Body  Header  Menu  Overlay  Sidebar  Toolbar
│  │  ├─ features/           one folder per feature
│  │  └─ theme/
│  ├─ tests/                 unit  components  contracts  ssr  types  pack
│  └─ bench/
├─ apps/docs/                Vite + Solid Router + MDX
├─ examples/repro-template/
├─ e2e/                      Playwright
├─ scripts/                  drift check, twin check, markup recording
└─ docs/                     parity, decisions, specs, plans
```

## 5. Public API

```tsx
import { DataGrid, type DataGridRef, type GridColumnDef } from '@gridwise/solid';
import '@gridwise/solid/styles.css';

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  { id: 'open', header: '', cell: (c) => <a href={`/people/${c.row.original.id}`}>Open</a> },
];

function People() {
  const [rows, setRows] = createSignal<Person[]>(initial);
  let grid!: DataGridRef<Person>;
  return (
    <>
      <button onClick={() => grid.exportData({ format: 'csv' })}>Export</button>
      <DataGrid ref={grid} columns={columns} data={rows()} getRowId={(r) => r.id} onCellEdit={save} />
    </>
  );
}
```

Headless and query entries:

```tsx
const grid = createDataGrid<Person>(() => ({ columns, data: rows(), getRowId: (r) => r.id }));
<For each={grid.rows}>{(row) => …}</For>;

const people = createGridInfiniteQuery<Person>(() => ({ queryKey: ['people'], fetchPage }));
<DataGrid columns={columns} dataSource={people.dataSource} {...people.gridProps} />;
```

Everything else keeps React's names, types, defaults and callback arguments. Members of returned objects are live; methods are stable ([S1](../../DECISIONS.md#s1), [S8](../../DECISIONS.md#s8)).

## 6. How it works

### 6.1 From props to screen

1. `DataGrid` merges defaults with `mergeProps` and passes the props object to `createDataGrid` as an accessor. Props are never destructured.
2. `createDataGrid` holds the grid's own state in signals: layout, selection, expansion, page, edits. Everything else is a memo: visible columns, the active data mode, the row model's inputs.
3. `createGridTable` builds one TanStack table over getters ([S5](../../DECISIONS.md#s5)). Its atoms are Solid signals, so a memo that reads the sorted rows re-runs only when they change.
4. `DataGrid` provides one context object made of getters. A component reads what it shows and updates alone.
5. The body renders the visible row ids. A row looks up its current row object by id; a cell does the same with its column ([S6](../../DECISIONS.md#s6)).

### 6.2 State rules

- The app's rows are held in signals and passed on by reference. Never in a store.
- Compute with `createMemo`. `createEffect` is for the DOM, timers, storage, network and app callbacks, with `onCleanup`.
- An action (`setSorting`, `openSidebar`, every ref member) runs in `untrack` and, when it writes more than one signal, in `batch`.
- Per-row checks (selected, expanded, editing) read a map or a selector, so a selection change touches only the rows concerned.

### 6.3 Data modes

One input to the table, chosen as in React: tree data, server groups, `fetchPage` or `dataSource`, client `data`. Loading modules (`useInfiniteRows`, `useServerGroups`) own an `AbortController` per request and drop late answers. Nothing is fetched on the server or before mount.

### 6.4 Editing and history

Drafts, the overlay of unsaved values and the undo timeline come from core. The Solid side holds the version signals that make them reactive. An editor that disappears never commits; focus after a commit uses the rows as they were ([S16](../../DECISIONS.md#s16)).

### 6.5 Input: keys, pointer, drag

Shortcuts are registered on the grid's own element ([S13](../../DECISIONS.md#s13)). Native listeners are used where order matters ([S9](../../DECISIONS.md#s9)). Drag and drop follows Vue and Svelte ([S12](../../DECISIONS.md#s12)).

### 6.6 Errors

| What fails | What happens |
| --- | --- |
| A custom cell throws | That cell shows a mark, `onRenderError` is called, the rest works |
| A page fails to load | Loaded rows stay; the error and a Retry button show below them |
| A save is rejected | The value goes back; the cell shows the error |
| Storage throws or holds bad data | The grid starts with its defaults, as React does |
| A prop combination makes no sense | One warning in development, prefix `[solid-gridwise]` |

## 7. Package

Three builds from one source: JSX kept (`solid`), server, browser ([S3](../../DECISIONS.md#s3)). ESM only. `solid-js` is a peer, and every adapter stays external.

## 8. Tests

| Layer | Tool | Covers |
| --- | --- | --- |
| Unit, component | Vitest, jsdom, `@solidjs/testing-library` | React's twins, first of all |
| Contract | Vitest | what the grid relies on in each adapter |
| Server | Vitest in Node | rendering, no DOM, storage or requests |
| Types | `tsc` on source and on the built `.d.ts` | generic `TData`, no `any` |
| Package | script | the packed file in new Vite and SolidStart apps |
| Browser | Playwright in Docker | drags, scrolling, focus, hydration, axe, visual |
| Parity | scripts | copied files, class names, test titles |

`rerender` doesn't exist in Solid. A twin that needs it gets its props from a signal through a small helper, and the assertions stay the same.

## 9. Risks

| Risk | Found by | If it fails |
| --- | --- | --- |
| Options merging freezes the table | already found | wrapper, tested in Phase 1 ([S5](../../DECISIONS.md#s5)) |
| Custom cells lose their DOM or state | spike 2 | `FlexRender` in id-keyed cells ([S7](../../DECISIONS.md#s7)) |
| dnd-kit moves elements Solid owns, or binds default sensors | spike 3 | own manager, sliding off; otherwise stop and ask |
| Older hotkeys behave differently | probed; spike 4 | wrapper; otherwise stop and ask |
| Hydration mismatch from portals or measured sizes | spike 6 | render those after mount |
| Two copies of Solid in an app | spike 8 | externals and export conditions |
| React moves ahead during the port | pin | finish at the pin, then catch up as separate work |

## 10. Left to the implementer

Internal names of helpers, how memos are split, and test helper design, within the rules above. Anything an app can notice goes in `DECISIONS.md`.
