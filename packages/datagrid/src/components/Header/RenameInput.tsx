import { onCleanup, onMount, untrack } from 'solid-js';
import { useGridUi } from '../GridContext';

const stop = (e: Event) => e.stopPropagation();

/** Text box in place of a header's title. Enter or leaving it saves, Escape cancels, an empty name restores the original. */
export function RenameInput(props: { id: string; onClose: () => void }) {
  const { grid, isMoving } = useGridUi();
  const label = untrack(() => grid.getLabel(props.id));
  let input!: HTMLInputElement;
  let done = false;

  // Once mounted, not `autofocus`: a closing menu gives focus back to its button first, which would blur the text box.
  onMount(() => {
    input.focus();
    input.select();
  });
  // The browser fires `blur` when a focused element is removed. That isn't the user leaving it.
  onCleanup(() => (done = true));

  const finish = (save: boolean, refocus: boolean) => {
    if (done) return;
    done = true;
    if (save) grid.actions.renameColumn(props.id, input.value);
    if (refocus) input.closest<HTMLElement>('[role="columnheader"]')?.focus();
    props.onClose();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    // Enter that picks an IME suggestion belongs to the text.
    if (e.isComposing) return;
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault();
    finish(e.key === 'Enter', true);
  };

  return (
    <input
      ref={input}
      type="text"
      value={label}
      aria-label={grid.locale.columnName(label)}
      // The header sorts on click, drags on press and has its own context menu.
      on:click={stop}
      on:pointerdown={stop}
      on:contextmenu={stop}
      on:keydown={onKeyDown}
      // Moving the column blurs the box too, and the grid gives the focus back (docs/DECISIONS.md S16).
      on:blur={() => !isMoving() && finish(true, false)}
      class="w-full min-w-0 cursor-text rounded border border-dg-accent bg-dg-bg px-1 py-0.5 text-dg-text outline-none select-text"
      style={{ font: 'inherit' }}
    />
  );
}
