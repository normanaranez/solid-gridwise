import { createComputed, createEffect, createMemo, createSignal, For, Match, mergeProps, on, onCleanup, onMount, Show, Switch, children, untrack, type JSX, type Ref } from 'solid-js';
import { isServer } from 'solid-js/web';
import type { RowData } from '@tanstack/solid-table';
import { createFormatForDisplay } from '@tanstack/solid-hotkeys';
import type { Align, DataGridProps, DataGridRef, EditMove, ExportOptions, GridColumn, GridColumnDef, GridLocale, SidebarTab } from './types';
import type { TreeState } from './features/tree/useTreeData';
import { action } from './core/action';
import { createDataGrid } from './core/useDataGrid';
import { isSystemColumn } from './core/columns';
import {
  buildExportHeaderRows,
  countVisible,
  defaultTheme,
  exportCsv,
  filterSelected,
  fitWidths,
  getCopyValue,
  getExportValue,
  groupInsertIndex,
  innerWidth,
  formatValue,
  isServerNode,
  mergeBounds,
  mergeExportOptions,
  parseConfig,
  pickExportColumns,
  rangeToMatrix,
  resolveHotkeys,
  resolveSidebarTabs,
  resolveTheme,
  themeToCssVars,
  toTsv,
  TREE_COLUMN_ID,
  writeClipboard,
  type ExportTable,
  type FillBounds,
  type NavigationKey,
} from '@gridwise/core';
import { Announcer, type AnnouncerHandle } from './components/Announcer';
import type { EditingInternal, RangeContext } from './features/editing/useCellEditing';
import { useFillHandle } from './features/fill/useFillHandle';
import { ownElement } from './components/ownElement';
import { GridUiContext, type ElementRef, type GridUiContextValue } from './components/GridContext';
import type { ColumnLayout } from './components/layout';
import { px } from './components/px';
import { useWarnOnce } from './core/warnOnce';
import { Header } from './components/Header/Header';
import { Toolbar } from './components/Toolbar/Toolbar';
import { ColumnsSidebar } from './components/Sidebar/ColumnsSidebar';
import { ShortcutsDialog } from './components/Overlay/ShortcutsDialog';
import { CellMenu, type CellMenuTarget } from './features/menu/CellMenu';
import { FilterChips } from './features/filter/FilterChips';
import { LOADING_MORE_ROWS, VirtualBody } from './components/Body/VirtualBody';
import { Empty, ErrorState, Loading } from './components/Overlay/Overlays';
import { useGridVirtualizer } from './features/virtual/useGridVirtualizer';
import { toggleGroupRow } from './features/grouping/toggleGroup';
import { useGridHotkeys, type GridHotkeyHandlers } from './features/hotkeys/useGridHotkeys';
import { createExpandColumn, detailModeOf, detailToggleOf, setAllDetails, setDetail } from './features/detail/useMasterDetail';
import { createDragColumn } from './features/rowDrag/DragColumn';
import { RowDragPreview } from './features/rowDrag/RowDragPreview';
import { useRowDrag } from './features/rowDrag/useRowDrag';
import { createSelectionColumn } from './features/selection/SelectionColumn';
import { SelectionSummary } from './features/selection/SelectionSummary';
import { ColumnDndContext } from './features/dnd/HeaderDndContext';
import type { DropRect } from './features/dnd/columnDrag';
import { FooterTotals } from './features/grouping/FooterTotals';
import { GROUP_PANEL_ID, GroupPanel } from './features/grouping/GroupPanel';
import { Pager } from './features/pagination/Pager';
import { PinnedRows } from './features/pinnedRows/PinnedRows';
import { useStickyStacks } from './features/pinnedRows/useStickyStacks';
import { LocaleProvider } from './features/i18n/LocaleProvider';
import { useThemeContext } from './theme/ThemeProvider';

const INTERACTIVE =
  '[data-dg-detail], .dg-editor-wrap, input, select, textarea, button, a[href], [contenteditable="true"], [tabindex]:not([role="gridcell"]):not([role="grid"]):not([role="treegrid"])';
/** Whether an event is about the grid's cells, not about a control or header inside the grid. */
function isGridTarget(target: EventTarget | null, grid: HTMLElement): boolean {
  if (!(target instanceof HTMLElement) || !grid.contains(target)) return false;
  const hit = target.closest(INTERACTIVE);
  return !hit || !grid.contains(hit);
}

function sumSizes<TData extends RowData>(cols: GridColumn<TData>[]): number {
  let s = 0;
  for (const c of cols) s += c.getSize();
  return s;
}

/**
 * Footer row count. In tree mode the visible rows (including folder rows and
 * excluding collapsed ones) don't compare with the data length, so count the
 * whole filtered tree against the whole tree instead.
 */
function footerCount<TData>(tree: TreeState<TData> | null, shown: number, total: number | undefined, locale: GridLocale): string {
  if (!tree) return locale.rowsCount(shown, total);
  const all = tree.model.all.length;
  const kept = countVisible(tree.visible);
  return kept === all ? locale.rowsCount(all, undefined) : locale.rowsCount(kept, all);
}

/** An element ref whose reads are tracked. */
function createRef<T extends HTMLElement>(): ElementRef<T> & { set: (el: T | null) => void } {
  const [element, setElement] = createSignal<T | null>(null);
  return {
    get current() {
      return element();
    },
    set: (el) => void setElement(() => el),
  };
}

/**
 * The data grid component.
 *
 * @example
 * <DataGrid columns={columns} data={rows} getRowId={(r) => r.id} />
 */
