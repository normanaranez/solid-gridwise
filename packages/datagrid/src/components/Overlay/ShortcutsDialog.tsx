import { createMemo, Index, onCleanup, onMount, Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import { createFormatForDisplay } from '@tanstack/solid-hotkeys';
import { resolveHotkeys } from '@gridwise/core';
import type { EditingInternal } from '../../features/editing/useCellEditing';
import type { GridHotkeyAction } from '../../types';
import { useGridUi } from '../GridContext';
import { IconClose } from '../Icons';

/** The "?" dialog listing every keyboard shortcut. Traps focus and restores it on close. */
export function ShortcutsDialog(props: { open: boolean; onClose: () => void }) {
  const ui = useGridUi();
  return (
    <Show when={props.open && ui.portal}>
      {(portal) => (
        <Portal mount={portal()}>
          <Dialog onClose={props.onClose} />
        </Portal>
      )}
    </Show>
  );
}

function Dialog(props: { onClose: () => void }) {
  const ui = useGridUi();
  const { grid } = ui;
  const format = createFormatForDisplay();
  const t = () => grid.locale;
  let closeButton!: HTMLButtonElement;

  onMount(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeButton.focus();
    onCleanup(() => previous?.focus());
  });

  const rows = createMemo(() => {
    const labels = t().shortcutLabels;
    const list: [string, string][] = [
      [labels.navigate ?? '', '↑ ↓ ← → · Home · End · PgUp · PgDn'],
      [labels.extend ?? '', `${format('Shift')} + ↑ ↓ ← →`],
      [labels.sortHeader ?? '', format('Enter')],
      [labels.multiSort ?? '', format('Shift+Enter')],
    ];
    const editable = (grid.editing as EditingInternal<Record<string, unknown>>).hasEditableColumns;
    if (editable) {
      list.push([labels.edit ?? '', `${format('Enter')} · F2`], [labels.cancelEdit ?? '', format('Escape')], [labels.nextCell ?? '', format('Tab')]);
    }
    for (const [action, hotkey] of Object.entries(resolveHotkeys(ui.props.hotkeys))) {
      // Paste and clear only do something when a column is editable.
      if (!editable && (action === 'paste' || action === 'clearCells')) continue;
      if (action === 'fillDown' && !(editable && ui.props.fillHandle)) continue;
      if (hotkey) list.push([labels[action as GridHotkeyAction] ?? action, format(hotkey as Parameters<typeof format>[0])]);
    }
    return list;
  });

  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-dg-overlay" onMouseDown={() => props.onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dg-shortcuts-title"
        class="max-h-[80vh] w-[28rem] max-w-[90vw] overflow-auto rounded-dg bg-dg-menu p-4 text-dg-text shadow-dg-menu"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') props.onClose();
          if (e.key === 'Tab') {
            e.preventDefault();
            closeButton.focus();
          }
        }}
      >
        <div class="mb-3 flex items-center justify-between">
          <h2 id="dg-shortcuts-title" class="text-base font-semibold">
            {t().shortcutsTitle}
          </h2>
          <button ref={closeButton} type="button" aria-label={t().close} onClick={() => props.onClose()} class="rounded p-1 hover:bg-dg-hover">
            <IconClose />
          </button>
        </div>
        <table class="w-full text-sm">
          <tbody>
            <Index each={rows()}>
              {(row) => (
                <tr class="border-b border-dg-border last:border-0">
                  <td class="py-1.5 pe-4">{row()[0]}</td>
                  <td class="py-1.5 text-end">
                    <kbd class="rounded border border-dg-border bg-dg-header px-1.5 py-0.5 font-dg text-xs">{row()[1]}</kbd>
                  </td>
                </tr>
              )}
            </Index>
          </tbody>
        </table>
      </div>
    </div>
  );
}
