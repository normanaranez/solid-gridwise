import { createMemo, Show } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridColumn } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { ById } from '../../components/ById';
import { px } from '../../components/px';
import { combineAggregates, formatValue } from '@gridwise/core';
import { getAggregatedValue, leafRowsOf } from './useRowGrouping';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;

/** Pinned footer with `meta.aggregation` totals over every loaded (filtered) row. */
export function FooterTotals<TData extends RowData>() {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  const leaves = createMemo(() => grid.rows.flatMap(leafRowsOf));
  const first = createMemo(() => ui.layout.displayColumns.find((c) => !c.id.startsWith('__'))?.id);

  const FooterCell = (props: { column: GridColumn<TData> }) => {
    const { id } = props.column;
    const content = createMemo(() => {
      const { meta } = props.column.columnDef;
      const agg = meta?.aggregation;
      if (!agg) return id === first() ? grid.locale.total : '';
      const value = grid.serverGroups ? combineAggregates(agg, grid.serverGroups.topGroups, id) : getAggregatedValue(leaves(), props.column);
      return formatValue(value, undefined, meta, grid.locale.code);
    });
    return (
      <div
        role="gridcell"
        class={`dg-cell flex shrink-0 items-center border-e border-dg-border font-semibold ${justify[grid.actions.getAlign(id).align]}`}
        style={{ width: px(props.column.getSize()), height: px(ui.rowHeight) }}
      >
        {content()}
      </div>
    );
  };
  const Cells = (props: { columns: GridColumn<TData>[] }) => <ById each={props.columns}>{(column) => <FooterCell column={column()} />}</ById>;

  return (
    <div role="rowgroup" data-dg-sticky="bottom" class="sticky bottom-0 z-20 border-t-2 border-dg-border bg-dg-header" style={{ width: px(ui.layout.totalWidth) }}>
      <div role="row" class="flex">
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
    </div>
  );
}