export function DataGrid<TData extends RowData>(props: DataGridProps<TData> & { ref?: Ref<DataGridRef<TData>> }): JSX.Element {
  // Objects written in the app's JSX are new on every read: one memo each.
  const classNames = createMemo(() => props.classNames ?? {});
  const isRtl = () => props.dir === 'rtl';

  /* ------------------------------ grid model ----------------------------- */

  const checkboxSelection = createMemo(() => {
    const mode = props.selectionMode ?? 'none';
    return mode !== 'none' && (props.checkboxSelection ?? mode === 'multiple');
  });
  // Tree data uses row expansion itself, so it takes precedence over master-detail.
  const hasPanels = createMemo(() => !!props.renderDetail && !props.treeData);
  const rowDragEnabled = createMemo(() => !!props.rowDrag);
  const systemColumns = createMemo((): GridColumnDef<TData>[] => [
    ...(rowDragEnabled() ? [createDragColumn<TData>()] : []),
    ...(hasPanels() ? [createExpandColumn<TData>()] : []),
    ...(checkboxSelection() ? [createSelectionColumn<TData>()] : []),
  ]);
  const themeCtx = useThemeContext();
  // The provider's density is what a grid starts with; its own `initialConfig`, a saved layout and the user come first.
  const initialConfig = createMemo(() => (themeCtx.density ? { density: themeCtx.density, ...props.initialConfig } : props.initialConfig));
  const options = mergeProps(props, {
    get initialConfig() {
      return initialConfig();
    },
    get systemColumns() {
      return systemColumns();
    },
  });
  const grid = createDataGrid<TData>(() => options);
  const { table } = grid;
  const rows = () => grid.rows;
  const data = () => grid.data;
  const editing = grid.editing as EditingInternal<TData>;

  /* ------------------------------- sidebar ------------------------------- */

  const sidebarTabs = createMemo(() => resolveSidebarTabs(props.sidebar));
  // With every tab off there is nothing to show, so there is no sidebar.
  const sidebarEnabled = createMemo(() => (props.sidebar?.enabled ?? true) && sidebarTabs().length > 0);
  // The panel shown lives here, not in the sidebar, so `ref.openSidebar(tab)` can choose it.
  const [chosenTab, setSidebarTab] = createSignal<SidebarTab | undefined>(untrack(() => props.sidebar?.defaultTab));
  // A chosen tab that is off falls back to the first one shown.
  const sidebarTab = createMemo((): SidebarTab => {
    const chosen = chosenTab();
    return chosen && sidebarTabs().includes(chosen) ? chosen : (sidebarTabs()[0] ?? 'columns');
  });
  // The app's control that opened the sidebar gets focus back when there is no button strip.
  let sidebarOpener: HTMLElement | null = null;
  useWarnOnce(
    () => props.toolbarControls?.sidebarToggle !== undefined,
    () => '[DataGrid] toolbarControls.sidebarToggle is deprecated and does nothing: the sidebar has its own buttons. Use ref.openSidebar() for your own control.',
  );

  /* -------------------------------- theme -------------------------------- */

  const theme = createMemo(() => resolveTheme(props.theme ?? themeCtx.theme, defaultTheme));
  const colorMode = () => props.colorMode ?? themeCtx.colorMode ?? 'light';
  const density = () => grid.config.density;
  const cssVars = createMemo(() => themeToCssVars(theme(), colorMode(), density()));
  const rowHeight = createMemo(() => props.rowHeight ?? theme().density[density()].rowHeight);
  const headerHeight = createMemo(() => theme().density[density()].headerHeight);

  /* -------------------------------- layout ------------------------------- */

  let rootElement!: HTMLDivElement;
  let scrollElement!: HTMLDivElement;
  let portalElement!: HTMLDivElement;
  const rootRef = createRef<HTMLDivElement>();
  const scrollRef = createRef<HTMLDivElement>();
  const portalRef = createRef<HTMLDivElement>();
  // Not from the `ref`s: those run before the elements are in the page (docs/DECISIONS.md S15).
  onMount(() => {
    rootRef.set(rootElement);
    scrollRef.set(scrollElement);
    portalRef.set(portalElement);
  });
  /** The app's `onMount` runs before the grid's: a ref action that scrolls connects the scroller itself (S8). */
  const connectScroller = () => {
    if (scrollRef.current || !scrollElement.isConnected) return;
    scrollRef.set(scrollElement);
    rowVirtualizer._willUpdate();
    columnVirtualizer._willUpdate();
  };

  const start = createMemo(() => table.getStartVisibleLeafColumns());
  const center = createMemo(() => table.getCenterVisibleLeafColumns());
  const end = createMemo(() => table.getEndVisibleLeafColumns());
  const startWidth = createMemo(() => sumSizes(start()));
  const centerWidth = createMemo(() => sumSizes(center()));
  const endWidth = createMemo(() => sumSizes(end()));
  const centerSizes = createMemo(() => center().map((c) => c.getSize()));

  const headerRowCount = createMemo(() => table.getHeaderGroups().length + (props.floatingFilters ? 1 : 0));
  const [filterOpenFor, setFilterOpenFor] = createSignal<string | null>(null);
  const loadingMore = createMemo(() => data().isServer && data().hasNextPage && rows().length > 0 && data().isFetching);
  const rowCount = createMemo(() => rows().length + (loadingMore() ? LOADING_MORE_ROWS : 0));
  const pinnedTopCount = createMemo(() => props.pinnedTopRows?.length ?? 0);
  const pinnedBottomCount = createMemo(() => props.pinnedBottomRows?.length ?? 0);
  const stacks = useStickyStacks(scrollRef, () => [pinnedTopCount(), pinnedBottomCount(), props.showFooterTotals, headerRowCount()]);
  const dynamicRowHeight = createMemo(() => !!props.dynamicRowHeight || !!props.renderDetail);
  const getRowKey = createMemo(() => {
    const list = rows();
    return (index: number) => list[index]?.id ?? `__skeleton_${index}`;
  });

  const { rowVirtualizer, columnVirtualizer } = useGridVirtualizer({
    scrollRef,
    get rowCount() {
      return rowCount();
    },
    get rowHeight() {
      return rowHeight();
    },
    get getRowKey() {
      return getRowKey();
    },
    get dynamicRowHeight() {
      return dynamicRowHeight();
    },
    get overscan() {
      return props.overscan ?? 8;
    },
    get centerColumnSizes() {
      return centerSizes();
    },
    get startPinnedWidth() {
      return startWidth();
    },
    get endPinnedWidth() {
      return endWidth();
    },
    get columnOverscan() {
      return props.columnOverscan ?? 2;
    },
    get isRtl() {
      return isRtl();
    },
    get headerHeight() {
      return headerHeight() * headerRowCount();
    },
    // Row offsets start below the top stack, so a row aligned to the bottom must
    // clear both stacks: the top one pushes it down, the bottom one covers it.
    get footerHeight() {
      return stacks.top + stacks.bottom;
    },
  });

  // The first and last rendered center column, so scrolling within them doesn't lay the columns out again.
  const firstColumn = createMemo(() => columnVirtualizer.getVirtualItems()[0]?.index ?? 0);
  const lastColumn = createMemo(() => {
    const items = columnVirtualizer.getVirtualItems();
    return items[items.length - 1]?.index ?? center().length - 1;
  });
  const layout = createMemo<ColumnLayout<TData>>(() => {
    const visibleCenter = center().slice(firstColumn(), lastColumn() + 1);
    let offset = 0;
    for (let i = 0; i < firstColumn(); i++) offset += center()[i]?.getSize() ?? 0;
    const displayColumns = [...start(), ...center(), ...end()];
    return {
      start: start(),
      center: center(),
      end: end(),
      startWidth: startWidth(),
      centerWidth: centerWidth(),
      endWidth: endWidth(),
      totalWidth: startWidth() + centerWidth() + endWidth(),
      visibleCenter,
      centerOffset: offset,
      centerRange: [offset, offset + sumSizes(visibleCenter)],
      displayColumns,
      ariaColIndex: new Map(displayColumns.map((c, i) => [c.id, i + 1])),
    };
  });

  /* --------------------------- keyboard & focus -------------------------- */

  let keyboardNav = false;
  const focusedKey = createMemo(() => {
    const focused = table.getFocusedCell();
    return focused ? `${focused.row.id}::${focused.column.id}` : null;
  });
  const navColumns = createMemo(() => layout().displayColumns.filter((c) => !isSystemColumn(c.id)));

  // A cell the keyboard moved to: scroll it into view and put DOM focus on it in the next frame.
  createEffect(
    on(focusedKey, () => {
      const focused = table.getFocusedCell();
      if (!focused || !keyboardNav) return;
      keyboardNav = false;
      const rowIndex = rows().findIndex((r) => r.id === focused.row.id);
      if (rowIndex >= 0) rowVirtualizer.scrollToIndex(rowIndex, { align: 'auto' });
      const centerIndex = center().findIndex((c) => c.id === focused.column.id);
      if (centerIndex >= 0) columnVirtualizer.scrollToIndex(centerIndex, { align: 'auto' });
      const frame = requestAnimationFrame(() => {
        // An open editor keeps focus; the cell gets it back when the editor closes.
        if (grid.editing.active) return;
        const el = ownElement(
          scrollElement,
          `[data-row-id="${CSS.escape(focused.row.id)}"] [data-col-id="${CSS.escape(focused.column.id)}"]`,
        );
        el?.focus({ preventScroll: true });
      });
      onCleanup(() => cancelAnimationFrame(frame));
    }),
  );

  // Moving an element in the page takes its focus away. React gives it back after each render, Solid doesn't: note what
  // has focus before the elements move, and give it back after (docs/DECISIONS.md S16).
  let moving = false;
  if (!isServer) {
    let held: HTMLElement | null = null;
    // The effect follows the computation, not the rows: when both follow the rows, an update that arrives while effects
    // run can reach the first without the second.
    const [moves, setMoves] = createSignal(0);
    createComputed(
      on([layout, rows], () => {
        moving = true;
        const active = rootRef.current && document.activeElement;
        held = active instanceof HTMLElement && rootElement.contains(active) ? active : null;
        setMoves((n) => n + 1);
      }),
    );
    createEffect(
      on(moves, () => {
        moving = false;
        if (held?.isConnected && document.activeElement !== held) held.focus({ preventScroll: true });
        held = null;
      }),
    );
  }

  /** Focuses a cell. When its row is gone by then (filtered out by the edit), the row now at `fallbackIndex` gets it. */
  const focusCell = action((rowId: string, columnId: string, fallbackIndex?: number) => {
    keyboardNav = true;
    table.setFocusedCell(rowId, columnId);
    requestAnimationFrame(() => {
      // An editor opened since (Tab, double-click): it keeps focus.
      if (grid.editing.active) return;
      let id = rowId;
      const latest = rows();
      if (fallbackIndex !== undefined && latest.length && !latest.some((r) => r.id === rowId)) {
        id = (latest[Math.min(fallbackIndex, latest.length - 1)] as (typeof latest)[number]).id;
        table.setFocusedCell(id, columnId);
      }
      const el = ownElement(scrollElement, `[data-row-id="${CSS.escape(id)}"] [role="gridcell"][data-col-id="${CSS.escape(columnId)}"]`);
      el?.focus({ preventScroll: true });
    });
  });

  // A new page: start at its top, and keep keyboard focus on a row that is on screen.
  if (!isServer) {
    const pageKey = createMemo(() => (grid.pagination ? `${grid.pagination.pageIndex}:${grid.pagination.pageSize}` : ''));
    // Noted before the rows change: by the time the effect runs, the focused row has left the page and taken focus with it,
    // and a server grid has cleared its rows.
    let target: { rowId: string; columnId: string } | null = null;
    createComputed(
      on(
        pageKey,
        () => {
          const cell = scrollRef.current?.contains(document.activeElement) && table.getFocusedCell();
          const first = rows()[0];
          target = cell && first ? { rowId: first.id, columnId: cell.column.id } : null;
        },
        { defer: true },
      ),
    );
    createEffect(
      on(
        pageKey,
        () => {
          scrollElement.scrollTop = 0;
          if (target) focusCell(target.rowId, target.columnId, 0);
        },
        { defer: true },
      ),
    );
  }

  /* ------------------------------- editing ------------------------------- */

  let announcer: AnnouncerHandle | undefined;
  editing.setAnnouncer((text) => announcer?.announce(text));

  /** The next or previous editable cell in display order, wrapping across rows; null at the grid's ends. */
  const nextEditable = (rowId: string, columnId: string, dir: 1 | -1, sameRow: boolean) => {
    const list = rows();
    const columns = navColumns();
    let r = list.findIndex((x) => x.id === rowId);
    let c = columns.findIndex((x) => x.id === columnId);
    if (r < 0 || c < 0) return null;
    for (let guard = 0; guard < list.length * columns.length; guard++) {
      c += dir;
      if (c < 0 || c >= columns.length) {
        if (sameRow) return null;
        r += dir;
        if (r < 0 || r >= list.length) return null;
        c = dir > 0 ? 0 : columns.length - 1;
      }
      const row = list[r];
      const col = columns[c];
      if (row && col && editing.isEditable(row, col.id) && editing.editorOf(col.id) !== 'checkbox') return { rowId: row.id, columnId: col.id };
    }
    return null;
  };

  // After a commit closes an editor: move focus as Enter (down/up) or Tab (next/previous editable cell) would. The target
  // is found first, in the rows as they were: the edit may sort or filter them (docs/DECISIONS.md S16).
  editing.setMoveHandler((move: EditMove, from) => {
    const list = rows();
    if (move === 'none') {
      const index = Math.max(0, list.findIndex((x) => x.id === from.rowId));
      // Closed from code (stopEditing) while the editor had focus: keep the user's place. A blur to elsewhere
      // leaves focus where the user put it.
      return () => {
        if (scrollElement.contains(document.activeElement)) focusCell(from.rowId, from.columnId, index);
      };
    }
    if (move === 'down' || move === 'up') {
      const target = list[list.findIndex((x) => x.id === from.rowId) + (move === 'down' ? 1 : -1)];
      return () => focusCell(target && !isServerNode(target.original) ? target.id : from.rowId, from.columnId);
    }
    const next = nextEditable(from.rowId, from.columnId, move === 'next' ? 1 : -1, false);
    return () => {
      if (!next) return focusCell(from.rowId, from.columnId);
      keyboardNav = true;
      table.setFocusedCell(next.rowId, next.columnId);
      editing.start(next.rowId, next.columnId);
    };
  });

  const moveRowEditor = action((rowId: string, columnId: string, move: 'next' | 'previous') => {
    const next = nextEditable(rowId, columnId, move === 'next' ? 1 : -1, true);
    if (!next) return;
    table.setFocusedCell(next.rowId, next.columnId);
    editing.start(next.rowId, next.columnId);
  });

  // Typing a printable character on an editable cell starts editing with it. Capture phase, so it runs
  // before the grid's shortcuts (a key bound to a shortcut still types into the cell).
  createEffect(() => {
    const el = scrollRef.current;
    if (!el || !editing.hasEditableColumns) return;
    const onKeyDown = action((e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      // Only keys aimed at the grid or a cell: an open editor, detail panels and header controls keep theirs.
      if (!isGridTarget(e.target, el) || editing.active) return;
      const f = table.getFocusedCell();
      if (!f || !editing.isEditable(f.row, f.column.id)) return;
      const editor = editing.editorOf(f.column.id);
      if (editor === 'checkbox') return;
      e.preventDefault();
      e.stopPropagation();
      editing.start(f.row.id, f.column.id, editor === 'select' ? undefined : e.key);
    });
    el.addEventListener('keydown', onKeyDown, true);
    onCleanup(() => el.removeEventListener('keydown', onKeyDown, true));
  });

  // Paste uses the browser's own paste event (Mod+V, Edit menu, context menu), so it needs no clipboard permission.
  // Its binding can only be turned off.
  const pasteBinding = () => props.hotkeys?.bindings?.paste;
  const pasteEnabled = createMemo(() => props.hotkeys?.enabled !== false && pasteBinding() !== null);
  useWarnOnce(
    () => pasteBinding() !== undefined && pasteBinding() !== null && pasteBinding() !== 'Mod+V',
    () => "[DataGrid] hotkeys.bindings.paste can only be null (paste off). Paste follows the browser's paste shortcut.",
  );
  createEffect(() => {
    const el = scrollRef.current;
    if (!el || !editing.hasEditableColumns || !pasteEnabled()) return;
    const onPaste = action((e: ClipboardEvent) => {
      if (!isGridTarget(e.target, el) || editing.active) return;
      const text = e.clipboardData?.getData('text/plain');
      if (!text) return;
      e.preventDefault();
      editing.paste(text);
    });
    el.addEventListener('paste', onPaste);
    onCleanup(() => el.removeEventListener('paste', onPaste));
  });

  /** `context` is from before the fill: filling may sort or filter the rows. */
  const selectBlock = ({ minRowIndex, maxRowIndex, minColumnIndex, maxColumnIndex }: FillBounds, context: RangeContext<TData>) => {
    const first = context.rows[minRowIndex];
    const last = context.rows[maxRowIndex];
    const firstColumn = context.columnIds[minColumnIndex];
    const lastColumn = context.columnIds[maxColumnIndex];
    if (first && last && firstColumn && lastColumn) {
      table.selectCellRange({ anchorRowId: first.id, anchorColumnId: firstColumn, focusRowId: last.id, focusColumnId: lastColumn });
    }
  };
  const fill = useFillHandle(editing, () => props.fillHandle, selectBlock);
  // Sorted or grouped, the screen order isn't the data order: a drop position would mean nothing.
  const rowDragDisabled = createMemo(() => grid.config.sorting.length > 0 || grid.grouped);
  const rowDrag = useRowDrag<TData>({
    get enabled() {
      return rowDragEnabled();
    },
    get disabled() {
      return rowDragDisabled();
    },
    get tree() {
      return !!grid.tree;
    },
    get rows() {
      return rows();
    },
    isDroppable: (row) => !grid.isGroupRow(row) && !isServerNode(row.original) && !grid.tree?.model.fillers.has(row.original),
    scrollRef,
    rowVirtualizer,
    get onRowDrop() {
      return props.onRowDrop;
    },
    get canDropRow() {
      return props.canDropRow;
    },
    announce: editing.announce,
    labelOf: (row) => {
      const column = navColumns()[0];
      return column ? formatValue(row.getValue(column.id), row.original, column.columnDef.meta, grid.locale.code) || row.id : row.id;
    },
    get locale() {
      return grid.locale;
    },
    refocus: (rowId) =>
      requestAnimationFrame(() => {
        ownElement(scrollElement, `[data-row-id="${CSS.escape(rowId)}"] [data-dg-drag-handle]`)?.focus();
      }),
  });
  const fillDown = action(() => {
    const context = editing.getRangeContext();
    const filled = editing.fillDown();
    if (context && filled) selectBlock(filled, context);
  });

  const navigate = action((key: NavigationKey, extend: boolean) => {
    keyboardNav = true;
    const cell = table.getFocusedCell();
    if (key === 'activate' || key === 'edit' || key === 'editEmpty' || key === 'escape') {
      if (!cell) return;
      // F2 on a header renames its column (HeaderCell), so it must not edit the cell focused before.
      if (key === 'edit' && props.columnRenaming && document.activeElement?.closest('[role="columnheader"]')) return;
      const { row, column } = cell;
      if (key === 'activate' && grid.isGroupRow(row)) return toggleGroupRow(row);
      if (key === 'escape') return editing.clearError(row.id, column.id);
      // Backspace with a multi-cell range clears it (Macs have no Delete key).
      if (key === 'editEmpty' && table.getSelectedCellCount() > 1) return editing.clear();
      if (!editing.isEditable(row, column.id)) return;
      if (editing.editorOf(column.id) === 'checkbox') {
        if (key === 'activate') editing.toggle(row.id, column.id);
        return;
      }
      editing.start(row.id, column.id, key === 'editEmpty' ? '' : undefined);
      return;
    }
    // Grouped rows: on a group row (any column) → expands and ← collapses or goes to the parent group;
    // ← on a data row's first column focuses its group row.
    if (grid.grouped && !extend && cell && (key === 'left' || key === 'right')) {
      const { row, column } = cell;
      const forward = key === 'right';
      const parent = row.getParentRow();
      if (grid.isGroupRow(row)) {
        if (forward !== row.getIsExpanded()) return toggleGroupRow(row, forward);
        if (!forward && parent) return table.setFocusedCell(parent.id, column.id);
        if (!forward) return;
      } else if (!forward && parent && grid.isGroupRow(parent) && column.id === navColumns()[0]?.id) {
        return table.setFocusedCell(parent.id, column.id);
      }
    }
    const list = rows();
    const columns = navColumns();
    if (key === 'up' || key === 'down' || key === 'left' || key === 'right') {
      if (!cell) {
        if (list[0] && columns[0]) table.setFocusedCell(list[0].id, columns[0].id);
        return;
      }
      // Tree data: on the tree column, → expands and ← collapses (or goes to the parent).
      if (!extend && cell.column.id === TREE_COLUMN_ID && (key === 'left' || key === 'right')) {
        const { row } = cell;
        const forward = key === 'right';
        if (row.getCanExpand() && row.getIsExpanded() !== forward) return row.toggleExpanded(forward);
        const parent = row.getParentRow();
        if (!forward && parent) return table.setFocusedCell(parent.id, TREE_COLUMN_ID);
      }
      const direction = isRtl() && key === 'left' ? 'right' : isRtl() && key === 'right' ? 'left' : key;
      if (extend) table.extendCellSelection(direction);
      else table.moveCellSelection(direction);
      return;
    }
    const rowIndex = cell ? list.findIndex((r) => r.id === cell.row.id) : 0;
    const page = Math.max(1, Math.floor(scrollElement.clientHeight / rowHeight()) - headerRowCount());
    let r = rowIndex;
    let c = cell?.column.id ?? columns[0]?.id;
    if (key === 'home') c = columns[0]?.id;
    else if (key === 'end') c = columns[columns.length - 1]?.id;
    else if (key === 'pageUp') r = Math.max(0, rowIndex - page);
    else if (key === 'pageDown') r = Math.min(list.length - 1, rowIndex + page);
    else if (key === 'gridStart') {
      r = 0;
      c = columns[0]?.id;
    } else if (key === 'gridEnd') {
      r = list.length - 1;
      c = columns[columns.length - 1]?.id;
    }
    const row = list[r];
    if (row && c) table.setFocusedCell(row.id, c);
  });

  /* ------------------------------ clipboard ------------------------------ */

  /**
   * Data rows in display order: a collapsed group stands for every row inside it, and group rows
   * and server placeholder rows are left out (they aren't data).
   */
  const dataRowsInOrder = () =>
    table.getRowModel().rows.flatMap((r) => {
      if (isServerNode(r.original)) return [];
      if (!grid.isGroupRow(r)) return [r];
      if (r.getIsExpanded()) return [];
      return r.getLeafRows().filter((l) => !l.getIsGrouped() && !isServerNode(l.original));
    });

  /** The selected range, or else the selected rows, or else the focused cell, as tab-separated text. */
  const selectionText = (withHeaders: boolean): string => {
    const bounds = mergeBounds(table.getCellSelectionBounds());
    if (bounds && table.getSelectedCellCount() > 1) {
      const byIndex: string[] = [];
      for (const [id, i] of Object.entries(table.getCellSelectionColumnIndexes())) byIndex[i] = id;
      const modelRows = table.getRowModel().rows;
      const ids: string[] = [];
      for (let c = bounds.minColumnIndex; c <= bounds.maxColumnIndex; c++) {
        const id = byIndex[c];
        if (id && !isSystemColumn(id)) ids.push(id);
      }
      const matrix = rangeToMatrix(
        { ...bounds, minColumnIndex: 0, maxColumnIndex: ids.length - 1 },
        (r, c) => {
          const row = modelRows[r];
          const id = ids[c] as string;
          return row ? getCopyValue(row.getValue(id), row.original, grid.getColumnInfo(id)?.meta) : '';
        },
        withHeaders ? (c) => grid.getLabel(ids[c] as string) : undefined,
      );
      return toTsv(matrix);
    }
    const selected = dataRowsInOrder().filter((r) => grid.selection.isSelected(r.id));
    if (selected.length) {
      const columns = navColumns().filter((c) => c.columnDef.meta?.exportable !== false);
      const matrix: unknown[][] = selected.map((row) => columns.map((c) => getCopyValue(row.getValue(c.id), row.original, c.columnDef.meta)));
      if (withHeaders) matrix.unshift(columns.map((c) => grid.getLabel(c.id)));
      return toTsv(matrix);
    }
    const cell = table.getFocusedCell();
    return cell ? toTsv([[getCopyValue(cell.getValue(), cell.row.original, cell.column.columnDef.meta)]]) : '';
  };

  const copySelection = action(async (withHeaders?: boolean): Promise<string> => {
    const text = selectionText(withHeaders ?? props.copyHeaders ?? false);
    if (text) await writeClipboard(text);
    return text;
  });

  /* -------------------------------- export ------------------------------- */

  const [exportProgress, setExportProgress] = createSignal<{ loaded: number; total?: number } | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = createSignal(false);
  let exportAbort: AbortController | null = null;

  const exportData = action(async (given: ExportOptions): Promise<void> => {
    // Read before the first `await`: the export is of the grid as it is now.
    const { getRowId, fetchAllForExport, isRowSelectable } = props;
    const { config } = grid;
    const exportOptions = mergeExportOptions(given, props.exportDefaults);
    const { isServer: serverData } = data();
    const scope = exportOptions.scope ?? (serverData ? 'loaded' : 'all');
    const cols = pickExportColumns(navColumns(), table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id)), exportOptions.columns);
    const leaves = cols.map((c) => {
      const path: { id: string; label: string }[] = [];
      let node = grid.columnIndex.get(c.id);
      while (node) {
        path.unshift({ id: node.id, label: grid.getLabel(node.id) });
        node = node.parentId ? grid.columnIndex.get(node.parentId) : undefined;
      }
      return { id: c.id, path };
    });
    const headerRows = buildExportHeaderRows(leaves);
    const columns = cols.map((c) => ({ id: c.id, label: grid.getLabel(c.id), width: c.getSize() }));

    let originals: TData[];
    // "Select all" across pages: the selected rows include ones that are not loaded. A group's or a tree's are not
    // fetched: the selection can't tell which of them were unticked with their group or parent.
    const selection = grid.selection.state;
    const allSelected = scope === 'selected' && selection.mode === 'all';
    const fetchSelected = allSelected && !grid.serverGroups && !grid.tree;
    if ((scope === 'all' || fetchSelected) && serverData && fetchAllForExport) {
      const controller = new AbortController();
      exportAbort = controller;
      setExportProgress({ loaded: 0 });
      try {
        originals = await fetchAllForExport({
          sorting: config.sorting,
          columnFilters: config.columnFilters,
          globalFilter: config.globalFilter ?? '',
          signal: controller.signal,
          onProgress: (loaded, total) => void setExportProgress(total === undefined ? { loaded } : { loaded, total }),
        });
      } finally {
        setExportProgress(null);
        exportAbort = null;
      }
      if (controller.signal.aborted) return;
      if (allSelected) originals = filterSelected(originals, selection, getRowId);
    } else if (grid.serverGroups) {
      // Server grouping: loaded rows, whether their group is open or not.
      originals = scope === 'selected' ? grid.selection.selectedRows() : grid.serverGroups.loadedRows();
    } else if (scope === 'selected') {
      originals = dataRowsInOrder().filter((r) => grid.selection.isSelected(r.id)).map((r) => r.original);
    } else {
      originals = dataRowsInOrder().map((r) => r.original);
    }
    if (allSelected && isRowSelectable) originals = originals.filter((o) => isRowSelectable(o));

    const exportTable: ExportTable = {
      headerRows,
      columns,
      rows: originals.map((o, i) => cols.map((c) => getExportValue(c.accessorFn ? c.accessorFn(o, i) : undefined, o, c.columnDef.meta))),
    };
    const fileName = exportOptions.fileName ?? 'export';
    const includeHeaders = exportOptions.includeHeaders ?? true;
    if (exportOptions.format === 'xlsx') {
      const { exportExcel } = await import('@gridwise/core/export-excel');
      await exportExcel(exportTable, fileName, includeHeaders, exportOptions.sheetName);
    } else {
      exportCsv(exportTable, fileName, includeHeaders, { delimiter: exportOptions.csvDelimiter, decimal: exportOptions.csvDecimal });
    }
    untrack(() => props.onExport)?.({ ...exportOptions, scope });
  });

  /* ------------------------------- autosize ------------------------------ */

  const autosize = action((columnIds?: string[]) => {
    const ids = columnIds ?? navColumns().map((c) => c.id);
    const sizes: Record<string, number> = {};
    for (const id of ids) {
      const col = table.getColumn(id);
      if (!col || isSystemColumn(id) || col.columnDef.meta?.resizable === false) continue;
      const selector = `[data-col-id="${CSS.escape(id)}"]`;
      let max = 0;
      scrollElement.querySelectorAll<HTMLElement>(`.dg-cell${selector} > .dg-cell-content`).forEach((el) => {
        max = Math.max(max, el.scrollWidth);
      });
      const header = scrollElement.querySelector<HTMLElement>(`[role="columnheader"]${selector}`);
      if (header) {
        const label = header.firstElementChild?.nextElementSibling ?? header.firstElementChild;
        max = Math.max(max, label?.scrollWidth ?? 0, 0) + 48;
      }
      const padding = theme().density[density()].cellPaddingX * 2 + 4;
      const min = col.columnDef.minSize ?? 48;
      const maxSize = col.columnDef.maxSize ?? 1000;
      sizes[id] = Math.round(Math.min(maxSize, Math.max(min, max + padding)));
    }
    if (Object.keys(sizes).length) grid.actions.setColumnSizes(sizes);
  });

  /* ---------------------------- size to fit ----------------------------- */

  // `record` adds an undo step (menu, ref); automatic fits (`fitColumns`) don't.
  const fitToWidth = action((record: boolean) => {
    let available = innerWidth(scrollElement);
    if (!available) return;
    const fit: { id: string; size: number; minSize?: number; maxSize?: number }[] = [];
    for (const col of table.getVisibleLeafColumns()) {
      const meta = col.columnDef.meta;
      if (isSystemColumn(col.id) || meta?.fit === false || meta?.resizable === false) available -= col.getSize();
      else fit.push({ id: col.id, size: col.getSize(), minSize: col.columnDef.minSize, maxSize: col.columnDef.maxSize });
    }
    const changed: Record<string, number> = {};
    for (const [id, size] of Object.entries(fitWidths(fit, available))) {
      if (size !== table.getColumn(id)?.getSize()) changed[id] = size;
    }
    const columnIds = Object.keys(changed);
    if (!columnIds.length) return;
    if (record) grid.actions.setColumnSizes(changed);
    else {
      grid.configApi.update((c) => ({ ...c, columnSizing: { ...c.columnSizing, ...changed } }), { type: 'resize', columnIds }, { history: false });
    }
  });

  const fitColumns = createMemo(() => !!props.fitColumns);
  const visibleLeafKey = createMemo(() => table.getVisibleLeafColumns().map((c) => c.id).join('\u0000'));
  // Fit once the stored layout is read, then again when the grid's width or the visible columns change.
  createEffect(
    on([() => scrollRef.current, fitColumns, () => grid.configApi.hydrated, visibleLeafKey], ([el, fit, hydrated]) => {
      if (!fit || !hydrated || !el) return;
      fitToWidth(false);
      let last = innerWidth(el);
      const observer = new ResizeObserver(() => {
        const width = innerWidth(el);
        if (width === last) return;
        last = width;
        fitToWidth(false);
      });
      observer.observe(el);
      onCleanup(() => observer.disconnect());
    }),
  );

  /* -------------------------------- hotkeys ------------------------------ */

  const focusedHeader = () => {
    const header = document.activeElement?.closest<HTMLElement>('[role="columnheader"][data-col-id]');
    return header && rootElement.contains(header) ? header : null;
  };
  /** Column the keyboard is on: the focused header or the focused cell. */
  const getFocusedColumnId = (): string | null => focusedHeader()?.dataset.colId ?? table.getFocusedCell()?.column.id ?? null;
  const alignFocused = (align: Align) =>
    action(() => {
      const id = getFocusedColumnId();
      if (!id) return;
      const isGroup = (grid.columnIndex.get(id)?.children.length ?? 0) > 0;
      grid.actions.setAlign(id, focusedHeader() && isGroup ? 'header' : 'cell', align);
    });

  const searchRef: { current: HTMLInputElement | null } = { current: null };
  const [shortcutsOpen, setShortcutsOpen] = createSignal(false);
  const [cellMenu, setCellMenu] = createSignal<CellMenuTarget | null>(null);
  const cellContextMenu = createMemo(() => !!props.cellContextMenu);
  // The ContextMenu key and Shift+F10 open the cell menu on the focused cell, as a right-click would.
  createEffect(() => {
    const el = scrollRef.current;
    if (!el || !cellContextMenu()) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) return;
      if (!isGridTarget(e.target, el) || grid.editing.active) return;
      const f = table.getFocusedCell();
      const anchor = f
        ? ownElement(el, `[data-row-id="${CSS.escape(f.row.id)}"] [role="gridcell"][data-col-id="${CSS.escape(f.column.id)}"]`)
        : null;
      if (!f || !anchor) return;
      e.preventDefault();
      setCellMenu({ rowId: f.row.id, columnId: f.column.id, anchor });
    };
    el.addEventListener('keydown', onKeyDown);
    onCleanup(() => el.removeEventListener('keydown', onKeyDown));
  });

  const format = createFormatForDisplay();
  const bindings = createMemo(() => resolveHotkeys(props.hotkeys));
  const formatHotkey = (name: string) => {
    const k = bindings()[name as keyof ReturnType<typeof bindings>];
    return k && props.hotkeys?.enabled !== false ? format(k as Parameters<typeof format>[0]) : undefined;
  };

  const editActions = createMemo(() => ({
    ...(editing.hasEditableColumns ? { clearCells: () => editing.clear() } : {}),
    ...(editing.hasEditableColumns && props.fillHandle ? { fillDown } : {}),
  }));
  const actions: GridHotkeyHandlers['actions'] = {
    copy: () => void copySelection(),
    focusSearch: () => searchRef.current?.focus(),
    toggleSidebar: action(() => {
      if (sidebarEnabled()) grid.actions.toggleSidebar();
    }),
    export: () => void setExportMenuOpen(true),
    help: () => void setShortcutsOpen(true),
    selectAll: action(() => table.selectAllCells()),
    toggleRowSelection: action(() => {
      const cell = table.getFocusedCell();
      if (!cell) return;
      // Space on an editable checkbox cell flips the value instead.
      if (editing.isEditable(cell.row, cell.column.id) && editing.editorOf(cell.column.id) === 'checkbox') {
        editing.toggle(cell.row.id, cell.column.id);
        return;
      }
      grid.selection.toggle(cell.row.id, rows().findIndex((r) => r.id === cell.row.id));
    }),
    alignLeft: alignFocused('left'),
    alignCenter: alignFocused('center'),
    alignRight: alignFocused('right'),
    openFilter: action(() => {
      const id = getFocusedColumnId();
      if (id) setFilterOpenFor(id);
    }),
    cyclePin: action(() => {
      const id = getFocusedColumnId();
      if (id) grid.actions.cyclePin(id);
    }),
    undo: action(() => grid.history.undo()),
    redo: action(() => grid.history.redo()),
    toggleExpand: action(() => {
      const row = table.getFocusedCell()?.row;
      if (!row) return;
      if (grid.isGroupRow(row)) toggleGroupRow(row);
      else if (props.treeData && row.getCanExpand()) row.toggleExpanded();
      else if (props.renderDetail) setDetail(table, row, !row.getIsExpanded(), detailModeOf(props), detailToggleOf(props));
    }),
  };
  useGridHotkeys(rootRef, scrollRef, () => props.hotkeys, {
    navigate,
    get editable() {
      return editing.hasEditableColumns;
    },
    get actions() {
      return { ...actions, ...editActions() };
    },
  });

  /* ------------------------- apply default view -------------------------- */

  // Once the stored layout has loaded, the default view applies unless one is active already. Only once; until then, a
  // default picked while no view is active applies at once, as in React.
  let defaultApplied = false;
  createEffect(() => {
    if (defaultApplied || !grid.configApi.hydrated) return;
    const { defaultViewId, activeViewId } = grid.views.state;
    if (!defaultViewId || activeViewId) return;
    defaultApplied = true;
    grid.views.apply(defaultViewId);
  });

  /* ------------------------------ header drop ---------------------------- */

  const groupPanel = createMemo(() => !!props.showGroupPanel && grid.groupingEnabled);
  const onHeaderDrop = action((activeId: string, overId: string, dropRect?: DropRect | null): boolean => {
    if (overId !== GROUP_PANEL_ID) return grid.actions.moveColumn(activeId, overId);
    const grouping = grid.config.grouping ?? [];
    const isLeaf = (grid.columnIndex.get(activeId)?.children.length ?? 0) === 0;
    if (!isLeaf || grouping.includes(activeId)) return false;
    // This grid's panel comes before any nested grid's in the DOM; its chips are its direct children.
    const panel = rootElement.querySelector('[data-dg-group-panel]');
    const chips = [...(panel?.querySelectorAll(':scope > [data-dg-group-chip]') ?? [])].map((c) => c.getBoundingClientRect());
    const at = dropRect
      ? groupInsertIndex(chips, { x: dropRect.left + dropRect.width / 2, y: dropRect.top + dropRect.height / 2 }, isRtl())
      : grouping.length;
    grid.actions.setGrouping([...grouping.slice(0, at), activeId, ...grouping.slice(at)]);
    return true;
  });

  /* ------------------------------ ref API -------------------------------- */

  // Handed over while the grid is created, as Solid does with elements, so it is there in the app's `onMount` and
  // effects (docs/DECISIONS.md S8).
  const handOver = () => {
    const api: DataGridRef<TData> = {
      getConfig: action(() => grid.config),
      setConfig: action((c) => grid.configApi.setConfig(c, 'api')),
      resetConfig: action(() => grid.configApi.reset()),
      exportConfig: action(() => JSON.stringify(grid.config, null, 2)),
      importConfig: action((json) => {
        const parsed = parseConfig(json);
        if (parsed && typeof parsed === 'object') grid.configApi.setConfig(parsed as Record<string, never>, 'import');
      }),
      undo: action(() => grid.history.undo()),
      redo: action(() => grid.history.redo()),
      canUndo: action(() => grid.history.canUndo),
      canRedo: action(() => grid.history.canRedo),
      getSelectedRows: action(() => grid.selection.selectedRows()),
      getSelectionState: action(() => grid.selection.state),
      copySelection: () => copySelection(),
      clearSelection: action(() => grid.selection.clear()),
      selectAll: action((options) =>
        options?.acrossPages ? grid.selection.selectAllAcrossPages() : grid.selection.setRows(grid.allRowIds, true),
      ),
      setSearch: action((text) => grid.actions.setGlobalFilter(text)),
      autosizeColumns: autosize,
      sizeColumnsToFit: () => fitToWidth(true),
      exportData,
      openSidebar: action((tab) => {
        if (!sidebarEnabled()) return;
        sidebarOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (tab) setSidebarTab(tab);
        grid.actions.toggleSidebar(true);
      }),
      openShortcuts: () => void setShortcutsOpen(true),
      closeSidebar: action(() => grid.actions.toggleSidebar(false)),
      views: grid.views,
      setPagination: action((next) => grid.pagination?.setPagination(next)),
      scrollToRow: action((index) => {
        connectScroller();
        rowVirtualizer.scrollToIndex(index, { align: 'start' });
      }),
      refresh: action(() => data().refresh()),
      focus: () => scrollElement.focus(),
      expandAll: action(() => {
        if (grid.tree) grid.tree.expandAll();
        else if (grid.grouped) table.toggleAllRowsExpanded(true);
        else if (props.renderDetail) setAllDetails(table, true, detailModeOf(props), detailToggleOf(props));
      }),
      collapseAll: action(() => {
        if (grid.tree) grid.tree.collapseAll();
        else if (grid.grouped) table.toggleAllRowsExpanded(false);
        else if (props.renderDetail) setAllDetails(table, false, detailModeOf(props), detailToggleOf(props));
      }),
      setDetailExpanded: action((rowId, expanded) => {
        const row = table.getCoreRowModel().rowsById[rowId];
        if (row && props.renderDetail && !grid.tree) setDetail(table, row, expanded, detailModeOf(props), detailToggleOf(props));
      }),
      startEditing: action((rowId, columnId) => {
        const row = table.getPrePaginatedRowModel().rowsById[rowId];
        if (!row || !grid.editing.isEditable(row, columnId)) return;
        table.setFocusedCell(rowId, columnId);
        grid.editing.start(rowId, columnId);
      }),
      stopEditing: action((options) => grid.editing.stop(options)),
    };
    // Solid compiles `ref={variable}` into a function too.
    (props.ref as ((api: DataGridRef<TData>) => void) | undefined)?.(api);
  };
  if (!isServer) untrack(handOver);

  /* -------------------------------- render ------------------------------- */

  const ctx: GridUiContextValue<TData> = {
    grid,
    props,
    rootRef,
    scrollRef,
    searchRef,
    rowVirtualizer,
    columnVirtualizer,
    focusCell,
    moveRowEditor,
    fill,
    rowDrag,
    isMoving: () => moving,
    autosize,
    sizeColumnsToFit: () => fitToWidth(true),
    openCellMenu: (target) => void setCellMenu(target),
    copyRange: (withHeaders) => void copySelection(withHeaders),
    exportData,
    get exportProgress() {
      return exportProgress();
    },
    cancelExport: () => exportAbort?.abort(),
    get exportMenuOpen() {
      return exportMenuOpen();
    },
    setExportMenuOpen: (open) => void setExportMenuOpen(open),
    openShortcuts: () => void setShortcutsOpen(true),
    formatHotkey,
    get portal() {
      return portalRef.current;
    },
    get layout() {
      return layout();
    },
    get dynamicRowHeight() {
      return dynamicRowHeight();
    },
    get headerRowCount() {
      return headerRowCount();
    },
    get filterOpenFor() {
      return filterOpenFor();
    },
    setFilterOpenFor,
    get classNames() {
      return classNames();
    },
    get rowHeight() {
      return rowHeight();
    },
    get headerHeight() {
      return headerHeight();
    },
    get isRtl() {
      return isRtl();
    },
  };

  const selectedIdCount = () => {
    const { state } = grid.selection;
    return state.mode === 'some' ? state.selectedIds.length : 0;
  };
  // Every loaded row is selected and the server has more: offer those too.
  const offerAllPages = createMemo(
    () =>
      grid.selection.state.mode === 'some' &&
      checkboxSelection() &&
      props.selectionMode === 'multiple' &&
      rows().length > 0 &&
      (data().hasNextPage || (data().totalCount ?? 0) > rows().length) &&
      rows().every((r) => grid.selection.isSelected(r.id)),
  );
  const isInitialLoading = createMemo(() => data().status === 'loading' && rows().length === 0);
  // Client rows are all here, so count the ones left by search and filters: there `totalCount` is every row.
  const dataRowCount = () =>
    grid.pagination?.rowCount ?? (grid.tree || grid.serverGroups || !data().isServer ? rows().length : (data().totalCount ?? rows().length));

  // A function, which JSX takes too: the built-in toolbar is made where the app puts it, inside the grid's context, and
  // not at all when the app leaves it out.
  const BuiltInToolbar = () => (
    <Toolbar controls={props.toolbarControls} viewsEnabled={!!props.storage || !!props.views?.length || sidebarTabs().includes('views')} />
  );
  const defaultToolbar = createMemo(() => ((props.showToolbar ?? true) ? (BuiltInToolbar as unknown as JSX.Element) : null));

  const sidebarLeft = () => props.sidebar?.position === 'left';
  const Sidebar = () => (
    <ColumnsSidebar
      options={props.sidebar}
      tabs={sidebarTabs()}
      open={!!grid.config.sidebarOpen}
      tab={sidebarTab()}
      onTabChange={(tab) => void setSidebarTab(tab)}
      returnFocus={() => (sidebarOpener?.isConnected ? sidebarOpener : scrollElement)}
    />
  );

  /** The app's loading state, or skeleton rows. */
  const InitialLoading = () => {
    const custom = children(() => props.loadingState);
    return (
      <Show
        when={custom()}
        fallback={
          <div aria-busy="true" class="relative" style={{ height: px(rowHeight() * 8) }}>
            <For each={Array.from({ length: 8 }, (_, i) => i)}>
              {(i) => <SkeletonPlaceholder top={i * rowHeight()} height={rowHeight()} width={layout().totalWidth} columns={layout().displayColumns.slice(0, 12)} />}
            </For>
          </div>
        }
      >
        <Loading>{custom()}</Loading>
      </Show>
    );
  };

  return (
    <LocaleProvider locale={props.locale}>
      <GridUiContext.Provider value={ctx as unknown as GridUiContextValue}>
        <div
          ref={rootElement}
          dir={props.dir}
          data-dg-mode={colorMode()}
          data-dg-theme={theme().name}
          data-dg-density={density()}
          class={`dg-root relative flex flex-col overflow-hidden border border-dg-border ${classNames().root ?? ''}`}
          // border-box: the root has a border, and an app without a CSS reset would make '100%' overflow by 2px.
          style={{ ...(cssVars() as JSX.CSSProperties), height: px(props.height ?? 480), width: px(props.width ?? '100%'), 'box-sizing': 'border-box' }}
        >
          {props.toolbar ? props.toolbar(defaultToolbar()) : defaultToolbar()}
          <ColumnDndContext axis={groupPanel() ? 'free' : 'horizontal'} onMove={onHeaderDrop} getLabel={grid.getLabel}>
          <Show when={groupPanel()}>
            <GroupPanel />
          </Show>
          <FilterChips />
          <Show when={offerAllPages()}>
            <div role="status" class="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs">
              <span>{grid.locale.rowsSelected(selectedIdCount())}</span>
              <button type="button" class="font-semibold text-dg-accent underline" onClick={() => grid.selection.selectAllAcrossPages()}>
                {grid.locale.selectAllAcrossPages(data().totalCount)}
              </button>
            </div>
          </Show>
          <Show when={grid.selection.state.mode === 'all'}>
            <div role="status" class="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs">
              <span>{grid.locale.allRowsSelected(grid.selection.count)}</span>
              <button type="button" class="font-semibold text-dg-accent underline" onClick={() => grid.selection.clear()}>
                {grid.locale.clearSelection}
              </button>
            </div>
          </Show>
          <div class="flex min-h-0 flex-1">
            <Show when={sidebarEnabled() && sidebarLeft()}>
              <Sidebar />
            </Show>
            <div
              ref={scrollElement}
              role={grid.tree || grid.grouped ? 'treegrid' : 'grid'}
              tabIndex={focusedKey() ? -1 : 0}
              aria-label={props['aria-label'] ?? grid.locale.grid}
              aria-rowcount={headerRowCount() + pinnedTopCount() + dataRowCount() + pinnedBottomCount()}
              aria-colcount={layout().displayColumns.length}
              aria-multiselectable={props.selectionMode === 'multiple' || undefined}
              aria-busy={data().isFetching || undefined}
              onFocusIn={(e) => {
                if (e.target !== e.currentTarget || table.getFocusedCell()) return;
                const r = rows()[0];
                const c = navColumns()[0];
                if (!r || !c) return;
                keyboardNav = true;
                table.setFocusedCell(r.id, c.id);
              }}
              class="relative min-w-0 flex-1 overflow-auto outline-none"
              // With fitColumns, always keep the vertical scrollbar's room: the fit follows this element's width, and a
              // scrollbar coming and going changes it. When rows and columns both only just overflow, each scrollbar
              // makes the other appear and disappear, and the columns would refit every frame (the grid blinks).
              style={{ 'overflow-anchor': 'none', 'scrollbar-gutter': fitColumns() ? 'stable' : undefined }}
            >
              <Show when={pinnedTopCount()} fallback={<Header />}>
                {/* One sticky block, so the pinned rows sit right under the header whatever its height. */}
                <div data-dg-sticky="top" class="sticky top-0 z-30">
                  <Header />
                  <PinnedRows side="top" rowIndexStart={headerRowCount() + 1} />
                </div>
              </Show>
              <Switch fallback={<VirtualBody threshold={props.loadMoreThreshold ?? 10} />}>
                <Match when={isInitialLoading()}>
                  <InitialLoading />
                </Match>
                <Match when={data().status === 'error' && rows().length === 0}>
                  <ErrorState error={data().error} retry={() => data().retry()} render={props.errorState} />
                </Match>
                <Match when={rows().length === 0}>
                  <Empty>{props.emptyState}</Empty>
                </Match>
              </Switch>
              <Show when={data().status === 'error' && rows().length > 0}>
                <ErrorState error={data().error} retry={() => data().retry()} render={props.errorState} />
              </Show>
              <Show when={pinnedBottomCount()} fallback={<Show when={props.showFooterTotals}><FooterTotals /></Show>}>
                <div data-dg-sticky="bottom" class="sticky bottom-0 z-20">
                  <PinnedRows side="bottom" rowIndexStart={headerRowCount() + pinnedTopCount() + dataRowCount() + 1} />
                  <Show when={props.showFooterTotals}>
                    <FooterTotals />
                  </Show>
                </div>
              </Show>
            </div>
            <Show when={sidebarEnabled() && !sidebarLeft()}>
              <Sidebar />
            </Show>
          </div>
          </ColumnDndContext>
          <Pager />
          <div class="flex items-center justify-between border-t border-dg-border px-2 py-1 text-xs text-dg-muted" aria-live="polite">
            <span>
              {grid.pagination
                ? grid.locale.rowsCount(grid.pagination.rowCount ?? rows().length, undefined)
                : footerCount(grid.tree, rows().length, data().totalCount, grid.locale)}
            </span>
            <Show when={props.showSelectionSummary}>
              <SelectionSummary />
            </Show>
            <span>
              {data().status === 'loadingMore' ? grid.locale.loadingMore : null}
              {grid.selection.count ? ` ${grid.locale.rowsSelected(grid.selection.count)}` : null}
            </span>
          </div>
          <Show when={editing.hasEditableColumns || props.rowDrag}>
            <Announcer ref={(handle) => (announcer = handle)} />
          </Show>
          <div ref={portalElement} />
          <RowDragPreview />
          <ShortcutsDialog open={shortcutsOpen()} onClose={() => setShortcutsOpen(false)} />
          <Show when={cellMenu()} keyed>{(target) => <CellMenu target={target} onClose={() => setCellMenu(null)} />}</Show>
        </div>
      </GridUiContext.Provider>
    </LocaleProvider>
  );
}

function SkeletonPlaceholder<TData extends RowData>(props: { top: number; height: number; width: number; columns: GridColumn<TData>[] }) {
  return (
    <div class="absolute start-0 flex items-center border-b border-dg-border" style={{ top: px(props.top), height: px(props.height), width: px(props.width) }}>
      <For each={props.columns}>
        {(c) => (
          <div class="dg-cell shrink-0" style={{ width: px(c.getSize()) }}>
            <div class="dg-skeleton h-3 w-3/4 rounded" />
          </div>
        )}
      </For>
    </div>
  );
}
