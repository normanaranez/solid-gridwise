import { createMemo, Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import { useGridUi } from '../../components/GridContext';
import { IconGrip } from '../../components/Icons';

/** Offset from the pointer, so the preview never sits under it (and never hides the row being pointed at). */
const OFFSET = 12;

/**
 * Follows the pointer during a pointer drag: which row is held, and where it will land. Screen readers get the same
 * through announcements, so it's hidden from them.
 */
export function RowDragPreview() {
  const ui = useGridUi();
  // One element for the whole drag, moved with the pointer.
  const mount = createMemo(() => (ui.rowDrag.state?.mode === 'pointer' && ui.rowDrag.previewText ? ui.portal : null));
  const at = (v: number | undefined) => `${(v ?? 0) + OFFSET}px`;
  return (
    <Show when={mount()}>
      {(portal) => (
        <Portal mount={portal()}>
          <div
            aria-hidden="true"
            data-dg-drag-preview=""
            data-drop={ui.rowDrag.state?.target?.position}
            class="dg-drag-preview pointer-events-none fixed z-50 flex max-w-72 items-center gap-2 rounded-md border border-dg-border bg-dg-menu px-2.5 py-1.5 text-sm text-dg-text shadow-lg"
            // Pointer coordinates are from the viewport's left edge, also in RTL.
            style={{ left: 0, top: 0, transform: `translate(${at(ui.rowDrag.state?.x)}, ${at(ui.rowDrag.state?.y)})` }}
          >
            <IconGrip class="size-3.5 shrink-0 text-dg-muted" />
            <span class="truncate">{ui.rowDrag.previewText}</span>
          </div>
        </Portal>
      )}
    </Show>
  );
}
