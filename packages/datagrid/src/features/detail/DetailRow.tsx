import { createEffect, createMemo, createSignal, onCleanup, untrack } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridRow } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { live } from '../../components/live';
import { px } from '../../components/px';
import { pageOffset } from '../../components/Body/Row';
import { CellErrorBoundary } from '../../components/Body/CellErrorBoundary';
import { isSystemColumn } from '../../core/columns';

/**
 * Detail panel under an expanded row. It stays pinned to the visible width of
 * the grid while the row scrolls horizontally, and its height is measured.
 */
export function DetailRow<TData extends RowData>(props: { row: GridRow<TData>; index: number }) {
  const ui = useGridUi<TData>();
  // `clientWidth` isn't reactive, so an open panel follows the scroll element (React reads it on every render).
  const [width, setWidth] = createSignal(untrack(() => ui.scrollRef.current?.clientWidth));
  createEffect(() => {
    const element = ui.scrollRef.current;
    if (!element) return;
    setWidth(element.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => void setWidth(element.clientWidth));
    observer.observe(element);
    onCleanup(() => observer.disconnect());
  });
  const panelWidth = () => {
    const visible = width();
    return visible === undefined ? undefined : px(visible);
  };
  // The number a screen reader announces for the row itself (Row's aria-rowindex).
  const rowNumber = () => ui.headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(ui.grid) + props.index + 1;
  const height = () => {
    const { detailHeight = 'auto' } = ui.props;
    return detailHeight === 'auto' ? undefined : px(detailHeight);
  };

  // One row object for the panel's whole life, so new data updates the panel in place (docs/DECISIONS.md S7).
  const original = createMemo(() => props.row.original);
  const row = live(() => props.row, { original });
  const render = createMemo(() => ui.props.renderDetail);

  const onKeyDown = (e: KeyboardEvent & { currentTarget: HTMLElement }) => {
    // No stopPropagation here: hotkeys listen on the grid, so stopping the key would also silence a nested grid's
    // shortcuts. The grid ignores panel keys itself (useGridHotkeys `run`, isGridTarget).
    // Escape goes back to the row, unless something in the panel used it (a menu, a nested editor).
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    // A portaled popup (date picker, dropdown) bubbles through Solid to here; its Escape is its own.
    // So is the Escape of an open combobox or menu button, which closes its popup.
    const target = e.target as Element;
    if (!e.currentTarget.contains(target)) return;
    const open = target.closest('[aria-expanded="true"]');
    if (open && e.currentTarget.contains(open)) return;
    e.preventDefault();
    const focused = ui.grid.table.getFocusedCell();
    const columnId =
      focused?.row.id === props.row.id
        ? focused.column.id
        : props.row.getVisibleCells().find((c) => !isSystemColumn(c.column.id))?.column.id;
    if (columnId) ui.focusCell(props.row.id, columnId);
  };

  return (
    // A row may only contain cells: the panel sits in one cell spanning the row, pinned to the visible width.
    <div role="gridcell" aria-colspan={props.row.getVisibleCells().length} data-dg-detail="" class="sticky start-0" style={{ width: panelWidth() }}>
      <div
        role="region"
        aria-label={ui.grid.locale.detailPanel(rowNumber())}
        class="overflow-auto border-b border-dg-border bg-dg-bg p-3"
        style={{ height: height() }}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onDblClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <CellErrorBoundary fallback={<span class="text-dg-danger">{ui.grid.locale.renderError}</span>}>{render()?.(row)}</CellErrorBoundary>
      </div>
    </div>
  );
}
