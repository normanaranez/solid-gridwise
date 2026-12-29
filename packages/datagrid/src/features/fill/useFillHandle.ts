import { createEffect, createMemo, createSignal, onCleanup } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import { fillTarget, type FillBounds } from '@gridwise/core';
import { action } from '../../core/action';
import type { EditingInternal, RangeContext } from '../editing/useCellEditing';

export interface FillUi {
  /** The cell that shows the handle, or null (fill off, nothing focused, or editing). */
  corner: { rowId: string; columnId: string } | null;
  /** Whether the cell is in the block a drag would fill (outlined while dragging). */
  isPreview: (rowId: string, columnId: string) => boolean;
  dragging: boolean;
  /** Mouse down on the handle. */
  start: (e: MouseEvent) => void;
  /** The pointer entered a cell while dragging. */
  over: (rowId: string, columnId: string) => void;
}

interface Drag {
  source: FillBounds;
  target: FillBounds | null;
}

const idsBetween = (min: number, max: number, list: readonly { id: string }[] | readonly string[]) => {
  const set = new Set<string>();
  for (let i = min; i <= max; i++) {
    const item = list[i];
    if (item !== undefined) set.add(typeof item === 'string' ? item : item.id);
  }
  return set;
};

/** `selectBlock` selects the filled block, in the rows as they were before the fill. */
export function useFillHandle<TData extends RowData>(
  editing: EditingInternal<TData>,
  mode: () => boolean | 'series' | undefined,
  selectBlock: (filled: FillBounds, context: RangeContext<TData>) => void,
): FillUi {
  const [drag, setDrag] = createSignal<Drag | null>(null);
  const dragging = createMemo(() => drag() !== null);
  const on = createMemo(() => !!mode() && editing.hasEditableColumns && !editing.active);
  const context = createMemo(() => (on() ? editing.getRangeContext() : undefined));
  const source = createMemo((): FillBounds | null => {
    const ctx = context();
    const f = ctx?.focused;
    return (
      ctx?.bounds ??
      (f ? { minRowIndex: f.rowIndex, maxRowIndex: f.rowIndex, minColumnIndex: f.columnIndex, maxColumnIndex: f.columnIndex } : null)
    );
  });
  const corner = createMemo(() => {
    const s = source();
    const row = s && context()?.rows[s.maxRowIndex];
    const columnId = s && context()?.columnIds[s.maxColumnIndex];
    return row && columnId && !dragging() ? { rowId: row.id, columnId } : null;
  });

  const preview = createMemo(() => {
    const d = drag();
    const ctx = context();
    if (!d?.target || !ctx) return null;
    const { source: s, target: t } = d;
    return {
      rows: idsBetween(t.minRowIndex, t.maxRowIndex, ctx.rows),
      columns: idsBetween(t.minColumnIndex, t.maxColumnIndex, ctx.columnIds),
      sourceRows: idsBetween(s.minRowIndex, s.maxRowIndex, ctx.rows),
      sourceColumns: idsBetween(s.minColumnIndex, s.maxColumnIndex, ctx.columnIds),
    };
  });

  // Rows by id, only while dragging: a pointer over a cell needs its position.
  const rowIndex = createMemo(() => {
    const ctx = dragging() ? context() : undefined;
    return ctx ? new Map(ctx.rows.map((r, i) => [r.id, i])) : null;
  });

  createEffect(() => {
    if (!dragging()) return;
    const finish = action(() => {
      const d = drag();
      const ctx = context();
      setDrag(null);
      if (!d?.target || !ctx) return;
      const filled = editing.fill(d.source, d.target, mode() === 'series');
      if (filled) selectBlock(filled, ctx);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      // Cancelled: the mouse up that follows fills nothing.
      setDrag(null);
    };
    document.addEventListener('mouseup', finish);
    document.addEventListener('keydown', onKey, true);
    onCleanup(() => {
      document.removeEventListener('mouseup', finish);
      document.removeEventListener('keydown', onKey, true);
    });
  });

  return {
    get corner() {
      return corner();
    },
    isPreview: (rowId, columnId) => {
      const p = preview();
      return !!p && p.rows.has(rowId) && p.columns.has(columnId) && !(p.sourceRows.has(rowId) && p.sourceColumns.has(columnId));
    },
    get dragging() {
      return dragging();
    },
    start: action((e) => {
      const s = source();
      if (e.button !== 0 || !s) return;
      // Not a range selection start, and no text selection while dragging.
      e.preventDefault();
      e.stopPropagation();
      setDrag({ source: s, target: null });
    }),
    over: action((rowId, columnId) => {
      const d = drag();
      const r = rowIndex()?.get(rowId);
      const c = context()?.columnIds.indexOf(columnId) ?? -1;
      if (!d || r === undefined || c < 0) return;
      setDrag({ source: d.source, target: fillTarget(d.source, { rowIndex: r, columnIndex: c }) });
    }),
  };
}
