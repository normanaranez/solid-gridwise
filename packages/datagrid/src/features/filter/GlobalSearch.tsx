import { createComputed, createMemo, createSignal, on, onCleanup, Show, untrack } from 'solid-js';
import { createDebouncer } from '@tanstack/solid-pacer';
import { ControlledInput } from '../../components/ControlledInput';
import { useGridUi } from '../../components/GridContext';
import { IconClose, IconSearch } from '../../components/Icons';

/** Quick search across all columns, debounced so typing doesn't refilter on every key. */
export function GlobalSearch(props: { wait?: number }) {
  const ui = useGridUi();
  const { grid, searchRef } = ui;
  const current = createMemo(() => grid.config.globalFilter ?? '');
  const [text, setText] = createSignal(untrack(current));
  // The latest text the user wants; a debounced commit for older text is dropped,
  // so clearing with Escape isn't undone by a commit still waiting from typing.
  let latest = untrack(text);
  createComputed(
    on(
      current,
      (value) => {
        latest = value;
        setText(value);
      },
      { defer: true },
    ),
  );
  const commit = createDebouncer(
    (v: string) => {
      if (v === latest) grid.actions.setGlobalFilter(v);
    },
    { wait: untrack(() => props.wait) ?? 250 },
  );
  const clear = () => {
    latest = '';
    setText('');
    grid.actions.setGlobalFilter('');
  };
  onCleanup(() => (searchRef.current = null));

  return (
    <div class="relative flex items-center">
      <IconSearch class="pointer-events-none absolute start-2 text-dg-muted" />
      <ControlledInput
        ref={(el) => (searchRef.current = el)}
        type="search"
        role="searchbox"
        aria-label={grid.locale.search}
        placeholder={grid.locale.searchPlaceholder}
        value={text()}
        onInput={(value) => {
          latest = value;
          setText(value);
          commit.maybeExecute(value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && text()) {
            e.stopPropagation();
            clear();
          }
        }}
        class="h-8 w-56 rounded-dg border border-dg-input-border bg-dg-input ps-7 pe-7 text-dg-text outline-none placeholder:text-dg-muted focus-visible:border-dg-accent [&::-webkit-search-cancel-button]:hidden"
      />
      <Show when={text()}>
        <button
          type="button"
          aria-label={grid.locale.clearSearch}
          onClick={() => {
            clear();
            searchRef.current?.focus();
          }}
          class="absolute end-1.5 rounded p-0.5 text-dg-muted hover:bg-dg-hover"
        >
          <IconClose />
        </button>
      </Show>
    </div>
  );
}
