# solid-gridwise: feature parity inventory

Everything `@gridwise/react` **4.15.0** has at commit **`460aa07`**, and where it goes in `@gridwise/solid`. React's source at that commit decides every row.

The tables were generated from the pinned source on 2026-12-29: exports, members, types, defaults and descriptions with the TypeScript compiler, tests from the test files, pages from `nav.ts`. The behaviours in §7 were written by hand from the code.

**Status:** `☐` to do · `◐` in progress · `☑` done, with the test that covers it named in the row · `⛔` blocked, with the reason.
A row is ticked only when a test covers it. A deliberate difference links to its entry in [DECISIONS.md](./DECISIONS.md) (`S1`, `S2`, …).

**Phase:** 1 scaffold and spikes · 2 core · 3 headless · 4.1–4.16 UI feature groups · 5 docs · 6 release readiness. The groups are in the [phase plan](./superpowers/plans/2026-12-29-solid-port-phases.md).

## Scope at a glance

| What | Count | Section |
| --- | --- | --- |
| Main entry exports | 121 | §1.1 |
| Headless entry exports | 125 | §1.2 |
| Query entry exports | 3 | §1.3 |
| `<DataGrid>` props (plus `ref`) | 92 | §2.1 |
| `DataGridRef` members | 31 | §2.2 |
| Column meta fields | 26 | §2.3 |
| `CellEditorProps` | 10 | §2.5 |
| Headless API members | 101 | §3.1–3.9 |
| Option and event object members (37 types) | 200 | §3.10 |
| Locale keys | 195 | §4 |
| CSS variables | 29 | §5.1 |
| `classNames` slots | 16 | §5.2 |
| Configurable shortcuts / navigation keys | 18 / 18 | §6 |
| Feature behaviours | 51 | §7 |
| Source files | 83 | §8 |
| Library tests | 584 in 49 files | §9 |
| E2E tests | 117 in 31 files | §10 |
| Docs pages | 47 | §11 |
| Examples | 63 | §12 |
| Docs shell, repo and brand files | 106 | §13 |

---

## 1. Public exports

### 1.1 Main entry `.` (`src/index.ts`)

Values (28)

| Export | Defined in | Solid form | Phase | Status |
| --- | --- | --- | --- | --- |
| `DataGrid` | `src/DataGrid.tsx` | component, generic in `TData` | 4.1 | ☑ `components/GridStatesSolid` |
| `useDataGrid` | `src/core/useDataGrid.ts` | **`createDataGrid`**: options as an accessor (S1) | 3 | ☑ `unit/headlessApi` |
| `DataGridThemeProvider` | `src/theme/ThemeProvider.tsx` | component; context value made of getters | 4.15 | ☑ `components/GridShell` |
| `themes` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `defaultTheme` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `materialTheme` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `antdTheme` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `bootstrapTheme` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `chakraTheme` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `shadcnTheme` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `defaultDensity` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `ar` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `de` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `en` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `es` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `fr` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `ja` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `mergeLocale` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `localStorageAdapter` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `sessionStorageAdapter` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `noopStorageAdapter` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `memoryStorageAdapter` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `CONFIG_VERSION` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `configsEqual` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `defaultHotkeys` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `aggregations` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `matchFilter` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |
| `TREE_COLUMN_ID` | `@gridwise/core` | re-export, same | 2 | ☑ `unit/entryExports` |

Types (93). Names and shapes stay React's; only `ReactNode` → `JSX.Element`, `ComponentType` → `Component`, and TanStack's types come from `@tanstack/solid-table`.

| Type | Defined in | Phase | Status |
| --- | --- | --- | --- |
| `DataGridInstance` | `src/core/useDataGrid.ts` | 3 | ☑ `types/exports` |
| `GridActions` | `src/core/useDataGrid.ts` | 3 | ☑ `types/exports` |
| `DataState` | `src/core/useDataGrid.ts` | 3 | ☑ `types/exports` |
| `UseDataGridOptions` | `src/core/useDataGrid.ts` | 3 | ☑ `types/exports` |
| `ThemeName` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `GridTokens` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `DensityTokens` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `ThemeOverrides` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `TextFilterValue` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `NumberFilterValue` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `DateFilterValue` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `SetFilterValue` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `ColumnFilterValue` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `FilterJoin` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `TextFilterCondition` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `NumberFilterCondition` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `DateFilterCondition` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `DateFilterPreset` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `GridConfigApi` | `src/features/persistence/useGridConfig.ts` | 3 | ☑ `types/exports` |
| `UpdateOptions` | `src/features/persistence/useGridConfig.ts` | 3 | ☑ `types/exports` |
| `ColumnNode` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `ColumnInfo` | `src/core/columns.ts` | 2 | ☑ `types/exports` |
| `RowSelectionApi` | `src/features/selection/useRowSelection.ts` | 3 | ☑ `types/exports` |
| `TreeState` | `src/features/tree/useTreeData.ts` | 3 | ☑ `types/exports` |
| `ServerGroupsApi` | `src/publicTypes.ts` | 3 | ☑ `types/exports` |
| `ServerNode` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `ViewsApi` | `src/features/persistence/views.ts` | 3 | ☑ `types/exports` |
| `InfiniteStatus` | `src/features/infinite/useInfiniteRows.ts` | 3 | ☑ `types/exports` |
| `DataQuery` | `src/features/infinite/useInfiniteRows.ts` | 3 | ☑ `types/exports` |
| `MigrateFn` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `GridFeatures` | `src/core/features.ts` | 2 | ☑ `types/exports` |
| `GridLocale` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `ShortcutLabel` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `GridTheme` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `ThemeInput` | `@gridwise/core` | 2 | ☑ `types/exports` |
| `Align` | `src/types.ts` | 2 | ☑ `types/exports` |
| `Density` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ColorMode` | `src/types.ts` | 2 | ☑ `types/exports` |
| `PinSide` | `src/types.ts` | 2 | ☑ `types/exports` |
| `FilterType` | `src/types.ts` | 2 | ☑ `types/exports` |
| `SelectionMode` | `src/types.ts` | 2 | ☑ `types/exports` |
| `SidebarTab` | `src/types.ts` | 2 | ☑ `types/exports` |
| `BivariantFn` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ExportCellValue` | `src/types.ts` | 2 | ☑ `types/exports` |
| `AggregationKind` | `src/types.ts` | 2 | ☑ `types/exports` |
| `EditMove` | `src/types.ts` | 2 | ☑ `types/exports` |
| `CellEditorProps` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridColumnMeta` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridColumnDef` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridColumn` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridRow` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridCell` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridHeader` | `src/types.ts` | 2 | ☑ `types/exports` |
| `SortItem` | `src/types.ts` | 2 | ☑ `types/exports` |
| `FilterItem` | `src/types.ts` | 2 | ☑ `types/exports` |
| `AlignmentConfig` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridConfig` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridConfigInput` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ConfigChangeMeta` | `src/types.ts` | 2 | ☑ `types/exports` |
| `StorageAdapter` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridView` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ViewsState` | `src/types.ts` | 2 | ☑ `types/exports` |
| `FetchPageParams` | `src/types.ts` | 2 | ☑ `types/exports` |
| `FetchPageResult` | `src/types.ts` | 2 | ☑ `types/exports` |
| `FetchPage` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GroupResult` | `src/types.ts` | 2 | ☑ `types/exports` |
| `FetchGroupsParams` | `src/types.ts` | 2 | ☑ `types/exports` |
| `FetchGroupsResult` | `src/types.ts` | 2 | ☑ `types/exports` |
| `FetchGroups` | `src/types.ts` | 2 | ☑ `types/exports` |
| `FetchAllParams` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ExternalDataSource` | `src/types.ts` | 2 | ☑ `types/exports` |
| `SelectionState` | `src/types.ts` | 2 | ☑ `types/exports` |
| `CellEventParams` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ContextMenuItem` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ContextMenuParams` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ExportFormat` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ExportScope` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ExportOptions` | `src/types.ts` | 2 | ☑ `types/exports` |
| `RowDropEvent` | `src/types.ts` | 2 | ☑ `types/exports` |
| `CellEditParams` | `src/types.ts` | 2 | ☑ `types/exports` |
| `HotkeysOptions` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridHotkeyAction` | `src/types.ts` | 2 | ☑ `types/exports` |
| `SidebarOptions` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ToolbarControls` | `src/types.ts` | 2 | ☑ `types/exports` |
| `ClassNameSlot` | `src/types.ts` | 2 | ☑ `types/exports` |
| `PaginationState` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridPaginationApi` | `src/types.ts` | 2 | ☑ `types/exports` |
| `DataGridProps` | `src/types.ts` | 2 | ☑ `types/exports` |
| `TreeDataCommonOptions` | `src/types.ts` | 2 | ☑ `types/exports` |
| `TreeDataOptions` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridHistory` | `src/types.ts` | 2 | ☑ `types/exports` |
| `DataGridRef` | `src/types.ts` | 2 | ☑ `types/exports` |
| `GridEditingApi` | `src/types.ts` | 2 | ☑ `types/exports` |

### 1.2 Headless entry `./headless` (`src/headless.ts`)

125 exports. 104 are also in the main entry (every type, plus `useDataGrid`, `matchFilter`, `configsEqual`, `CONFIG_VERSION`, `localStorageAdapter`, `sessionStorageAdapter`, `noopStorageAdapter`, `memoryStorageAdapter`, `ar`, `de`, `en`, `es`, `fr`, `ja`, `TREE_COLUMN_ID`); `useDataGrid` is `createDataGrid` here too. The other 21 are only here:

| Export | Kind | Defined in | Phase | Status |
| --- | --- | --- | --- | --- |
| `matchText` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `matchNumber` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `matchDate` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `matchSet` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `matchGlobal` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `normalizeFilter` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `DateFilterOp` | type | `@gridwise/core` | 2 | ☑ `types/exports` |
| `isColumnFilterValue` | type-only export of a function (kept as React has it, S24) | `@gridwise/core` | 2 | ☑ `types/exports` |
| `isFilterEmpty` | type-only export of a function (kept as React has it, S24) | `@gridwise/core` | 2 | ☑ `types/exports` |
| `NumberFilterOp` | type | `@gridwise/core` | 2 | ☑ `types/exports` |
| `TextFilterOp` | type | `@gridwise/core` | 2 | ☑ `types/exports` |
| `toDayKey` | type-only export of a function (kept as React has it, S24) | `@gridwise/core` | 2 | ☑ `types/exports` |
| `toText` | type-only export of a function (kept as React has it, S24) | `@gridwise/core` | 2 | ☑ `types/exports` |
| `isRowSelected` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `toggleRow` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `setRowsSelected` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `selectAllAcrossPages` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `countSelected` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `toTsv` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `parseTsv` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |
| `toCsv` | value | `@gridwise/core` | 2 | ☑ `unit/entryExports` |

### 1.3 Query entry: `./react-query` → `./solid-query` (`src/reactQuery.ts` → `src/solidQuery.ts`)

| React | Solid | Phase | Status |
| --- | --- | --- | --- |
| `useGridInfiniteQuery(options)` | `createGridInfiniteQuery(() => options)` | 3 | ☑ `components/SolidQueryAdapter` |
| `UseGridInfiniteQueryOptions` | same name | 3 | ☑ `components/SolidQueryAdapter` |
| `GridInfiniteQuery` | same name; members are getters | 3 | ☑ `components/SolidQueryAdapter` |

**`UseGridInfiniteQueryOptions`**

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `queryKey` | `QueryKey` |  | Base query key. The grid's sort and filters are appended, so each combination is cached separately. | same | 3 | ☑ `components/SolidQueryAdapter` |
| `fetchPage` | `FetchPage<TData>` |  | Loads one page of rows; the same function the grid's `fetchPage` prop takes. | same | 3 | ☑ `components/SolidQueryAdapter` |
| `pageSize?` | `number` | `100` | Rows per page. | same | 3 | ☑ `components/SolidQueryAdapter` |
| `staleTime?` | `number` |  | React Query `staleTime` for the pages. Default: React Query's own default. | same | 3 | ☑ `components/SolidQueryAdapter` |

**`GridInfiniteQuery`**

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `dataSource` | `ExternalDataSource<TData>` |  | Pass to `<DataGrid dataSource={...} />`. | same | 3 | ☑ `components/SolidQueryAdapter` |
| `gridProps` | `{ onSortChange: (sorting: SortItem[]) => void; onFilterChange: (filters: FilterItem[], globalFilter: string) => void; }` |  | Spread onto `<DataGrid>` so sort/filter changes refetch from page 1. | same | 3 | ☑ `components/SolidQueryAdapter` |
| `query` | `DataQuery` |  | The sort and filters the current query was made with. | same | 3 | ☑ `components/SolidQueryAdapter` |

### 1.4 Styles and package metadata

| Entry | Solid | Phase | Status |
| --- | --- | --- | --- |
| `./styles.css` | same path; built by the Tailwind v4 CLI from `src/styles.css` | 2 | ☑ `check:drift`, `test:pack` |
| `./package.json` | same | 1 | ☑ `test:pack` |
| export conditions | React has `types` + `import`. Solid adds `solid` (JSX kept), a server build and a browser build (S3) | 1 | ☑ `test:pack` |
| peer dependencies | `solid-js` `^1.9.5`; `@tanstack/solid-query` `>=5` optional (S2) | 1 | ☑ `test:pack`, `components/SolidQueryAdapter` |
| `sideEffects: ["**/*.css"]`, ESM only, `LICENSE` and `README.md` packed | same | 1 | ☑ `test:pack`, `tests/manifest.test.ts` |

---

## 2. Component API

### 2.1 `<DataGrid>` props (92)

