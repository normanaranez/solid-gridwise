import { createMemo, Show } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridCell } from '../../types';
import { useGridUi } from '../GridContext';
import { px } from '../px';
import { CellContent } from './CellContent';
import { CellErrorBoundary } from './CellErrorBoundary';
import { cellBgColor, formatValue } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

/** One cell. Editing, the fill handle (4.8) and the cell menu (4.5) arrive with their groups in Phase 4. */
export function Cell<TData extends RowData>(props: { cell: GridCell<TData> }) {
  const ui = useGridUi<TData>();
  // A cell keeps its row id and column id for life; the cell object is a new one whenever the data changes.
  const rowId = props.cell.row.id;
  const columnId = props.cell.column.id;
  const column = () => props.cell.column;
  const align = createMemo(() => ui.grid.actions.getAlign(columnId).align);
  const selected = createMemo(() => props.cell.getIsSelected());
  const focused = createMemo(() => props.cell.getIsFocused());
  const edges = createMemo(() => (selected() ? props.cell.getSelectionEdges() : null));
  const value = createMemo(() => props.cell.getValue());
  const bg = createMemo(() => cellBgColor(value(), props.cell.row.original, column().columnDef.meta));
  const hasRenderer = createMemo(() => isSystemColumn(columnId) || ui.grid.getColumnInfo(columnId)?.def.cell !== undefined);

  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0 || isSystemColumn(columnId)) return;
    props.cell.getSelectionStartHandler()(e);
  };

  return (
    <div
      role="gridcell"
      aria-colindex={ui.layout.ariaColIndex.get(columnId)}
      aria-selected={selected() || undefined}
      data-col-id={columnId}
      data-range={selected() || undefined}
      data-focused={focused() || undefined}
      data-edge-top={edges()?.top || undefined}
      data-edge-bottom={edges()?.bottom || undefined}
      data-edge-start={edges()?.left || undefined}
      data-edge-end={edges()?.right || undefined}
      tabIndex={focused() ? 0 : -1}
      data-bg={bg() ? true : undefined}
      onMouseDown={onMouseDown}
      onMouseEnter={(e) => {
        if (ui.grid.table._isSelectingCells) props.cell.getSelectionExtendHandler()(e);
      }}
      onClick={(e) => ui.props.onCellClick?.({ row: props.cell.row, columnId, value: value(), event: e })}
      onContextMenu={(e) => {
        if (ui.props.onCellContextMenu) {
          e.preventDefault();
          ui.props.onCellContextMenu({ row: props.cell.row, columnId, value: value(), event: e });
        }
        if (ui.props.cellContextMenu && !isSystemColumn(columnId)) {
          e.preventDefault();
          // Outside the selected range, the menu is about this cell: make it the focused one.
          if (!selected()) ui.grid.table.setFocusedCell(props.cell.row.id, columnId);
          ui.openCellMenu({ rowId: props.cell.row.id, columnId, anchor: e.currentTarget });
        }
      }}
      class={`dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[align()]} ${ui.classNames.cell ?? ''}`}
      // A variable, not background-color, so the stylesheet can still paint hover, selection and ranges over it.
      style={{
        width: px(column().getSize()),
        'min-height': ui.dynamicRowHeight ? px(ui.rowHeight) : undefined,
        '--dg-cell-bg': bg() || undefined,
      }}
    >
      <div class={`dg-cell-content min-w-0 truncate ${textAlign[align()]}`}>
        <Show when={hasRenderer()} fallback={formatValue(value(), props.cell.row.original, column().columnDef.meta, ui.grid.locale.code)}>
          <CellErrorBoundary
            resetKey={value()}
            onError={(error) => ui.props.onRenderError?.(error, { rowId, columnId })}
            fallback={
              <span class="text-dg-danger" role="img" aria-label={ui.grid.locale.renderError} title={ui.grid.locale.renderError}>
                ⚠ {ui.grid.locale.renderError}
              </span>
            }
          >
            <CellContent cell={props.cell} />
          </CellErrorBoundary>
        </Show>
      </div>
    </div>
  );
}
