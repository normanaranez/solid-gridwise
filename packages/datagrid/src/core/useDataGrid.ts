import { batch, createComputed, createEffect, createMemo, createSignal, on, onCleanup, untrack } from 'solid-js';
import { createDebouncer, createThrottler } from '@tanstack/solid-pacer';
import {
  functionalUpdate,
  type CellSelectionState,
  type ColumnFiltersState,
  type ColumnPinningState,
  type ColumnSizingState,
  type ColumnVisibilityState,
  type ExpandedState,
  type GroupingState,
  type RowData,
  type SolidTable,
  type SortingState,
  type TableOptions,
  type Updater,
  type columnResizingState,
} from '@tanstack/solid-table';
import type {
  Align,
  AlignmentConfig,
  DataGridProps,
  Density,
  FilterItem,
  GridColumnDef,
  GridConfig,
  GridRow,
  PinSide,
} from '../types';
import { action } from './action';
import { createGridTable } from './createGridTable';
import { gridFeatures, type GridFeatures } from './features';
import {
  buildTreeFromDefs,
  getDefaultAlignment,
  indexColumnDefs,
  isRenamable,
  isSystemColumn,
  asShape,
  prepareColumnDefs,
  type ColumnInfo,
} from './columns';
import {
  CONFIG_VERSION,
  countSelected,
  createOverlayStore,
  getLeafIds,
  getPinSide,
  getRootId,
  indexTree,
  normalizeFilter,
  isServerGroupOpen,
  isServerNode,
  mergeBounds,
  mergeLocale,
  moveColumn as moveColumnInTree,
  orderTree,
  pinColumn as pinColumnInTree,
  sanitizeConfig,
  setColumnLabel,
  setRowsSelected,
  setTreeRowSelected,
  stableStringify,
  treeCheckState,
  valuesEqual,
  type ColumnFilterValue,
  type ColumnNode,
  type ConfigDefaults,
  type GridLocale,
  type OverlayEntry,
} from '@gridwise/core';
import { useGridConfig, type GridConfigApi } from '../features/persistence/useGridConfig';
import { useViews, type ViewsApi } from '../features/persistence/views';
import { useInfiniteRows, type DataQuery, type InfiniteStatus } from '../features/infinite/useInfiniteRows';
import { useRowSelection, type RowSelectionApi } from '../features/selection/useRowSelection';
import { groupCheckState, groupLeafIds } from '../features/grouping/groupSelection';
import { useServerGroups, type ServerGroupsApi } from '../features/grouping/useServerGroups';
import { useWarnOnce } from './warnOnce';
import { useTreeColumns, useTreeModel, type TreeState } from '../features/tree/useTreeData';
import type { GridEditingApi, GridHistory, GridPaginationApi, PaginationState, SelectionState } from '../types';
import { useCellEditing, type EditingInternal, type RangeContext } from '../features/editing/useCellEditing';

/** Props only the styled `<DataGrid>` reads: with `createDataGrid` you render (and size, and wire up) your own markup. */
export type DataGridUiProps =
  | 'theme'
  | 'colorMode'
  | 'classNames'
  | 'height'
  | 'showToolbar'
  | 'toolbar'
  | 'sidebar'
  | 'showGroupPanel'
  | 'groupPanelSize'
  | 'groupPanelHeight'
  | 'showFooterTotals'
  | 'showSelectionSummary'
  | 'floatingFilters'
  | 'filterConditions'
  | 'dateFilterPresets'
  | 'exportDefaults'
  | 'checkboxSelection'
  | 'copyHeaders'
  | 'hotkeys'
  | 'loadingState'
  | 'emptyState'
  | 'errorState'
  | 'getContextMenuItems'
  | 'getFilterOptions'
  | 'onExport'
  | 'onRenderError'
  | 'onRowClick'
  | 'onRowDoubleClick'
  | 'onCellClick'
  | 'onCellContextMenu'
  | 'onScrollEnd'
  | 'loadMoreThreshold'
  | 'detailHeight'
  | 'detailExpandMode'
  | 'onDetailExpandedChange';

export type UseDataGridOptions<TData extends RowData> = Omit<DataGridProps<TData>, DataGridUiProps> & {
  /** Display-only columns prepended and pinned to the start (e.g. the checkbox column). */
  systemColumns?: GridColumnDef<TData>[];
};

/** Loading state of the grid's rows, the same shape for client, server and external data (`grid.data`). */
export interface DataState {
  /** `'loading'` for the first page, `'loadingMore'` for later ones, `'error'` after a failure. Client data is always `'success'`. */
  status: InfiniteStatus;
  /** The last loading error, or a falsy value. */
  error: unknown;
  /** Whether more rows can be loaded. Always `false` for client data. */
  hasNextPage: boolean;
  /** A request is in flight. */
  isFetching: boolean;
  /** Total rows if known: the data length on the client, the server's `totalCount` otherwise. */
  totalCount: number | undefined;
  /** The rows come from `fetchPage` or `dataSource`. */
  isServer: boolean;
  /** Loads the next page. Does nothing for client data. */
  fetchNextPage: () => void;
  /** Loads again after an error. */
  retry: () => void;
  /** Reloads the server rows from the first page. Does nothing for client data. */
  refresh: () => void;
}

/** Layout actions for headless UIs (`grid.actions`). Each change goes through the config, so it can be undone. */
export interface GridActions {
  /**
   * Moves a column (or column group) to where `overId` is. Returns `false` when the move isn't allowed (a locked or
   * unmovable column, or a different parent group).
   */
  moveColumn: (activeId: string, overId: string) => boolean;
  /** Whether the user may drag this column (`movable` isn't `false` and it isn't `lockPosition`). */
  canMoveColumn: (id: string) => boolean;
  /** Pins a column (or group) to a side, or unpins it with `false`. */
  pinColumn: (id: string, side: PinSide | false) => void;
  /** Steps a column's pinning: unpinned → left → right → unpinned. */
  cyclePin: (id: string) => void;
  /** The side a column is pinned to, or `false`. */
  getPinSide: (id: string) => PinSide | false;
  /** Sets a column's cell or header alignment. */
  setAlign: (id: string, target: 'cell' | 'header', align: Align) => void;
  /** A column's current cell and header alignment, including defaults. */
  getAlign: (id: string) => Required<AlignmentConfig>;
  /** Shows or hides columns. Groups apply to their leaf columns; columns with `hideable: false` aren't hidden. */
  setVisibility: (ids: string[], visible: boolean) => void;
  /** Sets a column's filter; `undefined` clears it. */
  setColumnFilter: (id: string, value: ColumnFilterValue | undefined) => void;
  /** Clears every column filter and the quick search. */
  clearFilters: () => void;
  /** Sets the quick search text. */
  setGlobalFilter: (value: string) => void;
  /** Replaces the sorting. */
  setSorting: (sorting: SortingState) => void;
  /** Opens or closes the sidebar; toggles it when `open` is omitted. Not recorded for undo. */
  toggleSidebar: (open?: boolean) => void;
  /** Sets the row density. */
  setDensity: (density: Density) => void;
  /** Sets the grouped column ids, outermost first; `[]` ungroups. */
  setGrouping: (grouping: string[]) => void;
  /** Sets the width of the given columns, in pixels. Other columns keep theirs. */
  setColumnSizes: (sizes: Record<string, number>) => void;
  /**
   * Gives a column (or column group) another title; `undefined` or an empty one restores the original. Works without
   * `columnRenaming`, which is about the grid's own UI. Does nothing for a column that isn't renamable (`meta.renamable`).
   */
  renameColumn: (id: string, label: string | undefined) => void;
  /** Resets a column's (or group's) title, width, visibility, alignment and pinning to the defaults. */
  resetColumn: (id: string) => void;
  /** Resets the whole layout, like `ref.resetConfig()`. */
  resetColumns: () => void;
}