`ref` is the one addition: `ref?: Ref<DataGridRef<TData>>`, Solid's own convention, where React uses `forwardRef`.

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `columns` | `ReadonlyArray<GridColumnDef<TData>>` |  | Column definitions. Nest `columns` inside a definition to make a header group. | same | 4.1 | ☑ `components/DataGrid` |
| `data?` | `ReadonlyArray<TData>` |  | Client-side rows. Mutually exclusive with `fetchPage` and `dataSource`. | same | 4.1 | ☑ `components/DataGrid` |
| `fetchPage?` | `FetchPage<TData>` |  | Server-side infinite loading. | same | 4.14 | ☑ `unit/headlessApi`, `components/Pagination` |
| `dataSource?` | `ExternalDataSource<TData>` |  | Rows loaded by an external loader such as React Query. | same | 4.14 | ☑ `components/SolidQueryAdapter`, `unit/headlessApi` |
| `fetchAllForExport?` | `(params: FetchAllParams) => Promise<TData[]>` |  | Server data: loads every row matching the current sort and filters for an `'all'` export, and for a `'selected'` one after "select all" across pages (not with row grouping or tree data). Without it, those exports include only the loaded rows. | same | 4.6 | ☑ `components/ExportOptions` |
| `getFilterOptions?` | `( columnId: string, context: { signal: AbortSignal; columnFilters: FilterItem[]; globalFilter: string }, ) => Promise<string[]> \| string[]` |  | Server data: the distinct values a set filter offers for a column. Called when the filter opens. `signal` aborts when it closes; `columnFilters` are the *other* columns' filters (so a user can still re-pick values this column's own filter hides) and `globalFilter` is the quick search. One-argument functions still work. | same | 4.3 | ☑ `components/ApiRenames` |
| `pageSize?` | `number` | `100 (25 with pagination)` | Rows per `fetchPage` request and groups per `fetchGroups` request; with `pagination`, rows per page. | same | 4.14 | ☑ `components/Pagination` |
| `pagination?` | `boolean` |  | Shows rows one page at a time, with a pager under the grid, instead of scrolling through them all. Works with `data` and `fetchPage`; ignored (with a development warning) with `fetchGroups` or `dataSource`. | same | 4.14 | ☑ `components/Pagination` |
| `pageSizeOptions?` | `number[]` | `[10, 25, 50, 100]` | Page sizes offered in the pager. | same | 4.14 | ☑ `components/Pagination`, `components/PaginationSolid` |
| `onPaginationChange?` | `(state: PaginationState) => void` |  | Called when the page or the page size changes. | same | 4.14 | ☑ `components/Pagination` |
| `pinnedTopRows?` | `TData[]` |  | Rows kept above the scrolling rows. Rendered with the columns' renderers; not sorted, filtered, paged, selected, edited or exported. | same | 4.13 | ☑ `components/PinnedRows` |
| `pinnedBottomRows?` | `TData[]` |  | Rows kept below the scrolling rows (above the footer totals). Same rules as `pinnedTopRows`. | same | 4.13 | ☑ `components/PinnedRows` |
| `cellContextMenu?` | `boolean` |  | Right-clicking a cell (or the ContextMenu key / Shift+F10 on the focused cell) opens the grid's cell menu. Extend it with `getContextMenuItems` (`kind: 'cell'`). Default false: the browser's menu. | same | 4.5 | ☑ `components/CellMenu` |
| `rowDrag?` | `boolean` | `false` | Adds a grip to each row for dragging it to a new place (pointer, or Space and the arrow keys on the grip). The grid doesn't move the row: it calls `onRowDrop` and you update `data`. Disabled while sorted or grouped. | same | 4.12 | ☑ `components/RowDrag` |
| `onRowDrop?` | `(event: RowDropEvent<TData>) => void` |  | Called when a dragged row is dropped. Move the row in your data (with tree data, `'inside'` makes it a child). | same | 4.12 | ☑ `components/RowDrag` |
| `canDropRow?` | `BivariantFn<[event: RowDropEvent<TData>], boolean>` |  | Return `false` to refuse a drop position. A tree row can never be dropped on itself or its descendants. Default: every drop allowed. | same | 4.12 | ☑ `components/RowDrag` |
| `fillHandle?` | `boolean \| 'series'` | `false` | Shows a fill handle at the corner of the selected cells: drag it to copy their values into neighbouring cells, like a spreadsheet. With `'series'`, two or more numbers or dates with an even step go on instead (`2, 3` gives `4, 5`). `Mod+D` fills down. Needs editable columns. One undo step; `onCellsEdit` gets `source: 'fill'`. | same | 4.8 | ☑ `components/FillHandle`, `e2e/fill-handle` |
| `loadMoreThreshold?` | `number` | `10` | Infinite loading: how many rows before the end the next page is requested. | same | 4.14 | ☑ `components/ApiRenames` |
| `getRowId` | `(row: TData, index: number) => string` |  | Returns a stable, unique id for a row. Selection, expansion and edits are kept by this id. | same | 4.1 | ☑ `components/DataGrid` |
| `manualSorting?` | `boolean` |  | Sorting runs on the server. Defaults to `true` when `fetchPage` or `dataSource` is set. | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `manualFiltering?` | `boolean` |  | Filtering runs on the server. Defaults to `true` when `fetchPage` or `dataSource` is set. | same | 4.3 | ☑ `components/Filters` |
| `rowHeight?` | `number` |  | Row height in pixels. Default: the theme's height for the current density. | same | 4.15 | ☑ `components/ThemesSolid` |
| `dynamicRowHeight?` | `boolean` |  | Measure each row's real height (variable row heights). | same | 4.1 | ☑ `components/GridShell` |
| `overscan?` | `number` | `8` | Rows rendered above and below the visible area, for smoother scrolling. | same | 4.1 | ☑ `components/GridStatesSolid` |
| `columnOverscan?` | `number` | `2` | Columns rendered beyond each side of the visible area. | same | 4.1 | ☑ `components/GridStatesSolid` |
| `height?` | `number \| string` | `480` | Grid height: a number in pixels or any CSS length (e.g. `'100%'`). | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `width?` | `number \| string` | `'100%'` | Grid width: a number in pixels or any CSS length (e.g. `'60rem'`). The default fills the container, also inside a flex row; pass `'auto'` to size the grid by its content there instead. | same | 4.2 | ☑ `components/DataGrid` |
| `fitColumns?` | `boolean` |  | Sizes the columns to fill the grid's width: on first render, and again whenever the grid's width changes or a column is shown or hidden. Columns keep their proportions and never pass their `minSize`/`maxSize`; built-in columns, unresizable ones and those with `meta.fit: false` keep their widths. A width the user drags stays until the next fit. Fitting adds no undo steps. | same | 4.2 | ☑ `components/FitColumns` |
| `defaultColumn?` | `Partial<GridColumnDef<TData>>` |  | Options applied to every column; each column's own definition overrides them. | same | 4.1 | ☑ `components/KeyboardNavigation` |
| `columnRenaming?` | `boolean` | `false` | Lets users rename columns: **Rename column** in the header menu, or `F2` on a header. The new title is saved with the layout and used in menus, filters and exports; the column's id doesn't change. Lock a column with `meta: { renamable: false }`. | same | 4.2 | ☑ `components/ColumnRename` |
| `selectionMode?` | `SelectionMode` | `'none'` | Row selection: none, one row, or many rows. | same | 4.4 | ☑ `components/RowSelection` |
| `checkboxSelection?` | `boolean` |  | Adds a checkbox column for selecting rows. When set to `true`, clicking a row no longer selects it. Left unset, the checkbox column shows when `selectionMode` is `'multiple'` and clicking a row still selects it. | same | 4.4 | ☑ `components/RowSelection` |
| `isRowSelectable?` | `(row: TData) => boolean` |  | Return `false` for rows the user can't select; their checkbox is disabled. Default: every row. | same | 4.4 | ☑ `components/RowSelection` |
| `cellSelection?` | `boolean` | `true` | Cell range selection (click and drag, Shift+click, Shift+arrows) and copying it. | same | 4.4 | ☑ `components/RowSelection` |
| `copyHeaders?` | `boolean` | `false` | Copying cells or rows puts the column headers on the first line. | same | 4.4 | ☑ `components/RowSelection` |
| `floatingFilters?` | `boolean` | `false` | Shows a row of filters under the column headers. | same | 4.3 | ☑ `components/Filters` |
| `filterConditions?` | `1 \| 2` | `1` | How many conditions a column's text, number or date filter can hold, joined by "and" or "or". On a server grid, use `2` only when the server handles `join` and `more`; one that ignores them applies the first condition only. | same | 4.3 | ☑ `components/FilterConditions` |
| `dateFilterPresets?` | `DateFilterPreset[]` | `['today', 'last7Days', 'thisMonth']` | The presets a date filter offers, in this order. On a server grid, offer only the ones the server knows. A filter that already uses another preset still works. | same | 4.3 | ☑ `components/DatePresets` |
| `exportDefaults?` | `Partial<ExportOptions>` |  | Options for every export: from the toolbar, the cell menu and `exportData`, whose own options win. `format` and `scope` only choose what the export menu starts with. | same | 4.6 | ☑ `components/ExportOptions` |
| `showToolbar?` | `boolean` | `true` | Shows the toolbar above the grid. Choose its controls with `toolbarControls`. | same | 4.5 | ☑ `components/ToolbarSidebarMenus` |
| `toolbarControls?` | `ToolbarControls` | `{ search: true }` | Which built-in toolbar controls show. Only search is on by default; the saved-views button follows `views`, `storage` and the sidebar's Views tab. | same | 4.5 | ☑ `components/ToolbarControls` |
| `theme?` | `ThemeInput` |  | Theme overrides for this grid. Takes precedence over a surrounding `ThemeProvider`. | same | 4.15 | ☑ `components/ThemesSolid` |
| `colorMode?` | `ColorMode` |  | Light or dark colors. Default: the surrounding `ThemeProvider`'s mode, otherwise `'light'`. | same | 4.15 | ☑ `components/ThemesSolid` |
| `locale?` | `Partial<GridLocale>` |  | Replaces some or all of the built-in English UI text. | same | 4.15 | ☑ `components/Locales`, `components/ThemesSolid` |
| `dir?` | `'ltr' \| 'rtl'` |  | Text direction. `'rtl'` mirrors the layout and the arrow keys. | same | 4.15 | ☑ `components/ThemesSolid`, `e2e/grid` |
| `classNames?` | `Partial<Record<ClassNameSlot, string>>` |  | Extra CSS classes for parts of the grid. | same | 4.15 | ☑ `components/ClassNames` |
| `sidebar?` | `SidebarOptions` |  | Sidebar settings: whether it's available, its side and its tabs. | same | 4.5 | ☑ `components/SidebarTabs` |
| `initialConfig?` | `Partial<GridConfig>` |  | Starting layout when the grid manages its own config. A config loaded from `storage` replaces it. | same | 4.7 | ☑ `components/SavedViews` |
| `config?` | `GridConfigInput` |  | Controlled layout. The grid shows this config and reports every change through `onConfigChange`; update it there. | same | 4.7 | ☑ `components/SavedViews` |
| `onConfigChange?` | `(config: GridConfig, change: ConfigChangeMeta) => void` |  | Called after every layout change (and when a stored config loads), with the new config and what changed. | same | 4.7 | ☑ `components/SavedViews` |
| `storage?` | `StorageAdapter` |  | Saves the layout and the user's views, and loads them on mount. Use it to keep the layout between visits. | same | 4.7 | ☑ `components/SavedViews` |
| `storageKey?` | `string` | `'datagrid'` | Prefix of the storage keys (`<key>:config`, `<key>:views`). Give each grid its own. | same | 4.7 | ☑ `components/SavedViews` |
| `configVersion?` | `number` | `1` | Your app's config version. Raise it when stored configs need `migrate`. | same | 4.7 | ☑ `components/SavedViews` |
| `migrate?` | `(config: Record<string, unknown>, fromVersion: number) => Partial<GridConfig>` |  | Upgrades a stored config saved under an older `configVersion`. Returns the fields to change. | same | 4.7 | ☑ `components/SavedViews` |
| `views?` | `GridView[]` |  | Built-in saved views, listed before the user's own. They are read-only. | same | 4.7 | ☑ `components/SavedViews` |
| `hotkeys?` | `HotkeysOptions` |  | Keyboard shortcut settings: turn them off, or change or disable single shortcuts. | same | 4.16 | ☑ `components/KeyboardNavigation` |
| `onRowClick?` | `(row: GridRow<TData>, event: React.MouseEvent<HTMLElement>) => void` |  | Called when a row is clicked. | `(row: GridRow<TData>, event: MouseEvent) => void` | 4.1 | ☑ `components/GridShell` |
| `onRowDoubleClick?` | `(row: GridRow<TData>, event: React.MouseEvent<HTMLElement>) => void` |  | Called when a row is double-clicked. | `(row: GridRow<TData>, event: MouseEvent) => void` | 4.1 | ☑ `components/GridShell` |
| `onCellClick?` | `(params: CellEventParams<TData>) => void` |  | Called when a cell is clicked. | same | 4.1 | ☑ `components/GridShell` |
| `onCellContextMenu?` | `(params: CellEventParams<TData>) => void` |  | Called when a cell is right-clicked. When set, the browser's own context menu is suppressed. | same | 4.5 | ☑ `components/CellMenu` |
| `onSortChange?` | `(sorting: SortItem[]) => void` |  | Called when the sorting changes, with the sorted columns in priority order. | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `onFilterChange?` | `(filters: FilterItem[], globalFilter: string) => void` |  | Called when a column filter or the quick search changes, with all column filters and the search text. | same | 4.3 | ☑ `components/FilterDraft` |
| `onColumnOrderChange?` | `(columnOrder: string[], meta: { columnId: string }) => void` |  | Called after a column is moved, with the new order of every leaf column id. | same | 4.1 | ☑ `components/ApiRenames` |
| `onColumnSizingChange?` | `(columnSizing: Record<string, number>) => void` |  | Called (debounced) after columns are resized, with every column's width. | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `onColumnPinningChange?` | `( columnPinning: { left: string[]; right: string[] }, meta: { columnIds: string[]; side: PinSide \| false }, ) => void` |  | Called after a column is pinned or unpinned, with the whole pinning and what changed. | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `onColumnVisibilityChange?` | `(visibility: Record<string, boolean>) => void` |  | Called when columns are shown or hidden, with every column's visibility. | same | 4.1 | ☑ `components/GridStatesSolid` |
| `onSelectionChange?` | `(selection: SelectionState, selectedRows: TData[]) => void` |  | Called when the selection changes, with the selection state and the selected rows. With `mode: 'all'` on the server, `selectedRows` holds only the loaded ones. | same | 4.4 | ☑ `components/RowSelection` |
| `onScrollEnd?` | `() => void` |  | Called once when the user scrolls to the last row and there are no more pages to load. | same | 4.14 | ☑ `components/GridShell` |
| `onExport?` | `(options: ExportOptions) => void` |  | Called after an export file is written, with the options used (including the resolved `scope`). | same | 4.6 | ☑ `components/ExportOptions` |
| `onRenderError?` | `(error: unknown, info: { rowId: string; columnId: string }) => void` |  | Called when a custom cell renderer throws. The cell shows an error mark instead; the rest of the grid keeps working. | same | 4.1 | ☑ `components/DataGridBehaviour` |
| `getContextMenuItems?` | `(params: ContextMenuParams<TData>) => ContextMenuItem[]` |  | Changes the items of a column's header menu. Gets the built-in items and returns the items to show. | same | 4.5 | ☑ `components/CellMenu` |
| `emptyState?` | `ReactNode` |  | Shown when there are no rows to display. | `JSX.Element` | 4.1 | ☑ `components/GridShell` |
| `loadingState?` | `ReactNode` |  | Shown instead of the built-in loading state while the first rows load. | `JSX.Element` | 4.1 | ☑ `components/GridShell` |
| `errorState?` | `(error: unknown, retry: () => void) => ReactNode` |  | Renders the error state when loading fails. `retry` loads again. | `(error: unknown, retry: () => void) => JSX.Element` | 4.1 | ☑ `components/GridShell` |
| `toolbar?` | `(defaultToolbar: ReactNode) => ReactNode` |  | Renders the toolbar. Gets the built-in toolbar, so you can wrap it, add to it or replace it. | `(defaultToolbar: JSX.Element) => JSX.Element` | 4.5 | ☑ `components/ToolbarSidebarMenus` |
| `onCellEdit?` | `(params: CellEditParams<TData>) => Promise<void> \| void` |  | Called once per changed cell. Return a Promise to show a saving state; reject to undo the change in the grid and show an error (the Error's message, or the locale's `editSaveFailed`). | same | 4.8 | ☑ `components/CellEditing` |
| `onCellsEdit?` | `(edits: CellEditParams<TData>[]) => Promise<void> \| void` |  | Called once for a batch: a paste, a range clear, an undo/redo, or a saved row. When omitted, batches call `onCellEdit` once per cell. Rejecting fails the whole batch. | same | 4.8 | ☑ `components/PasteClear`, `components/RowEditing` |
| `editMode?` | `'cell' \| 'row'` | `'cell'` | 'cell' edits one cell at a time; 'row' edits every editable cell of a row together and saves them as one batch. | same | 4.8 | ☑ `components/RowEditing` |
| `renderDetail?` | `(row: GridRow<TData>) => ReactNode` |  | Renders a detail panel under a row when it's expanded (master-detail). Adds an expand column. Ignored with `treeData`, and turns row grouping off. | `(row: GridRow<TData>) => JSX.Element` | 4.11 | ☑ `components/MasterDetail` |
| `hasDetail?` | `BivariantFn<[row: TData], boolean>` |  | Which rows have a detail panel. Other rows get no expand arrow and can't be expanded. Default: every row. | same | 4.11 | ☑ `components/MasterDetail` |
| `detailHeight?` | `'auto' \| number` | `'auto'` | Detail panel height: `'auto'` fits the content; a number fixes the height and the panel scrolls. | same | 4.11 | ☑ `components/MasterDetailSolid` |
| `detailExpandMode?` | `'single' \| 'multiple'` | `'multiple'` | `'single'` keeps at most one detail panel open. | same | 4.11 | ☑ `components/MasterDetail` |
| `onDetailExpandedChange?` | `BivariantFn<[row: TData, expanded: boolean], void>` |  | Called when a detail panel opens or closes, by the user or from code. | same | 4.11 | ☑ `components/MasterDetail` |
| `showGroupPanel?` | `boolean` |  | Shows the group panel above the headers, where users drop columns to group rows by them. | same | 4.9 | ☑ `components/RowGrouping` |
| `groupPanelSize?` | `'small' \| 'medium' \| 'large'` | `'small'` | Size of the group panel's chips, text and buttons. | same | 4.9 | ☑ `components/RowGrouping` |
| `groupPanelHeight?` | `number` | `40` | Minimum height of the group panel in pixels. Chips stay vertically centred; the panel grows if they wrap. | same | 4.9 | ☑ `components/RowGrouping` |
| `showFooterTotals?` | `boolean` |  | Shows a footer row with each column's `meta.aggregation` total over the loaded, filtered rows. | same | 4.9 | ☑ `components/ServerGrouping`, `components/GroupingSolid` |
| `showSelectionSummary?` | `boolean` |  | Shows the average, count, minimum, maximum and sum of the selected cells below the grid, once more than one is selected. Blank cells and group rows aren't counted; text only adds to the count. Needs `cellSelection`. | same | 4.4 | ☑ `components/SelectionSummary` |
| `fetchGroups?` | `FetchGroups` |  | Server grouping: loads groups level by level. With `fetchPage`, opened last-level groups load their rows through `fetchPage` with `groupKeys`. Without it, grouping a server grid groups only the loaded rows. | same | 4.9 | ☑ `components/ServerGrouping` |
| `groupDefaultExpanded?` | `number` |  | Levels of groups open at first: 0 none (default), n levels, -1 all. On the server, last-level groups never open by themselves. | same | 4.9 | ☑ `components/RowGrouping`, `components/ServerGrouping` |
| `treeData?` | `TreeDataOptions<TData>` |  | Show rows as a tree (like AG Grid's tree data). Give one of `getDataPath`, `getChildren` or `getParentId`. Not combined with `renderDetail` or row grouping. | same | 4.10 | ☑ `components/TreeData` |
| `aria-label?` | `string` |  | Accessible name of the grid. Default: the locale's `grid` text. | same | 4.1 | ☑ `components/KeyboardNavigation` |

### 2.2 Imperative API: `DataGridRef` members (31)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `getConfig` | `() => GridConfig` |  | Returns the current layout. | same | 4.7 | ☑ `components/SavedViews` |
| `setConfig` | `(config: Partial<GridConfig>) => void` |  | Applies the given layout fields; the others stay as they are. Can be undone. | same | 4.7 | ☑ `components/SavedViews` |
| `resetConfig` | `() => void` |  | Restores the starting layout (`initialConfig` and the column definitions). The sidebar stays open or closed. Can be undone. | same | 4.7 | ☑ `components/SavedViews` |
| `exportConfig` | `() => string` |  | Returns the current layout as a JSON string, e.g. to download or share. | same | 4.7 | ☑ `components/SavedViews` |
| `importConfig` | `(json: string) => void` |  | Applies a layout from `exportConfig` JSON. Invalid JSON is ignored. | same | 4.7 | ☑ `components/SavedViews` |
| `undo` | `() => void` |  | Undoes the latest edit or layout change. | same | 4.7 | ☑ `components/SavedViews` |
| `redo` | `() => void` |  | Redoes the latest undone step. | same | 4.7 | ☑ `components/SavedViews` |
| `canUndo` | `() => boolean` |  | Whether `undo` has a step to undo, as of the last render (call it after React has re-rendered). | same | 4.7 | ☑ `components/HeadlessHistory` |
| `canRedo` | `() => boolean` |  | Whether `redo` has a step to redo, as of the last render. | same | 4.7 | ☑ `components/HeadlessHistory` |
| `getSelectedRows` | `() => TData[]` |  | Returns the selected rows' data. With server data, only the loaded rows. | same | 4.4 | ☑ `components/RowSelection` |
| `getSelectionState` | `() => SelectionState` |  | Returns the selection by row id; `mode: 'all'` means every row except `excludedIds`. | same | 4.4 | ☑ `components/RowSelection` |
| `clearSelection` | `() => void` |  | Deselects every row. | same | 4.4 | ☑ `components/RowSelection` |
| `selectAll` | `(options?: { acrossPages?: boolean }) => void` |  | Selects every row. `acrossPages` (server data) selects rows that aren't loaded yet too. | same | 4.4 | ☑ `components/RowSelection` |
| `exportData` | `(options: ExportOptions) => Promise<void>` |  | Downloads a CSV or Excel file. Resolves when the file is written. | same | 4.6 | ☑ `components/ExportOptions` |
| `copySelection` | `() => Promise<string>` |  | Copies the selected cell range, or else the selected rows, or else the focused cell, as tab-separated text. Resolves with the copied text (empty when there was nothing to copy). | same | 4.4 | ☑ `components/RowSelection` |
| `autosizeColumns` | `(columnIds?: string[]) => void` |  | Fits columns to their content. Default: every resizable column. | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `sizeColumnsToFit` | `() => void` |  | Sizes the visible columns to fill the grid's width, as `fitColumns` does (records an undo step). | same | 4.2 | ☑ `components/FitColumns` |
| `setSearch` | `(text: string) => void` |  | Searches all columns, like the toolbar's search box (which shows the same text). An empty string clears it. | same | 4.3 | ☑ `components/Filters` |
| `openSidebar` | `(tab?: SidebarTab) => void` |  | Opens the sidebar on a panel. Without `tab`, it opens on the last panel shown; a tab the sidebar doesn't show opens the first one. Does nothing when the sidebar is turned off (`sidebar.enabled`). | same | 4.5 | ☑ `components/ExternalControls` |
| `closeSidebar` | `() => void` |  | Closes the sidebar. | same | 4.5 | ☑ `components/ExternalControls` |
| `openShortcuts` | `() => void` |  | Opens the keyboard shortcuts dialog. | same | 4.5 | ☑ `components/ExternalControls` |
| `views` | `ViewsApi` |  | Saved views: the list and the current view (`state`, `activeView`, `modified`) and actions (`apply`, `saveAsNew`, `saveActive`, `rename`, `duplicate`, `remove`, `setDefault`, `clearActive`). Read it again after a change; it reflects the latest render. | same | 4.7 | ☑ `components/ExternalControls` |
| `setPagination` | `(next: Partial<PaginationState>) => void` |  | Pagination: goes to a page and/or changes the page size. | same | 4.14 | ☑ `components/Pagination` |
| `scrollToRow` | `(index: number) => void` |  | Scrolls so the row at this display index is at the top. | same | 4.1 | ☑ `components/GridShell` |
| `refresh` | `() => void` |  | Server data: reloads the rows from the first page. Does nothing for client data. | same | 4.14 | ☑ `components/EditingDataModes`, `components/MasterDetail` |
| `focus` | `() => void` |  | Moves keyboard focus to the grid. | same | 4.1 | ☑ `components/GridStatesSolid` |
| `expandAll` | `() => void` |  | Opens every row group, tree parent, or detail panel (`detailExpandMode: 'multiple'` only). | same | 4.10 | ☑ `components/TreeData`, `components/EditingDataModes`, `components/MasterDetail` |
| `collapseAll` | `() => void` |  | Closes every row group, tree parent, or detail panel. | same | 4.10 | ☑ `components/TreeData`, `components/EditingDataModes`, `components/MasterDetail` |
| `setDetailExpanded` | `(rowId: string, expanded: boolean) => void` |  | Master-detail: opens or closes a row's detail panel. Respects `hasDetail` and `detailExpandMode`. | same | 4.11 | ☑ `components/MasterDetail` |
| `startEditing` | `(rowId: string, columnId: string) => void` |  | Opens the editor on a cell (cell mode) or on the cell's row (row mode). No-op when the cell isn't editable. | same | 4.8 | ☑ `components/CellEditing` |
| `stopEditing` | `(options?: { cancel?: boolean }) => void` |  | Closes the open editor: commits by default, or discards with `{ cancel: true }`. | same | 4.8 | ☑ `components/CellEditing` |

### 2.3 Column meta: `GridColumnMeta` fields (26)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `align?` | `Align` |  | Cell content alignment. Numbers default to right, text to left. | same | 4.1 | ☑ `components/DataGridBehaviour` |
| `headerAlign?` | `Align` |  | Header label alignment. Independent from `align` and from parent groups. | same | 4.1 | ☑ `components/DataGridBehaviour` |
| `label?` | `string` |  | Plain-text label used in menus, the sidebar and exports when `header` is a function. | same | 4.1 | ☑ `components/ColumnRename`, `components/MenuTexts` |
| `pinnable?` | `boolean` | `true` | Set to `false` to stop users pinning the column (header menu, sidebar, shortcut, or dragging it into a pinned area). | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `movable?` | `boolean` | `true` | Set to `false` to stop users dragging the column to a new position. Others can still be dropped next to it; use `lockPosition` to prevent that too. | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `resizable?` | `boolean` | `true` | Set to `false` to stop users resizing or autosizing the column. | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `sortable?` | `boolean` | `true` | Set to `false` to stop users sorting by the column. | same | 4.2 | ☑ `components/ColumnMoveResize` |
| `filterable?` | `boolean` | `true` | Set to `false` to hide the column's filter. | same | 4.3 | ☑ `components/Filters` |
| `filterType?` | `FilterType` |  | Which filter the column shows. Default: `'number'` or `'date'` from `dataType`, otherwise `'text'`. | same | 4.3 | ☑ `components/Filters` |
| `filterOptions?` | `ReadonlyArray<string>` |  | Static options for the set filter. Client grids derive them from data when omitted. | same | 4.3 | ☑ `components/Filters` |
| `hideable?` | `boolean` | `true` | Set to `false` to stop users hiding the column. | same | 4.5 | ☑ `components/MenuTexts` |
| `renamable?` | `boolean` |  | With `columnRenaming`, whether users can rename the column. Default: `true` when `header` is a string, `false` when it is your own component, whose content a new name replaces. | same | 4.2 | ☑ `components/ColumnRename` |
| `lockPosition?` | `boolean` |  | Keeps the column at its position: it cannot be dragged and others cannot be dropped past it. | same | 4.2 | ☑ `e2e/grid`, `components/ColumnMoveResize` |
| `exportable?` | `boolean` | `true` | Set to `false` to leave the column out of CSV/Excel exports and copied rows. | same | 4.6 | ☑ `components/ExportOptions` |
| `valueFormatter?` | `BivariantFn<[value: unknown, row: unknown], string>` |  | Formats the value for display, copy and export. | same | 4.1 | ☑ `components/KeyboardNavigation` |
| `exportValue?` | `BivariantFn<[value: unknown, row: unknown], ExportCellValue>` |  | Overrides the value written to CSV/Excel and copied. | same | 4.6 | ☑ `components/DatesAndSearch` |
| `dataType?` | `'text' \| 'number' \| 'date' \| 'boolean'` |  | Marks the value as numeric for default alignment, filters and Excel output. | same | 4.1 | ☑ `components/EditingSolid`, `components/NumberDateFilters` |
| `editable?` | `boolean \| BivariantFn<[row: unknown], boolean>` |  | Lets users edit this column's cells. A function decides per row (it gets the app's source row). Group rows, auto-created tree parents and server group rows are never editable. | same | 4.8 | ☑ `components/CellEditing` |
| `editor?` | `'text' \| 'number' \| 'select' \| 'date' \| 'checkbox' \| ComponentType<CellEditorProps>` |  | Built-in editor, or your own component. Default: from `dataType` (number → 'number', date → 'date', boolean → 'checkbox', otherwise 'text'). | `'text' \| 'number' \| 'select' \| 'date' \| 'checkbox' \| Component<CellEditorProps>` | 4.8 | ☑ `components/CellEditing` |
| `editorOptions?` | `ReadonlyArray<{ label: string; value: unknown }>` |  | Choices for the 'select' editor (also passed to custom editors as `options`). | same | 4.8 | ☑ `components/CellEditing` |
| `validate?` | `BivariantFn<[value: unknown, row: unknown], string \| null \| undefined>` |  | Returns an error message to block an edit, or null/undefined to accept it. Runs on commit and for each pasted value. | same | 4.8 | ☑ `components/CellEditing` |
| `valueParser?` | `BivariantFn<[text: string, row: unknown], unknown>` |  | Turns pasted or typed text into the column's value. Default: by editor type (numbers accept `1234.5` and the locale's format). | same | 4.8 | ☑ `components/EditingSolid` |
| `aggregation?` | `AggregationKind \| BivariantFn<[values: unknown[]], unknown>` |  | How the column is summarized in group rows, tree parents and footer totals (`showFooterTotals`): a built-in kind, or a function that gets the values and returns the summary. | same | 4.9 | ☑ `components/RowGrouping`, `components/ServerGrouping`, `components/DatesAndSearch`, `components/TreeData` |
| `headerBgColor?` | `string` |  | Background of the column's header cell: any CSS colour, such as `'#eef2ff'`, `'var(--brand-50)'` or `light-dark(…)`. | same | 4.2 | ☑ `components/ColumnColors` |
| `cellBgColor?` | `string \| BivariantFn<[value: unknown, row: unknown], string \| null \| undefined>` |  | Background of the column's cells: one CSS colour, or a function that gets the value and the app's source row and returns a colour (null or undefined for none). Applies to data rows, not group rows or footer totals. Row hover, selected rows and selected ranges still show over it. | same | 4.2 | ☑ `components/ColumnColors` |
| `fit?` | `boolean` | `true` | Set to `false` to keep the column at its own width when columns are sized to fit the grid (`fitColumns`). | same | 4.2 | ☑ `components/FitColumns` |

### 2.4 Column renderers (TanStack column definition)

| Field | React | Solid | Phase | Status |
| --- | --- | --- | --- | --- |
| `cell` | string or function returning `ReactNode`, called as a component | string or function returning `JSX.Element`; re-run through a tracked scope with a stable context (S7) | 4.1 | ☑ `contracts/cells` |
| `header` | string or function | same rule | 4.1 | ☑ `components/GridShell` |
| `meta.editor` as a component | `ComponentType<CellEditorProps>` | `Component<CellEditorProps>`; props are getters, never destructure | 4.8 | ☑ `components/EditingSolid`, `e2e/editing-solid` |

### 2.5 `CellEditorProps` (10)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | The current draft value. | same | 4.8 | ☑ `components/EditingSolid` |
| `row` | `unknown` |  | The app's source row object, without edits applied. | same | 4.8 | ☑ `components/EditingSolid` |
| `columnId` | `string` |  | Id of the column being edited. | same | 4.8 | ☑ `components/EditingSolid` |
| `onChange` | `(value: unknown) => void` |  | Updates the draft value. | same | 4.8 | ☑ `components/EditingSolid` |
| `onCommit` | `(move?: EditMove) => void` |  | Commits the current draft. `move` says where focus goes next, as Enter or Tab would. | same | 4.8 | ☑ `components/CellEditing` |
| `onCancel` | `() => void` |  | Discards the draft and closes the editor. | same | 4.8 | ☑ `components/EditingSolid` |
| `error?` | `string` |  | Validation or save error to show. | same | 4.8 | ☑ `components/EditingSolid` |
| `options?` | `ReadonlyArray<{ label: string; value: unknown }>` |  | `meta.editorOptions`, for select-like editors. | same | 4.8 | ☑ `components/EditingSolid` |
| `ariaLabel` | `string` |  | Accessible name for the input, e.g. "Edit Price". Put it on the focusable element. | same | 4.8 | ☑ `components/EditingSolid` |
| `initialText?` | `string` |  | Text that started the edit when the user typed a character; the editor should start with it. | same | 4.8 | ☑ `components/EditingSolid` |

### 2.6 `DataGridThemeProvider` props

| Prop | Solid | Phase | Status |
| --- | --- | --- | --- |
| `theme` | same | 4.15 | ☑ `components/GridShell` |
| `colorMode` | same | 4.15 | ☑ `components/GridShell` |
| `density` | same | 4.15 | ☑ `components/ThemesSolid`: never used, as in React (S24) |
| `children` | `JSX.Element` | 4.15 | ☑ `components/ThemesSolid` |

---

## 3. Headless API and option objects

`createDataGrid(() => options)` returns one object that keeps its identity. Value members are getters, so reading one in JSX, a memo or an effect tracks it; methods are stable and safe to destructure.

### 3.1 `DataGridInstance` (23)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `table` | `ReactTable<GridFeatures, TData>` |  | The underlying TanStack Table instance. | same | 3 | ☑ `unit/headlessApi` |
| `rows` | `GridRow<TData>[]` |  | The rows to render, in display order: data rows plus group rows when grouped. Collapsed rows are left out. With `pagination`, only the current page's rows. | same | 3 | ☑ `unit/headlessApi` |
| `pagination` | `GridPaginationApi \| null` |  | Pagination state and actions, or null without `pagination` (or with `fetchGroups` / `dataSource`). | same | 3 | ☑ `unit/headlessApi` |
| `config` | `GridConfig` |  | The current layout. | same | 3 | ☑ `unit/headlessApi` |
| `configApi` | `GridConfigApi` |  | Layout state and actions. Undo and redo are in `history`. | same | 3 | ☑ `unit/headlessApi` |
| `history` | `GridHistory` |  | Undo and redo for edits and layout changes, on one timeline. | same | 3 | ☑ `unit/headlessApi` |
| `columnTree` | `ColumnNode[]` |  | Column hierarchy in the current display order. | same | 3 | ☑ `unit/headlessApi` |
| `columnIndex` | `Map<string, ColumnNode>` |  | Every column and column group by id, as nodes of `columnTree`. | same | 3 | ☑ `unit/headlessApi` |
| `getColumnInfo` | `(id: string) => ColumnInfo \| undefined` |  | A column's definition details (label, meta, parent group), or undefined for an unknown id. | same | 3 | ☑ `unit/headlessApi` |
| `getLabel` | `(id: string) => string` |  | A column's plain-text label: the title the user gave it, else `meta.label`, else a string `header`, else the id. | same | 3 | ☑ `unit/headlessApi` |
| `data` | `DataState` |  | Loading state and actions for the rows. | same | 3 | ☑ `unit/headlessApi` |
| `selection` | `RowSelectionApi & { count: number \| undefined; selectedRows: () => TData[]; checkState: (id: string) => 'checked' \| 'mixed' \| 'unchecked'; }` |  | Row selection state and actions. | same | 3 | ☑ `unit/headlessApi` |
| `tree` | `(TreeState<TData> & { expandAll: () => void; collapseAll: () => void }) \| null` |  | Tree data state, or null when `treeData` isn't set. | same | 3 | ☑ `unit/headlessApi` |
| `allRowIds` | `string[]` |  | Every selectable data row id: all tree nodes, all filtered rows when grouped (collapsed ones too), else the rows. | same | 3 | ☑ `unit/headlessApi` |
| `isGroupRow` | `(row: GridRow<TData>) => boolean` |  | True for a group header row. | same | 3 | ☑ `unit/headlessApi` |
| `serverGroups` | `Omit<ServerGroupsApi<TData>, 'tree'> \| null` |  | Server grouping state (`fetchGroups` + `fetchPage` while grouped), else null. | same | 3 | ☑ `unit/headlessApi` |
| `groupingEnabled` | `boolean` |  | Row grouping is available (off with `treeData` or `renderDetail`). | same | 3 | ☑ `unit/headlessApi` |
| `grouped` | `boolean` |  | Rows are currently grouped. | same | 3 | ☑ `unit/headlessApi` |
| `actions` | `GridActions` |  | Layout actions: move, pin, align, hide, filter, sort, group and reset columns. | same | 3 | ☑ `unit/headlessApi` |
| `views` | `ViewsApi` |  | Saved views: the list, the active one, and actions to apply, save, rename or delete them. | same | 3 | ☑ `unit/headlessApi` |
| `locale` | `GridLocale` |  | The UI text in use: English merged with the `locale` option. | same | 3 | ☑ `unit/headlessApi` |
| `options` | `UseDataGridOptions<TData>` |  | The options `useDataGrid` was called with. | same | 3 | ☑ `unit/headlessApi` |
| `editing` | `GridEditingApi<TData>` |  | Cell editing state and actions. | same | 3 | ☑ `unit/headlessApi` |

### 3.2 `GridActions` (19)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `moveColumn` | `(activeId: string, overId: string) => boolean` |  | Moves a column (or column group) to where `overId` is. Returns `false` when the move isn't allowed (a locked or unmovable column, or a different parent group). | same | 3 | ☑ `unit/headlessApi` |
| `canMoveColumn` | `(id: string) => boolean` |  | Whether the user may drag this column (`movable` isn't `false` and it isn't `lockPosition`). | same | 3 | ☑ `unit/headlessApi` |
| `pinColumn` | `(id: string, side: PinSide \| false) => void` |  | Pins a column (or group) to a side, or unpins it with `false`. | same | 3 | ☑ `unit/headlessApi` |
| `cyclePin` | `(id: string) => void` |  | Steps a column's pinning: unpinned → left → right → unpinned. | same | 3 | ☑ `unit/headlessApi` |
| `getPinSide` | `(id: string) => PinSide \| false` |  | The side a column is pinned to, or `false`. | same | 3 | ☑ `unit/headlessApi` |
| `setAlign` | `(id: string, target: 'cell' \| 'header', align: Align) => void` |  | Sets a column's cell or header alignment. | same | 3 | ☑ `unit/headlessApi` |
| `getAlign` | `(id: string) => Required<AlignmentConfig>` |  | A column's current cell and header alignment, including defaults. | same | 3 | ☑ `unit/headlessApi` |
| `setVisibility` | `(ids: string[], visible: boolean) => void` |  | Shows or hides columns. Groups apply to their leaf columns; columns with `hideable: false` aren't hidden. | same | 3 | ☑ `unit/headlessApi` |
| `setColumnFilter` | `(id: string, value: ColumnFilterValue \| undefined) => void` |  | Sets a column's filter; `undefined` clears it. | same | 3 | ☑ `unit/headlessApi` |
| `clearFilters` | `() => void` |  | Clears every column filter and the quick search. | same | 3 | ☑ `unit/headlessApi` |
| `setGlobalFilter` | `(value: string) => void` |  | Sets the quick search text. | same | 3 | ☑ `unit/headlessApi` |
| `setSorting` | `(sorting: SortingState) => void` |  | Replaces the sorting. | same | 3 | ☑ `unit/headlessApi` |
| `toggleSidebar` | `(open?: boolean) => void` |  | Opens or closes the sidebar; toggles it when `open` is omitted. Not recorded for undo. | same | 3 | ☑ `unit/headlessApi` |
| `setDensity` | `(density: Density) => void` |  | Sets the row density. | same | 3 | ☑ `unit/headlessApi` |
| `setGrouping` | `(grouping: string[]) => void` |  | Sets the grouped column ids, outermost first; `[]` ungroups. | same | 3 | ☑ `unit/headlessApi` |
| `setColumnSizes` | `(sizes: Record<string, number>) => void` |  | Sets the width of the given columns, in pixels. Other columns keep theirs. | same | 3 | ☑ `unit/headlessApi` |
| `renameColumn` | `(id: string, label: string \| undefined) => void` |  | Gives a column (or column group) another title; `undefined` or an empty one restores the original. Works without `columnRenaming`, which is about the grid's own UI. Does nothing for a column that isn't renamable (`meta.renamable`). | same | 3 | ☑ `unit/headlessApi` |
| `resetColumn` | `(id: string) => void` |  | Resets a column's (or group's) title, width, visibility, alignment and pinning to the defaults. | same | 3 | ☑ `unit/headlessApi` |
| `resetColumns` | `() => void` |  | Resets the whole layout, like `ref.resetConfig()`. | same | 3 | ☑ `unit/headlessApi` |

### 3.3 `DataState` (9)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `status` | `InfiniteStatus` |  | `'loading'` for the first page, `'loadingMore'` for later ones, `'error'` after a failure. Client data is always `'success'`. | same | 3 | ☑ `unit/headlessApi` |
| `error` | `unknown` |  | The last loading error, or a falsy value. | same | 3 | ☑ `unit/headlessApi` |
| `hasNextPage` | `boolean` |  | Whether more rows can be loaded. Always `false` for client data. | same | 3 | ☑ `unit/headlessApi` |
| `isFetching` | `boolean` |  | A request is in flight. | same | 3 | ☑ `unit/headlessApi` |
| `totalCount` | `number \| undefined` |  | Total rows if known: the data length on the client, the server's `totalCount` otherwise. | same | 3 | ☑ `unit/headlessApi` |
| `isServer` | `boolean` |  | The rows come from `fetchPage` or `dataSource`. | same | 3 | ☑ `unit/headlessApi` |
| `fetchNextPage` | `() => void` |  | Loads the next page. Does nothing for client data. | same | 3 | ☑ `unit/headlessApi` |
| `retry` | `() => void` |  | Loads again after an error. | same | 3 | ☑ `unit/headlessApi` |
| `refresh` | `() => void` |  | Reloads the server rows from the first page. Does nothing for client data. | same | 3 | ☑ `unit/headlessApi` |

### 3.4 `GridEditingApi` (13)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `mode` | `'cell' \| 'row'` |  | The `editMode` in use. | same | 3 | ☑ `unit/headlessApi` |
| `active` | `{ rowId: string; columnId: string } \| null` |  | The cell whose editor has focus, or null. | same | 3 | ☑ `unit/headlessApi` |
| `activeRowId` | `string \| null` |  | Row mode: the row being edited, or null. | same | 3 | ☑ `unit/headlessApi` |
| `isEditable` | `(row: GridRow<TData>, columnId: string) => boolean` |  | Whether the user may edit this cell (`meta.editable`; never group or filler rows). | same | 3 | ☑ `unit/headlessApi` |
| `start` | `(rowId: string, columnId: string, initialText?: string) => void` |  | Opens the editor on a cell (or its row in row mode). `initialText` starts the draft with typed text. | same | 3 | ☑ `unit/headlessApi` |
| `stop` | `(options?: { cancel?: boolean }) => void` |  | Closes the editor: commits by default, or discards with `{ cancel: true }`. | same | 3 | ☑ `unit/headlessApi` |
| `commit` | `(move?: EditMove) => void` |  | Commits the draft, then moves focus as Enter or Tab would (`move`). | same | 3 | ☑ `unit/headlessApi` |
| `getDraft` | `(rowId: string, columnId: string) => unknown` |  | The draft value of a cell being edited. | same | 3 | ☑ `unit/headlessApi` |
| `setDraft` | `(rowId: string, columnId: string, value: unknown) => void` |  | Updates the draft value of a cell being edited. | same | 3 | ☑ `unit/headlessApi` |
| `getError` | `(rowId: string, columnId: string) => string \| undefined` |  | Validation or save error for a cell, if any. | same | 3 | ☑ `unit/headlessApi` |
| `getStatus` | `(rowId: string, columnId: string) => 'saving' \| 'saved' \| undefined` |  | Save state of a cell while `onCellEdit` runs (`'saving'`) and just after it succeeds (`'saved'`). | same | 3 | ☑ `unit/createDataGrid`, `components/EditingReviewFixes` |
| `paste` | `(text: string) => void` |  | Pastes TSV text at the range or focused cell, as the paste event does. | same | 3 | ☑ `unit/createDataGrid` |
| `clear` | `() => void` |  | Clears the range or focused cell, as Delete does. | same | 3 | ☑ `unit/headlessApi` |

