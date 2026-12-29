import { createEffect, createMemo, For, on, onCleanup, onMount, Show, type JSX } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridCell, GridColumn, GridRow } from '../../types';
import type { EditingInternal } from '../../features/editing/useCellEditing';
import { useGridUi } from '../GridContext';
import { px } from '../px';
import { Cell } from './Cell';

export interface RowProps<TData extends RowData> {
  row: GridRow<TData>;
  index: number;
  start: number;
  /** Extra content rendered under the cells (master-detail). */
  detail?: JSX.Element;
  /** Replaces the cells (group rows). */
  children?: JSX.Element;
}

/** The row's cells for some columns, keyed by column id (docs/DECISIONS.md S6). */
function RegionCells<TData extends RowData>(props: { row: GridRow<TData>; columns: GridColumn<TData>[] }) {
  const ids = createMemo(() => props.columns.map((c) => c.id));
  return (
    <For each={ids()}>
      {(id) => {
        // A column can go just before its cell does: keep the last cell until then.
        const cell = createMemo<GridCell<TData> | undefined>((previous) => props.row.getAllCellsByColumnId()[id] ?? previous);
        return <Show when={cell()}>{(current) => <Cell cell={current()} />}</Show>;
      }}
    </For>
  );
}

export function Row<TData extends RowData>(props: RowProps<TData>) {
  const ui = useGridUi<TData>();
  // A row element belongs to one row id for life.
  const rowId = props.row.id;
  const selectable = () => !!ui.props.selectionMode && ui.props.selectionMode !== 'none';
  const nested = () => !!ui.grid.tree || ui.grid.grouped;
  // Decided once: a row keeps its kind. Reading `props.children` here would make the cells.
  const isGroup = 'children' in props;
  let element!: HTMLDivElement;

  const onClick = (e: MouseEvent) => {
    if (selectable() && !ui.props.checkboxSelection) ui.grid.selection.handleRowClick(rowId, props.index, e);
    ui.props.onRowClick?.(props.row, e);
  };

  // Measured once it is in the page with its index on it, not from the `ref`, which runs before both.
  onMount(() => {
    createEffect(
      on(
        () => ui.dynamicRowHeight,
        (dynamic) => {
          if (dynamic) ui.rowVirtualizer.measureElement(element);
        },
      ),
    );
  });
  // The virtualizer lets go of elements that have left the page.
  onCleanup(() => {
    if (element) ui.rowVirtualizer.measureElement(null);
  });

  const Cells = () => (
    <>
      <Show when={ui.layout.start.length}>
        <div class="dg-pinned-start sticky start-0 z-10 flex bg-dg-bg" style={{ width: px(ui.layout.startWidth) }}>
          <RegionCells row={props.row} columns={ui.layout.start} />
        </div>
      </Show>
      <div class="flex bg-dg-bg" style={{ width: px(ui.layout.centerWidth) }}>
        <div aria-hidden="true" class="shrink-0" style={{ width: px(ui.layout.centerOffset) }} />
        <RegionCells row={props.row} columns={ui.layout.visibleCenter} />
      </div>
      <Show when={ui.layout.end.length}>
        <div class="dg-pinned-end sticky end-0 z-10 flex bg-dg-bg" style={{ width: px(ui.layout.endWidth) }}>
          <RegionCells row={props.row} columns={ui.layout.end} />
        </div>
      </Show>
    </>
  );

  return (
    <div
      ref={element}
      role="row"
      aria-rowindex={ui.headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(ui.grid) + props.index + 1}
      aria-level={nested() ? props.row.depth + 1 : undefined}
      aria-selected={selectable() ? !isGroup && ui.grid.selection.isSelected(rowId) : undefined}
      // Rows may only be aria-expanded in a treegrid; master-detail puts it on the expand button.
      aria-expanded={nested() && props.row.getCanExpand() ? props.row.getIsExpanded() : undefined}
      aria-busy={(ui.grid.editing as EditingInternal<TData>).isRowSaving(rowId) || undefined}
      data-index={props.index}
      data-row-id={rowId}
      data-dragging={ui.rowDrag.rowId === rowId || undefined}
      data-drop={ui.rowDrag.target?.rowId === rowId ? ui.rowDrag.target.position : undefined}
      onClick={onClick}
      onDblClick={(e) => ui.props.onRowDoubleClick?.(props.row, e)}
      class={`dg-row absolute start-0 top-0 flex flex-col ${ui.classNames.row ?? ''}`}
      style={{
        transform: `translateY(${props.start}px)`,
        width: px(ui.layout.totalWidth),
        height: ui.dynamicRowHeight ? undefined : px(ui.rowHeight),
        // The editing row stays above its neighbours, so an error message under a cell isn't covered.
        'z-index': ui.grid.editing.active?.rowId === rowId ? 30 : undefined,
      }}
    >
      <div class="flex" style={{ 'min-height': px(ui.rowHeight), height: ui.dynamicRowHeight ? undefined : px(ui.rowHeight) }}>
        {isGroup ? props.children : <Cells />}
      </div>
      {props.detail}
    </div>
  );
}

/** Rows before the current page, so `aria-rowindex` is a row's place in the whole list. */
export function pageOffset(grid: { pagination: { pageIndex: number; pageSize: number } | null }): number {
  return grid.pagination ? grid.pagination.pageIndex * grid.pagination.pageSize : 0;
}

export function SkeletonRow(props: { start: number; index: number }) {
  const ui = useGridUi();
  return (
    <div
      role="row"
      aria-rowindex={ui.headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(ui.grid) + props.index + 1}
      aria-busy="true"
      class="absolute start-0 top-0 flex items-center border-b border-dg-border"
      style={{ transform: `translateY(${props.start}px)`, width: px(ui.layout.totalWidth), height: px(ui.rowHeight) }}
    >
      <For each={ui.layout.displayColumns.slice(0, 12)}>
        {(c) => (
          <div class="dg-cell shrink-0" style={{ width: px(c.getSize()) }}>
            <div class="dg-skeleton h-3 w-3/4 rounded" />
          </div>
        )}
      </For>
    </div>
  );
}