/**
 * What `createDataGrid` returns: the grid's state and actions, for rendering your own markup. The values are live: read
 * them where you use them (`grid.rows` in your JSX), because destructuring one reads it only once.
 */
export interface DataGridInstance<TData extends RowData> {
  /** The underlying TanStack Table instance. */
  table: SolidTable<GridFeatures, TData>;
  /**
   * The rows to render, in display order: data rows plus group rows when grouped. Collapsed rows are left out. With
   * `pagination`, only the current page's rows.
   */
  rows: GridRow<TData>[];
  /** Pagination state and actions, or null without `pagination` (or with `fetchGroups` / `dataSource`). */
  pagination: GridPaginationApi | null;
  /** The current layout. */
  config: GridConfig;
  /** Layout state and actions. Undo and redo are in `history`. */
  configApi: GridConfigApi;
  /** Undo and redo for edits and layout changes, on one timeline. */
  history: GridHistory;
  /** Column hierarchy in the current display order. */
  columnTree: ColumnNode[];
  /** Every column and column group by id, as nodes of `columnTree`. */
  columnIndex: Map<string, ColumnNode>;
  /** A column's definition details (label, meta, parent group), or undefined for an unknown id. */
  getColumnInfo: (id: string) => ColumnInfo | undefined;
  /** A column's plain-text label: the title the user gave it, else `meta.label`, else a string `header`, else the id. */
  getLabel: (id: string) => string;
  /** Loading state and actions for the rows. */
  data: DataState;
  /** Row selection state and actions. */
  selection: RowSelectionApi & {
    /** How many rows are selected; undefined when every row is selected and the server total is unknown. */
    count: number | undefined;
    /** The selected rows' data (on the server, only the loaded rows). */
    selectedRows: () => TData[];
    /** Checkbox state; with tree data a parent is `mixed` when some of its rows are selected. */
    checkState: (id: string) => 'checked' | 'mixed' | 'unchecked';
  };
  /** Tree data state, or null when `treeData` isn't set. */
  tree: (TreeState<TData> & { expandAll: () => void; collapseAll: () => void }) | null;
  /** Every selectable data row id: all tree nodes, all filtered rows when grouped (collapsed ones too), else the rows. */
  allRowIds: string[];
  /** True for a group header row. */
  isGroupRow: (row: GridRow<TData>) => boolean;
  /** Server grouping state (`fetchGroups` + `fetchPage` while grouped), else null. */
  serverGroups: Omit<ServerGroupsApi<TData>, 'tree'> | null;
  /** Row grouping is available (off with `treeData` or `renderDetail`). */
  groupingEnabled: boolean;
  /** Rows are currently grouped. */
  grouped: boolean;
  /** Layout actions: move, pin, align, hide, filter, sort, group and reset columns. */
  actions: GridActions;
  /** Saved views: the list, the active one, and actions to apply, save, rename or delete them. */
  views: ViewsApi;
  /** The UI text in use: English merged with the `locale` option. */
  locale: GridLocale;
  /** The options `createDataGrid` was called with, as they are now. */
  options: UseDataGridOptions<TData>;
  /** Cell editing state and actions. */
  editing: GridEditingApi<TData>;
}

const EMPTY: never[] = [];
const noop = () => undefined;

/**
 * The grid's logic without any markup: column model and rules, config with
 * undo/redo and persistence, data loading, sorting, filtering, selection and
 * saved views. `DataGrid` renders this; the headless entry exports it as is.
 *
 * Pass the options as a function (`() => ({ columns, data: rows() })`), so signals you read in it reach the grid. Call it
 * where a component is created, like any other primitive.
 */
