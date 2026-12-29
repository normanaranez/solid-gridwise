import { createEffect, createMemo, createSignal, on, onCleanup } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { Virtualizer } from '@tanstack/solid-virtual';
import type { ElementRef } from '../../components/GridContext';
import { isOwnElement } from '../../components/ownElement';
import { action } from '../../core/action';
import type { GridRow, RowDropEvent } from '../../types';
import {
  blockedIds,
  isNoop,
  keyboardSlots,
  pointerPosition,
  type DropTarget,
  type GridLocale,
  type SlotRow,
} from '@gridwise/core';

export interface RowDragState {
  rowId: string;
  target: DropTarget | null;
  mode: 'pointer' | 'keyboard';
  /** Pointer position (pointer drags), for the preview. */
  x?: number;
  y?: number;
}

/** What the grid's parts read. Every member is a getter or a stable function. */
export interface RowDragUi<TData extends RowData = RowData> {
  /** Grips are shown but do nothing (sorted or grouped). */
  readonly disabled: boolean;
  readonly state: RowDragState | null;
  /** The lifted row. Unlike `state`, it doesn't change with every pointer move. */
  readonly rowId: string | undefined;
  /** Where the row would land; a new object only when that changes. */
  readonly target: DropTarget | null;
  /** What the drag preview says: the row, or the row and where it will land. */
  readonly previewText: string | null;
  canDrag: (row: GridRow<TData>) => boolean;
  onHandleMouseDown: (row: GridRow<TData>, e: MouseEvent) => void;
  onHandleKeyDown: (row: GridRow<TData>, e: KeyboardEvent) => void;
}

/** Live: read like a component's props (docs/DECISIONS.md S28). */
export interface UseRowDragArgs<TData extends RowData> {
  readonly enabled: boolean;
  readonly disabled: boolean;
  readonly tree: boolean;
  readonly rows: GridRow<TData>[];
  isDroppable: (row: GridRow<TData>) => boolean;
  scrollRef: ElementRef<HTMLDivElement>;
  rowVirtualizer: Virtualizer<HTMLDivElement, HTMLDivElement>;
  readonly onRowDrop: ((event: RowDropEvent<TData>) => void) | undefined;
  readonly canDropRow: ((event: RowDropEvent<TData>) => boolean) | undefined;
  announce: (text: string) => void;
  labelOf: (row: GridRow<TData>) => string;
  readonly locale: GridLocale;
  /** After a keyboard drop or cancel: put focus back on the row's grip (or its cell, if the grip is gone). */
  refocus: (rowId: string) => void;
}

const DRAG_THRESHOLD = 4;
const EDGE = 40;

