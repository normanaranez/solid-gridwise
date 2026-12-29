import { createMemo, For, Match, Show, Switch } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridColumn, GridRow } from '../../types';
import { toggleGroupRow } from './toggleGroup';
import { useGridUi } from '../../components/GridContext';
import { ById } from '../../components/ById';
import { px } from '../../components/px';
import { Row } from '../../components/Body/Row';
import { IconChevronDown, IconChevronRight } from '../../components/Icons';
import { formatValue, isServerNode } from '@gridwise/core';
import { getAggregatedValue, leafRowsOf } from './useRowGrouping';
import { Checkbox } from '../selection/SelectionColumn';
import { SELECT_COLUMN_ID, isBlankGroupValue } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;

/** What a group row shows, from TanStack's grouping or from `fetchGroups`. */
interface GroupInfo<TData extends RowData> {
  leaves: GridRow<TData>[];
  /** The group's path when the server groups. */
  path: string[] | null;
  aggregates: Record<string, unknown> | undefined;
  columnId: string | undefined;
  value: unknown;
  count: number;
}

function GroupCell<TData extends RowData>(props: { row: GridRow<TData>; column: GridColumn<TData>; group: GroupInfo<TData>; first: string | undefined }) {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  // The cell keeps its row id and column id for life; the objects are replaced.
  const rowId = props.row.id;
  const columnId = props.column.id;
  const isSelect = columnId === SELECT_COLUMN_ID;
  const isLabelCell = () => columnId === props.first;
  const align = createMemo(() => grid.actions.getAlign(columnId).align);
  const focused = createMemo(() => {
    const cell = grid.table.getFocusedCell();
    return cell?.row.id === rowId && cell.column.id === columnId;
  });

  const Label = () => {
    const expanded = createMemo(() => props.row.getIsExpanded());
    const text = () => {
      const { columnId: groupColumnId, value, path } = props.group;
      if (isBlankGroupValue(value)) return grid.locale.groupBlank;
      return formatValue(value, path ? undefined : props.row.original, groupColumnId ? grid.getColumnInfo(groupColumnId)?.meta : undefined, grid.locale.code);
    };
    return (
      <span class="flex min-w-0 items-center gap-1" style={{ 'padding-inline-start': px(props.row.depth * 16) }}>
        <button
          type="button"
          aria-label={expanded() ? grid.locale.collapseRow : grid.locale.expandRow}
          aria-expanded={expanded()}
          onClick={(e) => {
            e.stopPropagation();
            toggleGroupRow(props.row);
          }}
          class="rounded p-0.5 hover:bg-dg-hover"
        >
          <Show when={expanded()} fallback={<IconChevronRight />}>
            <IconChevronDown />
          </Show>
        </button>
        <span class="truncate font-semibold">
          {props.group.columnId ? `${grid.getLabel(props.group.columnId)}: ` : ''}
          {text()}
        </span>
        <span class="text-dg-muted">{grid.locale.groupRowCount(props.group.count)}</span>
      </span>
    );
  };

  const SelectGroup = () => {
    const state = createMemo(() => grid.selection.checkState(rowId));
    return (
      <Checkbox
        disabled={!!props.group.path && !grid.serverGroups?.loadedRows(props.group.path).length}
        checked={state() === 'checked'}
        indeterminate={state() === 'mixed'}
        label={`${grid.locale.selectRow} ${String(props.group.value ?? '')}`.trim()}
        onChange={(e) => grid.selection.toggle(rowId, grid.rows.findIndex((r) => r.id === rowId), e.shiftKey)}
      />
    );
  };

  const total = createMemo(() => {
    const { meta } = props.column.columnDef;
    const { path, aggregates, leaves } = props.group;
    if (path) {
      const value = aggregates?.[columnId];
      return value === undefined ? null : formatValue(value, undefined, meta, grid.locale.code);
    }
    return meta?.aggregation ? formatValue(getAggregatedValue(leaves, props.column), undefined, meta, grid.locale.code) : null;
  });

  return (
    <div
      role="gridcell"
      data-col-id={columnId}
      data-focused={focused() || undefined}
      tabIndex={focused() ? 0 : -1}
      onMouseDown={(e) => {
        if (e.button === 0 && !isSelect) grid.table.setFocusedCell(rowId, columnId);
      }}
      onContextMenu={(e) => {
        if (!ui.props.cellContextMenu || isSelect) return;
        e.preventDefault();
        grid.table.setFocusedCell(rowId, columnId);
        ui.openCellMenu({ rowId, columnId, anchor: e.currentTarget });
      }}
      class={`dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border bg-dg-header ${justify[isLabelCell() ? 'left' : isSelect ? 'center' : align()]}`}
      style={{ width: px(props.column.getSize()), height: px(ui.rowHeight) }}
    >
      <Switch fallback={total()}>
        <Match when={isLabelCell()}>
          <Label />
        </Match>
        <Match when={isSelect && grid.options.selectionMode === 'multiple'}>
          <SelectGroup />
        </Match>
      </Switch>
    </div>
  );
}

/** A group header row: expand toggle, group value, row count and aggregations. */
export function GroupRow<TData extends RowData>(props: { row: GridRow<TData>; index: number; start: number }) {
  const ui = useGridUi<TData>();
  const first = createMemo(() => ui.layout.displayColumns.find((c) => !c.id.startsWith('__'))?.id);
  const group = createMemo<GroupInfo<TData>>(() => {
    const { row } = props;
    const node = isServerNode(row.original) && row.original.__dgServer === 'group' ? row.original : null;
    if (node) {
      return {
        leaves: [],
        path: node.path,
        aggregates: node.group.aggregates,
        columnId: node.columnId,
        value: 'value' in node.group ? node.group.value : node.group.key,
        count: node.group.count,
      };
    }
    const leaves = leafRowsOf(row);
    return { leaves, path: null, aggregates: undefined, columnId: row.groupingColumnId, value: row.groupingValue, count: leaves.length };
  });
  const Cells = (region: { columns: GridColumn<TData>[] }) => (
    <ById each={region.columns}>{(column) => <GroupCell row={props.row} column={column()} group={group()} first={first()} />}</ById>
  );
  return (
    <Row row={props.row} index={props.index} start={props.start}>
      <Show when={ui.layout.start.length}>
        <div class="sticky start-0 z-10 flex" style={{ width: px(ui.layout.startWidth) }}>
          <Cells columns={ui.layout.start} />
        </div>
      </Show>
      <div class="flex" style={{ width: px(ui.layout.centerWidth) }}>
        <div aria-hidden="true" class="shrink-0 bg-dg-header" style={{ width: px(ui.layout.centerOffset) }} />
        <Cells columns={ui.layout.visibleCenter} />
      </div>
      <Show when={ui.layout.end.length}>
        <div class="sticky end-0 z-10 flex" style={{ width: px(ui.layout.endWidth) }}>
          <Cells columns={ui.layout.end} />
        </div>
      </Show>
    </Row>
  );
}
