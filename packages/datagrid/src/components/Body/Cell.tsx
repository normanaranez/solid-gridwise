import { createMemo, Show, type JSX } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridCell } from '../../types';
import { useGridUi } from '../GridContext';
import { px } from '../px';
import { CellContent } from './CellContent';
import { CellErrorBoundary } from './CellErrorBoundary';
import { cellBgColor, formatValue } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';
import { CellEditor } from '../../features/editing/CellEditor';
import type { EditingInternal } from '../../features/editing/useCellEditing';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

/** One cell. */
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

  const edit = ui.grid.editing as EditingInternal<TData>;
  const info = () => ui.grid.getColumnInfo(columnId);
  // Without an editable column, a cell follows nothing of the editing state.
  const editsOn = () => edit.hasEditableColumns;
  const editable = createMemo(() => editsOn() && edit.isEditable(props.cell.row, columnId));
  /** An editor is open in this cell. */
  const editing = createMemo(() => editsOn() && edit.hasDraft(rowId, columnId));
  /** This cell's editor should hold focus. */
  const editorActive = createMemo(() => editsOn() && edit.active?.rowId === rowId && edit.active.columnId === columnId);
  const saving = createMemo(() => editsOn() && edit.getStatus(rowId, columnId) === 'saving');
  const editError = createMemo(() => (editsOn() ? edit.getError(rowId, columnId) : undefined));
  const editor = createMemo(() => (editable() ? edit.editorOf(columnId) : undefined));
  const checkbox = createMemo(() => editor() === 'checkbox' && !hasRenderer());
  const openEditor = createMemo(() => {
    const kind = editor();
    return editing() && kind && kind !== 'checkbox' ? kind : undefined;
  });
  const fillCorner = createMemo(() => ui.fill.corner?.rowId === rowId && ui.fill.corner.columnId === columnId);
  const fillPreview = createMemo(() => ui.fill.dragging && ui.fill.isPreview(rowId, columnId));

  const onMouseDown = (e: MouseEvent) => {
    if (editing()) return;
    if (e.button !== 0 || isSystemColumn(columnId)) return;
    props.cell.getSelectionStartHandler()(e);
  };

  const onDblClick = () => {
    if (!editable() || checkbox() || editing()) return;
    // A checkbox column with its own cell renderer has no checkbox to click: double-click toggles it.
    if (editor() === 'checkbox' && edit.mode === 'cell') edit.toggle(rowId, columnId);
    else edit.start(rowId, columnId);
  };

  const Checkbox = () => {
    const checked = () => !!(editing() ? edit.getDraft(rowId, columnId) : value());
    return (
      <input
        type="checkbox"
        tabIndex={-1}
        class="cursor-pointer accent-dg-accent"
        aria-label={ui.grid.locale.editCell(ui.grid.getLabel(columnId))}
        checked={checked()}
        onChange={(e) => {
          edit.toggle(rowId, columnId);
          // Refused by `validate`: the box goes back to the value (docs/DECISIONS.md S17).
          e.currentTarget.checked = checked();
        }}
        onMouseDown={(e) => e.stopPropagation()}
      />
    );
  };

  const Content = (): JSX.Element => (
    <Show when={!checkbox()} fallback={<Checkbox />}>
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
    </Show>
  );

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
      data-editing={!!openEditor() || undefined}
      data-edit-status={saving() ? 'saving' : undefined}
      data-edit-error={editError() ? true : undefined}
      data-fill={fillPreview() || undefined}
      data-bg={bg() ? true : undefined}
      aria-busy={saving() || undefined}
      aria-invalid={editError() && !editing() ? true : undefined}
      onMouseDown={onMouseDown}
      onDblClick={onDblClick}
      onMouseEnter={(e) => {
        if (ui.fill.dragging) ui.fill.over(rowId, columnId);
        else if (ui.grid.table._isSelectingCells) props.cell.getSelectionExtendHandler()(e);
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
      class={`dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[align()]}${fillCorner() ? ' relative' : ''} ${ui.classNames.cell ?? ''}`}
      // A variable, not background-color, so the stylesheet can still paint hover, selection and ranges over it.
      style={{
        width: px(column().getSize()),
        'min-height': ui.dynamicRowHeight ? px(ui.rowHeight) : undefined,
        '--dg-cell-bg': bg() || undefined,
      }}
    >
      <Show when={openEditor()} fallback={<div class={`dg-cell-content min-w-0 truncate ${textAlign[align()]}`}><Content /></div>}>
        {(kind) => <CellEditor row={props.cell.row} columnId={columnId} meta={info()?.meta ?? {}} editor={kind()} active={editorActive()} />}
      </Show>
      <Show when={fillCorner()}>
        {/* Mouse only: the keyboard fills with Mod+D. */}
        <span
          aria-hidden="true"
          data-dg-fill-handle=""
          onMouseDown={(e) => ui.fill.start(e)}
          class={`dg-fill-handle absolute end-0 bottom-0 z-10 size-[7px] cursor-crosshair border border-dg-bg bg-dg-accent ${ui.classNames.fillHandle ?? ''}`}
        />
      </Show>
      <Show when={!editing() && editError()}>
        {(message) => (
          <span class="ms-1 shrink-0 text-dg-danger" role="img" aria-label={message()} title={message()}>
            ⚠
          </span>
        )}
      </Show>
    </div>
  );
}