export function createDataGrid<TData extends RowData>(options: () => UseDataGridOptions<TData>): DataGridInstance<TData> {
  const opts = createMemo(options);
  // One memo per option that something is derived from: a new options object with the same values changes nothing.
  const fetchPage = createMemo(() => opts().fetchPage);
  const fetchGroups = createMemo(() => opts().fetchGroups);
  const dataSource = createMemo(() => opts().dataSource);
  const clientData = createMemo(() => opts().data);
  const pageSize = createMemo(() => opts().pageSize ?? 100);
  const getRowId = createMemo(() => opts().getRowId);
  const isRowSelectable = createMemo(() => opts().isRowSelectable);
  const systemColumns = createMemo(() => opts().systemColumns);
  const selectionMode = () => opts().selectionMode ?? 'none';
  const storageKey = () => opts().storageKey ?? 'datagrid';
  const hasTreeData = createMemo(() => !!opts().treeData);
  const hasRenderDetail = createMemo(() => !!opts().renderDetail);
  const isServer = createMemo(() => !!fetchPage() || !!dataSource());
  const manualSorting = createMemo(() => opts().manualSorting ?? isServer());
  const manualFiltering = createMemo(() => opts().manualFiltering ?? isServer());
  const localeOption = createMemo(() => opts().locale);
  const locale = createMemo(() => mergeLocale(localeOption()));
  // Edited values by row and column id; editable columns read through it.
  const overlay = createOverlayStore();
  const [overlayValues, setOverlayValues] = createSignal(overlay.valueVersion);
  onCleanup(overlay.subscribe(() => setOverlayValues(overlay.valueVersion)));
  // Tree data adds its own column and wraps the others' accessors.
  const treeColumns = useTreeColumns<TData>({
    get columns() {
      return opts().columns;
    },
    get treeData() {
      return opts().treeData;
    },
    get locale() {
      return locale();
    },
  });
  const columns = treeColumns.columns;

  /* ----------------------------- column model ----------------------------- */

  const shapes = createMemo(() => columns().map(asShape));
  const tree = createMemo(() => buildTreeFromDefs(shapes()));
  const columnInfo = createMemo(() => indexColumnDefs(shapes()));
  // Built-in columns (checkbox, expand) aren't in the user's tree but still carry meta (e.g. align).
  const systemInfo = createMemo(() => indexColumnDefs((systemColumns() ?? []).map(asShape)));
  const systemIds = createMemo(() => (systemColumns() ?? []).map((c) => asShape(c).id ?? ''));

  const defaults = createMemo<ConfigDefaults>(() => ({
    tree: tree(),
    alignment: {},
    columnVisibility: {},
    density: opts().initialConfig?.density ?? 'standard',
    sidebarOpen: opts().initialConfig?.sidebarOpen ?? false,
    version: opts().configVersion ?? CONFIG_VERSION,
  }));

  // One counter orders layout and edit undo steps on a single timeline.
  let lastSeq = 0;
  const nextSeq = () => ++lastSeq;
  let clearEditRedo: (() => void) | undefined;
  const configApi = useGridConfig({
    get defaults() {
      return defaults();
    },
    get initialConfig() {
      return opts().initialConfig;
    },
    get config() {
      return opts().config;
    },
    get onConfigChange() {
      return opts().onConfigChange;
    },
    get storage() {
      return opts().storage;
    },
    get storageKey() {
      return storageKey();
    },
    get migrate() {
      return opts().migrate;
    },
    nextSeq,
    onPush: () => clearEditRedo?.(),
  });
  const { update } = configApi;
  const config = () => configApi.config;
  // Parts of the config that something is derived from. Every change sanitizes the whole config, which copies its
  // lists: compared by value, so resizing a column doesn't rebuild the column or row model.
  const equals = (a: unknown, b: unknown) => a === b || stableStringify(a) === stableStringify(b);
  const columnOrder = createMemo(() => config().columnOrder, undefined, { equals });
  const columnPinning = createMemo(() => config().columnPinning, undefined, { equals });
  const columnVisibility = createMemo(() => config().columnVisibility, undefined, { equals });
  const sorting = createMemo(() => config().sorting, undefined, { equals });
  const columnFilters = createMemo(() => config().columnFilters, undefined, { equals });
  const configGrouping = createMemo(() => config().grouping ?? EMPTY, undefined, { equals });
  const globalFilter = createMemo(() => config().globalFilter ?? '');

  const orderedTree = createMemo(() => orderTree(tree(), columnOrder()));
  const columnIndex = createMemo(() => indexTree(orderedTree()));

  /* ------------------------------- data ---------------------------------- */

  const groupingEnabled = createMemo(() => !hasTreeData() && !hasRenderDetail());
  const activeGrouping = createMemo<string[]>(() => (groupingEnabled() ? configGrouping() : EMPTY));

  const query = createMemo<DataQuery>(() => ({
    sorting: sorting(),
    columnFilters: columnFilters(),
    globalFilter: globalFilter(),
    grouping: activeGrouping(),
  }));
  // Pagination: the page goes back to the first one whenever the query changes.
  const paginated = createMemo(() => !!opts().pagination && !fetchGroups() && !dataSource());
  useWarnOnce(
    () => !!opts().pagination && !paginated(),
    () => '[solid-gridwise] `pagination` is ignored with `fetchGroups` or `dataSource`, which keep infinite scroll.',
  );
  const pageQueryKey = createMemo(() => stableStringify(query()));
  const [storedPage, setStoredPage] = createSignal(untrack(() => ({ pageIndex: 0, pageSize: opts().pageSize ?? 25, key: pageQueryKey() })));
  const page = createMemo(() => {
    const stored = storedPage();
    return paginated() && stored.key !== pageQueryKey() ? { ...stored, pageIndex: 0, key: pageQueryKey() } : stored;
  });
  const rowsPerPage = createMemo(() => page().pageSize);
  const [expanded, setExpandedState] = createSignal<ExpandedState>({});
  const setExpanded = (updater: Updater<ExpandedState>) => void setExpandedState((prev) => functionalUpdate(updater, prev));
  const groupDefaultExpanded = () => opts().groupDefaultExpanded ?? 0;
  // Server grouping: lazy group levels from fetchGroups; without it, grouped server data groups the loaded rows.
  const serverGrouping = createMemo(() => activeGrouping().length > 0 && !!fetchGroups() && !!fetchPage());
  const serverGroups = useServerGroups<TData>({
    get enabled() {
      return serverGrouping();
    },
    get fetchGroups() {
      return fetchGroups();
    },
    get fetchPage() {
      return fetchPage();
    },
    get grouping() {
      return activeGrouping();
    },
    get query() {
      return query();
    },
    get pageSize() {
      return pageSize();
    },
    get defaultExpanded() {
      return groupDefaultExpanded();
    },
    get expanded() {
      return expanded();
    },
    setExpanded,
    get stuckCursorMessage() {
      return locale().serverCursorStuck;
    },
  });
  useWarnOnce(
    () => activeGrouping().length > 0 && !!fetchPage() && !fetchGroups(),
    () =>
      '[solid-gridwise] Grouping server data without `fetchGroups` groups only the loaded rows. Pass `fetchGroups` to group on the server.',
  );
  const infinite = useInfiniteRows<TData>({
    get fetchPage() {
      return fetchPage();
    },
    get pageSize() {
      return paginated() ? rowsPerPage() : pageSize();
    },
    get query() {
      return query();
    },
    get enabled() {
      return !serverGrouping();
    },
    get stuckCursorMessage() {
      return locale().serverCursorStuck;
    },
    get paged() {
      return paginated() ? { pageIndex: page().pageIndex } : undefined;
    },
  });

  const rowsData = createMemo<TData[]>(() => {
    const source = dataSource();
    if (source) return source.rows;
    if (fetchPage()) return infinite.rows;
    return (clientData() ?? EMPTY) as TData[];
  });

  const data = createMemo<DataState>(() => {
    const source = dataSource();
    if (source) {
      return {
        status: source.error ? 'error' : source.isLoading ? 'loading' : source.isFetching ? 'loadingMore' : 'success',
        error: source.error,
        hasNextPage: source.hasNextPage,
        isFetching: source.isFetching,
        totalCount: source.totalCount,
        isServer: true,
        fetchNextPage: source.fetchNextPage,
        retry: source.retry,
        refresh: source.retry,
      };
    }
    const groups = serverGroups();
    if (groups) {
      return {
        status: groups.status,
        error: groups.error,
        hasNextPage: false,
        isFetching: groups.isFetching,
        totalCount: groups.totalCount,
        isServer: true,
        fetchNextPage: noop,
        retry: () => groups.retry(),
        refresh: () => groups.retry(),
      };
    }
    if (fetchPage()) {
      return {
        status: infinite.status,
        error: infinite.error,
        hasNextPage: infinite.hasNextPage,
        isFetching: infinite.isFetching,
        totalCount: infinite.totalCount,
        isServer: true,
        fetchNextPage: infinite.fetchNextPage,
        retry: infinite.retry,
        refresh: infinite.refresh,
      };
    }
    return {
      status: 'success',
      error: null,
      hasNextPage: false,
      isFetching: false,
      totalCount: clientData()?.length,
      isServer: false,
      fetchNextPage: noop,
      retry: noop,
      refresh: noop,
    };
  });

  /* --------------------------- transient state --------------------------- */

  const [columnResizing, setColumnResizing] = createSignal<columnResizingState>({
    columnSizingStart: [],
    deltaOffset: null,
    deltaPercentage: null,
    isResizingColumn: false,
    startOffset: null,
    startSize: null,
  });
  const [cellSelection, setCellSelection] = createSignal<CellSelectionState>([]);

  /* ------------------------------ tree data ------------------------------ */

  const treeState = useTreeModel<TData>({
    get kind() {
      return treeColumns.kind();
    },
    get data() {
      return rowsData();
    },
    get treeData() {
      return opts().treeData;
    },
    treeRef: treeColumns.treeRef,
    get getRowId() {
      return getRowId();
    },
    get columns() {
      return columns();
    },
    get clientFiltering() {
      return !manualFiltering();
    },
    get columnFilters() {
      return columnFilters();
    },
    get globalFilter() {
      return globalFilter();
    },
    setExpanded,
  });

  /* ------------------------------ handlers ------------------------------- */

  const stripSystem = (ids: string[]) => ids.filter((id) => !isSystemColumn(id));

  const setSortingConfig = action((updater: Updater<SortingState>) => {
    const next = functionalUpdate(updater, config().sorting);
    update((c) => ({ ...c, sorting: next }), { type: 'sort', sorting: next });
    opts().onSortChange?.(next);
  });

  const setFiltersConfig = action((updater: Updater<ColumnFiltersState>) => {
    const prev = config().columnFilters;
    // normalizeFilter returns undefined for an unfinished filter and for anything that isn't a ColumnFilterValue.
    const next = functionalUpdate(updater, prev).flatMap((f): FilterItem[] => {
      const value = normalizeFilter(f.value as ColumnFilterValue);
      return value ? [value === f.value ? (f as FilterItem) : { ...f, value }] : [];
    });
    const changed =
      next.find((f) => prev.find((p) => p.id === f.id)?.value !== f.value) ??
      prev.find((p) => !next.some((f) => f.id === p.id));
    update((c) => ({ ...c, columnFilters: next }), {
      type: 'filter',
      columnId: changed?.id ?? null,
      value: changed ? next.find((f) => f.id === changed.id)?.value : undefined,
    });
    opts().onFilterChange?.(next, config().globalFilter ?? '');
  });

  const setGlobalFilterConfig = action((updater: Updater<unknown>) => {
    const raw = functionalUpdate(updater, config().globalFilter ?? '');
    const next = typeof raw === 'string' ? raw : '';
    if (next === (config().globalFilter ?? '')) return;
    update((c) => ({ ...c, globalFilter: next }), { type: 'globalFilter', value: next }, { coalesceKey: 'search' });
    opts().onFilterChange?.(config().columnFilters, next);
  });

  const emitResize = createDebouncer((sizing: Record<string, number>) => untrack(opts).onColumnSizingChange?.(sizing), { wait: 200 });
  const commitSizing = action((next: ColumnSizingState) => {
    const ids = Object.keys(next).filter((id) => next[id] !== config().columnSizing[id]);
    update((c) => ({ ...c, columnSizing: next }), { type: 'resize', columnIds: ids }, { coalesceKey: 'resize' });
    emitResize.maybeExecute(next);
  });
  // Resizing fires on every pointer move: throttle commits to one per frame.
  const throttledSizing = createThrottler(commitSizing, { wait: 16, leading: true, trailing: true });
  const setSizingConfig = action((updater: Updater<ColumnSizingState>) =>
    throttledSizing.maybeExecute(functionalUpdate(updater, config().columnSizing)),
  );

  const setVisibilityConfig = action((updater: Updater<ColumnVisibilityState>) => {
    const prev = config().columnVisibility;
    const next = functionalUpdate(updater, prev);
    const changed = Object.keys(next).filter((id) => (next[id] ?? true) !== (prev[id] ?? true));
    if (changed.length === 0) return;
    const visible = next[changed[0] as string] ?? true;
    update((c) => ({ ...c, columnVisibility: next }), { type: 'visibility', columnIds: changed, visible });
    opts().onColumnVisibilityChange?.(next);
  });

  const setOrderConfig = action((updater: Updater<string[]>) => {
    const next = stripSystem(functionalUpdate(updater, config().columnOrder));
    update((c) => ({ ...c, columnOrder: next }), { type: 'order', columnId: '', from: -1, to: -1 });
  });

  const setPinningConfig = action((updater: Updater<ColumnPinningState>) => {
    const prev = config().columnPinning;
    const next = functionalUpdate(updater, { start: [...systemIds(), ...prev.left], end: prev.right });
    const pinning = { left: stripSystem(next.start), right: stripSystem(next.end) };
    update((c) => ({ ...c, columnPinning: pinning }), { type: 'pin', columnIds: [], from: false, to: false });
  });

  const setGroupingConfig = action((updater: Updater<GroupingState>) => {
    const next = functionalUpdate(updater, config().grouping ?? []);
    update((c) => ({ ...c, grouping: next }), { type: 'grouping', grouping: next });
  });

  /* ------------------------------- table --------------------------------- */

  const preparedColumns = createMemo(() => [...(systemColumns() ?? []), ...prepareColumnDefs(columns(), overlay)]);

  const tableColumnOrder = createMemo(() => [...systemIds(), ...columnOrder()]);
  const tablePinning = createMemo<ColumnPinningState>(() => ({
    start: [...systemIds(), ...columnPinning().left],
    end: columnPinning().right,
  }));

  const tableRowId = (row: TData, index: number) => {
    if (isServerNode(row)) return row.id;
    const rowId = untrack(getRowId);
    const t = untrack(treeState);
    return t ? (t.idOf(row) || rowId(row, index)) : rowId(row, index);
  };
  overlay.idOf = tableRowId as (row: unknown, index: number) => string;
  const baseData = createMemo(() => {
    const groups = serverGroups();
    if (groups) return groups.tree.roots as TData[];
    return treeState()?.visible.roots ?? rowsData();
  });
  // A new array whenever the overlay changes, so TanStack rebuilds the row model (and its cached values) once per edit.
  const tableData = createMemo(() => (overlayValues() ? [...baseData()] : baseData()));
  const defaultColumnOption = createMemo(() => opts().defaultColumn);
  const defaultColumn = createMemo(() => ({ size: 150, minSize: 48, maxSize: 1000, ...defaultColumnOption() }));

  // What React adds or leaves out is here a getter that may return undefined, which TanStack reads as "not set".
  const table = createGridTable<TData>({
    features: gridFeatures,
    get columns() {
      return preparedColumns();
    },
    get data() {
      return tableData();
    },
    getRowId: tableRowId,
    get getSubRows() {
      if (serverGrouping()) return (row: TData) => serverGroups()?.tree.children.get(row) as TData[] | undefined;
      if (treeState()) return (row: TData) => treeState()?.visible.children.get(row);
      return undefined;
    },
    get getRowCanExpand() {
      if (serverGrouping()) return (row: GridRow<TData>) => isServerNode(row.original) && row.original.__dgServer === 'group';
      if (hasRenderDetail() && !treeState()) {
        return (row: GridRow<TData>) => {
          const { hasDetail } = opts();
          return !hasDetail || !!hasDetail(row.original);
        };
      }
      return undefined;
    },
    state: {
      get columnOrder() {
        return tableColumnOrder();
      },
      get columnSizing() {
        return config().columnSizing;
      },
      get columnVisibility() {
        return columnVisibility();
      },
      get columnPinning() {
        return tablePinning();
      },
      get sorting() {
        return sorting();
      },
      get columnFilters() {
        return columnFilters();
      },
      get globalFilter() {
        return globalFilter();
      },
      get grouping() {
        return activeGrouping();
      },
      get columnResizing() {
        return columnResizing();
      },
      get cellSelection() {
        return cellSelection();
      },
      get expanded() {
        return expanded();
      },
    },
    onSortingChange: setSortingConfig,
    onColumnFiltersChange: setFiltersConfig,
    onGlobalFilterChange: setGlobalFilterConfig,
    onColumnSizingChange: setSizingConfig,
    onColumnVisibilityChange: setVisibilityConfig,
    onColumnOrderChange: setOrderConfig,
    onColumnPinningChange: setPinningConfig,
    onGroupingChange: setGroupingConfig,
    onColumnResizingChange: (updater: Updater<columnResizingState>) => void setColumnResizing((prev) => functionalUpdate(updater, prev)),
    onCellSelectionChange: (updater: Updater<CellSelectionState>) => void setCellSelection((prev) => functionalUpdate(updater, prev)),
    onExpandedChange: setExpanded,
    get manualSorting() {
      return manualSorting();
    },
    // With tree data the grid filters the tree itself (keeping ancestors of matches).
    get manualFiltering() {
      return manualFiltering() || !!treeState();
    },
    get manualGrouping() {
      return serverGrouping();
    },
    // "Expand all" never opens a last-level server group (that would load its rows), so it mustn't report itself open.
    get getIsRowExpanded() {
      if (!serverGrouping()) return undefined;
      return (row: GridRow<TData>) => {
        const n = row.original;
        const e = expanded();
        if (isServerNode(n) && n.__dgServer === 'group') return isServerGroupOpen(e, row.id, n.path, activeGrouping().length);
        return e === true || !!e[row.id];
      };
    },
    globalFilterFn: 'gridGlobal',
    columnResizeMode: 'onChange',
    get columnResizeDirection() {
      return opts().dir === 'rtl' ? 'rtl' : 'ltr';
    },
    get enableCellSelection() {
      return opts().cellSelection ?? true;
    },
    enableCellRangeSelection: true,
    enableCellSelectionDrag: true,
    enableMultiSort: true,
    sortDescFirst: false,
    isMultiSortEvent: (e: unknown) => typeof e === 'object' && e !== null && 'shiftKey' in e && e.shiftKey === true,
    autoResetCellSelection: false,
    // New data (live updates, a loaded server group) must not collapse what the user opened.
    autoResetExpanded: false,
    get defaultColumn() {
      return defaultColumn();
    },
  } as TableOptions<GridFeatures, TData>);

  const rows = createMemo(() => table.getRowModel().rows);
  const pageRowCount = createMemo(() => (isServer() ? data().totalCount : rows().length));
  const pageCount = createMemo(() => {
    const count = pageRowCount();
    return count === undefined ? undefined : Math.max(1, Math.ceil(count / rowsPerPage()));
  });
  // Data that shrank below the current page (or a request past the end) shows the last page.
  const pageIndex = createMemo(() => {
    const count = pageCount();
    return paginated() && count !== undefined ? Math.min(page().pageIndex, count - 1) : page().pageIndex;
  });
  // Both corrections above are kept, so the page stays where it landed when the data grows back.
  createComputed(() => {
    if (!paginated()) return;
    const current = page();
    const index = pageIndex();
    if (current !== untrack(storedPage) || index !== current.pageIndex) setStoredPage(index === current.pageIndex ? current : { ...current, pageIndex: index });
  });
  // Selection ranges index into the rendered rows, so on a page they must index into that page.
  const pageRows = createMemo(() =>
    paginated() && !isServer() ? rows().slice(pageIndex() * rowsPerPage(), (pageIndex() + 1) * rowsPerPage()) : rows(),
  );

  // Data rows, without group rows. When grouped on the client, rows inside collapsed groups count too.
  const grouped = createMemo(() => activeGrouping().length > 0);
  const clientGrouped = createMemo(() => grouped() && !serverGrouping());

  // groupDefaultExpanded: open groups above that depth (-1 = all) the first time they appear,
  // so a group the user collapsed stays collapsed when the data changes.
  const seenGroups = new Set<string>();
  const groupedFlatRows = createMemo<GridRow<TData>[]>(() => (clientGrouped() ? table.getGroupedRowModel().flatRows : EMPTY));
  createEffect(
    on([groupedFlatRows, groupDefaultExpanded], ([flatRows, depth]) => {
      if (!depth) return;
      const open: Record<string, boolean> = {};
      let any = false;
      for (const r of flatRows) {
        if (!r.getIsGrouped() || seenGroups.has(r.id)) continue;
        seenGroups.add(r.id);
        if (depth < 0 || r.depth < depth) {
          open[r.id] = true;
          any = true;
        }
      }
      if (any) setExpanded((prev) => (prev === true ? prev : { ...prev, ...open }));
    }),
  );
  const leafRows = createMemo<GridRow<TData>[]>(() =>
    clientGrouped() ? table.getFilteredRowModel().rows : serverGrouping() ? rows().filter((r) => !isServerNode(r.original)) : rows(),
  );
  const leafById = createMemo(() => new Map(leafRows().map((r) => [r.id, r])));
  const allRowIds = createMemo(() => treeState()?.allIds ?? leafRows().map((r) => r.id));
  const isGroupRow = (row: GridRow<TData>) => row.getIsGrouped() || (isServerNode(row.original) && row.original.__dgServer === 'group');
  // Every checkbox asks whether its row is a group, so look group rows up by id
  // (an empty map when the grid isn't grouped) instead of scanning the rows.
  const groupRows = createMemo(() =>
    grouped() ? new Map(rows().filter(isGroupRow).map((r) => [r.id, r])) : new Map<string, GridRow<TData>>(),
  );
  /** Ids of a group's data rows: all of them on the client, the loaded ones on the server. */
  const groupRowLeafIds = (row: GridRow<TData>): string[] => {
    const node = row.original;
    if (isServerNode(node)) {
      if (node.__dgServer !== 'group') return [];
      const rowId = getRowId();
      return (serverGroups()?.loadedRows(node.path) ?? []).map((r, i) => rowId(r, i));
    }
    return groupLeafIds(row);
  };

  /* ------------------------------ selection ------------------------------ */

  // Server groups: loaded rows of a collapsed group aren't in the row model, but selecting the group still selects them.
  const serverRowById = createMemo(() => {
    const groups = serverGroups();
    const rowId = getRowId();
    return groups && isRowSelectable() ? new Map(groups.loadedRows().map((r, i) => [rowId(r, i), r])) : null;
  });
  const selectableFn = (id: string) => {
    const selectable = isRowSelectable();
    if (!selectable) return true;
    const loaded = serverRowById()?.get(id);
    if (loaded !== undefined) return selectable(loaded);
    const t = treeState();
    if (t) {
      // Tree rows may be collapsed (not in `rows`); filler rows have no data to check.
      const node = t.nodeById.get(id);
      return node === undefined || t.model.fillers.has(node) ? true : selectable(node);
    }
    const row = leafById().get(id);
    return row ? selectable(row.original) : true;
  };
  /** Selected data rows: with tree data, every node (expanded or not), fillers excluded. */
  const selectedData = (state: SelectionState): TData[] => {
    const set = new Set(state.mode === 'all' ? state.excludedIds : state.selectedIds);
    const has = (id: string) => (state.mode === 'all' ? !set.has(id) : set.has(id));
    const t = treeState();
    if (t) return t.model.all.filter((n) => !t.model.fillers.has(n) && has(t.idOf(n)));
    const groups = serverGroups();
    const rowId = getRowId();
    if (groups) return groups.loadedRows().filter((r, i) => has(rowId(r, i)));
    const out: TData[] = [];
    for (const r of leafById().values()) if (has(r.id)) out.push(r.original);
    return out;
  };
  const selectionBase = useRowSelection({
    get mode() {
      return selectionMode();
    },
    getRowIdsAt: (i) => {
      const row = pageRows()[i];
      if (!row) return [];
      // A collapsed group stands for its rows; an open group's rows are in the range themselves.
      if (isGroupRow(row)) return row.getIsExpanded() ? [] : groupRowLeafIds(row);
      if (isServerNode(row.original)) return [];
      return [row.id];
    },
    isSelectable: selectableFn,
    onChange: (state) => opts().onSelectionChange?.(state, selectedData(state)),
  });

  // Tree data: selecting a parent selects its descendants, and parents follow their children.
  const selectDescendants = createMemo(
    () => !!treeState() && selectionMode() === 'multiple' && opts().treeData?.selectDescendants !== false,
  );
  const nodeSelectable = (n: TData) => {
    const t = treeState();
    return t ? selectableFn(t.idOf(n)) : true;
  };
  const setTree = (base: SelectionState, id: string, value: boolean): boolean => {
    const t = treeState();
    const node = t?.nodeById.get(id);
    if (!t || node === undefined || !selectableFn(id)) return false;
    selectionBase.setState(setTreeRowSelected(base, t.model, node, value, t.idOf, nodeSelectable));
    return true;
  };
  const groupLeaves = (id: string) => {
    const group = groupRows().get(id);
    return group ? groupRowLeafIds(group).filter(selectableFn) : undefined;
  };
  const checkState = (id: string): 'checked' | 'mixed' | 'unchecked' => {
    const leaves = groupLeaves(id);
    if (leaves) return groupCheckState(leaves, selectionBase.isSelected);
    const t = treeState();
    const node = t?.nodeById.get(id);
    if (selectDescendants() && t && node !== undefined) {
      return treeCheckState(selectionBase.state, t.model, node, t.idOf, nodeSelectable);
    }
    return selectionBase.isSelected(id) ? 'checked' : 'unchecked';
  };
  const toggle = action<Parameters<RowSelectionApi['toggle']>, void>((id, index, shiftKey) => {
    const leaves = !shiftKey ? groupLeaves(id) : undefined;
    if (leaves) {
      // A group selects or deselects all its rows, and anchors Shift-click ranges.
      selectionBase.setRows(leaves, checkState(id) !== 'checked');
      if (index !== undefined) selectionBase.setAnchor(index);
      return;
    }
    if (selectDescendants() && !shiftKey && setTree(selectionBase.state, id, checkState(id) !== 'checked')) return;
    selectionBase.toggle(id, index, shiftKey);
  });
  const handleRowClick = action<Parameters<RowSelectionApi['handleRowClick']>, void>((id, index, event) => {
    const leaves = !event.shiftKey ? groupLeaves(id) : undefined;
    if (leaves && selectionMode() === 'multiple') {
      const additive = event.metaKey || event.ctrlKey;
      const base: SelectionState = additive ? selectionBase.state : { mode: 'some', selectedIds: [] };
      selectionBase.setState(setRowsSelected(base, leaves, additive ? checkState(id) !== 'checked' : true));
      selectionBase.setAnchor(index);
      return;
    }
    if (leaves) return; // single selection: a group isn't a row to select
    if (selectDescendants() && !event.shiftKey) {
      const additive = event.metaKey || event.ctrlKey;
      const base: SelectionState = additive ? selectionBase.state : { mode: 'some', selectedIds: [] };
      if (setTree(base, id, additive ? checkState(id) !== 'checked' : true)) return;
    }
    selectionBase.handleRowClick(id, index, event);
  });
  const selectionCount = createMemo(() =>
    treeState()
      ? selectedData(selectionBase.state).length
      : countSelected(selectionBase.state, data().totalCount ?? (data().isServer ? undefined : leafById().size)),
  );
  const selection: DataGridInstance<TData>['selection'] = {
    get state() {
      return selectionBase.state;
    },
    isSelected: selectionBase.isSelected,
    handleRowClick,
    toggle,
    setRows: selectionBase.setRows,
    selectAllAcrossPages: selectionBase.selectAllAcrossPages,
    clear: selectionBase.clear,
    setState: selectionBase.setState,
    setAnchor: selectionBase.setAnchor,
    checkState,
    get count() {
      return selectionCount();
    },
    selectedRows: () => selectedData(selectionBase.state),
  };

  const getColumnInfo = (id: string) => columnInfo().get(id);

  /* ------------------------------- editing ------------------------------- */

  const getAnyRow = (id: string): GridRow<TData> | undefined =>
    table.getPrePaginatedRowModel().rowsById[id] ?? table.getCoreRowModel().rowsById[id];
  const leafColumnIds = createMemo(() => [...columnInfo().values()].filter((c) => !c.isGroup).map((c) => c.id));
  const editing: EditingInternal<TData> = useCellEditing<TData>({
    store: overlay,
    getColumnInfo,
    get columnIds() {
      return leafColumnIds();
    },
    getRow: getAnyRow,
    getSourceRow: (id) => {
      const t = treeState();
      if (t) {
        const node = t.nodeById.get(id);
        return { row: node, gone: node === undefined };
      }
      const rowId = getRowId();
      const groups = serverGroups();
      if (groups) return { row: groups.loadedRows().find((r, i) => rowId(r, i) === id), gone: false };
      if (isServer()) return { row: undefined, gone: false };
      const row = rowsData().find((r, i) => rowId(r, i) === id);
      return { row, gone: row === undefined };
    },
    isGroupRow,
    isFiller: (original) => !!treeState()?.model.fillers.has(original),
    isServerNode,
    get mode() {
      return opts().editMode ?? 'cell';
    },
    get onCellEdit() {
      return opts().onCellEdit;
    },
    get onCellsEdit() {
      return opts().onCellsEdit;
    },
    get locale() {
      return locale();
    },
    nextSeq,
    configHistory: configApi,
    getRangeContext: () => {
      const rows = table.getRowModel().rows;
      // Same column positions as copy: range indexes without the system columns.
      const ordered = Object.entries(table.getCellSelectionColumnIndexes()).sort((x, y) => x[1] - y[1]);
      const data = ordered.filter(([id]) => !isSystemColumn(id));
      const columnIds = data.map(([id]) => id);
      let bounds: RangeContext<TData>['bounds'] = null;
      const merged = table.getSelectedCellCount() > 1 ? mergeBounds(table.getCellSelectionBounds()) : null;
      if (merged) {
        const min = data.findIndex(([, i]) => i >= merged.minColumnIndex);
        let max = -1;
        data.forEach(([, i], k) => {
          if (i <= merged.maxColumnIndex) max = k;
        });
        if (min !== -1 && max >= min) bounds = { ...merged, minColumnIndex: min, maxColumnIndex: max };
      }
      const f = table.getFocusedCell();
      const rowIndex = f ? rows.findIndex((r) => r.id === f.row.id) : -1;
      const columnIndex = f ? columnIds.indexOf(f.column.id) : -1;
      return {
        rows,
        columnIds,
        bounds,
        focused: rowIndex >= 0 && columnIndex >= 0 ? { rowIndex, columnIndex } : null,
        firstRowIndex: paginated() && !isServer() ? pageIndex() * rowsPerPage() : 0,
      };
    },
  });
  clearEditRedo = editing.clearRedo;

  // The public layout API leaves out the config's own timeline: `history` merges it with edits.
  const publicConfigApi: GridConfigApi = {
    get config() {
      return configApi.config;
    },
    get defaultConfig() {
      return configApi.defaultConfig;
    },
    update,
    setConfig: configApi.setConfig,
    reset: configApi.reset,
    get hydrated() {
      return configApi.hydrated;
    },
  };
  const history: GridHistory = {
    undo: editing.undo,
    redo: editing.redo,
    get canUndo() {
      return editing.canUndo;
    },
    get canRedo() {
      return editing.canRedo;
    },
  };

  // Master-detail: forget panels of rows that are gone (client data) or no longer have a detail (`hasDetail` turned false), so a
  // row that comes back starts closed. Not while server data is reloading (a refresh replaces the rows but keeps their ids).
  createEffect(
    on([baseData, () => data().isFetching, hasRenderDetail, isServer, treeState, expanded], ([, isFetching, hasPanels, server, t, open]) => {
      if (!hasPanels || t || isFetching || open === true) return;
      const byId = table.getCoreRowModel().rowsById;
      // Server data only holds the loaded pages (and nothing after a failed refresh): a missing id isn't a gone row.
      const gone = new Set(Object.keys(open).filter((id) => (byId[id] ? !byId[id].getCanExpand() : !server)));
      if (gone.size) setExpanded((prev) => (prev === true ? prev : Object.fromEntries(Object.entries(prev).filter(([id]) => !gone.has(id)))));
    }),
  );

  // Drop overlay entries once the data has the edited value (or something newer), or the row is gone.
  createEffect(
    on(baseData, () => {
      if (overlay.isEmpty()) return;
      const stale: [string, string][] = [];
      const rebased: [string, string, OverlayEntry][] = [];
      overlay.forEach((rowId, columnId, entry) => {
        const row = getAnyRow(rowId);
        const read = overlay.readers.get(columnId);
        if (!row || !read) return void stale.push([rowId, columnId]);
        const source = read(row.original, row.index);
        if (valuesEqual(source, entry.base)) return;
        // Still saving: the app wrote an older save's value. The newer edit stays on screen, based on the new source.
        if (entry.status === 'saving' && !valuesEqual(source, entry.value)) rebased.push([rowId, columnId, { ...entry, base: source }]);
        else stale.push([rowId, columnId]);
      });
      batch(() => {
        for (const [rowId, columnId] of stale) overlay.delete(rowId, columnId);
        for (const [rowId, columnId, entry] of rebased) overlay.set(rowId, columnId, entry);
      });
    }),
  );
  const getLabel = (id: string) => {
    const info = columnInfo().get(id);
    return (isRenamable(info) ? config().columnLabels?.[id] : undefined) ?? info?.label ?? id;
  };

  /* ------------------------------- actions ------------------------------- */

  const meta = (id: string) => columnInfo().get(id)?.meta ?? {};
  const canMove = (id: string) => meta(id).movable !== false && !meta(id).lockPosition;
  const sortByOrder = (ids: string[], order: string[]) => {
    const pos = new Map(order.map((c, i) => [c, i]));
    return [...ids].sort((a, b) => (pos.get(a) ?? 0) - (pos.get(b) ?? 0));
  };
  const pinSideOf = (id: string): PinSide | false => {
    const node = columnIndex().get(getRootId(columnIndex(), id));
    return node ? getPinSide(config().columnPinning, getLeafIds(node)) : false;
  };
  const pin = action((id: string, side: PinSide | false) => {
    if (meta(getRootId(columnIndex(), id)).pinnable === false) return;
    const c = config();
    const from = pinSideOf(id);
    if (from === side) return;
    const next = pinColumnInTree(tree(), c.columnOrder, c.columnPinning, id, side);
    const root = columnIndex().get(getRootId(columnIndex(), id));
    const ids = root ? getLeafIds(root) : [id];
    update((cfg) => ({ ...cfg, columnPinning: next }), { type: 'pin', columnIds: ids, from, to: side });
    opts().onColumnPinningChange?.(next, { columnIds: ids, side });
  });
  const getAlign = (id: string) => ({
    ...getDefaultAlignment(columnInfo().get(id) ?? systemInfo().get(id)),
    ...config().alignment[id],
  });

  const actions: GridActions = {
    canMoveColumn: canMove,
    moveColumn: action<Parameters<GridActions['moveColumn']>, boolean>((activeId, overId) => {
      const c = config();
      const a = columnIndex().get(activeId);
      const o = columnIndex().get(overId);
      if (!a || !o || !canMove(activeId)) return false;
      let pinning = c.columnPinning;
      let pinChange: { from: PinSide | false; to: PinSide | false } | null = null;
      // Top-level columns may cross pin zones; their pin state follows the drop target.
      if (a.parentId === null && o.parentId === null) {
        const from = getPinSide(pinning, getLeafIds(a));
        const to = getPinSide(pinning, getLeafIds(o));
        if (from !== to) {
          if (meta(activeId).pinnable === false) return false;
          pinning = pinColumnInTree(tree(), c.columnOrder, pinning, activeId, to);
          pinChange = { from, to };
        }
      }
      const order = moveColumnInTree(tree(), c.columnOrder, activeId, overId, {
        canMove,
        isLocked: (id) => !!meta(id).lockPosition,
      });
      if (!order) return false;
      pinning = { left: sortByOrder(pinning.left, order), right: sortByOrder(pinning.right, order) };
      const from = c.columnOrder.indexOf(getLeafIds(a)[0] ?? activeId);
      const to = order.indexOf(getLeafIds(a)[0] ?? activeId);
      update((cfg) => ({ ...cfg, columnOrder: order, columnPinning: pinning }), {
        type: 'order',
        columnId: activeId,
        from,
        to,
      });
      if (pinChange) {
        opts().onColumnPinningChange?.(pinning, { columnIds: getLeafIds(a), side: pinChange.to });
      }
      opts().onColumnOrderChange?.(order, { columnId: activeId });
      return true;
    }),
    pinColumn: pin,
    cyclePin: action<Parameters<GridActions['cyclePin']>, void>((id) => {
      const side = pinSideOf(id);
      pin(id, side === false ? 'left' : side === 'left' ? 'right' : false);
    }),
    getPinSide: pinSideOf,
    getAlign,
    setAlign: action<Parameters<GridActions['setAlign']>, void>((id, target, align) => {
      const prev = getAlign(id);
      const key = target === 'cell' ? 'align' : 'headerAlign';
      if (prev[key] === align) return;
      update(
        (c) => ({ ...c, alignment: { ...c.alignment, [id]: { ...c.alignment[id], [key]: align } } }),
        { type: 'align', columnId: id, target, from: prev[key], to: align },
      );
    }),
    renameColumn: action<Parameters<GridActions['renameColumn']>, void>((id, label) => {
      const info = columnInfo().get(id);
      if (!isRenamable(info)) return;
      update((c) => setColumnLabel(c, id, label, info.label), {
        type: 'rename',
        columnId: id,
        from: config().columnLabels?.[id] ?? info.label,
        to: label?.trim() || info.label,
      });
    }),
    setVisibility: action<Parameters<GridActions['setVisibility']>, void>((ids, visible) => {
      const leafIds = ids.flatMap((id) => {
        const node = columnIndex().get(id);
        return node ? getLeafIds(node) : [id];
      });
      const hideable = leafIds.filter((id) => visible || meta(id).hideable !== false);
      setVisibilityConfig((prev) => {
        const next = { ...prev };
        for (const id of hideable) next[id] = visible;
        return next;
      });
    }),
    setColumnFilter: (id, value) =>
      setFiltersConfig((prev) => {
        const rest = prev.filter((f) => f.id !== id);
        return value === undefined ? rest : [...rest, { id, value }];
      }),
    clearFilters: action<Parameters<GridActions['clearFilters']>, void>(() => {
      update((c) => ({ ...c, columnFilters: [], globalFilter: '' }), { type: 'filter', columnId: null, value: undefined });
      opts().onFilterChange?.([], '');
    }),
    setGlobalFilter: (value) => setGlobalFilterConfig(value),
    setSorting: (sorting) => setSortingConfig(sorting),
    toggleSidebar: action<Parameters<GridActions['toggleSidebar']>, void>((open) => {
      const next = open ?? !config().sidebarOpen;
      update((c) => ({ ...c, sidebarOpen: next }), { type: 'sidebar', open: next }, { history: false });
    }),
    setDensity: action<Parameters<GridActions['setDensity']>, void>((density) => update((c) => ({ ...c, density }), { type: 'density', density })),
    setGrouping: (grouping) => setGroupingConfig(grouping),
    setColumnSizes: action<Parameters<GridActions['setColumnSizes']>, void>((sizes) =>
      update((c) => ({ ...c, columnSizing: { ...c.columnSizing, ...sizes } }), {
        type: 'resize',
        columnIds: Object.keys(sizes),
      })),
    resetColumn: action<Parameters<GridActions['resetColumn']>, void>((id) => {
      const node = columnIndex().get(id);
      const ids = node ? [...new Set([id, ...getLeafIds(node)])] : [id];
      update(
        (c) => {
          const sizing = { ...c.columnSizing };
          const visibility = { ...c.columnVisibility };
          const alignment = { ...c.alignment };
          for (const x of ids) {
            delete sizing[x];
            delete visibility[x];
            delete alignment[x];
          }
          return {
            ...ids.reduce((next, x) => setColumnLabel(next, x), c),
            columnSizing: sizing,
            columnVisibility: visibility,
            alignment,
            columnPinning: {
              left: c.columnPinning.left.filter((x) => !ids.includes(x)),
              right: c.columnPinning.right.filter((x) => !ids.includes(x)),
            },
          };
        },
        { type: 'reset', columnId: id },
      );
    }),
    resetColumns: () => configApi.reset(),
  };

  /* -------------------------------- views -------------------------------- */

  const views = useViews({
    get builtIn() {
      return opts().views;
    },
    get storage() {
      return opts().storage;
    },
    get storageKey() {
      return storageKey();
    },
    get config() {
      return config();
    },
    applyConfig: (c) => configApi.setConfig(c, 'view'),
    get copySuffix() {
      return locale().copySuffix;
    },
    normalize: (c) => sanitizeConfig(c, defaults()),
  });

  const treeApi = createMemo<DataGridInstance<TData>['tree']>(() => {
    const t = treeState();
    return t
      ? {
          ...t,
          expandAll: () =>
            setExpanded(
              Object.fromEntries(
                t.allIds
                  .filter((id) => {
                    const node = t.nodeById.get(id);
                    return node !== undefined && (t.model.children.get(node)?.length ?? 0) > 0;
                  })
                  .map((id) => [id, true]),
              ),
            ),
          collapseAll: () => setExpanded({}),
        }
      : null;
  });

  const setPagination = action((next: Partial<PaginationState>) => {
    const current = { ...page(), pageIndex: pageIndex() };
    const pageSize = Math.max(1, next.pageSize ?? current.pageSize);
    // A new page size starts from the first page, unless a page was asked for too.
    const wanted = next.pageIndex ?? (pageSize !== current.pageSize ? 0 : current.pageIndex);
    const count = pageSize === current.pageSize ? pageCount() : undefined;
    const index = Math.max(0, count === undefined ? wanted : Math.min(wanted, count - 1));
    if (index !== current.pageIndex || pageSize !== current.pageSize) setStoredPage({ ...current, pageIndex: index, pageSize });
  });
  let lastPage = untrack(() => ({ pageIndex: pageIndex(), pageSize: rowsPerPage() }));
  createEffect(
    on([paginated, pageIndex, rowsPerPage], ([isOn, index, size]) => {
      if (!isOn || (lastPage.pageIndex === index && lastPage.pageSize === size)) return;
      lastPage = { pageIndex: index, pageSize: size };
      opts().onPaginationChange?.({ pageIndex: index, pageSize: size });
    }),
  );
  const pagination = createMemo<GridPaginationApi | null>(() => {
    if (!paginated()) return null;
    const count = pageCount();
    return {
      pageIndex: pageIndex(),
      pageSize: rowsPerPage(),
      pageCount: count,
      rowCount: pageRowCount(),
      canPreviousPage: pageIndex() > 0,
      canNextPage: count === undefined ? data().hasNextPage : pageIndex() < count - 1,
      setPagination,
    };
  });

  return {
    table,
    get rows() {
      return pageRows();
    },
    get pagination() {
      return pagination();
    },
    get tree() {
      return treeApi();
    },
    get allRowIds() {
      return allRowIds();
    },
    isGroupRow,
    get groupingEnabled() {
      return groupingEnabled();
    },
    get grouped() {
      return grouped();
    },
    get serverGroups() {
      return serverGroups();
    },
    get config() {
      return config();
    },
    configApi: publicConfigApi,
    history,
    get columnTree() {
      return orderedTree();
    },
    get columnIndex() {
      return columnIndex();
    },
    getColumnInfo,
    getLabel,
    get data() {
      return data();
    },
    selection,
    actions,
    views,
    get locale() {
      return locale();
    },
    get options() {
      return opts();
    },
    editing,
  };
}