### 3.5 `GridPaginationApi` (7)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `pageCount` | `number \| undefined` |  | Number of pages, when known (client data, or `fetchPage` returned `totalCount`). | same | 3 | ☑ `unit/headlessApi` |
| `rowCount` | `number \| undefined` |  | Rows across all pages, when known. | same | 3 | ☑ `unit/headlessApi` |
| `canPreviousPage` | `boolean` |  | Whether there is a page before this one. | same | 3 | ☑ `unit/headlessApi` |
| `canNextPage` | `boolean` |  | Whether there is a page after this one. | same | 3 | ☑ `unit/headlessApi` |
| `setPagination` | `(next: Partial<PaginationState>) => void` |  | Goes to a page and/or changes the page size. | same | 3 | ☑ `unit/headlessApi` |
| `pageIndex` | `number` |  | Zero-based page number. | same | 3 | ☑ `unit/headlessApi` |
| `pageSize` | `number` |  | Rows per page. | same | 3 | ☑ `unit/headlessApi` |

### 3.6 `GridHistory` (4)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `undo` | `() => void` |  | Undoes the latest step, an edit or a layout change. | same | 3 | ☑ `unit/headlessApi` |
| `redo` | `() => void` |  | Redoes the latest undone step. | same | 3 | ☑ `unit/headlessApi` |
| `canUndo` | `boolean` |  | Whether there is a step to undo. | same | 3 | ☑ `unit/headlessApi` |
| `canRedo` | `boolean` |  | Whether there is a step to redo. | same | 3 | ☑ `unit/headlessApi` |

### 3.7 `GridConfigApi` (6)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `config` | `GridConfig` |  | The current layout: column order, sizes, visibility, pinning, sorting, filters and more. | same | 3 | ☑ `unit/headlessApi` |
| `defaultConfig` | `GridConfig` |  | The layout `reset` returns to. | same | 3 | ☑ `unit/headlessApi` |
| `update` | `(updater: (config: GridConfig) => GridConfig, change: ConfigChangeMeta, options?: UpdateOptions) => void` |  | Changes the layout and records an undo step (unless `options.history` is false). | same | 3 | ☑ `unit/headlessApi` |
| `setConfig` | `(config: Partial<GridConfig>, source?: 'api' \| 'view' \| 'import' \| 'storage') => void` |  | Replaces part of the layout; the result is checked against the current columns. | same | 3 | ☑ `unit/headlessApi` |
| `reset` | `() => void` |  | Returns to `defaultConfig` (keeps the sidebar open or closed). | same | 3 | ☑ `unit/headlessApi` |
| `hydrated` | `boolean` |  | False until the stored config has been read (async adapters). | same | 3 | ☑ `unit/headlessApi` |

### 3.8 `RowSelectionApi` (9)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `state` | `SelectionState` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `isSelected` | `(id: string) => boolean` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `handleRowClick` | `(id: string, index: number, event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => void` |  | Click semantics: plain click selects only this row, Ctrl/Cmd toggles, Shift selects a range. | same | 3 | ☑ `unit/headlessApi` |
| `toggle` | `(id: string, index?: number, shiftKey?: boolean) => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `setRows` | `(ids: readonly string[], value: boolean) => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `selectAllAcrossPages` | `() => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `clear` | `() => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `setState` | `(state: SelectionState) => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `setAnchor` | `(index: number) => void` |  | Sets the anchor for the next Shift-click range (used by group rows, which select through `setRows`). | same | 3 | ☑ `unit/headlessApi` |

### 3.9 `ViewsApi` (11)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `state` | `ViewsState` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `activeView` | `GridView \| undefined` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `modified` | `boolean` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `apply` | `(id: string) => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `saveAsNew` | `(name: string) => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `saveActive` | `() => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `rename` | `(id: string, name: string) => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `duplicate` | `(id: string) => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `remove` | `(id: string) => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `setDefault` | `(id: string \| null) => void` |  |  | same | 3 | ☑ `unit/headlessApi` |
| `clearActive` | `() => void` |  |  | same | 3 | ☑ `unit/headlessApi` |

### 3.10 Option and event objects

**`HotkeysOptions`** (2, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `enabled?` | `boolean` | `true` | Set to `false` to turn off the grid's keyboard handling: shortcuts and arrow-key navigation. | same | 4.16 | ☑ `components/KeyboardNavigation` |
| `bindings?` | `Partial<Record<GridHotkeyAction, string \| null>>` |  | Override or disable (`null`) individual shortcuts by action id. | same | 4.16 | ☑ `components/KeyboardNavigation` |

**`SidebarOptions`** (8, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `enabled?` | `boolean` | `true` | Whether the sidebar (its button strip and its toolbar toggle) is available. It starts closed unless `initialConfig.sidebarOpen` is true. | same | 4.5 | ☑ `components/ExternalControls` |
| `position?` | `'left' \| 'right'` | `'right'` | Which side of the grid the sidebar opens on. | same | 4.5 | ☑ `components/ToolbarSidebarMenus` |
| `buttons?` | `boolean` | `true` | Shows the strip of panel buttons on the grid's edge. Set to `false` to open the panels only from your own controls, with `ref.openSidebar()` and `ref.closeSidebar()`. | same | 4.5 | ☑ `components/ExternalControls` |
| `columns?` | `boolean` |  | Shows the Columns tab. Default: on, unless `tabs` is given and leaves it out. | same | 4.5 | ☑ `components/SidebarTabs` |
| `filters?` | `boolean` |  | Shows the Filters tab. Default: off, unless `tabs` lists it. | same | 4.5 | ☑ `components/SidebarTabs` |
| `views?` | `boolean` |  | Shows the Views tab (saved views). Default: off, unless `tabs` lists it. | same | 4.5 | ☑ `components/SidebarTabs` |
| `tabs?` | `SidebarTab[]` | `['columns', 'filters', 'views']` | The order of the tabs. A tab listed here is on unless its flag is `false`; tabs turned on by a flag but not listed come after. Each tab gets a button in the sidebar's strip; with none, there is no sidebar. | same | 4.5 | ☑ `components/SidebarTabs` |
| `defaultTab?` | `SidebarTab` |  | The tab shown first. Default: the first tab shown. | same | 4.5 | ☑ `components/SidebarTabs` |

**`ToolbarControls`** (6, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `search?` | `boolean` | `true` | The quick search box. | same | 4.5 | ☑ `components/ToolbarControls` |
| `undoRedo?` | `boolean` | `false` | The undo and redo buttons. Their shortcuts work either way. | same | 4.5 | ☑ `components/ToolbarControls` |
| `density?` | `boolean` | `false` | The density picker (compact, standard, comfortable). | same | 4.5 | ☑ `components/ToolbarControls` |
| `export?` | `boolean` | `false` | The export button and menu. Its shortcut works either way. | same | 4.5 | ☑ `components/ToolbarControls` |
| `shortcuts?` | `boolean` | `false` | The keyboard shortcuts button. Its shortcut works either way. | same | 4.5 | ☑ `components/ToolbarControls` |
| `sidebarToggle?` | `boolean` |  | **Deprecated.** Does nothing since 4.6: the sidebar has its own button strip, one button per panel. Open it from your own controls with `ref.openSidebar()`. Ctrl/⌘+B still toggles it. Removed in the next major version.  | same | 4.5 | ☑ `components/ToolbarControls` |

**`TreeDataCommonOptions`** (5, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `column?` | `{ header?: string; size?: number; minSize?: number; showChildCount?: boolean; renderLabel?: (row: GridRow<TData>, label: string) => ReactNode; }` |  | The automatic tree column (id `dg-tree`). | `{ header?: string; size?: number; minSize?: number; showChildCount?: boolean; renderLabel?: (row: GridRow<TData>, label: string) => JSX.Element; }` | 4.10 | ☑ `components/TreeDataSolid` |
| `defaultExpanded?` | `number` |  | How many levels start expanded: 0 = none (default), 1 = top level, -1 = all. | same | 4.10 | ☑ `components/TreeData` |
| `isOpenByDefault?` | `(row: TData, depth: number) => boolean` |  | Decide per row whether it starts expanded. Overrides `defaultExpanded`. | same | 4.10 | ☑ `components/TreeDataSolid` |
| `excludeChildrenWhenFiltering?` | `boolean` |  | By default, when a parent matches a filter all of its children are shown. Set this to show only the children that match too (ancestors of matches are always kept). | same | 4.10 | ☑ `components/TreeDataSolid` |
| `selectDescendants?` | `boolean` |  | Selecting a parent selects all its descendants. Default true. | same | 4.10 | ☑ `components/TreeDataSolid` |

**`ExportOptions`** (8, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `format` | `ExportFormat` |  | File format. | same | 4.6 | ☑ `components/ExportOptions` |
| `scope?` | `ExportScope` |  | Which rows to export. Default: `'all'` for client data, `'loaded'` for server data. | same | 4.6 | ☑ `components/ExportOptions` |
| `fileName?` | `string` | `'export'` | File name without the extension. | same | 4.6 | ☑ `components/ExportOptions` |
| `includeHeaders?` | `boolean` | `true` | Whether the file starts with the column headers. | same | 4.6 | ☑ `components/MenuTexts` |
| `columns?` | `string[]` |  | Ids of the columns to export, in this order, hidden ones too. Default: the columns on screen. | same | 4.6 | ☑ `components/ExportOptions` |
| `csvDelimiter?` | `',' \| ';' \| '\t'` | `','` | What separates the fields of a CSV file. Excel expects `';'` where the decimal separator is a comma. | same | 4.6 | ☑ `components/ExportOptions` |
| `csvDecimal?` | `'.' \| ','` | `'.'` | Decimal separator of the numbers in a CSV file. | same | 4.6 | ☑ `components/ExportOptions` |
| `sheetName?` | `string` | `'Sheet1'` | Name of the sheet in an Excel file. Characters Excel doesn't accept become spaces, and it is cut at 31. | same | 4.6 | ☑ `components/ExportOptions` |

**`FetchPageParams`** (9, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `pageParam` | `TCursor \| undefined` |  | `undefined` for the first page, then the previous page's `nextCursor`. | same | 3 | ☑ `unit/headlessApi` |
| `pageIndex` | `number` |  | Zero-based number of the page wanted: the page shown with `pagination`, otherwise how many pages have loaded. | same | 3 | ☑ `unit/headlessApi` |
| `pageSize` | `number` |  | How many rows to return (the `pageSize` prop). | same | 3 | ☑ `unit/headlessApi` |
| `sorting` | `SortItem[]` |  | Sorted columns, in priority order. | same | 3 | ☑ `unit/headlessApi` |
| `columnFilters` | `FilterItem[]` |  | Active column filters. | same | 3 | ☑ `unit/headlessApi` |
| `globalFilter` | `string` |  | The quick search text; `''` when empty. | same | 3 | ☑ `unit/headlessApi` |
| `grouping` | `string[]` |  | Grouped column ids, outermost first. | same | 3 | ☑ `unit/headlessApi` |
| `groupKeys` | `string[]` |  | Server grouping: the path of the opened group whose rows are wanted, e.g. `['France', 'Sales']`. `[]` when the grid isn't grouped on the server. | same | 3 | ☑ `unit/headlessApi` |
| `signal` | `AbortSignal` |  | Aborted when the request is no longer needed (for example, the sort or filters changed). | same | 3 | ☑ `unit/headlessApi` |

**`FetchPageResult`** (3, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `rows` | `TData[]` |  | The page's rows. | same | 3 | ☑ `unit/headlessApi` |
| `nextCursor?` | `TCursor \| null` |  | `null` or `undefined` means there are no more pages. | same | 3 | ☑ `unit/headlessApi` |
| `totalCount?` | `number` |  | Total rows matching the current filters, if known. Shown in the footer and used to count "select all" across pages. | same | 3 | ☑ `unit/headlessApi` |

**`FetchGroupsParams`** (9, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `grouping` | `string[]` |  | Every grouped column id, in order. | same | 3 | ☑ `unit/createDataGrid` |
| `groupKeys` | `string[]` |  | Path of the parent group; `[]` for the top level. | same | 3 | ☑ `unit/createDataGrid` |
| `pageParam` | `TCursor \| undefined` |  | `undefined` for the first page of groups, then the previous page's `nextCursor`. | same | 3 | ☑ `unit/createDataGrid` |
| `pageIndex` | `number` |  | Zero-based number of the page of groups wanted: how many pages of this level have loaded. | same | 3 | ☑ `unit/createDataGrid` |
| `pageSize` | `number` |  | How many groups to return (the `pageSize` prop). | same | 3 | ☑ `unit/createDataGrid` |
| `sorting` | `SortItem[]` |  | Sorted columns, in priority order. | same | 3 | ☑ `unit/createDataGrid` |
| `columnFilters` | `FilterItem[]` |  | Active column filters. | same | 3 | ☑ `unit/createDataGrid` |
| `globalFilter` | `string` |  | The quick search text; `''` when empty. | same | 3 | ☑ `unit/createDataGrid` |
| `signal` | `AbortSignal` |  | Aborted when the request is no longer needed. | same | 3 | ☑ `unit/createDataGrid` |

**`FetchGroupsResult`** (2, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `groups` | `GroupResult[]` |  | The groups on this page. | same | 3 | ☑ `unit/createDataGrid` |
| `nextCursor?` | `TCursor \| null` |  | More groups at this level. `null` or `undefined` means there are no more. | same | 3 | ☑ `components/ServerGrouping` |

**`GroupResult`** (4, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `key` | `string` |  | Stable and unique among its siblings; sent back in `groupKeys` when the group is opened. | same | 3 | ☑ `unit/createDataGrid` |
| `value?` | `unknown` |  | Shown in the group row, formatted by the grouped column. Defaults to `key`. | same | 3 | ☑ `components/ServerGrouping` |
| `count` | `number` |  | Rows in the group, shown as "(n)". | same | 3 | ☑ `unit/createDataGrid` |
| `aggregates?` | `Record<string, unknown>` |  | Column id → aggregated value, shown in that column of the group row. | same | 3 | ☑ `components/ServerGrouping` |

**`FetchAllParams`** (5, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `sorting` | `SortItem[]` |  | Sorted columns, in priority order. | same | 3 | ☑ `components/GridStatesSolid` |
| `columnFilters` | `FilterItem[]` |  | Active column filters. | same | 3 | ☑ `components/GridStatesSolid` |
| `globalFilter` | `string` |  | The quick search text; `''` when empty. | same | 3 | ☑ `components/GridStatesSolid` |
| `signal` | `AbortSignal` |  | Aborted when the user cancels the export. | same | 3 | ☑ `components/GridStatesSolid`, `components/ToolbarSidebarMenus` |
| `onProgress` | `(loaded: number, total?: number) => void` |  | Call as rows arrive to update the export progress shown to the user. | same | 3 | ☑ `components/ToolbarSidebarMenus` |

**`ExternalDataSource`** (8, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `rows` | `TData[]` |  | Every loaded row, in order. | same | 3 | ☑ `unit/headlessApi` |
| `hasNextPage` | `boolean` |  | Whether there are more rows to load when the user scrolls near the end. | same | 3 | ☑ `unit/headlessApi` |
| `isFetching` | `boolean` |  | A request is in flight (shows the loading-more rows). | same | 3 | ☑ `unit/headlessApi` |
| `isLoading` | `boolean` |  | The first page is loading (shows the loading state). | same | 3 | ☑ `unit/headlessApi` |
| `error` | `unknown` |  | The last error, or a falsy value. A truthy value shows the error state. | same | 3 | ☑ `unit/headlessApi` |
| `fetchNextPage` | `() => void` |  | Loads the next page. Called when the user scrolls near the end. | same | 3 | ☑ `unit/headlessApi` |
| `retry` | `() => void` |  | Reloads after an error; also used by `ref.refresh()`. | same | 3 | ☑ `unit/headlessApi` |
| `totalCount?` | `number` |  | Total rows on the server, if known. | same | 3 | ☑ `unit/headlessApi` |

**`CellEventParams`** (4, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | `GridRow<TData>` |  | The row of the cell. | same | 4.1 | ☑ `components/GridShell` |
| `columnId` | `string` |  | The column id of the cell. | same | 4.1 | ☑ `components/GridShell` |
| `value` | `unknown` |  | The cell's value. | same | 4.1 | ☑ `components/GridShell` |
| `event` | `React.MouseEvent<HTMLElement>` |  | The original mouse event. | `MouseEvent` | 4.1 | ☑ `components/GridShell` |

**`CellEditParams`** (6, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | `TData` |  | The app's source row object, without edits applied. | same | 4.8 | ☑ `components/EditingCore` |
| `rowId` | `string` |  | The row's id (from `getRowId`). | same | 4.8 | ☑ `components/EditingCore` |
| `columnId` | `string` |  | The edited column's id. | same | 4.8 | ☑ `components/EditingCore` |
| `oldValue` | `unknown` |  | The value before the edit. | same | 4.8 | ☑ `components/EditingCore` |
| `newValue` | `unknown` |  | The value after the edit. | same | 4.8 | ☑ `components/EditingCore` |
| `source` | `'editor' \| 'paste' \| 'clear' \| 'undo' \| 'redo' \| 'row' \| 'fill'` |  | What caused the edit. | same | 4.8 | ☑ `components/EditingCore` |

**`RowDropEvent`** (5, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | `TData` |  | The dragged row's source object. | same | 4.12 | ☑ `components/RowDrag` |
| `rowId` | `string` |  | The dragged row's id. | same | 4.12 | ☑ `components/RowDrag` |
| `targetRow` | `TData` |  | The row it was dropped on. | same | 4.12 | ☑ `components/RowDrag` |
| `targetRowId` | `string` |  | The id of the row it was dropped on. | same | 4.12 | ☑ `components/RowDrag` |
| `position` | `'before' \| 'after' \| 'inside'` |  | Before or after the target row, or (tree data only) inside it as its last child. | same | 4.12 | ☑ `components/RowDrag` |

**`ContextMenuItem`** (6, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `string` |  | Unique id. Built-in items keep their icon and checked state when you return them with the same id. | same | 4.5 | ☑ `components/ToolbarSidebarMenus` |
| `label` | `string` |  | Text shown in the menu. | same | 4.5 | ☑ `components/CellMenu` |
| `onSelect` | `() => void` |  | Runs when the user chooses the item. | same | 4.5 | ☑ `components/CellMenu` |
| `disabled?` | `boolean` |  | Shows the item but stops it being chosen. | same | 4.5 | ☑ `components/MenuTexts` |
| `shortcut?` | `string` |  | Keyboard shortcut text shown next to the label (display only). | same | 4.5 | ☑ `components/MenuTexts` |
| `separatorBefore?` | `boolean` |  | Draws a separator line above the item. | same | 4.5 | ☑ `components/MenuTexts` |

**`ContextMenuParams`** (5, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `kind` | `'header' \| 'cell'` |  | Which menu is opening: the column header menu (`'header'`) or the cell menu (`'cell'`, with `cellContextMenu`). | same | 4.5 | ☑ `components/CellMenu` |
| `columnId` | `string` |  | The column the menu belongs to. | same | 4.5 | ☑ `components/CellMenu` |
| `row?` | `GridRow<TData>` |  | The row, for a cell menu. | same | 4.5 | ☑ `components/CellMenu` |
| `value?` | `unknown` |  | The cell's value, for a cell menu. | same | 4.5 | ☑ `components/CellMenu` |
| `defaultItems` | `ContextMenuItem[]` |  | The grid's own items. Return them (filtered, reordered or extended) to keep them. | same | 4.5 | ☑ `components/CellMenu` |

**`PaginationState`** (2, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `pageIndex` | `number` |  | Zero-based page number. | same | 3 | ☑ `unit/headlessApi` |
| `pageSize` | `number` |  | Rows per page. | same | 3 | ☑ `unit/headlessApi` |

**`GridConfig`** (14, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `version` | `number` |  | Your app's config version (`configVersion`); a stored config with an older one goes through `migrate`. | same | 3 | ☑ `unit/useGridConfig` |
| `schemaVersion?` | `number` |  | The grid's own format version, set by the grid. Stored configs without it are read as version 1 and upgraded automatically, so a grid update never needs your `migrate`. Leave it out when you build a config by hand. | same | 3 | ☑ `unit/useGridConfig` |
| `columnOrder` | `string[]` |  | Leaf column ids in display order. | same | 3 | ☑ `unit/useGridConfig` |
| `columnSizing` | `Record<string, number>` |  | Column id → width in pixels, for columns the user resized. | same | 3 | ☑ `unit/useGridConfig` |
| `columnVisibility` | `Record<string, boolean>` |  | Column id → whether it's shown. Columns not listed are shown. | same | 3 | ☑ `unit/useGridConfig` |
| `columnPinning` | `{ left: string[]; right: string[] }` |  | Column ids pinned to each side. | same | 3 | ☑ `unit/useGridConfig` |
| `sorting` | `SortItem[]` |  | Sorted columns, in priority order. | same | 3 | ☑ `unit/useGridConfig` |
| `columnFilters` | `FilterItem[]` |  | Active column filters. | same | 3 | ☑ `unit/useGridConfig` |
| `globalFilter` | `string` |  | The quick search text; `''` when empty. | same | 3 | ☑ `unit/useGridConfig` |
| `alignment` | `Record<string, AlignmentConfig>` |  | Column id → alignment the user chose. | same | 3 | ☑ `unit/useGridConfig` |
| `columnLabels?` | `Record<string, string>` |  | Column id → the title the user gave it. Left out when no column is renamed. | same | 3 | ☑ `unit/useGridConfig` |
| `grouping` | `string[]` |  | Grouped column ids, outermost first. | same | 3 | ☑ `unit/useGridConfig` |
| `sidebarOpen` | `boolean` |  | Whether the sidebar is open. | same | 3 | ☑ `unit/useGridConfig` |
| `density` | `Density` |  | Row spacing. | same | 3 | ☑ `unit/useGridConfig` |

**`StorageAdapter`** (3, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `get` | `get(key: string): string \| null \| Promise<string \| null>` |  | Returns the stored string, or `null` when there is none. | same | 3 | ☑ `unit/useGridConfig` |
| `set` | `set(key: string, value: string): void \| Promise<void>` |  | Stores a string under `key`. | same | 3 | ☑ `unit/useGridConfig` |
| `remove` | `remove(key: string): void \| Promise<void>` |  | Deletes `key`. | same | 3 | ☑ `unit/useGridConfig`: type only; the grid never calls it, as in React |

**`GridView`** (4, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `string` |  | Unique id. | same | 3 | ☑ `unit/headlessApi` |
| `name` | `string` |  | Name shown in the views list. | same | 3 | ☑ `unit/headlessApi` |
| `config` | `GridConfigInput` |  | The layout applied when the view is chosen. | same | 3 | ☑ `unit/headlessApi` |
| `readOnly?` | `boolean` |  | Built-in views passed through the `views` prop are read-only. | same | 3 | ☑ `unit/headlessApi` |

**`ViewsState`** (3, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `views` | `GridView[]` |  | Built-in views first, then the user's own. | same | 3 | ☑ `unit/headlessApi` |
| `activeViewId` | `string \| null` |  | The view currently applied, or null. | same | 3 | ☑ `unit/headlessApi` |
| `defaultViewId` | `string \| null` |  | The view applied when the grid loads, or null. | same | 3 | ☑ `unit/headlessApi` |

**`SortItem`** (2, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `string` |  | The column id. | same | 3 | ☑ `unit/headlessApi` |
| `desc` | `boolean` |  | `true` sorts descending, `false` ascending. | same | 3 | ☑ `unit/headlessApi` |

**`FilterItem`** (2, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `string` |  | The column id. | same | 3 | ☑ `unit/headlessApi` |
| `value` | `ColumnFilterValue` |  | The filter, e.g. `{ kind: 'text', op: 'contains', value: 'ada' }`. | same | 3 | ☑ `unit/headlessApi` |

**`AlignmentConfig`** (2, `src/types.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `align?` | `Align` |  | Cell content alignment. | same | 3 | ☑ `unit/headlessApi` |
| `headerAlign?` | `Align` |  | Header label alignment. | same | 3 | ☑ `unit/headlessApi` |

