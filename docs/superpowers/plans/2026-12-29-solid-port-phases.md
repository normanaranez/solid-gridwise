# solid-gridwise: phase plan

**Goal:** `@gridwise/solid` with every feature of `@gridwise/react` 4.15.0 (commit `460aa07`).
**Design:** [2026-12-29-solid-port-design.md](../specs/2026-12-29-solid-port-design.md) · **Inventory:** [FEATURE_PARITY.md](../../FEATURE_PARITY.md) · **Decisions:** [DECISIONS.md](../../DECISIONS.md)

## Rules for every phase

- Tests first: write the twin, see it fail for the right reason, then write the code. No test is deleted, skipped or loosened to pass.
- One branch and one PR per phase or feature group, from `master` into `master`. Squash-merge when the full check and the browser tests have passed on the final code and CI is green.
- Before the merge: parity rows ticked with their test, differences in `DECISIONS.md`, lessons in `CLAUDE.md`, a changeset when users would notice.
- Blocked work is marked `⛔` with the reason, and the rest goes on.
- A detailed task plan for a phase is written when the phase starts, from the code as it is then.

| Phase | Branch | Result | Needs the owner's yes |
| --- | --- | --- | --- |
| 0 | `docs/phase-0-audit-design` | Inventory, decisions, rules, design, this plan | Merging it |
| 1 | `feat/phase-1-scaffold` | Monorepo, CI, eight spikes | |
| 2 | `feat/phase-2-core` | Types, TanStack-typed modules, stylesheet, drift and twin checks | |
| 3 | `feat/phase-3-headless` | `createDataGrid`, `createGridInfiniteQuery` | |
| 4.1–4.16 | `feat/phase-4-<group>` | The grid's interface, group by group | |
| 5 | `feat/phase-5-docs` | Docs site, README, framework switcher | Merging `docs.yml`, which makes the site public |
| 6 | `feat/phase-6-release-readiness` | Full suites, budgets, audit | The first npm release |
| 7 | one branch per sibling repo | Solid in the family's switchers and core's matrix | Merging each PR |

## Phase 1: scaffold and spikes

**Scaffold.** Root files, `packages/datagrid`, `apps/docs`, `examples/repro-template`, `e2e`, `scripts`, `.changeset` from Vue's repo with only the needed changes. `.github` from Vue; `needs-repro.yml` from Svelte; `ci.yml` with `tsc`, `test:pack` and React's full SHA `460aa078bbe576d4a4d1b7fa4fa86bf83b759a46` for the drift check. `docs.yml` is left out until Phase 5. `"private": true`, held by a test.

**Spikes.** Each is a test that stays in the repo.

| # | Spike | It passes when |
| --- | --- | --- |
| 1 | Table and virtualizer | 10,000 rows render only a window; new data, sorting and scrolling update it; 2,000 state changes with `undefined` options stay flat in time |
| 2 | Rows and custom cells | new row objects with the same ids keep the DOM, focus, a half-typed input and a component's state; values in cells still update |
| 3 | Column drag, in a real browser | by mouse after 6 px and by keyboard; Enter doesn't lift; only siblings accept a drop; the order in the DOM is what Solid rendered |
| 4 | Hotkeys | two grids and a nested grid stay apart, also for keys the nested grid doesn't use; inputs, exact modifiers, `Shift+/`, off and on, cleanup; key names equal React's |
| 5 | Pacer | leading, trailing, cancel and flush on unmount, at React's timings |
| 6 | Server and hydration | renders in Node with no DOM, storage or requests; hydrates in a browser with no warning and the same HTML |
| 7 | Cell error boundary | one failing cell shows the mark, its neighbours render, the error is reported once, and the cell recovers when its value changes |
| 8 | Package and MDX | the packed file type-checks, builds and runs in a new Vite app and a new SolidStart app; an MDX page renders a Solid component in the docs build |

**Result, 2026-12-29:** all eight pass, and no fallback was needed. The tests are in `packages/datagrid/tests/{contracts,ssr}`, `packages/datagrid/scripts/test-pack.mjs` and `e2e/`. What they changed is in `DECISIONS.md`.

CI steps arrive with what they run: `check:drift` and `check:twins` in Phase 2, `bench` in Phase 3.

If a spike fails and its fallback in the design doesn't work, stop and tell the owner. Afterwards, `DECISIONS.md` gets the results and "Spike" becomes "Proven" or a new decision.

## Phase 2: core

