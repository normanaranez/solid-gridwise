import type { RowData } from '@tanstack/solid-table';
import type { GridHeader } from '../../types';

/** Drag handle on a header's trailing edge. Double-click auto-sizes the column(s). */
export function ResizeHandle<TData extends RowData>(props: { header: GridHeader<TData>; label: string; onAutosize: () => void }) {
  const resizing = () => props.header.column.getIsResizing();
  const start = (e: MouseEvent | TouchEvent) => {
    e.stopPropagation();
    props.header.getResizeHandler()(e);
  };
  // Native listeners: they stop the event before the header's own, such as dnd-kit's, see it (docs/DECISIONS.md S9).
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={props.label}
      aria-valuenow={props.header.getSize()}
      tabIndex={-1}
      data-resizing={resizing() || undefined}
      on:pointerdown={(e) => e.stopPropagation()}
      on:mousedown={start}
      on:touchstart={start}
      on:click={(e) => e.stopPropagation()}
      on:dblclick={(e) => {
        e.stopPropagation();
        props.onAutosize();
      }}
      class={`absolute inset-y-0 end-0 z-10 w-1.5 cursor-col-resize touch-none select-none hover:bg-dg-accent ${resizing() ? 'bg-dg-accent' : ''}`}
    />
  );
}
