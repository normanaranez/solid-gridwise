import { createMemo, Show } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { ContextMenuItem, GridColumnMeta } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { Menu, type MenuEntry } from '../../components/Menu/Menu';
import { IconColumns, IconDownload, IconPin } from '../../components/Icons';
import {
  formatValue,
  getCopyValue,
  isServerNode,
  toDayKey,
  toText,
  toTsv,
  writeClipboard,
  type ColumnFilterValue,
} from '@gridwise/core';
import { getFilterType } from '../filter/ColumnFilter';

export interface CellMenuTarget {
  rowId: string;
  columnId: string;
  anchor: HTMLElement;
}

/** The equals filter for one cell value, in the shape of the column's filter. */
function equalsFilter(value: unknown, meta: GridColumnMeta | undefined): ColumnFilterValue | undefined {
  const type = getFilterType(meta);
  if (type === 'set') return { kind: 'set', values: [toText(value)] };
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value) ? { kind: 'number', op: 'equals', value } : undefined;
  if (type === 'date') {
    const day = toDayKey(value);
    return day ? { kind: 'date', op: 'on', value: day } : undefined;
  }
  return { kind: 'text', op: 'equals', value: toText(value) };
}

/** The grid's right-click menu on a cell (`cellContextMenu`). */
export function CellMenu<TData extends RowData>(props: { target: CellMenuTarget; onClose: () => void }) {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  // `table.getRow` throws when the row is gone; the menu just closes with it.
  const row = createMemo(() => grid.table.getPrePaginatedRowModel().rowsById[props.target.rowId] ?? grid.table.getCoreRowModel().rowsById[props.target.rowId]);
  const column = createMemo(() => grid.table.getColumn(props.target.columnId));
  const isData = createMemo(() => {
    const r = row();
    return !!r && !grid.isGroupRow(r) && !isServerNode(r.original);
  });
  const shownText = () => props.target.anchor.textContent ?? '';

  const items = createMemo((): MenuEntry[] => {
    const r = row();
    const col = column();
    if (!r || !col) return [];
    const t = grid.locale;
    const { anchor } = props.target;
    const id = col.id;
    const meta = col.columnDef.meta;
    const value = r.getValue(id);
    // Inside a selected range, Copy takes the whole range; anywhere else, just this cell.
    const inRange = anchor.hasAttribute('data-range') && grid.table.getSelectedCellCount() > 1;
    const copy = (withHeaders: boolean) => {
      if (inRange) return void ui.copyRange(withHeaders);
      // A group row's cell shows a label and a count, not a column value: copy what it shows.
      const text = isData() ? getCopyValue(value, r.original, meta) : shownText();
      void writeClipboard(toTsv(withHeaders ? [[grid.getLabel(id)], [text]] : [[text]]));
    };

    const list: MenuEntry[] = [
      { id: 'copy', label: t.copy, onSelect: () => copy(false) },
      { id: 'copyWithHeaders', label: t.copyWithHeaders, onSelect: () => copy(true) },
    ];
    const filter = isData() && col.getCanFilter() && value !== null && value !== undefined && value !== '' ? equalsFilter(value, meta) : undefined;
    if (filter) {
      const shown = formatValue(value, r.original, meta, t.code);
      list.push({ id: 'filterByValue', label: t.filterByValue(shown), separatorBefore: true, onSelect: () => grid.actions.setColumnFilter(id, filter) });
    }
    if (meta?.pinnable !== false) {
      const side = grid.actions.getPinSide(id);
      list.push(
        { id: 'pinLeft', label: t.pinLeft, icon: <IconPin />, checked: side === 'left', separatorBefore: true, onSelect: () => grid.actions.pinColumn(id, 'left') },
        { id: 'pinRight', label: t.pinRight, checked: side === 'right', onSelect: () => grid.actions.pinColumn(id, 'right') },
        { id: 'unpin', label: t.unpin, disabled: !side, onSelect: () => grid.actions.pinColumn(id, false) },
      );
    }
    if (meta?.resizable !== false) {
      list.push({ id: 'autosize', label: t.autosizeColumn, icon: <IconColumns />, separatorBefore: meta?.pinnable === false, onSelect: () => ui.autosize([id]) });
    }
    list.push(
      { id: 'exportCsv', label: t.exportCsv, icon: <IconDownload />, separatorBefore: true, onSelect: () => void ui.exportData({ format: 'csv' }) },
      { id: 'exportExcel', label: t.exportExcel, onSelect: () => void ui.exportData({ format: 'xlsx' }) },
    );

    const custom = ui.props.getContextMenuItems;
    if (!custom) return list;
    return custom({
      kind: 'cell',
      columnId: id,
      row: r,
      value,
      defaultItems: list.map(
        (i): ContextMenuItem => ({
          id: i.id,
          label: i.label,
          onSelect: i.onSelect,
          ...(i.disabled ? { disabled: i.disabled } : {}),
          ...(i.separatorBefore ? { separatorBefore: i.separatorBefore } : {}),
        }),
      ),
    }).map((i) => ({ ...list.find((x) => x.id === i.id), ...i }));
  });

  const label = () => {
    const r = row();
    const id = props.target.columnId;
    const text = r && isData() ? formatValue(r.getValue(id), r.original, column()?.columnDef.meta, grid.locale.code) : shownText();
    return `${grid.getLabel(id)}: ${text}`;
  };

  return (
    <Show when={row() && column()}>
      <Menu open anchor={props.target.anchor} container={ui.portal} onClose={props.onClose} items={items()} label={label()} />
    </Show>
  );
}
