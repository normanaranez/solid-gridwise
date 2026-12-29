import { createEffect, createMemo, Show } from 'solid-js';
import type { CellContext, RowData } from '@tanstack/solid-table';
import type { GridFeatures } from '../../core/features';
import type { GridColumnDef } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { SELECT_COLUMN_ID } from '../../core/columns';

export function Checkbox(props: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (e: MouseEvent) => void;
  label: string;
  disabled?: boolean;
}) {
  let box!: HTMLInputElement;
  // A property only: there is no attribute for it.
  createEffect(() => (box.indeterminate = !!props.indeterminate));
  return (
    <input
      ref={box}
      type="checkbox"
      class="size-4 cursor-pointer accent-[var(--dg-accent)]"
      checked={props.checked}
      disabled={props.disabled}
      aria-label={props.label}
      readOnly
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        props.onChange(e);
        // The browser has flipped the box already: show the state again, which the click may not have changed (S17).
        box.checked = props.checked;
        box.indeterminate = !!props.indeterminate;
      }}
    />
  );
}

function SelectAllCheckbox() {
  const ui = useGridUi();
  const { grid } = ui;
  const { selection } = grid;
  // With tree data or grouping, "all" includes rows inside collapsed parents and groups.
  const selectedLoaded = createMemo(() => grid.allRowIds.filter((id) => selection.isSelected(id)).length);
  const all = () => grid.allRowIds.length > 0 && selectedLoaded() === grid.allRowIds.length;
  return (
    <Show when={ui.props.selectionMode === 'multiple'}>
      <Checkbox
        checked={all()}
        indeterminate={selectedLoaded() > 0 && !all()}
        label={grid.locale.selectAllRows}
        onChange={() => {
          if (all()) selection.clear();
          else selection.setRows(grid.allRowIds, true);
        }}
      />
    </Show>
  );
}

function RowCheckbox<TData extends RowData>(props: { ctx: CellContext<GridFeatures, TData, unknown> }) {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  const id = props.ctx.row.id;
  const selectable = createMemo(() => {
    const { isRowSelectable } = ui.props;
    const { original } = props.ctx.row;
    return isRowSelectable && !grid.tree?.model.fillers.has(original) ? isRowSelectable(original) : true;
  });
  const state = createMemo(() => grid.selection.checkState(id));
  return (
    <Checkbox
      checked={state() === 'checked'}
      indeterminate={state() === 'mixed'}
      disabled={!selectable()}
      label={grid.locale.selectRow}
      // Shift-click ranges use the row's position on screen (row.index is its index among siblings).
      onChange={(e) => grid.selection.toggle(id, grid.rows.findIndex((r) => r.id === id), e.shiftKey)}
    />
  );
}

/** The checkbox column, pinned to the start edge. */
export function createSelectionColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: SELECT_COLUMN_ID,
    size: 44,
    minSize: 44,
    maxSize: 44,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => <SelectAllCheckbox />,
    cell: (ctx) => <RowCheckbox ctx={ctx} />,
    meta: { label: 'Selection', align: 'center', headerAlign: 'center', exportable: false, movable: false },
  } as GridColumnDef<TData>;
}