**`UpdateOptions`** (2, `src/features/persistence/useGridConfig.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `history?` | `boolean` |  | Skip the undo history (e.g. transient state). | same | 3 | ☑ `unit/useGridConfig` |
| `coalesceKey?` | `string` |  | Consecutive updates with the same key within 1s form one undo step (e.g. a resize drag). | same | 3 | ☑ `unit/useGridConfig` |

**`ColumnNode`** (4, `@gridwise/core`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `parentId` | `string \| null` |  |  | same | 2 | ☑ `types/exports` |
| `depth` | `number` |  |  | same | 2 | ☑ `types/exports` |
| `children` | `ColumnNode[]` |  |  | same | 2 | ☑ `types/exports` |

**`ColumnInfo`** (6, `src/core/columns.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  | same | 3 | ☑ `unit/columns` |
| `label` | `string` |  |  | same | 3 | ☑ `unit/columns` |
| `meta` | `GridColumnMeta` |  |  | same | 3 | ☑ `unit/columns` |
| `isGroup` | `boolean` |  |  | same | 3 | ☑ `unit/columns` |
| `parentId` | `string \| null` |  |  | same | 3 | ☑ `unit/columns` |
| `def` | `ColumnDefShape` |  |  | same | 3 | ☑ `unit/columns` |

**`TreeState`** (5, `src/features/tree/useTreeData.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `model` | `TreeModel<TData>` |  |  | same | 3 | ☑ `unit/createDataGrid` |
| `visible` | `VisibleTree<TData>` |  |  | same | 3 | ☑ `unit/createDataGrid` |
| `idOf` | `(row: TData) => string` |  | Row id of any node, including filler rows. | same | 3 | ☑ `unit/createDataGrid` |
| `nodeById` | `Map<string, TData>` |  |  | same | 3 | ☑ `unit/createDataGrid` |
| `allIds` | `string[]` |  |  | same | 3 | ☑ `unit/createDataGrid` |

**`DataQuery`** (4, `src/features/infinite/useInfiniteRows.ts`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `sorting` | `SortItem[]` |  |  | same | 3 | ☑ `unit/useInfiniteRows` |
| `columnFilters` | `FilterItem[]` |  |  | same | 3 | ☑ `unit/useInfiniteRows` |
| `globalFilter` | `string` |  |  | same | 3 | ☑ `unit/useInfiniteRows` |
| `grouping` | `string[]` |  |  | same | 3 | ☑ `unit/useInfiniteRows` |

**`GridTheme`** (4, `@gridwise/core`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `name` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `light` | `GridTokens` |  |  | same | 2 | ☑ `types/exports` |
| `dark` | `GridTokens` |  |  | same | 2 | ☑ `types/exports` |
| `density` | `Record<Density, DensityTokens>` |  |  | same | 2 | ☑ `types/exports` |

**`GridTokens`** (26, `@gridwise/core`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `bg` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `headerBg` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `headerText` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `border` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `rowHover` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `rowSelected` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `rowStripe` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `rangeBg` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `rangeBorder` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `text` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `textMuted` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `accent` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `accentText` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `danger` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `radius` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `font` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `fontSize` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `headerFontWeight` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `pinnedShadow` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `focusRing` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `menuBg` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `menuShadow` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `inputBg` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `inputBorder` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `overlayBg` | `string` |  |  | same | 2 | ☑ `types/exports` |
| `skeleton` | `string` |  |  | same | 2 | ☑ `types/exports` |

**`DensityTokens`** (3, `@gridwise/core`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `rowHeight` | `number` |  |  | same | 2 | ☑ `types/exports` |
| `headerHeight` | `number` |  |  | same | 2 | ☑ `types/exports` |
| `cellPaddingX` | `number` |  |  | same | 2 | ☑ `types/exports` |

**`TextFilterValue`** (5, `@gridwise/core`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `kind` | `'text'` |  |  | same | 2 | ☑ `types/exports` |
| `join?` | `FilterJoin` |  | How the conditions are joined. Only with `more`. | same | 2 | ☑ `types/exports` |
| `more?` | `TextFilterCondition[]` |  | Conditions after the first one. | same | 2 | ☑ `types/exports` |
| `op` | `TextFilterOp` |  |  | same | 2 | ☑ `types/exports` |
| `value?` | `string` |  |  | same | 2 | ☑ `types/exports` |

**`NumberFilterValue`** (6, `@gridwise/core`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `kind` | `'number'` |  |  | same | 2 | ☑ `types/exports` |
| `join?` | `FilterJoin` |  | How the conditions are joined. Only with `more`. | same | 2 | ☑ `types/exports` |
| `more?` | `NumberFilterCondition[]` |  | Conditions after the first one. | same | 2 | ☑ `types/exports` |
| `op` | `NumberFilterOp` |  |  | same | 2 | ☑ `types/exports` |
| `value?` | `number` |  |  | same | 2 | ☑ `types/exports` |
| `valueTo?` | `number` |  |  | same | 2 | ☑ `types/exports` |

**`DateFilterValue`** (6, `@gridwise/core`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `kind` | `'date'` |  |  | same | 2 | ☑ `types/exports` |
| `join?` | `FilterJoin` |  | How the conditions are joined. Only with `more`. | same | 2 | ☑ `types/exports` |
| `more?` | `DateFilterCondition[]` |  | Conditions after the first one. | same | 2 | ☑ `types/exports` |
| `op` | `DateFilterOp` |  |  | same | 2 | ☑ `types/exports` |
| `value?` | `string` |  | ISO date string `YYYY-MM-DD`. | same | 2 | ☑ `types/exports` |
| `valueTo?` | `string` |  |  | same | 2 | ☑ `types/exports` |

**`SetFilterValue`** (2, `@gridwise/core`)

| Member | React type | Default | What it does (React's JSDoc) | Solid type | Phase | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `kind` | `'set'` |  |  | same | 2 | ☑ `types/exports` |
| `values` | `string[]` |  |  | same | 2 | ☑ `types/exports` |

`TreeDataOptions` is the union of `TreeDataCommonOptions` with one of `getDataPath`, `getChildren` or `getParentId`. `ConfigChangeMeta` has 14 `type`s, all kept.

### 3.11 Contexts

| React context | Solid | Phase | Status |
| --- | --- | --- | --- |
| `ThemeContext` (`theme/ThemeProvider.tsx`) | `createContext`; value made of getters, so a provider's changed props reach grids below it | 4.15 | ☑ `components/ThemesSolid` |
| `LocaleContext` (`features/i18n/LocaleProvider.tsx`) | `createContext` holding an accessor of the merged locale | 4.15 | ☑ `components/Locales`, `components/ThemesSolid` |
| `GridUiContext` (`components/GridContext.tsx`) | `createContext`; members are getters over signals and memos; `useGridUi()` throws outside a grid | 4.1 | ☑ `components/GridStatesSolid` |

---

## 4. Locale keys (`GridLocale`, 195)

The strings live in `@gridwise/core` with the six ready-made languages (`en`, `de`, `fr`, `es`, `ja`, `ar`) and are never copied. A row is ticked when a test renders the string from the locale.

| Key | English | Phase | Status |
| --- | --- | --- | --- |
| `code` | en-US | 4.1 | ☑ `components/Locales` |
| `grid` | Data grid | 4.1 | ☑ `components/ThemesSolid` |
| `loading` | Loading… | 4.1 | ☑ `components/GridStatesSolid` |
| `loadingMore` | Loading more rows… | 4.1 | ☑ `components/GridStatesSolid` |
| `noRows` | No rows to show | 4.1 | ☑ `components/KeyboardNavigation` |
| `noRowsFiltered` | No rows match the current filters | 4.3 | ☑ `components/GridStatesSolid` |
| `error` | Could not load data | 4.1 | ☑ `components/GridStatesSolid` |
| `retry` | Retry | 4.1 | ☑ `components/GridShell` |
| `endOfData` | End of data | 4.1 | ☑ `components/GridShell` |
| `rowsCount` | *function of 2 arguments* | 4.1 | ☑ `components/GridShell` |
| `renderError` | Error | 4.1 | ☑ `components/DataGridBehaviour` |
| `search` | Search | 4.3 | ☑ `components/Filters` |
| `searchPlaceholder` | Search all columns… | 4.5 | ☑ `components/MenuTexts` |
| `clearSearch` | Clear search | 4.3 | ☑ `components/Filters` |
| `export` | Export | 4.6 | ☑ `components/MenuTexts` |
| `exportCsv` | Export CSV | 4.6 | ☑ `components/MenuTexts` |
| `exportExcel` | Export Excel (.xlsx) | 4.6 | ☑ `components/MenuTexts` |
| `exportScope` | Rows to export | 4.6 | ☑ `components/MenuTexts` |
| `exportScopeSelected` | Selected rows | 4.6 | ☑ `components/MenuTexts` |
| `exportScopeLoaded` | Loaded rows | 4.6 | ☑ `components/MenuTexts` |
| `exportScopeAll` | All rows | 4.6 | ☑ `components/MenuTexts` |
| `exportProgress` | *function of 2 arguments* | 4.6 | ☑ `components/MenuTexts` |
| `cancel` | Cancel | 4.1 | ☑ `components/ToolbarSidebarMenus` |
| `density` | Density | 4.5 | ☑ `components/MenuTexts` |
| `densityCompact` | Compact | 4.5 | ☑ `components/MenuTexts` |
| `densityStandard` | Standard | 4.5 | ☑ `components/MenuTexts` |
| `densityComfortable` | Comfortable | 4.5 | ☑ `components/MenuTexts` |
| `toggleSidebar` | Toggle sidebar | 4.5 | ☑ `components/ToolbarControls` |
| `shortcuts` | Keyboard shortcuts | 4.5 | ☑ `components/MenuTexts` |
| `undo` | Undo | 4.5 | ☑ `components/MenuTexts` |
| `redo` | Redo | 4.5 | ☑ `components/MenuTexts` |
| `sortAscending` | Sort ascending | 4.5 | ☑ `components/MenuTexts` |
| `sortDescending` | Sort descending | 4.5 | ☑ `components/MenuTexts` |
| `clearSort` | Clear sort | 4.5 | ☑ `components/MenuTexts` |
| `filter` | Filter | 4.3 | ☑ `components/Filters` |
| `clearFilter` | Clear filter | 4.3 | ☑ `components/Filters` |
| `clearAllFilters` | Clear all filters | 4.3 | ☑ `components/Filters` |
| `activeFilters` | Active filters | 4.3 | ☑ `components/Filters` |
| `pinLeft` | Pin left | 4.5 | ☑ `components/MenuTexts` |
| `pinRight` | Pin right | 4.5 | ☑ `components/MenuTexts` |
| `unpin` | Unpin | 4.5 | ☑ `components/MenuTexts` |
| `alignLeft` | Align left | 4.5 | ☑ `components/MenuTexts` |
| `alignCenter` | Align center | 4.5 | ☑ `components/MenuTexts` |
| `alignRight` | Align right | 4.5 | ☑ `components/MenuTexts` |
| `cellAlignment` | Cell alignment | 4.5 | ☑ `components/MenuTexts` |
| `headerAlignment` | Header alignment | 4.5 | ☑ `components/MenuTexts` |
| `autosizeColumn` | Autosize this column | 4.5 | ☑ `components/MenuTexts` |
| `autosizeAll` | Autosize all columns | 4.5 | ☑ `components/MenuTexts` |
| `sizeColumnsToFit` | Size columns to fit | 4.5 | ☑ `components/MenuTexts` |
| `hideColumn` | Hide column | 4.5 | ☑ `components/MenuTexts` |
| `renameColumn` | Rename column | 4.5 | ☑ `components/MenuTexts` |
| `columnName` | *function of 1 argument* | 4.5 | ☑ `components/ColumnRename` |
| `resetColumn` | Reset this column | 4.5 | ☑ `components/MenuTexts` |
| `resetColumns` | Reset columns | 4.5 | ☑ `components/MenuTexts` |
| `columnMenu` | *function of 1 argument* | 4.5 | ☑ `components/MenuTexts` |
| `resizeColumn` | *function of 1 argument* | 4.5 | ☑ `components/ColumnMoveResize` |
| `dragColumn` | *function of 1 argument* | 4.5 | ☑ `components/MenuTexts` |
| `groupBy` | Group by this column | 4.9 | ☑ `components/RowGrouping` |
| `ungroup` | Ungroup | 4.9 | ☑ `components/RowGrouping` |
| `filterContains` | Contains | 4.3 | ☑ `components/FilterDraft` |
| `filterNotContains` | Does not contain | 4.3 | ☑ `components/Filters` |
| `filterEquals` | Equals | 4.3 | ☑ `components/NumberDateFilters` |
| `filterStartsWith` | Starts with | 4.3 | ☑ `components/FilterDraft` |
| `filterEndsWith` | Ends with | 4.3 | ☑ `components/Filters` |
| `filterBlank` | Blank | 4.3 | ☑ `components/NumberDateFilters` |
| `filterNotBlank` | Not blank | 4.3 | ☑ `components/DatePresets` |
| `filterNotEquals` | Not equal | 4.3 | ☑ `components/Filters` |
| `filterLessThan` | Less than | 4.3 | ☑ `components/Filters` |
| `filterLessThanOrEqual` | Less than or equal | 4.3 | ☑ `components/Filters` |
| `filterGreaterThan` | Greater than | 4.3 | ☑ `components/Filters` |
| `filterGreaterThanOrEqual` | Greater than or equal | 4.3 | ☑ `components/Filters` |
| `filterBetween` | Between | 4.3 | ☑ `components/DatePresets` |
| `filterOn` | On | 4.3 | ☑ `components/DatePresets` |
| `filterBefore` | Before | 4.3 | ☑ `components/DatePresets` |
| `filterAfter` | After | 4.3 | ☑ `components/DatePresets` |
| `filterToday` | Today | 4.3 | ☑ `components/DatePresets` |
| `filterLast7Days` | Last 7 days | 4.3 | ☑ `components/DatePresets` |
| `filterThisMonth` | This month | 4.3 | ☑ `components/DatePresets` |
| `filterYesterday` | Yesterday | 4.3 | ☑ `components/Filters` |
| `filterLast30Days` | Last 30 days | 4.3 | ☑ `components/Filters` |
| `filterLastMonth` | Last month | 4.3 | ☑ `components/DatePresets` |
| `filterThisQuarter` | This quarter | 4.3 | ☑ `components/Filters` |
| `filterThisYear` | This year | 4.3 | ☑ `components/Filters` |
| `filterLastYear` | Last year | 4.3 | ☑ `components/DatePresets` |
| `filterValue` | Value | 4.3 | ☑ `components/Filters` |
| `filterValueTo` | To | 4.3 | ☑ `components/FilterConditions` |
| `filterOperator` | Condition | 4.3 | ☑ `components/Filters` |
| `filterSearchValues` | Search values… | 4.3 | ☑ `components/Filters` |
| `filterSelectAll` | (Select all) | 4.3 | ☑ `components/Filters` |
| `filterAnd` | And | 4.3 | ☑ `components/FilterConditions` |
| `filterOr` | Or | 4.3 | ☑ `components/FilterConditions` |
| `filterJoin` | Combine conditions | 4.3 | ☑ `components/FilterConditions` |
| `filterRemoveCondition` | Remove condition | 4.3 | ☑ `components/FilterConditions` |
| `filterConditionNumber` | *function of 1 argument* | 4.3 | ☑ `components/FilterConditions` |
| `filterJoined` | *function of 3 arguments* | 4.3 | ☑ `unit/describeFilter` |
| `apply` | Apply | 4.1 | ☑ — React doesn't show it either; type only |
| `reset` | Reset | 4.1 | ☑ — React doesn't show it either; type only |
| `selectRow` | Select row | 4.4 | ☑ `components/RowSelection` |
| `selectAllRows` | Select all rows | 4.4 | ☑ `components/RowSelection` |
| `selectAllAcrossPages` | *function of 1 argument* | 4.14 | ☑ `components/RowSelection` |
| `allRowsSelected` | *function of 1 argument* | 4.4 | ☑ `components/RowSelection` |
| `rowsSelected` | *function of 1 argument* | 4.4 | ☑ `components/RowSelection` |
| `clearSelection` | Clear selection | 4.4 | ☑ `components/RowSelection` |
| `columns` | Columns | 4.5 | ☑ `components/MenuTexts` |
| `filters` | Filters | 4.5 | ☑ `components/MenuTexts` |
| `views` | Views | 4.7 | ☑ `components/SavedViews` |
| `searchColumns` | Search columns… | 4.5 | ☑ `components/MenuTexts` |
| `noFilterableColumns` | No filterable columns | 4.5 | ☑ `components/MenuTexts` |
| `showColumn` | *function of 1 argument* | 4.5 | ☑ `components/MenuTexts` |
| `pin` | Pin | 4.5 | ☑ `components/MenuTexts` |
| `alignment` | Alignment | 4.5 | ☑ `components/MenuTexts` |
| `viewName` | View name | 4.7 | ☑ `components/SavedViews` |
| `saveView` | Save | 4.7 | ☑ `components/SavedViews` |
| `saveAsNewView` | Save as new view | 4.7 | ☑ `components/SavedViews` |
| `renameView` | Rename | 4.7 | ☑ `components/SavedViews` |
| `duplicateView` | Duplicate | 4.7 | ☑ `components/SavedViews` |
| `deleteView` | Delete | 4.7 | ☑ `components/SavedViews` |
| `setDefaultView` | Set as default | 4.7 | ☑ `components/SavedViews` |
| `defaultView` | Default | 4.7 | ☑ `components/SavedViews` |
| `viewModified` | Modified | 4.7 | ☑ `components/SavedViews` |
| `noView` | No view | 4.7 | ☑ `components/SavedViews` |
| `builtIn` | Built-in | 4.1 | ☑ `components/ViewsPanel` |
| `copySuffix` | copy | 4.7 | ☑ `components/SavedViews` |
| `newViewName` | My view | 4.7 | ☑ `components/SavedViews` |
| `shortcutsTitle` | Keyboard shortcuts | 4.5 | ☑ `components/MenuTexts` |
| `close` | Close | 4.5 | ☑ `components/MenuTexts` |
| `shortcutLabels` | *object, 25 entries* | 4.5 | ☑ `components/MenuTexts` |
| `edit` | Edit | 4.8 | ☑ — React doesn't show it either; type only |
| `invalidValue` | Invalid value | 4.8 | ☑ `components/EditingSolid` |
| `editCell` | *function of 1 argument* | 4.8 | ☑ `components/EditingSolid` |
| `editSaving` | Saving… | 4.8 | ☑ `components/EditingSolid` |
| `editSaveFailed` | Couldn't save this change | 4.8 | ☑ `components/EditingSolid` |
| `editInvalid` | *function of 1 argument* | 4.8 | ☑ `components/EditingSolid` |
| `pasteSkipped` | *function of 1 argument* | 4.8 | ☑ `components/EditingSolid` |
| `cellsCleared` | *function of 1 argument* | 4.8 | ☑ `components/EditingSolid` |
| `cellsFilled` | *function of 1 argument* | 4.8 | ☑ `components/EditingSolid` |
| `rowDragHandle` | Drag to move row | 4.12 | ☑ `components/RowDrag` |
| `rowDragStart` | *function of 1 argument* | 4.12 | ☑ `components/RowDrag` |
| `rowDragOver` | *function of 3 arguments* | 4.12 | ☑ `components/RowDrag` |
| `rowDrop` | *function of 3 arguments* | 4.12 | ☑ `components/RowDrag` |
| `rowDragCancel` | *function of 1 argument* | 4.12 | ☑ `components/RowDrag` |
| `expandRow` | Expand row | 4.1 | ☑ `components/MasterDetail`, `components/RowGrouping` |
| `detailColumn` | Details | 4.11 | ☑ `components/MasterDetailSolid` |
| `detailPanel` | *function of 1 argument* | 4.11 | ☑ `components/MasterDetail` |
| `collapseRow` | Collapse row | 4.1 | ☑ `components/MasterDetail`, `components/RowGrouping` |
| `treeColumn` | Group | 4.10 | ☑ `components/TreeData` |
| `expandAll` | Expand all | 4.10 | ☑ `components/TreeDataSolid` |
| `collapseAll` | Collapse all | 4.10 | ☑ `components/TreeDataSolid` |
| `groupPanelPlaceholder` | Drag a column header here to group by it | 4.9 | ☑ `components/RowGrouping` |
| `total` | Total | 4.9 | ☑ `components/GroupingSolid`, `e2e/grouping` |
| `groupRowCount` | *function of 1 argument* | 4.9 | ☑ `components/ServerGrouping` |
| `selectionAverage` | *function of 1 argument* | 4.4 | ☑ `components/SelectionSummary` |
| `selectionCount` | *function of 1 argument* | 4.4 | ☑ `components/SelectionSummary` |
| `selectionMin` | *function of 1 argument* | 4.4 | ☑ `components/SelectionSummary` |
| `selectionMax` | *function of 1 argument* | 4.4 | ☑ `components/SelectionSummary` |
| `selectionSum` | *function of 1 argument* | 4.4 | ☑ `components/SelectionSummary` |
| `groupBlank` | (Blank) | 4.9 | ☑ `components/RowGrouping`, `components/ServerGrouping` |
| `groupLoadError` | Couldn't load this group. | 4.9 | ☑ `components/ServerGrouping` |
| `copy` | Copy | 4.5 | ☑ `components/MenuTexts` |
| `copyWithHeaders` | Copy with headers | 4.5 | ☑ `components/MenuTexts` |
| `filterByValue` | *function of 1 argument* | 4.5 | ☑ `components/MenuTexts` |
| `pagination` | Pagination | 4.14 | ☑ `components/Pagination` |
| `rowsPerPage` | Rows per page | 4.14 | ☑ `components/Pagination` |
| `firstPage` | First page | 4.14 | ☑ `components/Pagination` |
| `previousPage` | Previous page | 4.14 | ☑ `components/Pagination` |
| `nextPage` | Next page | 4.14 | ☑ `components/Pagination` |
| `lastPage` | Last page | 4.14 | ☑ `components/Pagination` |
| `pageStatus` | *function of 2 arguments* | 4.14 | ☑ `components/Pagination` |
| `pageRange` | *function of 3 arguments* | 4.14 | ☑ `components/Pagination` |
| `serverCursorStuck` | The server returned the same page again. | 4.1 | ☑ `components/InfiniteCursor` |
| `rowGroups` | Row groups | 4.9 | ☑ `components/RowGrouping` |
| `rowGroupsEmpty` | Use a column's menu to group by it | 4.9 | ☑ `components/RowGrouping` |
| `moveGroupUp` | Move group up | 4.9 | ☑ `e2e/grouping-solid` |
| `moveGroupDown` | Move group down | 4.9 | ☑ `components/RowGrouping` |
| `groupByColumn` | *function of 1 argument* | 4.9 | ☑ `components/RowGrouping` |
| `groupChipRoleDescription` | row group | 4.9 | ☑ `components/RowGrouping` |
| `groupChipInstructions` | To move a row group, press Space. Use the arrow keys to move it, then press Space or Enter to drop it, or Escape to cancel. | 4.9 | ☑ `components/GroupingSolid` |
| `groupChipPickedUp` | *function of 1 argument* | 4.9 | ☑ `e2e/grouping-solid` |
| `groupChipMoved` | *function of 3 arguments* | 4.9 | ☑ `e2e/grouping-solid` |
| `groupChipOutside` | *function of 1 argument* | 4.9 | ☑ `e2e/grouping-solid` |
| `groupChipDropped` | *function of 3 arguments* | 4.9 | ☑ `e2e/grouping-solid` |
| `groupChipRemoved` | *function of 1 argument* | 4.9 | ☑ `e2e/grouping-solid` |
| `groupChipCancelled` | *function of 1 argument* | 4.9 | ☑ `e2e/grouping-solid` |
| `columnHeaderRoleDescription` | sortable column header | 4.5 | ☑ `e2e/column-drag` |
| `columnItemRoleDescription` | sortable | 4.5 | ☑ `components/MenuTexts` |
| `columnDragInstructions` | To pick up a column, press Space. Use the arrow keys to move it within its group, then press Space or Enter to drop it, or Escape to cancel. | 4.5 | ☑ `components/ColumnMoveResize` |
| `columnDragPickedUp` | *function of 1 argument* | 4.5 | ☑ `e2e/column-drag` |
| `columnDragOver` | *function of 2 arguments* | 4.5 | ☑ `e2e/column-drag` |
| `columnDragOverGroupPanel` | *function of 1 argument* | 4.9 | ☑ `e2e/grouping-solid` |
| `columnDragOutsideGroup` | *function of 1 argument* | 4.9 | ◐ text in place; no drag reaches it, here or in React: only siblings and the panel are drop targets |
| `columnDragNoTarget` | *function of 1 argument* | 4.9 | ◐ text in place; no drag reaches it, here or in React: only siblings and the panel are drop targets |
| `columnDropped` | *function of 2 arguments* | 4.5 | ☑ `e2e/column-drag` |
| `columnDroppedOnGroupPanel` | *function of 1 argument* | 4.9 | ☑ `e2e/grouping` |
| `columnDropCancelled` | Drop cancelled. | 4.9 | ◐ text in place; no drag reaches it, here or in React: only siblings and the panel are drop targets |
| `columnDragCancelled` | *function of 1 argument* | 4.5 | ☑ `e2e/column-drag` |

---

## 5. Styling

### 5.1 CSS variables (29, written on the grid root by core's `themeToCssVars`)

| Variable | Phase | Status |
| --- | --- | --- |
| `--dg-accent` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-accent-text` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-bg` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-border` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-cell-px` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-danger` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-focus-ring` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-font` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-font-size` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-header-bg` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-header-font-weight` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-header-height` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-header-text` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-input-bg` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-input-border` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-menu-bg` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-menu-shadow` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-overlay-bg` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-pinned-shadow` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-radius` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-range-bg` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-range-border` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-row-height` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-row-hover` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-row-selected` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-row-stripe` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-skeleton` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-text` | 4.15 | ☑ `components/ThemesSolid` |
| `--dg-text-muted` | 4.15 | ☑ `components/ThemesSolid` |

`--dg-cell-bg` is internal: a cell sets it for `cellBgColor`, and the stylesheet reads it under hover, selection and range (4.2).

### 5.2 `classNames` slots (16)

| Slot | Phase | Status |
| --- | --- | --- |
| `root` | 4.1 | ☑ `components/KeyboardNavigation` |
| `toolbar` | 4.5 | ☑ `components/ClassNames` |
| `header` | 4.1 | ☑ `components/KeyboardNavigation` |
| `headerCell` | 4.1 | ☑ `components/KeyboardNavigation` |
| `filterCell` | 4.3 | ☑ `components/ClassNames` |
| `body` | 4.1 | ☑ `components/KeyboardNavigation` |
| `row` | 4.1 | ☑ `components/KeyboardNavigation` |
| `cell` | 4.1 | ☑ `contracts/cells` |
| `sidebar` | 4.5 | ☑ `components/ClassNames` |
| `menu` | 4.5 | ☑ `components/ClassNames` |
| `overlay` | 4.1 | ☑ `components/KeyboardNavigation` |
| `editor` | 4.8 | ☑ `components/EditingSolid` |
| `pager` | 4.14 | ☑ `components/Pagination` |
| `pinnedRow` | 4.13 | ☑ `components/PinnedRows` |
| `rowDragHandle` | 4.12 | ☑ `components/RowDragSolid` |
| `fillHandle` | 4.8 | ☑ `components/EditingSolid` |

### 5.3 Stylesheet, classes and data attributes

| Item | Solid | Phase | Status |
| --- | --- | --- | --- |
| `src/styles.css`: Tailwind v4, layers `theme, base, components, utilities`, no preflight, `@custom-variant dark` on `[data-dg-mode="dark"]` | drift-tracked copy; only the package name in the header changes | 2 | ☑ `check:drift` |
| Component classes: `.dg-cell` `.dg-edit-msg` `.dg-editor` `.dg-editor-wrap` `.dg-group-chip` `.dg-pinned-end` `.dg-pinned-start` `.dg-root` `.dg-row` `.dg-skeleton` `.dg-sr` | same | 4.1–4.16 | ☑ `unit/markupParity` |
| Utility class strings in the markup | same strings in `class`; compared file by file with a recording of React's markup (S22) | 4.1–4.16 | ☑ `unit/markupParity` |
| Data attributes (34): `data-bg` `data-col-id` `data-dg-density` `data-dg-detail` `data-dg-drag-handle` `data-dg-drag-preview` `data-dg-fill-handle` `data-dg-group-chip` `data-dg-group-chip-preview` `data-dg-group-panel` `data-dg-mode` `data-dg-sidebar` `data-dg-sidebar-strip` `data-dg-sidebar-title` `data-dg-size` `data-dg-sticky` `data-dg-theme` `data-dragging` `data-drop` `data-edge-bottom` `data-edge-end` `data-edge-start` `data-edge-top` `data-edit-error` `data-edit-status` `data-editing` `data-fill` `data-focused` `data-header-group` `data-index` `data-pinned` `data-range` `data-resizing` `data-row-id` | same | 4.1–4.16 | ☑ `unit/markupParity` |
| Numeric inline styles | React adds `px`; Solid doesn't, so every length has its unit | 4.1–4.16 | ☑ `components/GridStatesSolid` |
| No `class` or `style` prop on `<DataGrid>` | same as React: `classNames.root` | 4.1 | ☑ `components/ClassNames` |

---

## 6. Hotkeys

### 6.1 Configurable shortcuts (`GridHotkeyAction`, 18)

Registered with `@tanstack/solid-hotkeys` 0.25.3, with the grid's own element as `target`, `ignoreInputs: true`, `conflictBehavior: 'allow'`. Each needs a test of its default, an override, `null`, and `enabled: false`.

| Action | Default | Phase | Status |
| --- | --- | --- | --- |
| `copy` | `Mod+C` | 4.4 | ☑ `components/RowSelection` |
| `paste` | `Mod+V` | 4.8 | ☑ `components/PasteClear` |
| `selectAll` | `Mod+A` | 4.4 | ☑ `components/RowSelection` |
| `toggleRowSelection` | `Space` | 4.4 | ☑ `components/KeyboardNavigation` |
| `focusSearch` | `Mod+F` | 4.5 | ☑ `components/MenuTexts` |
| `openFilter` | `Alt+ArrowDown` | 4.3 | ☑ `components/Filters` |
| `alignLeft` | `Mod+Shift+L` | 4.16 | ☑ `components/KeyboardNavigation` |
| `alignCenter` | `Mod+Shift+C` | 4.16 | ☑ `components/KeyboardNavigation` |
| `alignRight` | `Mod+Shift+R` | 4.16 | ☑ `components/KeyboardNavigation` |
| `cyclePin` | `Mod+Shift+P` | 4.16 | ☑ `components/KeyboardNavigation` |
| `toggleSidebar` | `Mod+B` | 4.5 | ☑ `components/SidebarTabs` |
| `undo` | `Mod+Z` | 4.7 | ☑ `components/SavedViews` |
| `redo` | `Mod+Shift+Z` | 4.7 | ☑ `components/SavedViews` |
| `export` | `Mod+E` | 4.6 | ☑ `components/ToolbarControls` |
| `help` | `Shift+/` | 4.16 | ☑ `components/ShortcutsSolid`, `components/HotkeySymbols` |
| `toggleExpand` | `Alt+Enter` | 4.9 | ☑ `components/GroupingSolid` |
| `clearCells` | `Delete` | 4.8 | ☑ `components/PasteClear` |
| `fillDown` | `Mod+D` | 4.8 | ☑ `components/FillHandle` |

### 6.2 Navigation keys (18, fixed; from core's `NAVIGATION`)

| Key | Moves | Extends the range | Phase | Status |
| --- | --- | --- | --- | --- |
| `ArrowUp` | up |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `ArrowDown` | down |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `ArrowLeft` | left |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `ArrowRight` | right |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `Shift+ArrowUp` | up | yes | 4.1 | ☑ `components/KeyboardNavigation` |
| `Shift+ArrowDown` | down | yes | 4.1 | ☑ `components/KeyboardNavigation` |
| `Shift+ArrowLeft` | left | yes | 4.1 | ☑ `components/KeyboardNavigation` |
| `Shift+ArrowRight` | right | yes | 4.1 | ☑ `components/KeyboardNavigation` |
| `Home` | home |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `End` | end |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `PageUp` | pageUp |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `PageDown` | pageDown |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `Mod+Home` | gridStart |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `Mod+End` | gridEnd |  | 4.1 | ☑ `components/KeyboardNavigation` |
| `Enter` | activate |  | 4.1 | ☑ `components/GridStatesSolid` |
| `F2` | edit |  | 4.8 | ☑ `components/CellEditing` |
| `Backspace` | editEmpty |  | 4.8 | ☑ `components/CellEditing` |
| `Escape` | escape |  | 4.8 | ☑ `components/EditingSolid` |

### 6.3 Other keys

| Key | Behaviour | Phase | Status |
| --- | --- | --- | --- |
| Any printable character | starts an edit with that text (`initialText`) | 4.8 | ☑ `components/CellEditing` |
| `Enter`, `Shift+Enter`, `Tab`, `Shift+Tab` in an editor | commit and move down, up, next, previous | 4.8 | ☑ `components/CellEditing`, `e2e/editing` |
| `Escape` in an editor | cancels | 4.8 | ☑ `components/CellEditing` |
| `Enter` and `Shift+Enter` on a header | sort; add to a multi-sort. Never lifts the header | 4.2 | ☑ `components/ColumnMoveResize`, `e2e/column-drag` |
| `F2` on a header with `columnRenaming` | starts renaming; `Enter` saves, `Escape` cancels | 4.2 | ☑ `components/ColumnRename` |
| `Space`, arrows, `Space` or `Escape` on a header, group chip or row grip | lift, move, drop or cancel | 4.2, 4.9, 4.12 | ☑ `e2e/column-drag`, `e2e/grouping-solid`, `e2e/row-drag` |
| `ContextMenu`, `Shift+F10` | open the cell menu | 4.5 | ☑ `components/CellMenu` |
| Arrows, `Home`, `End`, `Escape` in a menu | move, close | 4.5 | ☑ `components/ToolbarSidebarMenus`, `components/MenuTexts` |
| `Tab` into a detail panel, `Escape` out of it | moves focus in and back | 4.11 | ☑ `e2e/master-detail` |
| Left and right arrows on group and tree rows | collapse and expand; not swapped in RTL | 4.9, 4.10 | ☑ `components/RowGrouping`, `components/TreeData` |

---

## 7. Feature behaviours

What the user sees, and the details that are easy to lose in a port. The tests in §9 and §10 verify them.

| Area | Behaviour | React source | Phase | Status |
| --- | --- | --- | --- | --- |
| **Data modes** | Client `data`; server `fetchPage` (infinite); `dataSource`; tree data; server grouping. Sorting and filtering are manual by default for server data. `loadMoreThreshold` 10. `onScrollEnd` fires once at the end. The app's rows are never wrapped or copied | `core/useDataGrid.ts`, `features/infinite` | 3 | ☑ `unit/createDataGrid`, `unit/useInfiniteRows`, `components/ApiRenames`, `components/GridShell` |
| **Request handling** | A new query aborts the old request; late answers are dropped; a repeated cursor stops loading and shows a message; an error keeps the loaded rows and offers Retry | `features/infinite/useInfiniteRows.ts` | 3 | ☑ `unit/useInfiniteRows`, `components/InfiniteCursor`, `components/GridStatesSolid` |
| **Pagination** | Pager, `pageSizeOptions`, page size 25 by default; page index sent to `fetchPage`; back to page 1 on a query change; clamps past the end; focus kept on page change; ignored with a warning with `fetchGroups` or `dataSource` | `features/pagination`, `core/useDataGrid.ts` | 3, 4.14 | ☑ `components/Pagination`, `components/PaginationSolid`, `e2e/pagination` |
| **Virtualization** | Rows and columns, `overscan` 8, `columnOverscan` 2, `dynamicRowHeight` (forced on with `renderDetail`), `scrollToRow`, scroll padding from the measured sticky stacks, skeleton rows while loading more | `features/virtual`, `components/Body/VirtualBody.tsx` | 4.1 | ☑ `components/GridShell`, `components/GridStatesSolid`, `components/MasterDetail` |
| **Cells keep their DOM** | New row objects with the same id keep the row's and cell's elements, focus, open editor and custom cell state | React's keys in `VirtualBody.tsx`, `Row.tsx` | 4.1 | ☑ `components/GridStatesSolid`, `components/GridShell`, `components/EditingSolid` |
| **Header groups** | Nested groups; a column outside any group spans every header row; windowed with the columns | `components/Header` | 4.1 | ☑ `components/DataGrid`, `components/GridShell` |
| **Sorting** | Click and Enter sort; Shift adds a column in priority order; `sortable: false`; `sortDescFirst: false`; `onSortChange`; indicator with priority | `features/sort`, `core/useDataGrid.ts` | 4.2 | ☑ `components/ColumnMoveResize` |
| **Column reorder** | Pointer (6 px before it starts) and keyboard; `movable`, `lockPosition`, same-parent rule; top-level columns cross pin zones and take the target's pin state; announcements | `core/columnTree` (core), `features/dnd` | 4.2 | ☑ `e2e/grid`, `e2e/column-drag` |
| **Resizing** | Drag throttled at 16 ms, `onColumnSizingChange` debounced at 200 ms; double-click autosizes; the handle is a `separator` with its width in `aria-valuenow`; direction flips in RTL | `features/resize` | 4.2 | ☑ `components/ColumnMoveResize` |
| **Pinning** | Pin, unpin and cycle; a group pins whole; `pinnable: false`; shadows at the edges | `core/useDataGrid.ts`, `components/layout.ts` | 4.2 | ☑ `components/ColumnMoveResize`; edge shadows `e2e/visual` |
| **Fit columns** | `fitColumns` on first render and when the width or the visible columns change, within min and max; `meta.fit: false`; no undo steps; `sizeColumnsToFit` records one; stable scrollbar gutter; correct on high-DPI screens | `DataGrid.tsx` | 4.2 | ☑ `components/FitColumns`, `e2e/fit-scrollbars` |
| **Grid size** | `height` 480 and `width` `'100%'`; numbers are pixels; works in a flex row | `DataGrid.tsx` | 4.2 | ☑ `components/ColumnMoveResize`, `e2e/grid-size` |
| **Column colours** | `headerBgColor`, `cellBgColor` (colour or function); not on group rows or totals; hover, selection and range paint over it | `Body/Cell.tsx`, `Header/HeaderCell.tsx` | 4.2 | ☑ `components/ColumnColors` |
| **Column renaming** | `columnRenaming`: from the header menu or `F2`; saved in `config.columnLabels`; used by menus, filters, exports; an empty name restores the original; `meta.renamable` | `Header/RenameInput.tsx`, `HeaderCell.tsx` | 4.2 | ☑ `components/ColumnRename`, `components/MenuTexts`, `components/ExportOptions` |
| **Filters** | Text, number, date and set editors; floating row (debounced); chips; quick search (debounced); `getFilterOptions` with abort; set options derived on the client; searches ignore accents, column text filters don't | `features/filter` | 4.3 | ☑ `components/Filters`, `components/ApiRenames`, `components/DatesAndSearch` |
| **Filter drafts** | An operator chosen before its value is kept; sidebar sections stay open when their value is emptied | `features/filter`, `Sidebar/FiltersPanel.tsx` | 4.3 | ☑ `components/FilterDraft` |
| **Two-condition filters** | `filterConditions={2}`: a second condition joined by "and" or "or", stored in `join` and `more`; chips join them the way each language writes it; the popup stays inside the window as it grows | `features/filter/conditions.ts`, `filters/shared.tsx` | 4.3 | ☑ `components/FilterConditions`, `e2e/filter-conditions` |
| **Date presets** | `dateFilterPresets` picks and orders them; nine exist, three shown by default; a filter using one that isn't offered still works; a typed date replaces a preset | `filters/DateFilter.tsx` | 4.3 | ☑ `components/DatePresets`, `e2e/date-presets` |
| **Row selection** | None, single, multiple; checkbox column; `isRowSelectable`; Shift ranges; select all across pages with its banner; three-state for trees and groups; `onSelectionChange(state, rows)`; O(1) per row | `features/selection` | 3, 4.4 | ☑ `components/RowSelection`, `components/RowGrouping`, `components/TreeData` |
| **Cell range and clipboard** | Drag, Shift+click, Shift+arrows; copies as TSV: range, else selected rows, else the focused cell; `copyHeaders`; `exportValue` used; dates are local | `DataGrid.tsx` | 4.4 | ☑ `components/RowSelection`, `components/DatesAndSearch`, `e2e/grid` |
| **Selection summary** | `showSelectionSummary`: average, count, minimum, maximum and sum of more than one selected cell; not a live region | `features/selection/SelectionSummary.tsx` | 4.4 | ☑ `components/SelectionSummary`, `e2e/grid` |
| **Toolbar** | `showToolbar`, `toolbar` render prop gets the default toolbar, `toolbarControls` (only search by default); a hidden control's shortcut still works; `sidebarToggle` warns once | `components/Toolbar` | 4.5 | ☑ `components/ToolbarControls`, `components/ToolbarSidebarMenus` |
| **Sidebar** | Button strip, one panel at a time; Columns, Filters and Views; column tree with reorder, visibility, pin; `position`, `tabs`, `defaultTab`; landmark only while open; focus returns to the opener | `components/Sidebar` | 4.5 | ☑ `components/SidebarTabs`, `e2e/column-drag`, `components/ViewsPanel`, `components/RowGrouping` |
| **Header menu** | Sort, pin, align, hide, rename, group, autosize, fit, reset; `getContextMenuItems` with `kind: 'header'`; full keyboard use | `Header/HeaderMenu.tsx`, `components/Menu` | 4.5 | ☑ `components/ToolbarSidebarMenus`, `components/MenuTexts`; grouping items in 4.9, tree items in 4.10 |
| **Cell menu** | `cellContextMenu`: right-click, ContextMenu key or Shift+F10; copy, copy with headers, filter by value, export; `onCellContextMenu` | `features/menu/CellMenu.tsx` | 4.5 | ☑ `components/CellMenu`, `e2e/cell-menu` |
| **External controls** | `setSearch`, `openSidebar(tab)`, `closeSidebar`, `openShortcuts` and a live `views` object on the ref; actions take effect at once | `DataGrid.tsx` | 4.5 | ☑ `components/ExternalControls`, `e2e/external-controls` |
| **Export** | CSV and Excel (writer loaded on demand); scope selected, loaded or all; `fetchAllForExport` with progress and cancel; `exportable`, `exportValue`, `valueFormatter`; header groups; collapsed groups export their leaves; `onExport` | `features/export`, `DataGrid.tsx` | 4.6 | ☑ `components/ExportOptions`, `components/RowGrouping` |
| **Export options** | `columns` in your order with hidden ones, `csvDelimiter`, `csvDecimal`, `sheetName`, `exportDefaults`; "selected" after select-all on a server grid fetches every row and skips the ones `isRowSelectable` rejects | `DataGrid.tsx` | 4.6 | ☑ `components/ExportOptions`, `e2e/export-options` |
| **Persistence** | `storage` sync or async, `storageKey`, `configVersion` with `migrate`, schema upgrades; writes debounced and flushed on unmount; a layout saved by the React grid loads unchanged; no storage on the server | `features/persistence/useGridConfig.ts` | 3 | ☑ `unit/useGridConfig`, `ssr/ssr` |
| **Views** | Built-in read-only views, save, rename, duplicate, delete in two clicks, default view after loading, "modified" mark | `features/persistence/views.ts`, `Sidebar/ViewsPanel.tsx` | 3, 4.7 | ☑ `components/ViewsPanel`, `components/SavedViews`, `e2e/views` |
| **Undo and redo** | One timeline for edits and layout; toolbar, shortcuts and ref; search text coalesces; an edit to a row that is gone is skipped | `features/editing`, `features/persistence` | 3, 4.7 | ☑ `components/SavedViews`, `components/HeadlessHistory`, `components/EditUndo` |
| **Editing** | Text, number, select, date, checkbox and custom editors; typing starts an edit; `validate`, `valueParser`; asynchronous save with saving, saved and error states and revert; row mode saves the row at once; an editor removed from the page never commits | `features/editing` | 3, 4.8 | ☑ `components/CellEditing`, `components/RowEditing`, `components/EditingSolid`, `e2e/editing` |
| **Paste and clear** | Paste TSV at the range or focus, validated value by value; Delete clears; Backspace clears a range; `onCellsEdit` gets one batch | `features/editing/useCellEditing.ts` | 4.8 | ☑ `components/PasteClear`, `e2e/editing` |
| **Fill handle** | Drag the corner to copy, `Mod+D` fills down, one undo step, `source: 'fill'` | `features/fill` | 4.8 | ☑ `components/FillHandle`, `e2e/fill-handle` |
| **Series fill** | `fillHandle="series"` continues evenly spaced numbers and dates: `2, 3` gives `4, 5` | `features/fill`, core's `fill` | 4.8 | ☑ `components/FillHandle`, `e2e/fill-handle` |
| **Row grouping** | Group panel; a header lands where it is dropped among the chips; chips move by pointer or keyboard and leave by dragging out; header menu and sidebar too; "(Blank)" group; `groupDefaultExpanded`; aggregates and footer totals (dates in `min` and `max`); off with tree data or details | `features/grouping` | 3, 4.9 | ☑ `components/RowGrouping`, `e2e/grouping`, `e2e/grouping-solid` |
| **Server grouping** | `fetchGroups` level by level and page by page, loaded when a status row appears; last level through `fetchPage` with `groupKeys`; aggregates from the server; Retry; stuck cursors detected | `features/grouping/useServerGroups.ts`, `GroupStatusRow.tsx` | 3, 4.9 | ☑ `components/ServerGrouping`, `components/GroupingSolid`, `e2e/grouping` |
| **Tree data** | Three input styles, created parents, `defaultExpanded`, `isOpenByDefault`, `excludeChildrenWhenFiltering`, `selectDescendants`, child count, `renderLabel`, `aria-level` | `features/tree` | 3, 4.10 | ☑ `components/TreeData`, `components/TreeDataSolid`, `e2e/tree` |
| **Master-detail** | Expand column, `hasDetail`, `detailHeight`, `detailExpandMode`, `setDetailExpanded`; Tab in and Escape out; nested grids keep their own keys; rows that disappear are forgotten | `features/detail` | 4.11 | ☑ `components/MasterDetail`, `components/MasterDetailSolid`, `e2e/master-detail` |
| **Row drag** | Grip, pointer and keyboard; before, after or inside; `canDropRow`; never into its own children; off while sorted or grouped; preview, auto-scroll, announcements; fast on large grids | `features/rowDrag` | 4.12 | ☑ `components/RowDrag`, `components/RowDragSolid`, `e2e/row-drag` |
| **Pinned rows** | Sticky top and bottom rows drawn with the columns' renderers; outside sorting, filters, paging, selection, editing and export | `features/pinnedRows` | 4.13 | ☑ `components/PinnedRows`, `components/PinnedRowsSolid`, `e2e/pinned-rows` |
| **Theming** | `theme` by name, object or overrides with `base`; `colorMode`; density; `rowHeight`; variables on the root; provider | `theme`, core's `theme` | 4.15 | ☑ `components/ThemesSolid` |
| **Languages and RTL** | `locale` merged over English; `de`, `fr`, `es`, `ja`, `ar` ready-made, drag announcements included; `dir="rtl"` mirrors layout, arrows and resizing | `features/i18n`, `DataGrid.tsx` | 4.15 | ☑ `components/Locales`, `components/ThemesSolid`, `e2e/grid` |
| **Keyboard and accessibility** | `grid` or `treegrid`; row and column indexes and counts, `selected`, `expanded`, `level`, `busy`; one tab stop; shortcuts dialog with the platform's key names; no landmarks or live regions unless needed | `DataGrid.tsx`, `features/hotkeys` | 4.16 | ☑ `components/GridStatesSolid`, `components/KeyboardNavigation`, `e2e/a11y` |
| **Shortcuts stay in their grid** | Two grids, or a grid in a detail panel, never answer each other's keys. Keys typed in inputs are left alone. `stopPropagation` is never used | `features/hotkeys/useGridHotkeys.ts` | 4.16 | ☑ `components/ShortcutsSolid`, `contracts/hotkeys` |
| **Overlays and states** | Skeleton of 8 rows and at most 12 columns, `loadingState`, empty and error states, error below loaded rows, footer counts | `components/Overlay`, `DataGrid.tsx` | 4.1 | ☑ `components/GridShell`, `components/GridStatesSolid` |
| **Render errors** | A cell that throws shows a mark; the rest of the grid keeps working; `onRenderError(error, { rowId, columnId })` | `Body/CellErrorBoundary.tsx` | 4.1 | ☑ `components/DataGridBehaviour`, `contracts/boundary` |
| **Portals** | Menus, popovers, the dialog and drag previews render inside the grid root, so theme variables apply | `Menu/Popover.tsx`, `DataGrid.tsx` | 4.3, 4.5 | ☑ `components/Filters`, `components/MenuTexts` |
| **Server rendering** | No DOM, storage or requests; client, server-data, grouped, RTL and themed grids render; hydrates without a mismatch | `tests/ssr` | 1, 3, 4.1 | ☑ `ssr/render`, `ssr/ssr`, `e2e/spikes/hydration` |
| **Performance** | Throttled scroll and pointer work, debounced saves, O(1) row checks; React's benchmark budgets | `bench/run.ts` | 6 | ☑ `pnpm bench`; scroll test on the landing page |
| **Development warnings** | Once each, never in production, prefix `[solid-gridwise]` | `core/warnOnce.ts` | 2 | ☑ `unit/useWarnOnce`, `unit/createDataGrid` |

---

## 8. Source files (83)

Same path and same name as React's, so a file can be compared with its twin at a glance (S25). "Copy" means identical except for the TanStack import and recorded patches in `scripts/drift/`.

| React file | Lines | Solid file | How | Phase | Status |
| --- | --- | --- | --- | --- | --- |
| `bench/run.ts` | 84 | `bench/run.ts` | copy, tracked by the drift check | 6 | ☑ `pnpm bench` |
| `src/DataGrid.tsx` | 1209 | `src/DataGrid.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/GridShell`, `components/GridStatesSolid`, `unit/markupParity` |
| `src/components/Announcer.tsx` | 27 | `src/components/Announcer.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/RowDrag`, `components/CellEditing` |
| `src/components/Body/Cell.tsx` | 173 | `src/components/Body/Cell.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/GridShell`, `components/CellEditing` |
| `src/components/Body/CellErrorBoundary.tsx` | 37 | `src/components/Body/CellErrorBoundary.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/DataGridBehaviour` |
| `src/components/Body/Row.tsx` | 146 | `src/components/Body/Row.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/GridShell`, `components/MasterDetail`, `components/RowDrag` |
| `src/components/Body/VirtualBody.tsx` | 98 | `src/components/Body/VirtualBody.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/GridShell`, `components/MasterDetail` |
| `src/components/GridContext.tsx` | 67 | `src/components/GridContext.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/GridShell`, `components/GridStatesSolid` |
| `src/components/Header/FilterRow.tsx` | 107 | `src/components/Header/FilterRow.tsx` | rewrite as a Solid component | 4.3 | ☑ `components/Filters` |
| `src/components/Header/Header.tsx` | 38 | `src/components/Header/Header.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/DataGrid`, `components/Filters` |
| `src/components/Header/HeaderCell.tsx` | 212 | `src/components/Header/HeaderCell.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/ColumnMoveResize`, `components/ToolbarSidebarMenus` |
| `src/components/Header/HeaderGroupRow.tsx` | 108 | `src/components/Header/HeaderGroupRow.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/DataGrid` |
| `src/components/Header/HeaderMenu.tsx` | 145 | `src/components/Header/HeaderMenu.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/ToolbarSidebarMenus` |
| `src/components/Header/RenameInput.tsx` | 53 | `src/components/Header/RenameInput.tsx` | rewrite as a Solid component | 4.2 | ☑ `components/ColumnRename` |
| `src/components/Icons.tsx` | 91 | `src/components/Icons.tsx` | rewrite as a Solid component | 4.1 | ☑ `unit/markupParity` |
| `src/components/Menu/Menu.tsx` | 82 | `src/components/Menu/Menu.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/ToolbarSidebarMenus` |
| `src/components/Menu/Popover.tsx` | 159 | `src/components/Menu/Popover.tsx` | rewrite as a Solid component | 4.3 | ☑ `components/Filters` |
| `src/components/Overlay/Overlays.tsx` | 66 | `src/components/Overlay/Overlays.tsx` | rewrite as a Solid component | 4.1 | ☑ `components/GridShell` |
| `src/components/Overlay/ShortcutsDialog.tsx` | 90 | `src/components/Overlay/ShortcutsDialog.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/ToolbarSidebarMenus` |
| `src/components/Sidebar/ColumnsSidebar.tsx` | 175 | `src/components/Sidebar/ColumnsSidebar.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/SidebarTabs`, `components/ViewsPanel`, `components/RowGrouping` |
| `src/components/Sidebar/FiltersPanel.tsx` | 41 | `src/components/Sidebar/FiltersPanel.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/SidebarTabs` |
| `src/components/Sidebar/RowGroupsSection.tsx` | 52 | `src/components/Sidebar/RowGroupsSection.tsx` | rewrite as a Solid component | 4.9 | ☑ `components/RowGrouping` |
| `src/components/Sidebar/SidebarTree.tsx` | 167 | `src/components/Sidebar/SidebarTree.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/ToolbarSidebarMenus` |
| `src/components/Sidebar/ViewsPanel.tsx` | 159 | `src/components/Sidebar/ViewsPanel.tsx` | rewrite as a Solid component | 4.7 | ☑ `components/ViewsPanel` |
| `src/components/Toolbar/Toolbar.tsx` | 117 | `src/components/Toolbar/Toolbar.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/ToolbarControls`, `components/SavedViews` |
| `src/components/layout.ts` | 23 | `src/components/layout.ts` | copy, tracked by the drift check | 2 | ☑ `check:drift` |
| `src/components/ownElement.ts` | 16 | `src/components/ownElement.ts` | copy, tracked by the drift check | 2 | ☑ `check:drift` |
| `src/core/columns.ts` | 154 | `src/core/columns.ts` | copy, tracked by the drift check | 2 | ☑ `check:drift` |
| `src/core/features.ts` | 86 | `src/core/features.ts` | copy, tracked by the drift check | 2 | ☑ `check:drift` |
| `src/core/useDataGrid.ts` | 1266 | `src/core/useDataGrid.ts` | rewrite on signals, same exports and names | 3 | ☑ `unit/createDataGrid`, and the component tests |
| `src/core/warnOnce.ts` | 10 | `src/core/warnOnce.ts` | rewrite on signals, same exports and names | 2 | ☑ `unit/useWarnOnce` |
| `src/features/detail/DetailRow.tsx` | 58 | `src/features/detail/DetailRow.tsx` | rewrite as a Solid component | 4.11 | ☑ `components/MasterDetail` |
| `src/features/detail/useMasterDetail.tsx` | 116 | `src/features/detail/useMasterDetail.tsx` | rewrite as a Solid component | 4.11 | ☑ `components/MasterDetail` |
| `src/features/dnd/HeaderDndContext.tsx` | 146 | `src/features/dnd/HeaderDndContext.tsx` | rewrite as a Solid component | 4.2 | ☑ `e2e/column-drag` |
| `src/features/editing/CellEditor.tsx` | 167 | `src/features/editing/CellEditor.tsx` | rewrite as a Solid component | 4.8 | ☑ `components/CellEditing`, `components/EditingSolid` |
| `src/features/editing/editorKind.ts` | 6 | `src/features/editing/editorKind.ts` | copy, tracked by the drift check | 2 | ☑ `check:drift` |
| `src/features/editing/useCellEditing.ts` | 798 | `src/features/editing/useCellEditing.ts` | rewrite on signals, same exports and names | 3 | ☑ `unit/createDataGrid`, `components/EditingCore` |
| `src/features/export/ExportMenu.tsx` | 73 | `src/features/export/ExportMenu.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/ExportOptions` |
| `src/features/fill/useFillHandle.ts` | 116 | `src/features/fill/useFillHandle.ts` | rewrite on signals, same exports and names | 4.8 | ☑ `components/FillHandle` |
| `src/features/filter/ColumnFilter.tsx` | 172 | `src/features/filter/ColumnFilter.tsx` | rewrite as a Solid component | 4.3 | ☑ `components/FilterConditions` |
| `src/features/filter/FilterChips.tsx` | 72 | `src/features/filter/FilterChips.tsx` | rewrite as a Solid component | 4.3 | ☑ `components/Filters` |
| `src/features/filter/GlobalSearch.tsx` | 66 | `src/features/filter/GlobalSearch.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/ToolbarSidebarMenus` |
| `src/features/filter/conditions.ts` | 15 | `src/features/filter/conditions.ts` | copy, tracked by the drift check | 2 | ☑ `check:drift` |
| `src/features/filter/filters/DateFilter.tsx` | 69 | `src/features/filter/filters/DateFilter.tsx` | rewrite as a Solid component | 4.3 | ☑ `components/DatePresets` |
| `src/features/filter/filters/NumberFilter.tsx` | 66 | `src/features/filter/filters/NumberFilter.tsx` | rewrite as a Solid component | 4.3 | ☑ `components/NumberDateFilters` |
| `src/features/filter/filters/SetFilter.tsx` | 102 | `src/features/filter/filters/SetFilter.tsx` | rewrite as a Solid component | 4.3 | ☑ `components/Filters` |
| `src/features/filter/filters/TextFilter.tsx` | 47 | `src/features/filter/filters/TextFilter.tsx` | rewrite as a Solid component | 4.3 | ☑ `components/FilterDraft` |
| `src/features/filter/filters/shared.tsx` | 19 | `src/features/filter/filters/shared.tsx` | rewrite as a Solid component | 4.3 | ☑ `components/FilterDraft` |
| `src/features/grouping/FooterTotals.tsx` | 59 | `src/features/grouping/FooterTotals.tsx` | rewrite as a Solid component | 4.9 | ☑ `components/ServerGrouping`, `components/GroupingSolid` |
| `src/features/grouping/GroupPanel.tsx` | 181 | `src/features/grouping/GroupPanel.tsx` | rewrite as a Solid component | 4.9 | ☑ `components/RowGrouping`, `e2e/grouping`, `e2e/grouping-solid` |
| `src/features/grouping/GroupRow.tsx` | 123 | `src/features/grouping/GroupRow.tsx` | rewrite as a Solid component | 4.9 | ☑ `components/RowGrouping`, `components/ServerGrouping` |
| `src/features/grouping/GroupStatusRow.tsx` | 56 | `src/features/grouping/GroupStatusRow.tsx` | rewrite as a Solid component | 4.9 | ☑ `components/ServerGrouping` |
| `src/features/grouping/groupSelection.ts` | 18 | `src/features/grouping/groupSelection.ts` | copy, tracked by the drift check | 2 | ☑ `check:drift` |
| `src/features/grouping/toggleGroup.ts` | 49 | `src/features/grouping/toggleGroup.ts` | copy, tracked by the drift check | 2 | ☑ `check:drift` |
| `src/features/grouping/useRowGrouping.ts` | 19 | `src/features/grouping/useRowGrouping.ts` | rewrite on signals, same exports and names | 3 | ☑ `check:drift` |
| `src/features/grouping/useServerGroups.ts` | 309 | `src/features/grouping/useServerGroups.ts` | rewrite on signals, same exports and names | 3 | ☑ `unit/createDataGrid`, `components/ServerGrouping` |
| `src/features/hotkeys/useGridHotkeys.ts` | 68 | `src/features/hotkeys/useGridHotkeys.ts` | rewrite on signals, same exports and names | 4.16 | ☑ `components/ShortcutsSolid`, `components/KeyboardNavigation` |
| `src/features/i18n/LocaleProvider.tsx` | 14 | `src/features/i18n/LocaleProvider.tsx` | rewrite as a Solid component | 4.15 | ☑ `components/Locales`, `components/ThemesSolid` |
| `src/features/infinite/useInfiniteRows.ts` | 181 | `src/features/infinite/useInfiniteRows.ts` | rewrite on signals, same exports and names | 3 | ☑ `unit/useInfiniteRows` |
| `src/features/menu/CellMenu.tsx` | 113 | `src/features/menu/CellMenu.tsx` | rewrite as a Solid component | 4.5 | ☑ `components/CellMenu` |
| `src/features/pagination/Pager.tsx` | 75 | `src/features/pagination/Pager.tsx` | rewrite as a Solid component | 4.14 | ☑ `components/Pagination`, `components/PaginationSolid` |
| `src/features/persistence/useGridConfig.ts` | 255 | `src/features/persistence/useGridConfig.ts` | rewrite on signals, same exports and names | 3 | ☑ `unit/useGridConfig` |
| `src/features/persistence/views.ts` | 111 | `src/features/persistence/views.ts` | rewrite on signals, same exports and names | 3 | ☑ `unit/views` |
| `src/features/pinnedRows/PinnedRows.tsx` | 82 | `src/features/pinnedRows/PinnedRows.tsx` | rewrite as a Solid component | 4.13 | ☑ `components/PinnedRows`, `components/PinnedRowsSolid` |
| `src/features/pinnedRows/useStickyStacks.ts` | 37 | `src/features/pinnedRows/useStickyStacks.ts` | rewrite on signals, same exports and names | 4.13 | ☑ `e2e/pinned-rows` |
| `src/features/resize/ResizeHandle.tsx` | 42 | `src/features/resize/ResizeHandle.tsx` | rewrite as a Solid component | 4.2 | ☑ `components/ColumnMoveResize` |
| `src/features/rowDrag/DragColumn.tsx` | 56 | `src/features/rowDrag/DragColumn.tsx` | rewrite as a Solid component | 4.12 | ☑ `components/RowDrag`, `components/RowDragSolid` |
| `src/features/rowDrag/RowDragPreview.tsx` | 31 | `src/features/rowDrag/RowDragPreview.tsx` | rewrite as a Solid component | 4.12 | ☑ `components/RowDrag`, `components/RowDragSolid` |
| `src/features/rowDrag/useRowDrag.ts` | 313 | `src/features/rowDrag/useRowDrag.ts` | rewrite on signals, same exports and names | 4.12 | ☑ `components/RowDrag`, `components/RowDragSolid` |
| `src/features/selection/SelectionColumn.tsx` | 100 | `src/features/selection/SelectionColumn.tsx` | rewrite as a Solid component | 4.4 | ☑ `components/RowSelection` |
| `src/features/selection/SelectionSummary.tsx` | 30 | `src/features/selection/SelectionSummary.tsx` | rewrite as a Solid component | 4.4 | ☑ `components/SelectionSummary` |
| `src/features/selection/useRowSelection.ts` | 101 | `src/features/selection/useRowSelection.ts` | rewrite on signals, same exports and names | 3 | ☑ `unit/selection` |
| `src/features/sort/SortIndicator.tsx` | 15 | `src/features/sort/SortIndicator.tsx` | rewrite as a Solid component | 4.2 | ☑ `components/ColumnMoveResize` |
| `src/features/tree/treeColumns.tsx` | 132 | `src/features/tree/treeColumns.tsx` | rewrite as a Solid component | 4.10 | ☑ `components/TreeData`, `components/TreeDataSolid` |
| `src/features/tree/useTreeData.ts` | 185 | `src/features/tree/useTreeData.ts` | rewrite on signals, same exports and names | 3 | ☑ `unit/createDataGrid`, `components/TreeData` |
| `src/features/virtual/useGridVirtualizer.ts` | 85 | `src/features/virtual/useGridVirtualizer.ts` | rewrite on signals, same exports and names | 4.1 | ☑ `contracts/virtualizer` |
| `src/headless.ts` | 37 | `src/headless.ts` | copy, tracked by the drift check | 3 | ☑ `unit/entryExports` |
| `src/index.ts` | 31 | `src/index.ts` | rewrite (drift `exempt`) | 2 | ☑ `unit/entryExports` |
| `src/publicTypes.ts` | 15 | `src/publicTypes.ts` | copy, tracked by the drift check | 3 | ☑ `types/exports` |
| `src/reactQuery.ts` | 97 | `src/solidQuery.ts` | rewrite on signals, same exports and names | 3 | ☑ `components/SolidQueryAdapter` |
| `src/styles.css` | 170 | `src/styles.css` | copy, tracked by the drift check | 2 | ☑ `check:drift` |
| `src/theme/ThemeProvider.tsx` | 30 | `src/theme/ThemeProvider.tsx` | rewrite as a Solid component | 4.15 | ☑ `components/GridShell` |
| `src/types.ts` | 1117 | `src/types.ts` | copy, tracked by the drift check | 2 | ☑ `check:drift` |

---

## 9. Library tests (49 files, 584 tests)

Every test gets a twin with the same file name, title and assertions. Only rendering, `rerender` and event timing change. The pure-logic tests React used to have moved to `@gridwise/core` with the code and run there.

Counts are titles in the source. A title marked *(×n)* sits in a loop or `.each` and runs once per case; its twin must run the same cases. `tests/unit/describeFilter` renders nothing but needs the filter components, so it comes in 4.3.

| File | Tests | Phase | Status |
| --- | --- | --- | --- |
| `tests/components/ApiRenames.test.tsx` | 11 | 4.1 | ☑ |
| `tests/components/CellEditing.test.tsx` | 25 | 4.8 | ☑ |
| `tests/components/CellMenu.test.tsx` | 11 | 4.5 | ☑ |
| `tests/components/ClassNames.test.tsx` | 2 | 4.3, 4.5 | ☑ |
| `tests/components/ColumnColors.test.tsx` | 5 | 4.2 | ☑ |
| `tests/components/ColumnRename.test.tsx` | 16 | 4.2 | ☑ |
| `tests/components/DataGrid.test.tsx` | 5 | 4.1 | ☑ |
| `tests/components/DataGridBehaviour.test.tsx` | 25 | 4.1–4.5 | ☑ |
| `tests/components/DatePresets.test.tsx` | 7 | 4.3 | ☑ |
| `tests/components/DatesAndSearch.test.tsx` | 7 | 4.3 | ☑ |
| `tests/components/EditUndo.test.tsx` | 11 | 4.8 | ☑ |
| `tests/components/EditingCore.test.tsx` | 19 | 4.8 | ☑ |
| `tests/components/EditingDataModes.test.tsx` | 6 | 4.8 | ☑ |
| `tests/components/EditingReviewFixes.test.tsx` | 9 | 4.8 | ☑ |
| `tests/components/ExportOptions.test.tsx` | 15 | 4.6 | ☑ |
| `tests/components/ExternalControls.test.tsx` | 8 | 4.5 | ☑ |
| `tests/components/FillHandle.test.tsx` | 25 | 4.8 | ☑ |
| `tests/components/FilterConditions.test.tsx` | 22 | 4.3 | ☑ |
| `tests/components/FilterDraft.test.tsx` | 13 | 4.3 | ☑ |
| `tests/components/FitColumns.test.tsx` | 7 | 4.2 | ☑ |
| `tests/components/HeadlessHistory.test.tsx` | 4 | 3 | ☑ |
| `tests/components/InfiniteCursor.test.tsx` | 1 | 4.14 | ☑ |
| `tests/components/Locales.test.tsx` | 6 | 4.15 | ☑ |
| `tests/components/MasterDetail.test.tsx` | 28 | 4.11 | ☑ |
| `tests/components/NumberDateFilters.test.tsx` | 3 | 4.3 | ☑ |
| `tests/components/Pagination.test.tsx` | 25 | 4.14 | ☑ |
| `tests/components/PasteClear.test.tsx` | 8 | 4.8 | ☑ |
| `tests/components/PinnedRows.test.tsx` | 7 | 4.13 | ☑ |
| `tests/components/ReactQueryAdapter.test.tsx` | 1 | 3 | ☑ (the twin is `SolidQueryAdapter.test.tsx`; the name is the only change) |
| `tests/components/RowDrag.test.tsx` | 25 | 4.12 | ☑ |
| `tests/components/RowEditing.test.tsx` | 11 | 4.8 | ☑ |
| `tests/components/RowGrouping.test.tsx` | 26 | 4.9 | ☑ |
| `tests/components/SelectionSummary.test.tsx` | 9 | 4.4 | ☑ |
| `tests/components/ServerGrouping.test.tsx` | 36 | 4.9 | ☑ |
| `tests/components/SidebarTabs.test.tsx` | 18 | 4.5 | ☑ |
| `tests/components/ToolbarControls.test.tsx` | 5 | 4.5 | ☑ |
| `tests/components/TreeData.test.tsx` | 9 | 4.10 | ☑ |
| `tests/components/ViewsPanel.test.tsx` | 8 | 4.7 | ☑ |
| `tests/ssr/ssr.test.tsx` | 5 | 3, 4.1 | ☑ |
| `tests/unit/columns.test.ts` | 21 | 2 | ☑ `check:twins` |
| `tests/unit/coreTypes.test.ts` | 1 | 2 | ☑ `check:twins` |
| `tests/unit/describeFilter.test.ts` | 3 | 4.3 | ☑ |
| `tests/unit/publicSurface.test.ts` | 3 | 2, 3 | ☑ |
| `tests/unit/publicTypes.test.ts` | 9 | 2, 3 | ☑ |
| `tests/unit/selection.test.ts` | 5 | 3 | ☑ |
| `tests/unit/selectionPerf.test.ts` | 1 | 3 | ☑ |
| `tests/unit/useGridConfig.test.ts` | 33 | 3 | ☑ |
| `tests/unit/useInfiniteRows.test.ts` | 20 | 3 | ☑ |
| `tests/unit/views.test.ts` | 4 | 3 | ☑ |

<details><summary><code>tests/components/ApiRenames.test.tsx</code> (11)</summary>

- ☑ column events use the onXChange names › onColumnOrderChange gets the new order and the moved column
- ☑ column events use the onXChange names › onColumnPinningChange gets the whole pinning and what changed
- ☑ column events use the onXChange names › onColumnSizingChange gets the sizes
- ☑ renamed props › cellSelection={false} turns cell range selection off
- ☑ renamed props › detailExpandMode and onDetailExpandedChange work like expandMode and onDetailToggle
- ☑ renamed props › loadMoreThreshold asks for the next page earlier
- ☑ ref selectAll and expandAll › selectAll takes an options object
- ☑ ref selectAll and expandAll › expandAll and collapseAll open and close row groups
- ☑ default hotkeys › a grid shortcut cancels the browser action (Ctrl+Shift+R aligns, it does not reload)
- ☑ getFilterOptions context › gets an abort signal and the other columns' filters; closing the filter aborts the request
- ☑ getFilterOptions context stays current › an open set filter asks again when another filter or the search changes

</details>

<details><summary><code>tests/components/CellEditing.test.tsx</code> (25)</summary>

- ☑ cell editing › Enter opens a text editor named "Edit Name" with the current value
- ☑ cell editing › F2 and double-click open the editor; non-editable cells ignore them
- ☑ cell editing › typing a character opens the editor with that character
- ☑ cell editing › Backspace opens the editor empty
- ☑ cell editing › Enter commits and moves down; Shift+Enter moves up
- ☑ cell editing › Tab commits and opens the next editable cell, wrapping to the next row
- ☑ cell editing › Escape cancels and keeps the old value
- ☑ cell editing › blur commits
- ☑ cell editing › the number editor shows the locale decimal and rejects text with an invalid value error
- ☑ cell editing › the date editor keeps Date values as Date
- ☑ cell editing › the select editor commits the chosen option value
- ☑ cell editing › Space and click toggle a checkbox cell; Space elsewhere still toggles row selection
- ☑ cell editing › a custom editor gets CellEditorProps and can commit with a move
- ☑ cell editing › a validation error shows under the editor, is linked by aria-describedby and announced
- ☑ cell editing › a saving cell is aria-busy and a failed save shows the error icon and announces it
- ☑ cell editing › Escape on a cell with a save error clears the error
- ☑ cell editing › Enter on a group row still toggles the group
- ☑ cell editing › a grid without editable columns renders no editor, announcer or edit attributes
- ☑ cell editing › ref.startEditing and ref.stopEditing({ cancel: true }) open and discard an editor
- ☑ shortcuts dialog › lists the editing keys when a column is editable
- ☑ shortcuts dialog › leaves editing keys out when nothing is editable
- ☑ checkbox columns with a custom cell (0.6) › double-click toggles the value instead of opening an editor you cannot see
- ☑ checkbox columns with a custom cell (0.6) › starting an edit on a checkbox column opens nothing in cell mode
- ☑ starting an edit from code while another editor has focus (0.6) › ref.startEditing saves the open editor and focus lands in the new one
- ☑ row model rebuilds (0.6) › a save going from "saving" to "saved" does not rebuild the rows again

</details>

<details><summary><code>tests/components/CellMenu.test.tsx</code> (11)</summary>

- ☑ cell context menu › without cellContextMenu, right-click opens no grid menu
- ☑ cell context menu › right-clicking a cell opens the cell menu with the default items
- ☑ cell context menu › the menu takes focus as soon as it opens, so an immediate Escape closes it
- ☑ cell context menu › Copy copies the cell, and Copy with headers adds the column name
- ☑ cell context menu › Copy inside a selected range copies the range
- ☑ cell context menu › Filter by value sets an equals filter on that column
- ☑ cell context menu › getContextMenuItems receives kind cell with row and value and can add items
- ☑ cell context menu › onCellContextMenu still fires
- ☑ cell context menu › Shift+F10 on the focused cell opens the menu and Escape returns focus to the cell
- ☑ cell context menu › a group row menu has no Filter by value
- ☑ ref.copySelection › used directly as a click handler, it copies without headers

</details>

<details><summary><code>tests/components/ClassNames.test.tsx</code> (2)</summary>

- ☑ classNames.menu styles the grid menus
- ☑ classNames.filterCell styles each floating filter cell (filterRow still works until 1.0)

</details>

<details><summary><code>tests/components/ColumnColors.test.tsx</code> (5)</summary>

- ☑ column colours › a static cellBgColor colours every cell of the column and no other
- ☑ column colours › a cellBgColor function gets the value and source row, and null leaves the cell uncoloured
- ☑ column colours › cell colours follow new data
- ☑ column colours › group rows and footer totals are not coloured
- ☑ column colours › headerBgColor colours the header cell

</details>

<details><summary><code>tests/components/ColumnRename.test.tsx</code> (16)</summary>

- ☑ renaming a column › is off by default: no menu item, and F2 does nothing
- ☑ renaming a column › from the header menu: the title becomes a focused text box, and Enter saves it
- ☑ renaming a column › F2 on a header opens it, and Escape keeps the old title
- ☑ renaming a column › F2 on a header does not open the editor of the cell focused before
- ☑ renaming a column › leaving the text box saves
- ☑ renaming a column › Enter that confirms an IME composition does not save
- ☑ renaming a column › an empty name restores the original
- ☑ renaming a column › clicks and keys in the text box do not sort or reach the grid
- ☑ renaming a column › column groups can be renamed
- ☑ renaming a column › renamable: false locks a column, and a component header needs renamable: true
- ☑ a renamed column › keeps its id, and the new title is used across the grid
- ☑ a renamed column › shows without columnRenaming too, so a saved name survives turning the option off
- ☑ a renamed column › is one undo step
- ☑ a renamed column › "Reset this column" restores it, and only it
- ☑ a renamed column › a view without renamed titles restores them
- ☑ a renamed column › is exported with the new title

</details>

<details><summary><code>tests/components/DataGrid.test.tsx</code> (5)</summary>

- ☑ DataGrid › renders headers and rows from client data
- ☑ DataGrid › renders grouped headers on two rows
- ☑ DataGrid › a column outside any header group spans every header row, so its label is centred
- ☑ DataGrid > width › fills its container by default, border included
- ☑ DataGrid > width › takes a number as pixels and a string as any CSS length

</details>

<details><summary><code>tests/components/DataGridBehaviour.test.tsx</code> (25)</summary>

- ☑ alignment independence › defaults: numbers right (header follows), text left
- ☑ alignment independence › changing cell alignment from the header menu does not move the header label
- ☑ alignment independence › a header alignment in config does not change the cells, and vice versa
- ☑ alignment independence › meta.headerAlign and meta.align are independent
- ☑ alignment independence › aligning a group header from its menu changes only that group header
- ☑ alignment independence › undo restores the previous alignment
- ☑ header popovers › choosing a header menu item does not sort the column
- ☑ header popovers › clicking inside the column filter popover does not sort the column
- ☑ header popovers › the menu sort items sort as labelled
- ☑ CellErrorBoundary › renders the fallback for a throwing cell while the rest of the grid renders
- ☑ CellErrorBoundary › retries rendering when resetKey changes
- ☑ CellErrorBoundary › catches non-Error throws (e.g. a thrown null)
- ☑ RTL › sets dir="rtl" on the grid root
- ☑ RTL › leaves dir unset by default and sets ltr when asked
- ☑ RTL › uses logical alignment classes, so "left" means start in RTL
- ☑ sorting from the header › click on a text column toggles ascending, then descending, then unsorted
- ☑ sorting from the header › a numeric column also sorts ascending first (no TanStack auto desc-first)
- ☑ sorting from the header › Enter on a focused header sorts it
- ☑ sorting from the header › Shift+Enter adds a column to a multi-sort
- ☑ sorting from the header › does not sort a column with sortable: false, or a group header
- ☑ global search › filters rows across columns after the debounce, and Escape clears it
- ☑ global search › matches any column, e.g. a number
- ☑ global search › shows the empty state when nothing matches
- ☑ global search › the clear button resets the search
- ☑ global search › Escape right after typing is not undone by the pending debounced commit

</details>

<details><summary><code>tests/components/DatePresets.test.tsx</code> (7)</summary>

- ☑ dateFilterPresets › offers the usual three without it
- ☑ dateFilterPresets › offers the chosen ones, in their order, and they filter
- ☑ dateFilterPresets › an empty list leaves the presets out
- ☑ dateFilterPresets › a stored preset that is not offered still filters, shows its name and is in the menu
- ☑ dateFilterPresets › a preset chosen after a date does not show that date in the chip
- ☑ dateFilterPresets › the floating row does not show the date of a preset
- ☑ dateFilterPresets › a date typed in the floating row takes the place of a preset

</details>

<details><summary><code>tests/components/DatesAndSearch.test.tsx</code> (7)</summary>

- ☑ copied values › a date is the day the grid shows, also east of UTC
- ☑ copied values › exportValue wins over valueFormatter, as in exports
- ☑ copied values › a tree row's name is copied without the indentation of exports
- ☑ min and max of dates › group rows show the earliest and latest date, from Dates and ISO strings
- ☑ searches ignore accents › the quick search
- ☑ searches ignore accents › a set filter's list
- ☑ searches ignore accents › the column list in the sidebar

</details>

<details><summary><code>tests/components/EditUndo.test.tsx</code> (11)</summary>

- ☑ undo and redo of edits › Mod+Z undoes an edit through onCellEdit with source "undo"
- ☑ undo and redo of edits › redo re-applies it with source "redo"
- ☑ undo and redo of edits › undo alternates correctly between an edit and a column resize
- ☑ undo and redo of edits › a failed save leaves no undo step
- ☑ undo and redo of edits › a batch with one failed cell undoes only the cells that saved
- ☑ undo and redo of edits › a failed undo save puts the step back
- ☑ undo and redo of edits › a new edit clears redo
- ☑ undo and redo: gone rows and partial failures (0.6) › undo skips a step whose rows are gone and undoes the one before, in one press
- ☑ undo and redo: gone rows and partial failures (0.6) › a partly failed undo puts back only the cells that failed
- ☑ ref.canUndo (0.6) › is current right after undo and redo, before the grid re-renders
- ☑ a failed redo after a newer edit (1.0) › does not come back: the newer edit cleared redo

</details>

<details><summary><code>tests/components/EditingCore.test.tsx</code> (19)</summary>

- ☑ edit overlay › a committed value shows in the row model, sorting and export values
- ☑ edit overlay › when data catches up the overlay entry is dropped and the source value shows
- ☑ edit overlay › an unrelated update to the row keeps the edited value
- ☑ edit overlay › columns without editable are not wrapped
- ☑ edit overlay › a row that no longer exists loses its overlay entry
- ☑ editing state and saving › commit calls onCellEdit with source "editor" and old and new values
- ☑ editing state and saving › committing an unchanged value calls nothing
- ☑ editing state and saving › the draft of a text-like editor starts as the value written as text
- ☑ editing state and saving › validate blocks the commit and keeps the draft and error
- ☑ editing state and saving › text that does not parse is an invalid value
- ☑ editing state and saving › a pending save is "saving", then "saved" when it resolves
- ☑ editing state and saving › a rejected save reverts and stores the Error message as the cell error
- ☑ editing state and saving › a rejection without a message uses editSaveFailed
- ☑ editing state and saving › a synchronous throw counts as a failed save
- ☑ editing state and saving › a late rejection of a superseded save does not revert the newer value
- ☑ editing state and saving › onCellsEdit receives batches; without it each cell settles on its own
- ☑ editing state and saving › group rows, auto tree parents and system columns are never editable
- ☑ editing state and saving › editable(row) receives the source row
- ☑ editing state and saving › start ignores cells that are not editable

</details>

<details><summary><code>tests/components/EditingDataModes.test.tsx</code> (6)</summary>

- ☑ editing across data modes › fetchPage rows edit in place and keep their position until refresh
- ☑ editing across data modes › refresh drops entries whose source changed
- ☑ editing across data modes › tree data rows are editable and auto-created parents are not; parent aggregates update
- ☑ editing across data modes › editing the grouped-by column moves the row to its new group and focus follows it
- ☑ editing across data modes › a row filtered out after a commit moves focus to the nearest row
- ☑ editing across data modes › a row that disappears while editing cancels the edit

</details>

<details><summary><code>tests/components/EditingReviewFixes.test.tsx</code> (9)</summary>

- ☑ save ordering (review C1, I1) › when both saves fail, the cell goes back to the source value and stops saving
- ☑ save ordering (review C1, I1) › when the older save succeeds and the newer fails, the older value shows as saved
- ☑ save ordering (review C1, I1) › the app writing an older saved value keeps a newer pending edit on screen
- ☑ grid behaviour (review I2–I6) › a grid with no editable column leaves Escape, F2, Backspace and Delete alone
- ☑ grid behaviour (review I2–I6) › typing into a focusable custom editor reaches it, not the grid
- ☑ grid behaviour (review I2–I6) › cancelling an invalid edit leaves no error on the cell
- ☑ grid behaviour (review I2–I6) › the toolbar Undo button undoes an edit
- ☑ grid behaviour (review I2–I6) › a row that disappears while editing ends the edit for good
- ☑ edit history (review I7) › a failed undo goes back in timeline order, behind newer edits

</details>

<details><summary><code>tests/components/ExportOptions.test.tsx</code> (15)</summary>

- ☑ exportData options › writes the chosen columns in their order, hidden ones too
- ☑ exportData options › skips unknown columns and never writes one with exportable: false
- ☑ exportData options › writes a CSV with semicolons and decimal commas
- ☑ exportData options › names the Excel sheet
- ☑ exportDefaults › apply to exportData, where the options given win
- ☑ exportDefaults › apply to the cell menu, which keeps its own format and rows
- ☑ exportDefaults › preselect the format and the rows in the export menu, which can still be changed
- ☑ exportDefaults › preselect the usual rows when the menu does not offer the default ones
- ☑ exporting the selected rows after selecting all across pages › fetches every row and leaves out the unticked ones
- ☑ exporting the selected rows after selecting all across pages › writes the loaded ones without fetchAllForExport
- ☑ exporting the selected rows after selecting all across pages › does not fetch when only some rows are selected
- ☑ exporting the selected rows after selecting all across pages › leaves out rows that cannot be selected, fetched or loaded
- ☑ exporting the selected rows after selecting all across pages › leaves out loaded rows that cannot be selected without fetchAllForExport too
- ☑ exporting the selected rows after selecting all across pages › writes the loaded rows of a grouped server grid
- ☑ exporting the selected rows after selecting all across pages › writes the loaded rows of a tree, children included

</details>

<details><summary><code>tests/components/ExternalControls.test.tsx</code> (8)</summary>

- ☑ external controls › ref.setSearch filters the rows, and the toolbar search box shows the text
- ☑ external controls › ref.openSidebar opens the given panel, and ref.closeSidebar closes it
- ☑ external controls › openSidebar() without a tab opens the last panel shown, and a tab the sidebar does not show opens the first
- ☑ external controls › openSidebar does nothing when the sidebar is turned off
- ☑ external controls › sidebar.buttons false hides the button strip; the panel still opens and its close button returns focus
- ☑ external controls › ref.openShortcuts opens the keyboard shortcuts dialog without a toolbar
- ☑ external controls › ref.views saves the layout as a view, lists it and applies it
- ☑ external controls › ref.views is live: a held views object shows a change as soon as the action returns

</details>

<details><summary><code>tests/components/FillHandle.test.tsx</code> (25)</summary>

- ☑ fill handle › without fillHandle there is no handle
- ☑ fill handle › the handle sits in the corner cell of the selection
- ☑ fill handle › dragging the handle down copies the value as one "fill" batch
- ☑ fill handle › a two-row block repeats its pattern
- ☑ fill handle › while dragging, the cells to fill are outlined
- ☑ fill handle › Escape during the drag fills nothing
- ☑ fill handle › values another column cannot take, and read-only cells, are skipped and announced
- ☑ fill handle › a number copied into a text column goes through as text
- ☑ fill handle › the filled area becomes the selection
- ☑ fill handle › one undo reverts the whole fill
- ☑ fill handle › Mod+D fills the selection down from its first row
- ☑ fill handle › Mod+D on one cell copies the cell above
- ☑ fill handle › Mod+D does nothing without fillHandle
- ☑ fill handle › rows hidden by a filter are not filled
- ☑ fill handle › group rows are skipped
- ☑ fill handle › Mod+D on the first row of a page does not copy from the page before
- ☑ fill handle › no handle while a cell is being edited
- ☑ fill handle with tree data › an auto-created parent or an aggregated parent is not a fill source
- ☑ fillHandle 'series' › numbers go on with their step
- ☑ fillHandle 'series' › dates go on too, by month ends here
- ☑ fillHandle 'series' › one cell, and text, are copied
- ☑ fillHandle 'series' › sideways, a row goes on into the next column
- ☑ fillHandle 'series' › a value the column refuses is skipped, and the series goes on after it
- ☑ fillHandle 'series' › group rows in between are not counted
- ☑ fillHandle 'series' › Mod+D still copies

</details>

<details><summary><code>tests/components/FilterConditions.test.tsx</code> (22)</summary>

- ☑ filterConditions › without it there is one condition and the filter is what it was
- ☑ filterConditions › the second condition appears once the first is complete, without taking the focus
- ☑ filterConditions › filters by both conditions: %s *(×n)*
- ☑ filterConditions › or can be chosen before the second value, and switched back
- ☑ filterConditions › shows one more field for "between" in the second condition
- ☑ filterConditions › removing the second condition keeps the first and moves the focus to its menu
- ☑ filterConditions › emptying the first condition filters by the second and leaves both where they are
- ☑ filterConditions › a date preset changes the first condition and keeps the second, which has its presets in the menu only
- ☑ filterConditions › Clear filter removes both conditions
- ☑ filterConditions › shows the filter set from elsewhere while the popup is open
- ☑ filterConditions › works in the sidebar, which shares the editor
- ☑ filterConditions › set filters have no second condition
- ☑ a filter with several conditions, without filterConditions › is applied, described and editable
- ☑ a filter with several conditions, without filterConditions › shows a block for each of three conditions
- ☑ a filter with several conditions, without filterConditions › is cleaned up when code sets it
- ☑ the floating filter row › shows a filter with several conditions on a button that opens the popup
- ☑ the floating filter row › drops text still waiting to be applied when a filter with several conditions arrives
- ☑ the popup › opens where ResizeObserver is missing
- ☑ the popup › stays on its side of the header while it fits there
- ☑ a column with its own filterFn › is not offered a second condition when the grid filters
- ☑ a column with its own filterFn › is offered one when the server filters
- ☑ server data › fetchPage gets finished conditions only

</details>

<details><summary><code>tests/components/FilterDraft.test.tsx</code> (13)</summary>

- ☑ the filter editor keeps what is not finished › keeps a condition chosen before its value: %s *(×n)*
- ☑ the filter editor keeps what is not finished › keeps the condition when the value is emptied
- ☑ the filter editor keeps what is not finished › shows the filter set from elsewhere instead of the draft
- ☑ the filter editor keeps what is not finished › keeps the draft when another column is filtered
- ☑ the filter editor keeps what is not finished › undo replaces the draft
- ☑ the filter editor keeps what is not finished › Clear filter puts the editor back to its start
- ☑ the filter editor keeps what is not finished › between without an end value filters from its start, and the end value completes it
- ☑ the filter editor keeps what is not finished › sends a value typed back before the app has applied its config
- ☑ the filter editor keeps what is not finished › closing the popup drops an unfinished condition
- ☑ sidebar filter sections › a section stays open when its value is emptied
- ☑ sidebar filter sections › collapsing a section drops its unfinished condition
- ☑ sidebar filter sections › leaving the Filters tab drops an unfinished condition
- ☑ sidebar filter sections › a section opens when a filter arrives, and then only the user closes it

</details>

<details><summary><code>tests/components/FitColumns.test.tsx</code> (7)</summary>

- ☑ size columns to fit › ref.sizeColumnsToFit() fills the grid width, keeping the columns in proportion
- ☑ size columns to fit › never passes a column’s maxSize or goes under its minSize
- ☑ size columns to fit › meta.fit false, unresizable and built-in columns keep their widths and leave the rest to the others
- ☑ size columns to fit › hidden columns take no part
- ☑ size columns to fit › fitColumns fits on first render without adding an undo step
- ☑ size columns to fit › fitColumns fits again when a column is hidden
- ☑ size columns to fit › the header menu’s "Size columns to fit" fits the columns, and undo restores the widths

</details>

<details><summary><code>tests/components/HeadlessHistory.test.tsx</code> (4)</summary>

- ☑ headless filters › a filter set by an action or through the table keeps only its finished conditions
- ☑ headless history › history undoes and redoes edits and layout changes on one timeline
- ☑ headless history › configApi no longer exposes its internal timeline
- ☑ ref undo state › canUndo and canRedo report the timeline

</details>

<details><summary><code>tests/components/InfiniteCursor.test.tsx</code> (1)</summary>

- ☑ infinite scroll: a cursor that never moves › an empty page whose nextCursor is ${kind} equal to the last one stops paging with an error *(×n)*

</details>

<details><summary><code>tests/components/Locales.test.tsx</code> (6)</summary>

- ☑ ready-made languages › the main and headless entries export them
- ☑ ready-made languages › one import puts the whole grid in that language
- ☑ ready-made languages › dragging a column is described and announced in the language
- ☑ ready-made languages › the sidebar names what its grips do
- ☑ ready-made languages › long texts leave room for the sidebar's column names
- ☑ ready-made languages › changing the language changes the drag instructions too

</details>

<details><summary><code>tests/components/MasterDetail.test.tsx</code> (28)</summary>

- ☑ master-detail › without renderDetail there is no expand column
- ☑ master-detail › the arrow opens and closes a panel and is aria-expanded
- ☑ master-detail › rows without a detail get no arrow and ignore the toggle hotkey
- ☑ master-detail › onDetailExpandedChange receives the source row and the new state
- ☑ master-detail › single mode closes the open panel from every entry point
- ☑ master-detail › ref setDetailExpanded, expandAll and collapseAll open and close panels
- ☑ master-detail › panels stay open on the same rows when sorting and filtering
- ☑ master-detail › a removed row loses its panel
- ☑ master-detail › fetchPage rows keep their panel across a refresh
- ☑ detail panel accessibility and keys › the panel is a region named "Details for row N"
- ☑ detail panel accessibility and keys › Escape in a panel returns focus to the row
- ☑ detail panel accessibility and keys › Escape already handled inside the panel stays there
- ☑ detail panel accessibility and keys › keys inside a panel never trigger grid shortcuts
- ☑ detail panel accessibility and keys › typing and pasting in a panel input never edits the grid
- ☑ detail panel accessibility and keys › clicking inside a panel does not select the row
- ☑ expand column keyboard › the expand buttons are not tab stops, so Tab from a cell goes into its open panel
- ☑ panels own their keys › a key on a button in a panel keeps its default action and leaves the outer grid alone
- ☑ panels own their keys › arrow keys in a nested grid move only the nested grid
- ☑ review fixes › a panel closes when its row stops having a detail
- ☑ review fixes › Escape from a portaled popup inside a panel stays with the popup
- ☑ review fixes › Escape on an open combobox in a panel stays with the combobox
- ☑ review fixes › rebinding an action onto another shortcut key does not warn about a conflict
- ☑ panels with server data, double-clicks and row editing › a fetchPage panel stays open after a failed refresh
- ☑ panels with server data, double-clicks and row editing › double-clicking inside a panel does not reach onRowDoubleClick
- ☑ panels with server data, double-clicks and row editing › moving focus from a row edit into that row's panel saves the row edit
- ☑ row editing in a grid nested in a panel keeps the row open when moving between its editors
- ☑ a nested grid with the same row ids › never takes the outer grid's focus
- ☑ a panel's row number matches its row with pinned rows and pages

</details>

<details><summary><code>tests/components/NumberDateFilters.test.tsx</code> (3)</summary>

- ☑ the number filter offers long operator names and notBlank, and shows an old saved op by its new name
- ☑ the date filter offers blank and notBlank
- ☑ a config saved before 0.6 still filters when passed back as initialConfig or through ref.setConfig

</details>

<details><summary><code>tests/components/Pagination.test.tsx</code> (25)</summary>

- ☑ pagination: client data › pagination shows the first pageSize rows and pages forward
- ☑ pagination: client data › pageSize defaults to 25 with pagination
- ☑ pagination: client data › a sort change goes back to the first page
- ☑ pagination: client data › a page size change goes back to the first page
- ☑ pagination: client data › data that shrinks below the current page clamps the page index
- ☑ pagination: client data › asking for a page past the end shows the last page
- ☑ pagination: client data › onPaginationChange receives the new state
- ☑ pagination: client data › without pagination, grid.pagination is null and every row renders
- ☑ pagination: client data › pagination with fetchGroups is ignored and warns once
- ☑ pagination: styled grid › ref.setPagination shows that page
- ☑ pagination: styled grid › keyboard focus moves to the first row of the new page
- ☑ pagination: server data › server pagination asks fetchPage for the page shown, with its pageIndex
- ☑ pagination: server data › jumping to the last page passes pageIndex with no known cursor
- ☑ pagination: server data › without totalCount, Next follows nextCursor
- ☑ pagination: server data › a page response that arrives after a filter change is dropped
- ☑ pagination: pager bar › the pager shows the range, the page and the rows-per-page choice
- ☑ pagination: pager bar › Next, Previous, First and Last move between pages and disable at the ends
- ☑ pagination: pager bar › Last is hidden when the page count is unknown
- ☑ pagination: pager bar › changing rows per page shows the new size from the first page
- ☑ pagination: pager bar › the status footer counts every row, not just the page
- ☑ pagination: pager bar › classNames.pager styles the pager
- ☑ pagination: pager bar › without pagination there is no pager
- ☑ pagination: review fixes › rows on a later page announce their position in the whole list
- ☑ pagination: review fixes › a new page size forgets the cursors learnt with the old one
- ☑ pagination: review fixes › while a server page loads, the page count and row count stay

</details>

<details><summary><code>tests/components/PasteClear.test.tsx</code> (8)</summary>

- ☑ paste › paste writes parsed values as one batch with source "paste"
- ☑ paste › invalid and non-editable targets are skipped and the count is announced
- ☑ paste › paste skips group rows and never writes into collapsed groups
- ☑ paste › pasting into an open editor uses the input, not the grid
- ☑ paste › hotkeys.bindings.paste = null turns paste off
- ☑ clear › Delete clears the range as one batch and announces it
- ☑ clear › Backspace clears a multi-cell range but opens the editor on a single cell
- ☑ clear › paste and clear are one undo step each

</details>

<details><summary><code>tests/components/PinnedRows.test.tsx</code> (7)</summary>

- ☑ pinned rows › pinned top and bottom rows render with the column renderers
- ☑ pinned rows › pinned rows are not sorted or filtered with the data
- ☑ pinned rows › pinned rows are not selectable and not in export
- ☑ pinned rows › a pinned row id equal to a data row id renders both
- ☑ pinned rows › classNames.pinnedRow styles pinned rows
- ☑ pinned rows › aria-rowcount counts pinned rows
- ☑ pinned rows › without pinned rows nothing extra renders

</details>

<details><summary><code>tests/components/ReactQueryAdapter.test.tsx</code> (1)</summary>

- ☑ useGridInfiniteQuery › passes each page its pageIndex, also when React Query refetches every page

</details>

<details><summary><code>tests/components/RowDrag.test.tsx</code> (25)</summary>

- ☑ row drag › without rowDrag there are no grips
- ☑ row drag › each row has a grip named for screen readers
- ☑ row drag › keyboard: pick up, move down, drop
- ☑ row drag › keyboard: moving up past the first row drops before it
- ☑ row drag › each step is announced
- ☑ row drag › the drop position is shown on the target row
- ☑ row drag › Escape cancels
- ☑ row drag › dropping without moving changes nothing
- ☑ row drag › while a row is lifted, Space and the arrows do not select rows or move cell focus
- ☑ row drag › canDropRow removes positions
- ☑ row drag › grips are disabled while the grid is sorted
- ☑ row drag › only the focused row's grip is in the tab order
- ☑ row drag › pointer: drag a grip over the lower half of a row to drop after it
- ☑ row drag › pointer: a click on the grip without moving does not drop
- ☑ row drag: review fixes › Escape cancels a pointer drag even when the mouse moves before release
- ☑ row drag: review fixes › a click anywhere cancels a keyboard drag
- ☑ row drag: review fixes › focus leaving the grid cancels a keyboard drag, and keys outside it are left alone
- ☑ row drag: review fixes › lifting a row in a large grid stays fast
- ☑ row drag preview › while dragging, a preview follows the pointer and says where the row will land
- ☑ row drag preview › the preview is hidden from screen readers (announcements cover the keyboard)
- ☑ row drag with tree data › a row can be dropped inside another
- ☑ row drag with tree data › a parent is never offered its own children
- ☑ a nested grid's row with an outer row's id is no drop target
- ☑ a keyboard drop puts focus on the outer row's grip, not a nested one
- ☑ turning rowDrag off mid keyboard drag releases the keys

</details>

<details><summary><code>tests/components/RowEditing.test.tsx</code> (11)</summary>

- ☑ row editing › starting an edit opens editors on every editable cell of the row
- ☑ row editing › Tab moves between the row's editors without saving and stops at the ends
- ☑ row editing › Enter saves changed cells as one batch with source "row" and moves down
- ☑ row editing › Escape discards every draft in the row
- ☑ row editing › an invalid cell keeps the row open and focuses the first invalid editor
- ☑ row editing › moving focus to another row saves the row
- ☑ row editing › a checkbox toggles inside the draft and saves with the row
- ☑ row editing › a saved row is one undo step
- ☑ row editing: validation (0.6) › every invalid cell is marked, and the first one gets focus
- ☑ row editing: validation (0.6) › a cell the user did not change is not validated, so old data cannot block the save
- ☑ row editing: saving state (0.6) › the row is aria-busy while its edits save

</details>

<details><summary><code>tests/components/RowGrouping.test.tsx</code> (26)</summary>

- ☑ row grouping: selection › group checkbox selects every row in the group, even collapsed
- ☑ row grouping: selection › group checkbox is mixed when some rows are selected
- ☑ row grouping: selection › select all selects data rows only
- ☑ row grouping: selection › shift-click across a collapsed group selects its rows
- ☑ row grouping: selection › selection survives a grouping change
- ☑ row grouping: expansion, keyboard and ARIA › groupDefaultExpanded={1} opens the first level only
- ☑ row grouping: expansion, keyboard and ARIA › groupDefaultExpanded={-1} opens every level
- ☑ row grouping: expansion, keyboard and ARIA › a group the user collapses stays collapsed when data changes
- ☑ row grouping: expansion, keyboard and ARIA › the grid is a treegrid with aria-level while grouped
- ☑ row grouping: expansion, keyboard and ARIA › arrow keys expand and collapse a group, and ← on a row focuses its group
- ☑ row grouping: expansion, keyboard and ARIA › blank values form one "(Blank)" group
- ☑ row grouping: expansion, keyboard and ARIA › grouping by a hidden column still groups and uses its valueFormatter
- ☑ row grouping: expansion, keyboard and ARIA › grouping UI is hidden with treeData, and rows are not grouped
- ☑ row grouping: expansion, keyboard and ARIA › undo restores the previous grouping
- ☑ row grouping: columns sidebar › with no grouping, the sidebar says how to group (it is not a drop zone)
- ☑ row grouping: columns sidebar › sidebar "Group by" adds a grouping
- ☑ row grouping: columns sidebar › remove chip ungroups
- ☑ row grouping: columns sidebar › move down swaps the order
- ☑ row grouping: export › exports every row of collapsed groups, without group rows
- ☑ row grouping: export › export "selected" and copy include selected rows inside collapsed groups
- ☑ row grouping: Enter key › Enter reaches a cell's own key handler when the grid is not grouped
- ☑ group panel size and height › the group panel is small by default, at least 40px tall, and starts with a group icon
- ☑ group panel size and height › groupPanelSize sets the size of the chips and their buttons
- ☑ group panel size and height › groupPanelHeight sets the minimum height
- ☑ group panel chips › each chip label is a draggable button named after its column
- ☑ group panel chips › the remove button sits beside the drag handle, not inside it, and still ungroups

</details>

<details><summary><code>tests/components/SelectionSummary.test.tsx</code> (9)</summary>

- ☑ selection summary › is off unless showSelectionSummary is set
- ☑ selection summary › shows once more than one cell is selected, and goes again
- ☑ selection summary › follows the range; blank cells do not count
- ☑ selection summary › text alone has only a count
- ☑ selection summary › counts the right columns beside the checkbox column
- ☑ selection summary › counts the rows of the current page
- ☑ selection summary › group rows are not counted on top of their rows
- ☑ selection summary › new data changes it
- ☑ selection summary › speaks the grid's language, and is not read out on every change

</details>

<details><summary><code>tests/components/ServerGrouping.test.tsx</code> (36)</summary>

- ☑ server grouping: loading › fetchGroups receives pageIndex 0 for a first page, then 1
- ☑ server grouping: loading › loads the top level with fetchGroups({ groupKeys: [] })
- ☑ server grouping: loading › opening a last-level group calls fetchPage with groupKeys [Sales]
- ☑ server grouping: loading › opening an upper-level group calls fetchGroups with its path
- ☑ server grouping: loading › groupDefaultExpanded={-1} never calls fetchPage
- ☑ server grouping: loading › a filter change refetches and keeps open groups open
- ☑ server grouping: loading › only the latest response lands after rapid filter changes
- ☑ server grouping: loading › never more than 6 requests in flight
- ☑ server grouping: loading › server data without fetchGroups groups the loaded rows and warns once
- ☑ server grouping: rows, states and totals › group rows show server aggregates
- ☑ server grouping: rows, states and totals › footer combines top-level aggregates (sum and weighted avg)
- ☑ server grouping: rows, states and totals › a failed group shows Retry, which refetches
- ☑ server grouping: rows, states and totals › an empty top level shows the empty state
- ☑ server grouping: rows, states and totals › a failing top level shows the error state with Retry
- ☑ server grouping: rows, states and totals › a group list with nextCursor loads the next page when its "more" row renders
- ☑ server grouping: rows, states and totals › group checkbox selects that group's loaded rows
- ☑ server grouping: keyboard › → on a focused server group row opens it and loads its rows
- ☑ server grouping: blank groups › a group whose value is null shows "(Blank)"
- ☑ server grouping: loads only what is on screen › "Expand all" loads subgroups only for groups that render
- ☑ server grouping: 0.6 fixes › aria-rowcount counts the rows on screen, not the leaf rows inside the groups
- ☑ server grouping: 0.6 fixes › turning server grouping off aborts its requests and runs none of the queued ones
- ☑ server grouping: 0.6 fixes › a fetchGroups result without `groups` shows the error state instead of crashing
- ☑ server grouping: 0.6 fixes › an empty first top-level page with a nextCursor loads the next page
- ☑ server grouping: 0.6 fixes › a group list loads its next page once its "more" row is within loadMoreThreshold rows, before it renders
- ☑ server grouping: 0.6 fixes › export lists loaded rows in group order, not the order they loaded in
- ☑ server grouping: 0.6 fixes › selecting a collapsed server group skips its loaded rows that are not selectable
- ☑ server grouping: 0.6 fixes › after "Expand all", a last-level group reports itself closed, because its rows stay unloaded
- ☑ server grouping: 0.6 fixes › after "Expand all", one click opens a last-level group and loads its rows; the others stay open
- ☑ server grouping: 0.6 fixes › undo of an edit inside a group that has since been collapsed undoes that edit, not an older one
- ☑ server grouping: 0.6 fixes › an empty page whose nextCursor does not move shows the error state instead of asking forever
- ☑ server grouping: 0.6 fixes › a stuck cursor that is an object rebuilt on every response is caught too
- ☑ server grouping: 0.6 fixes › the stuck-cursor message comes from the locale
- ☑ server grouping: 0.6 fixes › under "Expand all", opening a last-level group keeps later-loading groups opening by themselves
- ☑ server grouping: 0.6 fixes › a nested level whose empty first page has a stuck cursor pages once, then shows the group error
- ☑ server grouping: headless › after "Expand all", row.toggleExpanded() opens a last-level group and closes an open one
- ☑ server grouping: headless › row.toggleExpanded() on a "load more" placeholder row leaves the expanded state alone

</details>

<details><summary><code>tests/components/SidebarTabs.test.tsx</code> (18)</summary>

- ☑ sidebar tabs › shows only the Columns button and panel by default
- ☑ sidebar tabs › shows a tab for each tab that is turned on
- ☑ sidebar tabs › turns tabs on one at a time
- ☑ sidebar tabs › a single tab other than columns shows its button and panel
- ☑ sidebar tabs › tabs sets the order, and a tab listed there is on unless its flag is false
- ☑ sidebar tabs › a flag turns on a tab that tabs leaves out, after the listed ones
- ☑ sidebar tabs › defaultTab falls back to the first shown tab when it is off
- ☑ sidebar tabs › with every tab off there is no sidebar
- ☑ sidebar tabs › the views tab also shows the toolbar Views button
- ☑ sidebar tabs › no toolbar Views button by default
- ☑ sidebar tabs › arrow keys still move between tabs
- ☑ sidebar panels (AG Grid style) › the side buttons show while the sidebar is closed
- ☑ sidebar panels (AG Grid style) › a side button opens its panel, and clicking it again closes it
- ☑ sidebar panels (AG Grid style) › another side button switches the open panel
- ☑ sidebar panels (AG Grid style) › the panel header shows its title and its close button closes it
- ☑ sidebar panels (AG Grid style) › closing with the close button moves focus to the panel button
- ☑ sidebar panels (AG Grid style) › the sidebar shortcut reopens the last panel used
- ☑ sidebar panels (AG Grid style) › arrow keys move between side buttons without opening a closed panel

</details>

<details><summary><code>tests/components/ToolbarControls.test.tsx</code> (5)</summary>

- ☑ toolbarControls › shows only the search box by default
- ☑ toolbarControls › shows each control that is turned on
- ☑ toolbarControls › hides the search box when search is off
- ☑ toolbarControls › the deprecated sidebarToggle adds no button: the sidebar has its own buttons
- ☑ toolbarControls › the export shortcut still opens the export menu when its button is hidden

</details>

<details><summary><code>tests/components/TreeData.test.tsx</code> (9)</summary>

- ☑ tree data › renders a treegrid with collapsed top-level rows and a tree column
- ☑ tree data › expands and collapses with the chevron
- ☑ tree data › opens levels with defaultExpanded and expands/collapses all through the ref
- ☑ tree data › shows aggregated values on parent rows
- ☑ tree data › quick search keeps the ancestors of matching rows
- ☑ tree data › selecting a parent checkbox selects its descendants and reports data rows
- ☑ tree data › ArrowRight expands and ArrowLeft collapses on the tree column
- ☑ tree data › supports nested children and parent ids
- ☑ tree data › counts tree rows in the footer, not data rows

</details>

<details><summary><code>tests/components/ViewsPanel.test.tsx</code> (8)</summary>

- ☑ views panel › a saved view is listed as the current view
- ☑ views panel › saving with no name uses the default name
- ☑ views panel › each view has icon actions named after the view
- ☑ views panel › built-in views can be duplicated and made default but not renamed or deleted
- ☑ views panel › renaming saves on Enter and Escape cancels
- ☑ views panel › deleting asks for a second click
- ☑ views panel › the star marks the default view
- ☑ views panel › duplicating adds a copy

</details>

<details><summary><code>tests/ssr/ssr.test.tsx</code> (5)</summary>

- ☑ server rendering › has no DOM globals in this environment
- ☑ server rendering › renders a client-data grid
- ☑ server rendering › renders grouped columns, selection, theme and RTL
- ☑ server rendering › renders a server-data grid without fetching
- ☑ server rendering › does not touch storage while rendering on the server

</details>

<details><summary><code>tests/unit/columns.test.ts</code> (21)</summary>

- ☑ resolveColumnId › prefers an explicit id
- ☑ resolveColumnId › falls back to accessorKey, replacing dots with underscores
- ☑ resolveColumnId › stringifies non-string accessor keys
- ☑ resolveColumnId › falls back to a string header
- ☑ resolveColumnId › throws when there is no id, accessorKey or string header
- ☑ isSystemColumn › recognises the selection and expand columns only
- ☑ buildTreeFromDefs / indexColumnDefs › builds the column tree from definitions
- ☑ buildTreeFromDefs / indexColumnDefs › indexes groups and leaves with labels
- ☑ buildTreeFromDefs / indexColumnDefs › uses meta.label, then string header, then id for labels
- ☑ getDefaultAlignment › left-aligns text and right-aligns numbers
- ☑ getDefaultAlignment › uses meta.align and lets the header follow it by default
- ☑ getDefaultAlignment › keeps an explicit headerAlign independent from align
- ☑ getDefaultAlignment › centres group headers unless headerAlign is set
- ☑ getDefaultAlignment › defaults to left for an unknown column
- ☑ prepareColumnDefs › enables every feature by default and registers the grid filter on leaves
- ☑ prepareColumnDefs › derives enable flags from meta
- ☑ prepareColumnDefs › lets explicit TanStack options win over meta
- ☑ prepareColumnDefs › keeps a custom filterFn
- ☑ prepareColumnDefs › uses the datetime sort for date columns unless a sortFn is set
- ☑ prepareColumnDefs › prepares nested columns recursively and leaves groups without a filterFn
- ☑ prepareColumnDefs › does not mutate the input definitions

</details>

<details><summary><code>tests/unit/coreTypes.test.ts</code> (1)</summary>

- ☑ core's framework-free types are the same as this package's

</details>

<details><summary><code>tests/unit/describeFilter.test.ts</code> (3)</summary>

- ☑ filter chips describe number and date operators, blank ones included
- ☑ filter chips join several conditions with the lower-case join text
- ☑ filter chips join conditions the way the language writes them

</details>

<details><summary><code>tests/unit/publicSurface.test.ts</code> (3)</summary>

- ☑ the main entry exports the documented runtime API
- ☑ the headless entry no longer exports the helpers deprecated in 0.5
- ☑ the exported ServerGroupsApi type matches the instance (no internal tree)

</details>

<details><summary><code>tests/unit/publicTypes.test.ts</code> (9)</summary>

- ☑ fetchPage accepts a function with a typed cursor
- ☑ filter values are typed, so a bare string is a type error
- ☑ useDataGrid options leave out props only the styled grid reads
- ☑ configs from the grid have every field; configs you pass in may leave some out
- ☑ defaultHotkeys and aggregations are read-only
- ☑ 1.0 removed the deprecated prop names and filter ops
- ☑ 1.0 no longer exports the internal helpers deprecated in 0.5
- ☑ 1.2 pagination, pinned rows and cell menu types are public
- ☑ 1.3 row drag and fill handle types are public

</details>

<details><summary><code>tests/unit/selection.test.ts</code> (5)</summary>

- ☑ useRowSelection › plain click selects only that row; ctrl-click toggles; shift-click selects a range
- ☑ useRowSelection › shift-range skips rows that are not selectable
- ☑ useRowSelection › ignores clicks in "none" mode and on unselectable rows
- ☑ useRowSelection › toggle with shift extends from the last anchor
- ☑ useRowSelection › selectAllAcrossPages / setRows / clear

</details>

<details><summary><code>tests/unit/selectionPerf.test.ts</code> (1)</summary>

- ☑ selection cost › checkState on an ungrouped grid does not scan the rows

</details>

<details><summary><code>tests/unit/useGridConfig.test.ts</code> (33)</summary>

- ☑ useGridConfig (uncontrolled) › starts from the default config, merged with initialConfig
- ☑ useGridConfig (uncontrolled) › applies updates and reports each change
- ☑ useGridConfig (uncontrolled) › ignores updaters that return the same object
- ☑ useGridConfig (uncontrolled) › applies two updates in the same tick on top of each other
- ☑ useGridConfig (uncontrolled) › sanitizes setConfig input
- ☑ useGridConfig undo / redo › undoes and redoes updates
- ☑ useGridConfig undo / redo › a new change after undo clears the redo stack
- ☑ useGridConfig undo / redo › undo and redo are no-ops on empty stacks
- ☑ useGridConfig undo / redo › keeps at most 50 undo steps by default
- ☑ useGridConfig undo / redo › honours a custom historyLimit
- ☑ useGridConfig undo / redo › updates with history: false are not undoable
- ☑ useGridConfig undo / redo › setConfig and reset are undoable; reset keeps the sidebar state
- ☑ useGridConfig undo / redo › setConfig from storage is not undoable
- ☑ useGridConfig undo / redo > coalescing › merges same-key updates within 1s into one undo step
- ☑ useGridConfig undo / redo > coalescing › the 1s window slides with each update
- ☑ useGridConfig undo / redo > coalescing › starts a new step after 1s of inactivity
- ☑ useGridConfig undo / redo > coalescing › does not coalesce different keys or un-keyed updates
- ☑ useGridConfig undo / redo > coalescing › an edit in between (which clears layout redo) breaks the coalescing run
- ☑ useGridConfig undo / redo > coalescing › undo breaks the coalescing run
- ☑ useGridConfig persistence › debounces writes and stores only the latest config
- ☑ useGridConfig persistence › honours persistWait and the default "config" key
- ☑ useGridConfig persistence › stores a change still waiting to be saved when the grid unmounts
- ☑ useGridConfig persistence › stores nothing on unmount when nothing changed
- ☑ useGridConfig persistence › persists undo and redo too
- ☑ useGridConfig persistence › loads, migrates and sanitizes a stored config from a sync adapter
- ☑ useGridConfig persistence › is not hydrated until an async adapter resolves
- ☑ useGridConfig persistence › hydrates with defaults when the adapter rejects or holds invalid JSON
- ☑ useGridConfig (controlled) › renders the config prop and reports changes without applying them
- ☑ useGridConfig (controlled) › sanitizes the controlled config
- ☑ useGridConfig (controlled) › supports undo when the parent applies every change
- ☑ useGridConfig (controlled) › reports a stored config to the parent instead of applying it
- ☑ library schema migrations › imported, applied and API configs from an older schema are all upgraded (an app may pass back a saved config)
- ☑ library schema migrations › the app's migrate receives a config already in the current library format

</details>

<details><summary><code>tests/unit/useInfiniteRows.test.ts</code> (20)</summary>

- ☑ useInfiniteRows › passes groupKeys: [] to fetchPage by default
- ☑ useInfiniteRows › does not fetch when enabled is false
- ☑ useInfiniteRows › is idle and never fetches without fetchPage
- ☑ useInfiniteRows › loads the first page with the query, page size and an abort signal
- ☑ useInfiniteRows › loads the next page from the previous cursor and appends rows
- ☑ useInfiniteRows › does not send a second request while one is in flight
- ☑ useInfiniteRows › stops at the end of the data
- ☑ useInfiniteRows › treats an undefined nextCursor as the end too
- ☑ useInfiniteRows › aborts the in-flight request and restarts from the first page when the query changes
- ☑ useInfiniteRows › drops a stale page even when the fetcher ignores the abort signal and resolves first
- ☑ useInfiniteRows › aborts a "load more" request when the query changes and resets the cursor
- ☑ useInfiniteRows › does not refetch for an equal query with a new identity
- ☑ useInfiniteRows › aborts the in-flight request on unmount
- ☑ useInfiniteRows › reports errors, blocks fetchNextPage and retries the first page
- ☑ useInfiniteRows › retries the failed next page, keeping loaded rows
- ☑ useInfiniteRows › ignores an error from an aborted request
- ☑ useInfiniteRows › refresh reloads from the first page
- ☑ useInfiniteRows › keeps the previous totalCount when a page omits it
- ☑ useInfiniteRows: pageIndex › infinite scroll passes how many pages have loaded as pageIndex
- ☑ useInfiniteRows: pageIndex › paged mode replaces the rows with the page asked for and passes its known cursor

</details>

<details><summary><code>tests/unit/views.test.ts</code> (4)</summary>

- ☑ useViews › lists built-in views as read-only and persists only user views
- ☑ useViews › applies a view and reports modifications against the current config
- ☑ useViews › loads stored user views
- ☑ useViews › cannot remove a built-in view through the hook

</details>

Helpers: `tests/fixtures.ts` (drift-tracked copy, phase 2) and `tests/setup.ts` (copy, phase 1).

---

## 10. E2E specs (31 files, 117 tests)

Run in `mcr.microsoft.com/playwright:v1.65.2-noble` against the built docs site. A feature group brings its own spec and the examples it needs (S23). Visual baselines are recorded fresh in Phase 6.

| File | Tests | Phase | Status |
| --- | --- | --- | --- |
| `e2e/a11y.spec.ts` | 2 | 5 | ☑ |
| `e2e/brand.spec.ts` | 8 | 5 | ☑ |
| `e2e/cell-menu.spec.ts` | 2 | 4.5 | ☑ |
| `e2e/column-colors.spec.ts` | 2 | 4.2 | ☑ |
| `e2e/column-renaming.spec.ts` | 3 | 4.2 | ☑ |
| `e2e/date-presets.spec.ts` | 1 | 4.3 | ☑ |
| `e2e/editing.spec.ts` | 5 | 4.8 | ☑ |
| `e2e/export-options.spec.ts` | 2 | 4.6 | ☑ |
| `e2e/external-controls.spec.ts` | 3 | 4.5 | ☑ |
| `e2e/fill-handle.spec.ts` | 3 | 4.8 | ☑ |
| `e2e/filter-conditions.spec.ts` | 1 | 4.3 | ☑ |
| `e2e/fit-columns.spec.ts` | 1 | 4.2 | ☑ |
| `e2e/fit-scrollbars.spec.ts` | 3 | 4.2 | ☑ |
| `e2e/frameworks.spec.ts` | 4 | 5 | ☑ |
| `e2e/getting-started.spec.ts` | 1 | 5 | ☑ |
| `e2e/grid-size.spec.ts` | 1 | 4.2 | ☑ |
| `e2e/grid.spec.ts` | 19 | 4.1–4.15 | ☑ |
| `e2e/grouping.spec.ts` | 8 | 4.9 | ☑ |
| `e2e/header.spec.ts` | 2 | 5 | ☑ |
| `e2e/install.spec.ts` | 2 | 5 | ☑ |
| `e2e/landing.spec.ts` | 10 | 5 | ☑ |
| `e2e/master-detail.spec.ts` | 5 | 4.11 | ☑ |
| `e2e/overview.spec.ts` | 5 | 5 | ☑ |
| `e2e/pagination.spec.ts` | 3 | 4.14 | ☑ |
| `e2e/pinned-rows.spec.ts` | 3 | 4.13 | ☑ |
| `e2e/row-drag.spec.ts` | 4 | 4.12 | ☑ |
| `e2e/seo.spec.ts` | 6 | 5 | ☑ |
| `e2e/sidebar-strip.spec.ts` | 3 | 4.5 | ☑ |
| `e2e/tree.spec.ts` | 3 | 4.10 | ☑ |
| `e2e/views.spec.ts` | 1 | 4.7 | ☑ |
| `e2e/visual.spec.ts` | 1 | 6 | ☑ against React's own pictures |

<details><summary><code>e2e/a11y.spec.ts</code> (2)</summary>

- ☑ no axe violations on ${path} *(×n)*
- ☑ the cell editing page has no axe violations with an editor open and with an error

</details>

<details><summary><code>e2e/brand.spec.ts</code> (8)</summary>

- ☑ brand theme › dark system preference is applied before the app script runs (no flash)
- ☑ brand theme › a stored light choice wins over a dark system preference
- ☑ brand theme › dark mode uses the logo navy background
- ☑ site shell › the header links to GitHub Sponsors and to Buy Me a Coffee
- ☑ site shell › the theme toggle cycles system, light and dark and remembers the choice
- ☑ site shell › the favicon set is served
- ☑ site shell › the footer links to GitHub, npm and both sponsor pages
- ☑ visitors can ask for priority support by email

</details>

<details><summary><code>e2e/cell-menu.spec.ts</code> (2)</summary>

- ☑ right-click opens the cell menu, Copy writes the clipboard, Escape closes it
- ☑ Shift+F10 opens the menu on the focused cell

</details>

<details><summary><code>e2e/column-colors.spec.ts</code> (2)</summary>

- ☑ column colours paint headers and cells, and row hover still shows over them
- ☑ a selected row is highlighted, and the hover colour differs from it

</details>

<details><summary><code>e2e/column-renaming.spec.ts</code> (3)</summary>

- ☑ rename from the header menu, then restore the title with F2 and an empty name
- ☑ selecting text in the box with the mouse neither drags nor sorts the column
- ☑ clicking a cell saves the name, and a locked column has no menu item

</details>

<details><summary><code>e2e/date-presets.spec.ts</code> (1)</summary>

- ☑ a date filter offers the chosen presets

</details>

<details><summary><code>e2e/editing.spec.ts</code> (5)</summary>

- ☑ keyboard editing flow with real focus: type, Tab, Enter, Escape
- ☑ a failed save shows the error on the cell
- ☑ a draft survives scrolling the editing cell out of view and back
- ☑ pasting tab-separated text from the clipboard fills the range
- ☑ row editing saves with Enter

</details>

<details><summary><code>e2e/export-options.spec.ts</code> (2)</summary>

- ☑ a button exports chosen columns with semicolons
- ☑ the export menu uses the grid-wide options

</details>

<details><summary><code>e2e/external-controls.spec.ts</code> (3)</summary>

- ☑ app buttons open sidebar panels with no strip, and closing returns focus to the button
- ☑ the app search box filters the grid, and Save view adds a view to the app’s list
- ☑ sorting the grid enables the app’s Undo button, and Undo puts the sort back

</details>

<details><summary><code>e2e/fill-handle.spec.ts</code> (3)</summary>

- ☑ dragging the fill handle copies a value down, and one undo reverts it
- ☑ Ctrl+D fills the selection down and does not open the bookmark dialog
- ☑ dragging two numbers goes on counting

</details>

<details><summary><code>e2e/filter-conditions.spec.ts</code> (1)</summary>

- ☑ filters a column by two conditions in ${dir} *(×n)*

</details>

<details><summary><code>e2e/fit-columns.spec.ts</code> (1)</summary>

- ☑ fitColumns fills the grid width within each column’s limits, and refits when the window resizes

</details>

<details><summary><code>e2e/fit-scrollbars.spec.ts</code> (3)</summary>

- ☑ fitColumns keeps the vertical scrollbar’s room, so the fit doesn’t change when rows stop overflowing
- ☑ a grid without fitColumns keeps no empty scrollbar room when its rows fit
- ☑ at 150% display scale › fitColumns fits the true width, so a rounded-up clientWidth never makes the columns overflow

</details>

<details><summary><code>e2e/frameworks.spec.ts</code> (4)</summary>

- ☑ the header switches to the same page in another framework
- ☑ the switcher is in the menu on small screens
- ☑ the overview lists every supported framework with its package and docs
- ☑ getting started points Vue, Angular and Svelte users to their docs

</details>

<details><summary><code>e2e/getting-started.spec.ts</code> (1)</summary>

- ☑ Getting Started has the sections every GridWise package shares, and names only this package

</details>

<details><summary><code>e2e/grid-size.spec.ts</code> (1)</summary>

- ☑ a grid fills its container by default, even in a flex row, and width sets it instead

</details>

<details><summary><code>e2e/grid.spec.ts</code> (19)</summary>

- ☑ sorts on header click and adds a secondary sort with shift
- ☑ sorts with Enter on a focused header
- ☑ drag moves a child among its siblings only
- ☑ dragging a group moves all its children
- ☑ locked column cannot be moved or passed
- ☑ keyboard drag and drop
- ☑ resizes a column by dragging its edge
- ☑ pins a column from the header menu and it stays put on horizontal scroll
- ☑ global search filters rows
- ☑ sums up the selected cells
- ☑ copies a cell range as TSV
- ☑ exports CSV with grouped header rows
- ☑ persists layout across reloads
- ☑ undo restores the previous layout
- ☑ RTL puts start-pinned columns on the right
- ☑ infinite scroll loads more rows
- ☑ sidebar hides a column
- ☑ a column outside any header group spans both header rows with its label centred
- ☑ a ready-made language covers the toolbar, menus and row count

</details>

<details><summary><code>e2e/grouping.spec.ts</code> (8)</summary>

- ☑ client: drag a header onto the group bar, totals and group selection
- ☑ server: arrow keys open a group and its rows load
- ☑ group panel chips › chips stand out from the panel
- ☑ group panel chips › dragging a chip onto another reorders the groups
- ☑ group panel chips › a header dropped on the panel is announced by the panel, not its id
- ☑ group panel chips › the keyboard reorders a chip: Space, an arrow, Space
- ☑ group panel chips › dragging a chip out of the panel removes its group
- ☑ group panel chips › a header dropped before the first chip becomes the first group

</details>

<details><summary><code>e2e/header.spec.ts</code> (2)</summary>

- ☑ header links to npm and GitHub with live download and star counts
- ☑ header links still show when the counts are unavailable

</details>

<details><summary><code>e2e/install.spec.ts</code> (2)</summary>

- ☑ install tabs show npm, pnpm, yarn and bun commands and copy the chosen one
- ☑ the chosen package manager is remembered on other pages

</details>

<details><summary><code>e2e/landing.spec.ts</code> (10)</summary>

- ☑ the hero has the headline, both calls to action and a live, sortable grid
- ☑ the hero content is centred, not stuck to the left edge
- ☑ the virtualization card keeps the DOM small with 100,000 rows
- ☑ the performance showcase loads 100k rows and reports a render time
- ☑ the comparison table and the sponsor links are present
- ☑ the comparison table shows master-detail as included
- ☑ the comparison table shows cell editing as included
- ☑ the home page has no axe violations in ${scheme} mode *(×n)*
- ☑ nothing on the home page overflows sideways at ${width}px *(×n)*
- ☑ the sponsors section lists three empty tiers that invite sponsors

</details>

<details><summary><code>e2e/master-detail.spec.ts</code> (5)</summary>

- ☑ Tab moves into an open panel and Escape comes back
- ☑ a nested grid in a panel keeps its own keyboard
- ☑ a tall panel pushes the rows below it down without overlap
- ☑ single mode with hasDetail: one panel at a time, no arrow without orders
- ☑ the master-detail page has no axe violations with a panel open

</details>

<details><summary><code>e2e/overview.spec.ts</code> (5)</summary>

- ☑ the feature tour opens on a grouped, editable grid with every feature on
- ☑ the feature tour switches grids with the arrow keys and mounts only the open tab
- ☑ the feature tour's ${tab} tab has no axe violations *(×n)*
- ☑ the Everything grid edits a cell inside an open group and keeps the edit
- ☑ the Custom tab drives the grid from its own toolbar, with no built-in toolbar or sidebar buttons

</details>

<details><summary><code>e2e/pagination.spec.ts</code> (3)</summary>

- ☑ Next shows the next page from its top
- ☑ keyboard focus follows to the new page
- ☑ server pagination jumps to the last page

</details>

<details><summary><code>e2e/pinned-rows.spec.ts</code> (3)</summary>

- ☑ pinned rows stay in view while the body scrolls
- ☑ pinned row cells line up with the header when scrolled sideways
- ☑ the focused row is never hidden under the pinned rows

</details>

<details><summary><code>e2e/row-drag.spec.ts</code> (4)</summary>

- ☑ dragging a grip below another row moves the row there
- ☑ dragging near the bottom edge scrolls, and the row can be dropped far down
- ☑ keyboard: Shift+Tab to the grip, Space, arrow down, Space
- ☑ tree data: dropping on the middle of a folder moves the row inside it

</details>

<details><summary><code>e2e/seo.spec.ts</code> (6)</summary>

- ☑ each route has its own built HTML with title, description and canonical URL
- ☑ the home page keeps the site title and gets a canonical URL
- ☑ sitemap.xml lists every docs page
- ☑ the 404 fallback page is kept out of search results
- ☑ the tab title follows client-side navigation
- ☑ a link to a route’s .html file opens the route

</details>

<details><summary><code>e2e/sidebar-strip.spec.ts</code> (3)</summary>

- ☑ the sidebar strip labels are readable on the default header
- ☑ the sidebar strip labels stay readable when the theme makes the header dark
- ☑ a filter section keeps its condition while its value is empty, and closes only when the user closes it

</details>

<details><summary><code>e2e/tree.spec.ts</code> (3)</summary>

- ☑ path tree: fillers, levels, aggregation and expand/collapse
- ☑ arrow keys collapse a row and move to its parent
- ☑ parent-id tree shows the org chart

</details>

<details><summary><code>e2e/views.spec.ts</code> (1)</summary>

- ☑ the views panel has no axe violations with views saved, modified and a delete armed (${scheme}) *(×n)*

</details>

<details><summary><code>e2e/visual.spec.ts</code> (1)</summary>

- ☑ theme ${theme} ${mode} *(×n)*

</details>

Helper: `e2e/helpers.ts` (phase 1).

---

## 11. Docs pages (47, in navigation order)

Same slug, title, order and headings. Phase 5, except that an example is written with the feature group it shows.

| # | Section | Slug | Title | Examples | Props tables | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Getting Started | `/` | Overview |  |  | ☑ `e2e/landing`, `e2e/overview` |
| 2 | Getting Started | `/getting-started` | Getting Started | `BasicGrid`, `GridSize` |  | ☑ `e2e/docs-examples` |
| 3 | Getting Started | `/playground` | Playground | `Playground` |  | ☑ `e2e/docs-examples` |
| 4 | Features | `/features/sorting` | Sorting | `MultiSort` |  | ☑ `e2e/docs-examples` |
| 5 | Features | `/features/filtering` | Filtering | `Filtering`, `ServerFilters` | `NumberFilterValue` | ☑ `e2e/docs-examples` |
| 6 | Features | `/features/row-selection` | Row Selection | `RowSelection`, `SelectAcrossPages` |  | ☑ `e2e/docs-examples` |
| 7 | Features | `/features/virtualization` | Virtualization | `Virtualization` |  | ☑ `e2e/docs-examples` |
| 8 | Features | `/features/infinite-scroll` | Infinite Scroll | `InfiniteScroll`, `InfiniteReactQuery` | `FetchPageParams`, `FetchPageResult`, `ExternalDataSource` | ☑ `e2e/docs-examples` |
| 9 | Features | `/features/pagination` | Pagination | `Pagination`, `ServerPagination` | `PaginationState`, `GridPaginationApi` | ☑ `e2e/docs-examples` |
| 10 | Features | `/features/tree-data` | Tree Data | `TreeData`, `TreeDataOrgChart` |  | ☑ `e2e/docs-examples` |
| 11 | Features | `/features/grouped-columns` | Grouped Columns | `GroupedColumns` |  | ☑ `e2e/docs-examples` |
| 12 | Features | `/features/cell-range` | Cell Range & Clipboard | `CellRange` |  | ☑ `e2e/docs-examples` |
| 13 | Features | `/features/export` | Export | `Export`, `ExportAll` | `ExportOptions` | ☑ `e2e/docs-examples` |
| 14 | Features | `/features/header-menu` | Header Menu | `HeaderMenu`, `CellMenu` | `ContextMenuItem`, `ContextMenuParams` | ☑ `e2e/docs-examples` |
| 15 | Features | `/features/drag-and-drop` | Drag & Drop | `DragAndDrop` |  | ☑ `e2e/docs-examples` |
| 16 | Features | `/features/resizing` | Resizing | `Resizing`, `FitColumns` |  | ☑ `e2e/docs-examples` |
| 17 | Features | `/features/pinning` | Pinning | `Pinning` |  | ☑ `e2e/docs-examples` |
| 18 | Features | `/features/pinned-rows` | Pinned Rows | `PinnedRows` |  | ☑ `e2e/docs-examples` |
| 19 | Features | `/features/row-drag` | Row Drag | `RowDrag`, `TreeRowDrag` |  | ☑ `e2e/docs-examples` |
| 20 | Features | `/features/alignment` | Alignment | `Alignment` |  | ☑ `e2e/docs-examples` |
| 21 | Features | `/features/column-renaming` | Column Renaming | `ColumnRenaming` |  | ☑ `e2e/docs-examples` |
| 22 | Features | `/features/column-colors` | Column Colors | `ColumnColors` |  | ☑ `e2e/docs-examples` |
| 23 | Features | `/features/sidebar` | Columns Sidebar | `Sidebar` | `SidebarOptions` | ☑ `e2e/docs-examples` |
| 24 | Features | `/features/toolbar` | Toolbar | `ToolbarControls` | `ToolbarControls` | ☑ `e2e/docs-examples` |
| 25 | Features | `/features/external-controls` | External Controls | `ExternalControls` |  | ☑ `e2e/docs-examples` |
| 26 | Features | `/features/persistence` | Config Persistence | `Persistence` |  | ☑ `e2e/docs-examples` |
| 27 | Features | `/features/saved-views` | Saved Views | `SavedViews` | `GridView` | ☑ `e2e/docs-examples` |
| 28 | Features | `/features/error-handling` | Error Handling | `ErrorHandling`, `EmptyLoading` |  | ☑ `e2e/docs-examples` |
| 29 | Features | `/advanced/cell-editing` | Cell Editing | `CellEditing`, `SpreadsheetEditing`, `RowEditing`, `CustomEditor` | `CellEditorProps`, `GridEditingApi` | ☑ `e2e/docs-examples` |
| 30 | Features | `/advanced/fill-handle` | Fill Handle | `FillHandle` |  | ☑ `e2e/docs-examples` |
| 31 | Features | `/advanced/row-grouping` | Row Grouping & Aggregation | `RowGroupingGrid`, `GroupPanelSizes`, `ServerGroupingGrid` |  | ☑ `e2e/docs-examples` |
| 32 | Features | `/advanced/master-detail` | Master-Detail | `MasterDetail`, `MasterDetailSingle`, `MasterDetailForm` |  | ☑ `e2e/docs-examples` |
| 33 | Customization | `/theming` | Theming | `Theming`, `CustomTheme` | `GridTokens` | ☑ `e2e/docs-examples` |
| 34 | Customization | `/features/i18n-rtl` | i18n & RTL |  | `GridLocale` | ☑ `e2e/docs-examples` |
| 35 | Customization | `/hotkeys` | Hotkeys | `Hotkeys` | `HotkeysOptions` | ☑ `e2e/docs-examples` |
| 36 | Customization | `/headless` | Headless | `Headless` | `DataGridInstance`, `GridActions` | ☑ `e2e/docs-examples` |
| 37 | API Reference | `/api/props` | Props |  | `DataGridProps` | ☑ `e2e/docs-examples` |
| 38 | API Reference | `/api/column-def` | ColumnDef & meta |  | `GridColumnMeta` | ☑ `e2e/docs-examples` |
| 39 | API Reference | `/api/events` | Events |  | `DataGridProps`, `CellEventParams` | ☑ `e2e/docs-examples` |
| 40 | API Reference | `/api/ref` | Ref methods | `Export` | `DataGridRef` | ☑ `e2e/docs-examples` |
| 41 | API Reference | `/api/config` | GridConfig schema | `ControlledConfig` | `GridConfig` | ☑ `e2e/docs-examples` |
| 42 | API Reference | `/api/storage` | Storage adapter | `ApiStorage` | `StorageAdapter` | ☑ `e2e/docs-examples` |
| 43 | Examples | `/recipes` | Recipes | `UrlState` |  | ☑ `e2e/docs-examples` |
| 44 | Guides | `/performance` | Performance | `PerfBench` |  | ☑ `e2e/docs-examples` |
| 45 | Guides | `/contributing` | Contributing & Support |  |  | ☑ `e2e/docs-examples` |
| 46 | Guides | `/changelog` | Changelog |  |  | ☑ `e2e/docs-examples` |
| 47 | Guides | `/versioning` | Versioning & Upgrading |  |  | ☑ `e2e/docs-examples` |

---

## 12. Examples (63, and 3 shared files)

Rewritten in Solid at the same path, shown on the site as their own source.

| Example | Shown on | Status |
| --- | --- | --- |
| `Alignment` | `/features/alignment` | ☑ |
| `ApiStorage` | `/api/storage` | ☑ |
| `BasicGrid` | `/getting-started` | ☑ |
| `CellEditing` | `/advanced/cell-editing` | ☑ |
| `CellMenu` | `/features/header-menu` | ☑ |
| `CellRange` | `/features/cell-range` | ☑ |
| `ColumnColors` | `/features/column-colors` | ☑ |
| `ColumnRenaming` | `/features/column-renaming` | ☑ |
| `ControlledConfig` | `/api/config` | ☑ |
| `CustomEditor` | `/advanced/cell-editing` | ☑ |
| `CustomTheme` | `/theming` | ☑ |
| `DragAndDrop` | `/features/drag-and-drop` | ☑ |
| `EmptyLoading` | `/features/error-handling` | ☑ |
| `ErrorHandling` | `/features/error-handling` | ☑ |
| `Export` | `/features/export`, `/api/ref` | ☑ |
| `ExportAll` | `/features/export` | ☑ |
| `ExternalControls` | `/features/external-controls` | ☑ |
| `FillHandle` | `/advanced/fill-handle` | ☑ |
| `Filtering` | `/features/filtering` | ☑ |
| `FitColumns` | `/features/resizing` | ☑ |
| `GridSize` | `/getting-started` | ☑ |
| `GroupPanelSizes` | `/advanced/row-grouping` | ☑ |
| `GroupedColumns` | `/features/grouped-columns` | ☑ |
| `HeaderMenu` | `/features/header-menu` | ☑ |
| `Headless` | `/headless` | ☑ |
| `Hotkeys` | `/hotkeys` | ☑ |
| `I18nRtl` | `/features/i18n-rtl` | ☑ |
| `InfiniteReactQuery` → `InfiniteSolidQuery` | `/features/infinite-scroll` | ☑ `e2e/docs-examples` |
| `InfiniteScroll` | `/features/infinite-scroll` | ☑ |
| `KitchenSink` | landing, overview or playground components | ☑ `e2e/overview` |
| `KitchenSinkServer` | landing, overview or playground components | ☑ `e2e/overview` |
| `MasterDetail` | `/advanced/master-detail` | ☑ |
| `MasterDetailForm` | `/advanced/master-detail` | ☑ |
| `MasterDetailSingle` | `/advanced/master-detail` | ☑ |
| `MultiSort` | `/features/sorting` | ☑ |
| `Pagination` | `/features/pagination` | ☑ |
| `PerfBench` | `/performance` | ☑ |
| `Persistence` | `/features/persistence` | ☑ |
| `PinnedRows` | `/features/pinned-rows` | ☑ |
| `Pinning` | `/features/pinning` | ☑ |
| `Playground` | `/playground` | ☑ |
| `QuickStart` | landing, overview or playground components | ☑ `e2e/landing` |
| `Resizing` | `/features/resizing` | ☑ |
| `RowDrag` | `/features/row-drag` | ☑ |
| `RowEditing` | `/advanced/cell-editing` | ☑ |
| `RowGroupingGrid` | `/advanced/row-grouping` | ☑ |
| `RowSelection` | `/features/row-selection` | ☑ |
| `SavedViews` | `/features/saved-views` | ☑ |
| `SelectAcrossPages` | `/features/row-selection` | ☑ |
| `ServerFilters` | `/features/filtering` | ☑ |
| `ServerGroupingGrid` | `/advanced/row-grouping` | ☑ |
| `ServerPagination` | `/features/pagination` | ☑ |
| `Sidebar` | `/features/sidebar` | ☑ |
| `SpreadsheetEditing` | `/advanced/cell-editing` | ☑ |
| `Theming` | `/theming` | ☑ |
| `ToolbarControls` | `/features/toolbar` | ☑ |
| `TourCustom` | landing, overview or playground components | ☑ `e2e/overview` |
| `TourTree` | landing, overview or playground components | ☑ `e2e/overview` |
| `TreeData` | `/features/tree-data` | ☑ |
| `TreeDataOrgChart` | `/features/tree-data` | ☑ |
| `TreeRowDrag` | `/features/row-drag` | ☑ |
| `UrlState` | `/recipes` | ☑ |
| `Virtualization` | `/features/virtualization` | ☑ |

Shared: `columns.ts`, `mockApi.ts`, `toolbar.ts` (drift-tracked copies).

---

## 13. Docs shell, repo files and brand (106)

| React file | Solid | Phase | Status |
| --- | --- | --- | --- |
| `apps/docs/.gitignore` | the repo has one, at its root | 1 | ☑ |
| `apps/docs/.oxlintrc.json` | the repo has one, at its root | 1 | ☑ `pnpm lint` |
| `apps/docs/index.html` | Solid version, same path | 1 | ☑ |
| `apps/docs/package.json` | Solid version, same path | 1 | ☑ |
| `apps/docs/public/android-chrome-192x192.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/android-chrome-512x512.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/apple-touch-icon.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/bmc_qr.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/brand/bmc-qr.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/brand/icon-160.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/brand/wordmark-dark.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/brand/wordmark-light.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/favicon-16x16.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/favicon-32x32.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/favicon.ico` | copy | 5 | ☑ |
| `apps/docs/public/favicon.svg` | copy | 5 | ☑ |
| `apps/docs/public/logo.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/logo_with_name.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/logo_with_name_dark.png` | Solid version, same path | 5 | ☑ |
| `apps/docs/public/site.webmanifest` | copy | 5 | ☑ |
| `apps/docs/scripts/generate-api.ts` | Solid version, same path | 5 | ☑ |
| `apps/docs/scripts/make-icons.mjs` | Solid version, same path | 5 | ☑ not run: the icons are React's own files |
| `apps/docs/scripts/prerender.ts` | Solid version, same path | 5 | ☑ run by hand: 47 pages, then the site started from them |
| `apps/docs/scripts/seo-pages.ts` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/brand/frameworks.ts` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/brand/gridTheme.ts` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/brand/links.ts` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/brand/sponsors.ts` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/CodeBlock.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/DocLayout.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/DocsSettings.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/Example.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/InstallTabs.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/LiveExample.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/OtherFrameworks.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/PropsTable.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/RepoLinks.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/landing/Bento.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/CodeToResult.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/Community.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/Comparison.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/Frameworks.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/Hero.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/LazyMount.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/MiniDemos.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/PerfShowcase.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/Reveal.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/landing/Sponsors.tsx` | Solid version, same path | 5 | ☑ `e2e/landing` |
| `apps/docs/src/components/mdxComponents.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/overview/FeatureTour.tsx` | Solid version, same path | 5 | ☑ `e2e/overview`, `e2e/landing` |
| `apps/docs/src/components/overview/LiveMarket.tsx` | Solid version, same path | 5 | ☑ `e2e/overview`, `e2e/landing` |
| `apps/docs/src/components/overview/Overview.tsx` | Solid version, same path | 5 | ☑ `e2e/overview`, `e2e/landing` |
| `apps/docs/src/components/overview/StyledShowcase.tsx` | Solid version, same path | 5 | ☑ `e2e/overview`, `e2e/landing` |
| `apps/docs/src/components/overview/market.ts` | Solid version, same path | 5 | ☑ `e2e/overview`, `e2e/landing` |
| `apps/docs/src/components/overview/overview.css` | copy | 5 | ☑ `e2e/overview`, `e2e/landing` |
| `apps/docs/src/components/site/BrandLogo.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/site/ExampleSettings.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/site/FrameworkIcon.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/site/FrameworkSwitcher.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/site/Icons.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/site/SiteFooter.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/site/SiteHeader.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/site/SponsorButton.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/components/site/ThemeToggle.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/env.d.ts` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/generated/api.json` | generated | 5 | ☑ |
| `apps/docs/src/index.css` | copy | 5 | ☑ |
| `apps/docs/src/main.tsx` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/nav.ts` | Solid version, same path | 5 | ☑ |
| `apps/docs/src/styles/tokens.css` | copy | 5 | ☑ |
| `apps/docs/tsconfig.app.json` | Solid version, same path | 1 | ☑ |
| `apps/docs/tsconfig.json` | Solid version, same path | 1 | ☑ |
| `apps/docs/tsconfig.node.json` | Solid version, same path | 1 | ☑ |
| `apps/docs/vite.config.ts` | Solid version, same path | 1 | ☑ |
| `.github/FUNDING.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `.github/ISSUE_TEMPLATE/bug_report.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `.github/ISSUE_TEMPLATE/config.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `.github/ISSUE_TEMPLATE/feature_request.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `.github/PULL_REQUEST_TEMPLATE.md` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `.github/assets/compare-dark.png` | taken from the Solid docs | 5 | ☑ |
| `.github/assets/compare-light.png` | taken from the Solid docs | 5 | ☑ |
| `.github/assets/ledger-dark.png` | taken from the Solid docs | 5 | ☑ |
| `.github/assets/ledger-light.png` | taken from the Solid docs | 5 | ☑ |
| `.github/assets/live-dark.gif` | recorded again from the Solid grid | 5 | ☑ |
| `.github/assets/live-light.gif` | recorded again from the Solid grid | 5 | ☑ |
| `.github/assets/team-dark.png` | taken from the Solid docs | 5 | ☑ |
| `.github/assets/team-light.png` | taken from the Solid docs | 5 | ☑ |
| `.github/assets/tour-dark.gif` | recorded again from the Solid grid | 5 | ☑ |
| `.github/assets/tour-light.gif` | recorded again from the Solid grid | 5 | ☑ |
| `.github/assets/tree-dark.png` | taken from the Solid docs | 5 | ☑ |
| `.github/assets/tree-light.png` | taken from the Solid docs | 5 | ☑ |
| `.github/labels.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `.github/workflows/ci.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `.github/workflows/docs.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 5 | ⛔ PR #22 waits for the first npm release |
| `.github/workflows/labels.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `.github/workflows/needs-repro.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `.github/workflows/release.yml` | from `vue-gridwise` (`needs-repro.yml` from Svelte) | 1 | ☑ |
| `examples/repro-template/.stackblitzrc` | Solid version, same path | 1 | ☑ type-checked in CI |
| `examples/repro-template/README.md` | Solid version, same path | 1 | ☑ type-checked in CI |
| `examples/repro-template/index.html` | Solid version, same path | 1 | ☑ type-checked in CI |
| `examples/repro-template/package.json` | Solid version, same path | 1 | ☑ type-checked in CI |
| `examples/repro-template/src/App.tsx` | Solid version, same path | 1 | ☑ type-checked in CI |
| `examples/repro-template/src/main.tsx` | Solid version, same path | 1 | ☑ type-checked in CI |
| `examples/repro-template/tsconfig.json` | Solid version, same path | 1 | ☑ type-checked in CI |
| `examples/repro-template/vite.config.ts` | Solid version, same path | 1 | ☑ type-checked in CI |
| `packages/datagrid/.size-limit.json` | Solid version, same path | 1, 6 | ☑ `pnpm size` |

| Site item | Phase | Status |
| --- | --- | --- |
| README with exactly React's 12 headings | 5 | ☑ |
| Framework switcher with Solid as the current framework | 5 | ☑ `e2e/frameworks` |
| Prerendered HTML, sitemap, 404 page, canonical links | 5 | ☑ `e2e/seo` |
| Search, table of contents, copy buttons, light and dark | 5 | ☑ `e2e/docs-shell`, `e2e/brand`, `e2e/install` |
| Playground with a generator that writes Solid code | 5 | ☑ `e2e/docs-examples` |
| Benchmark page and `bench/run.ts` budgets | 6 | ☑ `pnpm bench` |
| Repro template (StackBlitz) | 1, 6 | ◐ built and opened outside the monorepo from the packed file; StackBlitz itself needs the npm release |
| `docs.yml` deploy | 5 | ⛔ PR #22 waits for the first npm release (owner, 2026-12-30) |
