# solid-gridwise: decisions

Every dependency choice, every design decision, and every deliberate difference from `@gridwise/react` 4.15.0 (commit `460aa07`).

React decides **what** the grid does. An entry here says **how** Solid does it, or why something differs. "Difference" lines say what an app can notice.

**Evidence.** *Probed* means a throwaway script ran against the published package on 2026-12-29. *Read* means it comes from the package's source or types. *Proven* means a test that stays in the repo holds it. *Plan* means nothing has shown it yet.

| # | Decision | Evidence |
| --- | --- | --- |
| [S1](#s1) | `createDataGrid(() => options)` returns one stable object with live members | Proven: `unit/createDataGrid`, `unit/headlessApi` |
| [S2](#s2) | Solid 1 only: `solid-js` `^1.9.5` | Probed |
| [S3](#s3) | Three builds: JSX kept, browser, server | Proven: `test:pack` |
| [S4](#s4) | Official adapters at the brief's versions | Probed |
| [S5](#s5) | The table's state is hidden from the adapter's own watcher | Proven: `contracts/table` |
| [S6](#s6) | Rows and cells are keyed by id | Proven: `contracts/cells` |
| [S7](#s7) | Custom cells re-run without being recreated | Proven: `contracts/cells` |
| [S8](#s8) | The ref is Solid's `ref` prop, set while the grid is created | Proven: `components/GridShell`, `e2e/spikes/table` |
| [S9](#s9) | Native listeners where order matters | Proven for headers: `components/ColumnMoveResize`, `e2e/column-drag` |
| [S10](#s10) | Element props are read once | Proven: `components/GridShell` |
| [S11](#s11) | Portals mount inside the grid root | Proven: `components/ColumnMoveResize`, `components/MenuTexts` |
| [S12](#s12) | Drag and drop on `@dnd-kit/solid`; siblings don't slide | Proven: `e2e/column-drag`, `e2e/grouping-solid`, `e2e/spikes/dnd` |
| [S13](#s13) | Hotkeys on 0.25.3 with contract tests | Proven: `contracts/hotkeys` |
| [S14](#s14) | Pacer flushes the config save on unmount | Proven: `contracts/pacer` |
| [S15](#s15) | Virtualizer wrapper | Proven: `contracts/virtualizer`, `e2e/spikes/table` |
| [S16](#s16) | Snapshots where React sees the last render; focus survives a move | Proven: `e2e/column-drag`, `e2e/editing-solid`, `components/EditingSolid` |
| [S17](#s17) | Controlled inputs are written back | Proven: `components/Filters`, `components/EditingSolid` |
| [S18](#s18) | Server rendering and hydration | Proven: `ssr/render`, `e2e/spikes/hydration` |
| [S19](#s19) | One error boundary per cell | Proven: `contracts/boundary` |
| [S20](#s20) | Docs: Vite, Solid Router, MDX | Proven: `e2e/docs-shell`, `e2e/landing`; the prerendered site was started by hand |
| [S21](#s21) | A script checks the test twins | Proven: `check:twins` |
| [S22](#s22) | Drift check and markup recording | Proven: `check:drift`, `unit/markupParity` |
| [S23](#s23) | Each feature group brings its e2e spec | Proven: `check:twins` |
| [S24](#s24) | React's oddities are kept | Read |
| [S25](#s25) | File names | Proven: `check:drift` |
| [S26](#s26) | Size budgets come from measurement | Proven: `pnpm size` |
| [S27](#s27) | First release version | Decided: 0.1.0 |
| [S28](#s28) | Internal hooks take live option objects; actions batch | Proven: `unit/createDataGrid` |
| [S29](#s29) | The Solid Query adapter never suspends and never fetches on the server | Proven: `components/SolidQueryAdapter`, `ssr/ssr`; hydration in Phase 5 |
| [S30](#s30) | Shortcuts with Shift and a symbol are registered twice | Proven: `components/HotkeySymbols` |

## Public API

<a id="s1"></a>
### S1. `createDataGrid(() => options)`

The brief names it and asks for an accessor. The accessor is wrapped in a memo once; each option is then read where it is used, so changing one option re-runs only what depends on it. It returns one object for the life of the grid: value members are getters, methods are stable. `createGridInfiniteQuery(() => options)` works the same way.

Type names stay React's (`UseDataGridOptions`, `UseGridInfiniteQueryOptions`), as in Vue and Svelte, so types and docs match across the family.

**Difference:** destructuring a value member (`const { rows } = grid`) reads it once. This is normal in Solid and goes in the headless page.

<a id="s8"></a>
### S8. The ref

`ref?: Ref<DataGridRef<TData>>`, either `let grid!: DataGridRef<Row>` or a callback. It is set on the client only, once, while the grid is created, as Solid sets an element's ref. Members keep React's names and signatures.

Setting it when the grid mounts would be too late: Solid runs the app's `onMount` and effects before those of the components inside it, the other way round from React. `scrollToRow` therefore connects the scroll element itself when the grid hasn't mounted yet.

React's ref actions use `flushSync` so their effect is visible at once. Solid applies signal writes immediately outside a batch, so the wrapper only needs `untrack` (an app effect that calls an action must not subscribe to what the action reads).

**Difference:** inside an app's own `batch()`, an action takes effect when the batch ends.

<a id="s10"></a>
### S10. Element props are read once

In Solid a prop such as `emptyState={<Empty />}` is a getter that creates new DOM each time it is read. `emptyState` and `loadingState` go through `children()`, and presence checks never read the element a second time. Render props (`toolbar`, `renderDetail`, `errorState`) are functions, as in React.

`toolbar` gets the built-in toolbar as an element that is made where the app places it: place it once. With `showToolbar={false}` it gets `null`.

<a id="s24"></a>
### S24. React's oddities are kept

`./headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` with `export type`, so they are functions an app can name but not call. It looks like a mistake in React. The port copies it, because the brief says React wins and a fix belongs in React first. Reported to the owner in the Phase 0 PR.

In the `default` theme, muted text on a hovered row has a contrast of 4.34:1 (`#64748b` on `#f1f5f9`); WCAG AA asks 4.5:1. The theme comes from `@gridwise/core`, so every grid has it. React's docs don't show it, because their own theme covers it. Reported to the owner.

On a server grid, a click in an open set filter asks for new rows. The row count changes on the way, so the filter loads its list again, and the clicked checkbox is replaced and loses focus. React's docs site does the same; compared side by side on 2026-12-29.

`density` on `DataGridThemeProvider` does nothing. A grid's layout always has a density (`'standard'` unless `initialConfig`, a saved layout or the user says otherwise), and the layout comes first. React's README shows the prop, so it looks like a mistake there. The port behaves the same, and `components/ThemesSolid` pins it. Our README leaves `density` out of that example.

React's README passes only `dataSource` from the query adapter. Sorting and filtering then don't ask the server for new rows; `gridProps` is needed too. Our README and docs example pass both.

## Dependencies

<a id="s2"></a>
### S2. Solid 1 only

Checked on 2026-12-29: `@tanstack/solid-virtual` and `@dnd-kit/solid` have no stable release for Solid 2, so the grid targets Solid 1. The highest floor among the runtime dependencies is `@tanstack/solid-pacer`'s `>=1.9.5`, so the peer range is `^1.9.5`. Solid 2 is a later major version.

<a id="s4"></a>
### S4. Official adapters

| Package | Version | Range in `package.json` |
| --- | --- | --- |
| `@gridwise/core` | 0.10.0 | `^0.10.0` |
| `@tanstack/solid-table` | 9.3.8 | `^9.3.8` |
| `@tanstack/solid-virtual` | 3.14.5 | `^3.14.5` |
| `@tanstack/solid-pacer` | 0.25.0 | `^0.25.0` |
| `@tanstack/solid-hotkeys` | 0.25.3 | `0.25.3`, exact: 0.26 needs Solid 2 |
| `@dnd-kit/solid`, `dom`, `abstract`, `state`, `helpers` as needed | 0.5.4 | `0.5.4`, exact and all equal |
| `@tanstack/solid-query` | 5.109.0 | optional peer `>=5` |

A trial install of all of them gave one copy each of `solid-js`, table-core, pacer, hotkeys and dnd-kit. All of them import and render on the server (S18).

`vite-plugin-solid` 2.11.17 lists `@testing-library/jest-dom` up to version 7 as an optional peer; React's repo uses 8. This is a development dependency only. The scaffold uses 7 unless a twin test needs 8.

<a id="s5"></a>
### S5. The table's options object

**Problem, probed.** On every state change `createTable` 9.3.8 merges the previous options into the new ones, and the default merge includes the previous options twice. Any option that is present but `undefined` is then looked up in every older copy, so one read doubles in cost with each update:

| State changes so far | One read of an `undefined` option, stock | With the wrapper |
| --- | --- | --- |
| 16 | 4 ms | 0 ms |
| 20 | 41 ms | 0 ms |
| 24 | 622 ms | 0 ms |
| 100 | the script (20 reads and one data change) was stopped after 50 s | not measured |
| 2,000 | not measured | 0 ms |

It also keeps about 3 KB per change. A grid passes many options that are often `undefined`, so about thirty state changes, such as sorts or selections, would freeze the page.

The same reset wakes everything that reads the table, whatever changed: the adapter's signals have no equality check, so resizing one column re-ran the readers of the headers and the rows too.

**Decision.** Both come from one place: the adapter watches every key of `state` it can list, and sets the options again when one changes. A small wrapper, `core/createGridTable.ts`, passes `state` with getters that aren't enumerable. The adapter then has nothing to watch and never resets the options. TanStack looks each key up by name, so it still reads the live value, and a change reaches only what reads that key. The library is not patched. `state` must be one object for the life of the table.

The contract tests hold both: an `undefined` option is looked up the same number of times after 1 and 2,000 changes, and a new column size wakes neither the headers nor the rows.

Phase 1 used the adapter's `mergeOptions` instead. That fixed the growth but not the needless wake-ups.

<a id="s13"></a>
### S13. Hotkeys 0.25.3

It runs `@tanstack/hotkeys` 0.33.1, older than React's 0.47. Probed in jsdom, all as the grid needs: two grids answer only their own keys; a nested grid's key reaches only the nested grid; keys in inputs are ignored; modifiers match exactly; `Shift+/` works; turning shortcuts off and on, and disposal; key names for Windows and macOS are the same as 0.47's for the seven combinations tried.

`enabled` takes a value, not a getter, so options go in through the adapter's accessor. The contract tests cover the list above plus a key the nested grid does *not* use, detail panels and every default shortcut's display text.

<a id="s14"></a>
### S14. Pacer

`createThrottler` and `createDebouncer`, with the wait each React file uses: resizing 16 ms, the end-of-list check 100 ms, `onColumnSizingChange` and the sidebar's column search 200 ms, the floating filters 250 ms, saving the layout 300 ms. They cancel when their owner is disposed. A layout save must not be lost, so it flushes in `onUnmount`, as React does since 4.8.0.

## Rendering

<a id="s6"></a>
### S6. Keyed by id

`<For>` compares by reference, and TanStack makes new row objects whenever the data, sort or filters change. Rendering rows with `<For each={rows}>` would rebuild the DOM and close an open editor. Rows and cells are rendered from a memo of **id strings**; each row then looks up its current row object by id. The same applies to virtual items, which the adapter updates by index, not by key.

<a id="s7"></a>
### S7. Custom cells

React calls a column's `cell` function again on every render and keeps its DOM. The adapter's `FlexRender` recreates the cell when the context object changes, which would lose focus and state inside custom cells.

The grid calls the column's `cell` once per cell in a tracked scope, with one context object whose members are getters. A cell that returns JSX updates in place. A cell that reads values in its body (`cell: (c) => { const v = c.getValue(); … }`) runs again when those values change, and only then.

**Difference:** such a cell body gets new DOM when its value changes. React would keep the element. The docs say to read values inside the JSX.

`row` is one stand-in object for the cell's whole life that always reads the current row, so `({ row }) => …` can be destructured, as React code does, without losing focus or state when the data changes. It is therefore not the same object as `table.getRow(id)`.

Proven: new row objects with the same ids keep the element, the focus, a half-typed input and a component's state, and changed values still arrive.

Detail panels work the same way: `renderDetail` is called once per open panel, with a stand-in row. New data updates the panel in place, and a half-typed form in it stays. A panel's width follows the grid through a `ResizeObserver`; React reads it on every render.

<a id="s9"></a>
### S9. Events

Solid's `onClick`, `onKeyDown` and `onPointerDown` are handled at the document, after every native listener on the way up. The grid uses `on:` listeners wherever a handler has to stop, or run before, another one: the resize handle, the rename box, the row grip and editors. The header's own keys stay in the normal form: React's also run after the grid's shortcuts, and `F2` depends on that. Elsewhere it uses the normal form. React's `onChange` on inputs is `onInput`; bubbling `onFocus` and `onBlur` are `onFocusIn` and `onFocusOut`.

<a id="s11"></a>
### S11. Portals

`<Portal mount={gridPortal}>` into an element inside the grid root, so theme variables apply. Solid passes delegated events from a portal to its component parents, as React does. `Portal` adds a wrapper `div`, which React doesn't; it must carry no role or layout, and the markup recording allows for it.

<a id="s16"></a>
### S16. "Last render" values

React's handlers see the values of the last render. Solid reads are live, so a handler that writes and then reads gets the new value. One place is certain: where focus moves after an edit commits. Vue read the rows live there, and focus jumped to the first row because the edited row had already been filtered out. That handler finds its target before the edit is applied and moves focus after it. A fill selects its block from the rows as they were, too. Each port of a React handler that writes and then reads is checked for the same problem. Actions run in `untrack`.

An editor or rename box that is removed from the page, or moved with its row or column, loses focus too. That isn't the user leaving it, so it doesn't commit.

Moving an element in the page takes its focus away. React puts it back after every render; Solid doesn't. The grid notes the focused element before rows or columns are reordered and focuses it again after.

**Difference:** in React, clicking a detail arrow loses focus when the app renders again with an inline `renderDetail`, because that makes a new expand column. Here the arrow keeps it.

When the page or its size changes, the focused column and the page's first row are noted before the rows change, because a server grid clears its rows first. **Difference:** when the server answers within a frame or so, focus stays in the grid after a new page, sort or search; React loses it to the page. With a slower server both lose it.

<a id="s17"></a>
### S17. Controlled inputs

React puts an input's old text or checkbox state back when the app doesn't accept a change. Solid doesn't, because the signal didn't change. The grid writes the value back after its handler runs. A `<select>` marks its chosen option instead of setting a value, so the order of its options doesn't matter.

`ControlledInput` writes to a text, number or date box only when the box says something else. A half-typed number or date reads as empty, and writing to it would erase it.

A checkbox gets its mixed mark back after a click too. The browser clears it, and React leaves it cleared: with rows that can't be selected, React's "select all" box looks empty while hundreds of rows are selected. Here it stays mixed, as in Svelte.

<a id="s19"></a>
### S19. Cell errors

One `<ErrorBoundary>` per cell shows the error mark and calls `onRenderError` once per error. It resets when the cell's value changes, not on every update: the key goes through a memo, or each data change would retry every failed cell.

Solid wraps a thrown value that isn't an `Error` in one, with the original as its `cause`. The boundary takes it out again, so `onRenderError` gets what was thrown, as in React.

<a id="s12"></a>
### S12. Drag and drop

`@dnd-kit/solid`, the newer dnd-kit API that Vue and Svelte use. React is on the older `@dnd-kit/core`.

- Kept: 6 px before a pointer drag starts, Space to lift, arrows to move, Escape to cancel, axis locks, drops only among siblings, and React's announcements, from the locale, in the grid's own live region. Enter always sorts.
- `OptimisticSortingPlugin` stays off: it moves elements that Solid owns.
- dnd-kit's `Accessibility` plugin is replaced by the grid's `DndAnnouncer`. The plugin writes to the end of the page, delays its messages, and adds attributes that React's headers don't have.
- After a keyboard drag, focus returns to the header. dnd-kit does this only after a drop animation, and the grid has none, as in React.
- Enter on a lifted column sorts and drops it. After an arrow key it only drops, because that key also moves the grid's focused cell. A run of React's docs next to ours showed the same in five key sequences.
- The provider gets a manager made once. Left to itself it makes a new one when a prop changes, and the headers would keep the old one.

**Difference:** neighbouring headers don't slide aside during a drag. The drop place is marked instead. Vue and Svelte do the same.

**Difference:** Space on a focused header only lifts the column. In React the same key press also selects or deselects the row that was focused last, which looks like an oversight. Found by the Phase 6 audit; reported to the owner.

**What a dragged column is measured by.** The nearest centre among the siblings, from the centre of the small title under the pointer, as React does. dnd-kit's own `closestCenter` prefers whatever the pointer is over and uses the whole dragged item, so beside a taller or wider sibling a column changed places up to 45 px sooner or later. Compared with React's docs in steps of 15 to 80 px, in the sidebar and the header.

**Difference:** in the sidebar, one press of an arrow key moves a column one place. In React, a column can't pass a taller group that way (Email never gets past Work), and a group needs two presses for its first place.

**Difference:** a screen reader hears "Picked up column …". React writes it, then replaces it at once with "… is over" the same column. Row group chips do the same.

**The group panel** has two drag contexts, as in React: it is a drop target of the headers' one, and its chips have their own. It takes a header as soon as the pointer is over it, before any column does, and only from a pointer. A chip is outside when the middle of the small title is; nothing is marked then, and letting go removes the group. Chips are marked with a ring instead of sliding aside.

**Difference:** Up on a header lifted by keyboard does nothing. In React it aims at the group panel, can't land there, and moves the column to whichever header is nearest to the panel's place.

37 flows on the grouping page (chips by pointer in steps, out of the panel, by keyboard; headers onto the panel; arrow keys on group rows; totals; server groups) ran next to React's docs. The only differences were the two above.

**Rows** are dragged with plain mouse and key events, as in React, not with dnd-kit. The announcement of a drop is written before `onRowDrop` runs, because the app may take the row out of the data (S16).

**Difference:** the small preview of a dragged row stays at the pointer while the grid scrolls by itself near an edge. In React it can jump back to an earlier place. 30 flows on the row drag page ran next to React's docs, and this was the only difference.

The spike runs in a real browser, by mouse and by keyboard. Passing `sensors` to the provider is enough: Enter never lifted, on a header there from the start or one added later. Svelte needed its own manager for that; Solid doesn't.

<a id="s15"></a>
### S15. Virtualizer

`createVirtualizer` with `count`, sizes and the scroll element passed as getters, inside `useGridVirtualizer.ts`. Its items come from a store that is updated by index, so rows use the ids from S6. The scroll element is handed over in `onMount`, not from the `ref`. A Solid ref runs before the element is in the page, when it has no window yet; the virtualizer then never listens to scrolling, and nothing reports it.

On the server it renders the first window from `initialRect` (1024 × 600), as React does. A grid of another height adds or drops rows once it is measured, after hydration.

Rows with a measured height (`dynamicRowHeight`) are handed to the virtualizer in `onMount`: when a `ref` runs, `data-index` isn't on the element yet.

<a id="s18"></a>
### S18. Server rendering

Probed: table, virtualizer, pacer, hotkeys, the drag provider, sortables and the overlay all import in plain Node and render to a string. Stored layouts, measured sizes and platform key names wait for `onMount`, so the first client render equals the server's. The spike hydrates a 1,000-row grid with a failing cell in Solid's development build, which is the only one that reports mismatches. It fails on any warning, on an element that was replaced, and on any difference in the HTML besides Solid's own marker comments.

## Package and docs

<a id="s3"></a>
### S3. Package output

| Condition | Gets |
| --- | --- |
| `types` | declarations, with `TData` generic |
| `solid` | ES modules with JSX kept, for apps that use `vite-plugin-solid` or SolidStart |
| `node`, `worker`, `deno` | compiled for server rendering |
| `browser`, `import`, `default` | compiled for the browser, hydratable |

The stylesheet is one file for all of them. The `solid` files end in `.jsx`, so a bundler knows to compile them. SolidStart 2's Nitro 2 plugin still needs Vite 7, so `test:pack` calls the built server handler directly.

`test:pack` installs the packed file in a new Vite app and a new SolidStart app, type-checks both with `skipLibCheck: false`, builds them, and loads them. `solid-js` and the adapters stay external in every build: two copies of Solid would break reactivity.

<a id="s20"></a>
### S20. Docs site

Vite, `@solidjs/router` 1.0.3 and MDX through `@mdx-js/rollup` with JSX kept, compiled by `vite-plugin-solid`. MDX writes tags as `<_components.h1>` with strings as defaults, which Solid would call as functions, so `components/mdxComponents.tsx` gives it a component for every tag. Prerendered with Chromium, as React's and Vue's sites are.

**Differences on the landing page:** the comparison table leaves out MUI X, which only works with React, as Svelte's does. The team grid's rating bars have a base width; React's collapse to 0px, so only the number shows. The bundle sizes are this package's own, copied by hand from `pnpm size`: update `Bento.tsx` when they change.

<a id="s26"></a>
### S26. Size budgets

React's rule: measure, round up to a whole kB, add 1 kB. React's own budgets are 134 kB, 48 kB and 4.5 kB. Measured again in Phase 6: 157 kB (156.03 measured), 48 kB (47.48) and 4.5 kB (3.98). The Excel writer is not in them: it loads on the first export, and `test:pack` checks that.

<a id="s27"></a>
### S27. First release version

0.1.0, approved by the owner on 2026-12-30. Svelte and Vue started there too, and it leaves room to change the API before 1.0.0.

<a id="s28"></a>
### S28. Live options, actions, and values compared

Inside the library, a hook such as `useInfiniteRows` takes one object with getters, read like a component's props, and returns one object with getters. Only the public functions take an accessor (S1).

`core/action.ts` wraps every handler the grid hands out. It runs in `untrack`, so calling it in an effect subscribes to nothing, and in `batch`, so what it writes arrives together. Reads inside it see the new values: two changes in the same handler build on each other. In React the second one could still see the last render.

Every layout change goes through core's `sanitizeConfig`, which copies its lists. The grid compares order, pinning, visibility, sorting, filters and grouping by value before anything is derived from them, so sorting doesn't rebuild the columns and resizing doesn't rebuild the rows.

A controlled grid (`config` prop) keeps a change that the app hasn't passed back yet until the end of the tick, so two changes in one tick add up there as well.

<a id="s29"></a>
### S29. Solid Query

`createGridInfiniteQuery` differs from React's adapter in three ways an app doesn't see:

- Reading `data` before there is any suspends the nearest `<Suspense>`. The adapter reads the status first, so the grid shows its own loading state.
- Solid Query puts results in a store. The rows are unwrapped, so the grid gets the app's own objects.
- Solid Query fetches while rendering on the server, React Query doesn't. The query is off there and reports loading, like the grid's own `fetchPage`.

**Difference:** Solid Query turns structural sharing off, so a refetch always gives new row objects, also for rows that didn't change. Keyed rows (S6) keep their DOM.

<a id="s30"></a>
### S30. Shortcuts with Shift and a symbol

The hotkeys core for Solid 1 (0.33.1) finds `Shift+/` by the key's place on a US keyboard. React's (0.47.0) goes by the symbol typed. On a German or Spanish keyboard `?` did nothing, and `_` opened the shortcuts. `features/hotkeys/shiftedSymbol.ts` registers such a shortcut under both spellings, each for its own keys.

Compared with React's core over US, German, French, Spanish and Russian layouts, on Linux and macOS: every default shortcut now matches the same keys. **Differences left:** an app's own shortcut with Alt, Shift and a symbol, and `Shift+=` on a German dead key. Remove the file when a hotkeys release with the newer core supports Solid 1.

## Keeping parity

<a id="s21"></a>
### S21. Test twins are checked by a script

`pnpm check:twins` reads the test titles from React at the pinned commit and fails when a title has no twin in the same-named file, unless `scripts/test-twins.json` gives the reason. Files of later phases are listed there as waiting, and the list must be empty before Phase 6 ends. It can't judge assertions; review does that. It compares the `describe` path too, and fails when a listed test has a twin after all.

<a id="s22"></a>
### S22. Drift check and markup recording

Vue's `check-core-drift.mjs` with Svelte's markup recording. Copied files must equal React's at the pin after `@tanstack/react-table` → `@tanstack/solid-table`, apart from recorded patches. Class names and data attributes are compared file by file; a class added on purpose is listed under `added` in `markup-waiting.json` with its reason. Files still to come are listed by phase in `scripts/markup-waiting.json`, which must be empty before Phase 6 ends.

<a id="s23"></a>
### S23. E2e specs arrive with their feature

React's e2e tests drive the docs examples. Each Phase 4 group therefore writes the examples it needs, on plain pages at React's addresses, and its e2e specs. Phase 5 adds the text around them. Real drags, scrolling and focus are then tested when the feature is built, not weeks later.

<a id="s25"></a>
### S25. File names

Same path and name as React, including `useX.ts` for internal hooks. Only what users see changes: `createDataGrid`, `createGridInfiniteQuery` and `solidQuery.ts`.
