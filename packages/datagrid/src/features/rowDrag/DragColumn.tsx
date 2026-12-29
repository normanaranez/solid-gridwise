import { createMemo, Show } from 'solid-js';
import type { CellContext, RowData } from '@tanstack/solid-table';
import type { GridFeatures } from '../../core/features';
import type { GridColumnDef, GridRow } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { DRAG_COLUMN_ID } from '../../core/columns';
import { IconGrip } from '../../components/Icons';

function DragHandle<TData extends RowData>(props: { row: GridRow<TData> }) {
  const ui = useGridUi<TData>();
  // Roving: only the focused row's grip is a tab stop (Shift+Tab from its cell).
  const focused = createMemo(() => ui.grid.table.getFocusedCell()?.row.id === props.row.id);
  return (
    <Show when={ui.rowDrag.canDrag(props.row)}>
      <button
        type="button"
        data-dg-drag-handle=""
        aria-label={ui.grid.locale.rowDragHandle}
        aria-disabled={ui.rowDrag.disabled || undefined}
        tabIndex={focused() ? 0 : -1}
        onMouseDown={(e) => ui.rowDrag.onHandleMouseDown(props.row, e)}
        onKeyDown={(e) => ui.rowDrag.onHandleKeyDown(props.row, e)}
        onClick={(e) => e.stopPropagation()}
        class={`dg-drag-handle flex size-6 items-center justify-center rounded text-dg-muted ${ui.rowDrag.disabled ? 'cursor-not-allowed opacity-40' : 'cursor-grab hover:text-dg-text'} ${ui.classNames.rowDragHandle ?? ''}`}
      >
        <IconGrip class="size-3.5" />
      </button>
    </Show>
  );
}

// Screen readers need a column name; the grip's own label says what the column is for.
function DragHeader() {
  const { grid } = useGridUi();
  return <span class="dg-sr">{grid.locale.rowDragHandle}</span>;
}

/** The grip column (`rowDrag`), pinned to the start edge. */
export function createDragColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: DRAG_COLUMN_ID,
    size: 32,
    minSize: 32,
    maxSize: 32,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => <DragHeader />,
    cell: (ctx: CellContext<GridFeatures, TData, unknown>) => <DragHandle row={ctx.row} />,
    meta: { label: 'Drag', align: 'center', headerAlign: 'center', exportable: false, movable: false },
  } as GridColumnDef<TData>;
}