export function useRowDrag<TData extends RowData>(args: UseRowDragArgs<TData>): RowDragUi<TData> {
  const [state, setState] = createSignal<RowDragState | null>(null);
  const mode = createMemo(() => state()?.mode);
  const draggedId = createMemo(() => state()?.rowId);
  const target = createMemo(() => state()?.target ?? null, null, {
    equals: (a, b) => a?.rowId === b?.rowId && a?.position === b?.position,
  });
  let keyboard: { slots: DropTarget[]; index: number; start: number } | null = null;
  let pointer: { rowId: string; x: number; y: number; started: boolean; lastX: number; lastY: number } | null = null;

  const slotRows = (): SlotRow[] =>
    args.rows.map((r) => ({
      id: r.id,
      depth: r.depth,
      expandedWithChildren: r.getIsExpanded() && r.subRows.length > 0,
      droppable: args.isDroppable(r),
    }));
  // Rows by id, rebuilt when the rows change: lookups run for every drop position, so they must be O(1).
  let byId: { rows: GridRow<TData>[]; map: Map<string, GridRow<TData>> } | null = null;
  const rowById = (id: string) => {
    const { rows } = args;
    if (byId?.rows !== rows) byId = { rows, map: new Map(rows.map((r) => [r.id, r])) };
    return byId.map.get(id);
  };
  const labelOf = (id: string) => {
    const row = rowById(id);
    return row ? args.labelOf(row) : '';
  };
  const eventFor = (rowId: string, to: DropTarget): RowDropEvent<TData> | null => {
    const row = rowById(rowId);
    const targetRow = rowById(to.rowId);
    if (!row || !targetRow) return null;
    return { row: row.original, rowId, targetRow: targetRow.original, targetRowId: to.rowId, position: to.position };
  };
  const allowed = (rowId: string) => {
    const { tree, canDropRow } = args;
    return (to: DropTarget) => {
      if (to.position === 'inside' && !tree) return false;
      const event = eventFor(rowId, to);
      return !!event && (canDropRow?.(event) ?? true);
    };
  };
  const say = (rowId: string, text: (label: string) => string) => {
    if (rowById(rowId)) args.announce(text(labelOf(rowId)));
  };
  const drop = (s: RowDragState) => {
    setState(null);
    keyboard = null;
    const event = s.target && eventFor(s.rowId, s.target);
    if (!event) return false;
    // Before the app moves the row: afterwards it may be gone (docs/DECISIONS.md S16).
    const text = args.locale.rowDrop(labelOf(s.rowId), event.position, labelOf(event.targetRowId));
    args.onRowDrop?.(event);
    args.announce(text);
    return true;
  };
  const cancel = (s: RowDragState) => {
    setState(null);
    keyboard = null;
    say(s.rowId, args.locale.rowDragCancel);
  };

  /* ------------------------------ keyboard ------------------------------ */

  const moveKeyboard = (s: RowDragState, step: 1 | -1) => {
    const k = keyboard;
    if (!k || !k.slots.length) return;
    // From "where it is": down goes to `start`, up to `start - 1`.
    const next = k.index < 0 ? (step === 1 ? k.start : k.start - 1) : k.index + step;
    const index = Math.max(0, Math.min(k.slots.length - 1, next));
    k.index = index;
    const to = k.slots[index] as DropTarget;
    setState({ ...s, target: to });
    const rowIndex = args.rows.findIndex((r) => r.id === to.rowId);
    if (rowIndex >= 0) args.rowVirtualizer.scrollToIndex(rowIndex, { align: 'auto' });
    say(s.rowId, (label) => args.locale.rowDragOver(label, to.position, labelOf(to.rowId)));
  };

  const onKey = action((e: KeyboardEvent) => {
    const s = state();
    if (!s) return;
    // Keys typed outside the grid (focus moved away) are not the drag's.
    const scroll = args.scrollRef.current;
    const element = e.target as Node | null;
    if (element && element !== document.body && scroll && !scroll.contains(element)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      // A pointer drag ends here too: the mouse up that follows drops nothing.
      pointer = null;
      cancel(s);
      if (s.mode === 'keyboard') args.refocus(s.rowId);
      return;
    }
    if (s.mode !== 'keyboard') return;
    if (e.key === 'Tab') {
      cancel(s);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      moveKeyboard(s, e.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (!drop(s)) say(s.rowId, args.locale.rowDragCancel);
      args.refocus(s.rowId);
      return;
    }
    // Everything else waits until the row is dropped.
    if (!e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
    }
  });
  // A keyboard drag ends when the user clicks anywhere or focus leaves the grid.
  const onPointerDown = action(() => {
    const s = state();
    if (s?.mode === 'keyboard') cancel(s);
  });
  const onFocusIn = action((e: FocusEvent) => {
    const s = state();
    const scroll = args.scrollRef.current;
    if (s?.mode === 'keyboard' && scroll && !scroll.contains(e.target as Node)) cancel(s);
  });

  // While a row is lifted, its keys belong to the drag: capture them before the grid's navigation and shortcuts,
  // wherever focus is (the grip may scroll out of view and unmount).
  createEffect(() => {
    if (!mode()) return;
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('focusin', onFocusIn, true);
    onCleanup(() => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('focusin', onFocusIn, true);
    });
  });

  /* ------------------------------- pointer ------------------------------ */

  const targetAt = (rowId: string, x: number, y: number): DropTarget | null => {
    const el = document.elementFromPoint?.(x, y)?.closest<HTMLElement>('[data-row-id]');
    const scroll = args.scrollRef.current;
    if (!el || !scroll || !isOwnElement(scroll, el)) return null;
    const id = el.getAttribute('data-row-id') as string;
    const rows = slotRows();
    const dragIndex = rows.findIndex((r) => r.id === rowId);
    const row = rows.find((r) => r.id === id);
    if (!row || !row.droppable || dragIndex < 0 || blockedIds(rows, dragIndex).has(id)) return null;
    const rect = el.getBoundingClientRect();
    const fraction = rect.height ? (y - rect.top) / rect.height : 0.5;
    const to: DropTarget = { rowId: id, position: pointerPosition(fraction, args.tree, row.expandedWithChildren) };
    if (isNoop(rows, dragIndex, to) || !allowed(rowId)(to)) return null;
    return to;
  };

  createEffect(() => {
    if (mode() !== 'pointer') return;
    let frame = 0;
    // Near the top or bottom edge, scroll, and re-read the row under the still pointer.
    const tick = action(() => {
      const p = pointer;
      const scroll = args.scrollRef.current;
      if (p && scroll) {
        const rect = scroll.getBoundingClientRect();
        const speed = p.lastY < rect.top + EDGE ? -12 : p.lastY > rect.bottom - EDGE ? 12 : 0;
        if (speed && rect.height) {
          scroll.scrollTop += speed;
          const s = state();
          if (s) setState({ ...s, target: targetAt(s.rowId, p.lastX, p.lastY) });
        }
      }
      frame = requestAnimationFrame(tick);
    });
    frame = requestAnimationFrame(tick);
    // A grabbing hand everywhere while a row is held, not only over the grip.
    const previous = document.body.style.cursor;
    document.body.style.cursor = 'grabbing';
    onCleanup(() => {
      cancelAnimationFrame(frame);
      document.body.style.cursor = previous;
    });
  });

  const onMove = action((e: MouseEvent) => {
    const p = pointer;
    if (!p) return;
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    if (!p.started) {
      if (Math.abs(e.clientX - p.x) < DRAG_THRESHOLD && Math.abs(e.clientY - p.y) < DRAG_THRESHOLD) return;
      p.started = true;
    }
    setState({ rowId: p.rowId, mode: 'pointer', target: targetAt(p.rowId, e.clientX, e.clientY), x: e.clientX, y: e.clientY });
  });
  let following = false;
  const stopFollowing = () => {
    following = false;
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
  };
  const onUp = action((e: MouseEvent) => {
    stopFollowing();
    const p = pointer;
    pointer = null;
    if (!p?.started) return;
    const s = state();
    if (!s || s.mode !== 'pointer') return;
    drop({ ...s, target: targetAt(p.rowId, e.clientX, e.clientY) ?? s.target });
  });
  // The grid can go in the middle of a drag.
  onCleanup(() => {
    if (following) stopFollowing();
  });

  // `rowDrag` turned off ends a drag in progress, with no drop: the window key handler would keep swallowing keys.
  createEffect(
    on(
      () => args.enabled,
      (enabled) => {
        if (enabled) return;
        pointer = null;
        keyboard = null;
        setState(null);
      },
    ),
  );

  const previewText = createMemo(() => {
    const id = draggedId();
    const to = target();
    if (id === undefined || !rowById(id)) return null;
    return to && rowById(to.rowId) ? args.locale.rowDragOver(labelOf(id), to.position, labelOf(to.rowId)) : labelOf(id);
  });

  return {
    get disabled() {
      return args.disabled;
    },
    get state() {
      return state();
    },
    get rowId() {
      return draggedId();
    },
    get target() {
      return target();
    },
    get previewText() {
      return previewText();
    },
    canDrag: (row) => args.isDroppable(row),
    onHandleMouseDown: action((row, e) => {
      e.stopPropagation();
      if (e.button !== 0 || args.disabled) return;
      e.preventDefault();
      pointer = { rowId: row.id, x: e.clientX, y: e.clientY, started: false, lastX: e.clientX, lastY: e.clientY };
      following = true;
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    }),
    onHandleKeyDown: action((row, e) => {
      if (state() || (e.key !== ' ' && e.key !== 'Enter')) return;
      e.preventDefault();
      if (args.disabled) return;
      const rows = slotRows();
      const dragIndex = rows.findIndex((r) => r.id === row.id);
      if (dragIndex < 0) return;
      const { slots, start } = keyboardSlots(rows, dragIndex, args.tree, allowed(row.id));
      keyboard = { slots, index: -1, start };
      setState({ rowId: row.id, mode: 'keyboard', target: null });
      say(row.id, args.locale.rowDragStart);
    }),
  };
}
