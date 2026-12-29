import { createMemo, Show } from 'solid-js';
import { createTable, tableFeatures, type ColumnDef, type RowData } from '@tanstack/solid-table';
import type { GridCell, GridColumn } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { ById } from '../../components/ById';
import { CellContent } from '../../components/Body/CellContent';
import { px } from '../../components/px';
import { formatValue } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
// Pinned rows only need cells: no sorting, filtering or other features.
const pinnedFeatures = tableFeatures({});

/**
 * `pinnedTopRows` and `pinnedBottomRows`. They render from their own core-only table over the same column definitions,
 * so custom `cell` renderers get a real cell context, and the data rows' sorting, filters, selection and export never
 * see them. They carry `data-pinned` and no `data-row-id`, so row lookups by id can't confuse them with data rows.
 */
export function PinnedRows<TData extends RowData>(props: { side: 'top' | 'bottom'; rowIndexStart: number }) {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  // Lists written in the app's JSX are new on every read: one memo each.
  const columns = createMemo(() => ui.props.columns as unknown as ColumnDef<typeof pinnedFeatures, TData>[]);
  const data = createMemo(() => (props.side === 'top' ? ui.props.pinnedTopRows : ui.props.pinnedBottomRows) ?? []);
  const table = createTable<typeof pinnedFeatures, TData>({
    features: pinnedFeatures,
    get columns() {
      return columns();
    },
    get data() {
      return data();
    },
    getRowId: (_row, index) => String(index),
  });
  const rows = createMemo(() => table.getRowModel().rows);

  return (
    <Show when={rows().length}>
      <div
        role="rowgroup"
        class={props.side === 'bottom' ? 'border-t-2 border-dg-border' : 'border-b-2 border-dg-border'}
        style={{ width: px(ui.layout.totalWidth) }}
      >
        <ById each={rows()}>
          {(row, id) => {
            const cells = createMemo(() => new Map(row().getAllCells().map((c) => [c.column.id, c])));
            const PinnedCell = (cellProps: { column: GridColumn<TData> }) => {
              const columnId = cellProps.column.id;
              const cell = createMemo(() => (isSystemColumn(columnId) ? undefined : cells().get(columnId)));
              const hasRenderer = createMemo(() => grid.getColumnInfo(columnId)?.def.cell !== undefined);
              return (
                <div
                  role="gridcell"
                  data-col-id={columnId}
                  class={`dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[grid.actions.getAlign(columnId).align]}`}
                  style={{ width: px(cellProps.column.getSize()), height: px(ui.rowHeight) }}
                >
                  <div class="dg-cell-content min-w-0 truncate">
                    <Show when={cell()}>
                      {(pinned) => (
                        <Show
                          when={hasRenderer()}
                          fallback={formatValue(pinned().getValue(), row().original, cellProps.column.columnDef.meta, grid.locale.code)}
                        >
                          <CellContent cell={pinned() as unknown as GridCell<TData>} />
                        </Show>
                      )}
                    </Show>
                  </div>
                </div>
              );
            };
            const Cells = (cellsProps: { columns: GridColumn<TData>[] }) => (
              <ById each={cellsProps.columns}>{(column) => <PinnedCell column={column()} />}</ById>
            );
            return (
              <div
                role="row"
                aria-rowindex={props.rowIndexStart + Number(id)}
                data-pinned={props.side}
                class={`flex bg-dg-header ${ui.classNames.pinnedRow ?? ''}`}
              >
                <Show when={ui.layout.start.length}>
                  <div class="dg-pinned-start sticky start-0 z-10 flex bg-dg-header" style={{ width: px(ui.layout.startWidth) }}>
                    <Cells columns={ui.layout.start} />
                  </div>
                </Show>
                <div class="flex" style={{ width: px(ui.layout.centerWidth) }}>
                  <div aria-hidden="true" class="shrink-0" style={{ width: px(ui.layout.centerOffset) }} />
                  <Cells columns={ui.layout.visibleCenter} />
                </div>
                <Show when={ui.layout.end.length}>
                  <div class="dg-pinned-end sticky end-0 z-10 flex bg-dg-header" style={{ width: px(ui.layout.endWidth) }}>
                    <Cells columns={ui.layout.end} />
                  </div>
                </Show>
              </div>
            );
          }}
        </ById>
      </div>
    </Show>
  );
}