`types.ts`, `columns.ts`, `features.ts`, `layout.ts`, `ownElement.ts`, `conditions.ts`, `editorKind.ts`, `groupSelection.ts`, `toggleGroup.ts`, `warnOnce.ts`, `styles.css`, `index.ts`. The drift check with its manifest and patches, the markup recording, the twin check. Tests: `columns`, `coreTypes`, `fixtures`, and the parts of `publicSurface` and `publicTypes` that exist.

Of `views.ts` only the `ViewsApi` type is here, because `types.ts` needs it; the hook comes in Phase 3.

## Phase 3: headless

In this order, each with its twins: `useGridConfig` → `useRowSelection` → `views` → `useInfiniteRows` → `useServerGroups` → `useRowGrouping` and `useTreeData` → `useCellEditing` → `useDataGrid` → `solidQuery`. Tests: `useGridConfig` 33, `useInfiniteRows` 20, `views` 4, `selection` 5, `selectionPerf` 1, `HeadlessHistory` 4, the query adapter 1, `publicSurface`, `publicTypes`, and the server tests that need no interface.

A React test file that renders `<DataGrid>` waits for its group in Phase 4, even when it checks logic written here.

## Phase 4: interface

| Group | Scope | React test files |
| --- | --- | --- |
| 4.1 Body, header, columns | layout, virtual body, cells, header groups, overlays, footer, error boundary | DataGrid, ApiRenames, ClassNames, DataGridBehaviour (part), ssr |
| 4.2 Sort, move, size, pin | sorting, column drag, resize, pin, fit, grid size, colours, **renaming** | ColumnColors, ColumnRename, FitColumns |
| 4.3 Filters | editors, floating row, chips, search, **two conditions**, **date presets** | FilterConditions, FilterDraft, DatePresets, DatesAndSearch, NumberDateFilters, describeFilter |
| 4.4 Selection and range | checkboxes, select all, ranges, copy, **selection summary** | SelectionSummary |
| 4.5 Toolbar, sidebar, menus | toolbar, panels, header and cell menus, dialog, external controls | CellMenu, SidebarTabs, ToolbarControls, ExternalControls |
| 4.6 Export (done with 4.5: both menus need it) | menu, progress, **export options** | ExportOptions |
| 4.7 Persistence and views | views panel, undo and redo buttons | ViewsPanel |
| 4.8 Editing | editors, row mode, paste, clear, fill, **series** | CellEditing, RowEditing, EditingCore, EditingDataModes, EditingReviewFixes, EditUndo, PasteClear, FillHandle |
| 4.9 Grouping | panel, group rows, totals, server groups | RowGrouping, ServerGrouping |
| 4.10 Tree data | tree column, expansion | TreeData |
| 4.11 Master-detail | panels, nested grids | MasterDetail |
| 4.12 Row drag | grips, preview | RowDrag |
| 4.13 Pinned rows | sticky rows | PinnedRows |
| 4.14 Pages and infinite scroll | pager, end of list | Pagination, InfiniteCursor |
| 4.15 Themes and languages | provider, density, RTL, **ready-made languages** | Locales |
| 4.16 Keyboard and accessibility | all shortcuts, isolation, ARIA audit | none of its own in React: Solid tests for each shortcut and attribute |

**Bold** is what React added after the Svelte plan was written. When a test in an early group needs a later feature, it is listed as waiting for that group in `scripts/test-twins.json`.

**Each group:** read React's code, tests and docs page, and how Svelte did it → list the behaviours → twins → code → the examples and e2e specs it needs → full check → compare with React once more (defaults, disabled states, keyboard, ARIA, RTL, cleanup).

## Phase 5: docs site and README

Shell, then pages in navigation order, then landing, overview and playground. Every example runs against the local package and is shown as its own source. API tables are generated from `types.ts`. README with exactly React's headings. The framework list has Solid; the other sites get it in Phase 7. Specs: `brand`, `frameworks`, `getting-started`, `header`, `install`, `landing`, `overview`, `seo`, `a11y`. `docs.yml` comes in a PR of its own.

## Phase 6: release readiness

All e2e, axe and visual suites; budgets from measurement; benchmark; repro template. The twin list has nothing waiting. Then an audit by an agent that hasn't seen the port: it builds a feature list from React's source before reading the inventory, compares, and reports. Findings are fixed or explained. Then the first release is offered: version, changelog and packed files.

## Phase 7: join the family

Done on 2026-12-30: react #98, vue #58, svelte #68, angular #51, core #8.

After the first npm release. One PR per repo, following that repo's `CLAUDE.md` and tests: react, vue, svelte and angular get Solid in the framework switcher; core gets Solid in `grids.yml`, its README and its `CLAUDE.md`.
