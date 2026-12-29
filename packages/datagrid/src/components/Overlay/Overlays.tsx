import { children, createMemo, Show, type JSX } from 'solid-js';
import { useGridUi } from '../GridContext';

function Center(props: { children: JSX.Element; label: string; busy?: boolean }) {
  const ui = useGridUi();
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={props.busy}
      aria-label={props.label}
      class={`pointer-events-none sticky start-0 flex w-full items-center justify-center p-8 text-dg-muted ${ui.classNames.overlay ?? ''}`}
    >
      <div class="pointer-events-auto flex flex-col items-center gap-2 text-center">{props.children}</div>
    </div>
  );
}

export function Loading(props: { children?: JSX.Element }) {
  const ui = useGridUi();
  // Read once: an element prop makes new DOM on every read (docs/DECISIONS.md S10).
  const content = children(() => props.children);
  return (
    <Center label={ui.grid.locale.loading} busy>
      {content() ?? ui.grid.locale.loading}
    </Center>
  );
}

export function Empty(props: { children?: JSX.Element }) {
  const ui = useGridUi();
  const content = children(() => props.children);
  const filtered = createMemo(() => ui.grid.config.columnFilters.length > 0 || !!ui.grid.config.globalFilter);
  const text = () => (filtered() ? ui.grid.locale.noRowsFiltered : ui.grid.locale.noRows);
  return (
    <Center label={text()}>
      <Show when={content() == null} fallback={content()}>
        <span>{text()}</span>
        <Show when={filtered()}>
          <button type="button" class="rounded-dg px-2 py-1 text-dg-accent hover:bg-dg-hover" onClick={() => ui.grid.actions.clearFilters()}>
            {ui.grid.locale.clearAllFilters}
          </button>
        </Show>
      </Show>
    </Center>
  );
}

export function ErrorState(props: { error: unknown; retry: () => void; render?: ((error: unknown, retry: () => void) => JSX.Element) | undefined }) {
  const ui = useGridUi();
  return (
    <div role="alert" class="sticky start-0 flex w-full flex-col items-center justify-center gap-2 p-8 text-center">
      <Show
        when={props.render}
        fallback={
          <>
            <span class="font-semibold text-dg-danger">{ui.grid.locale.error}</span>
            <Show when={props.error instanceof Error}>
              <span class="text-xs text-dg-muted">{(props.error as Error).message}</span>
            </Show>
            <button type="button" class="rounded-dg bg-dg-accent px-3 py-1 text-dg-accent-text" onClick={() => props.retry()}>
              {ui.grid.locale.retry}
            </button>
          </>
        }
      >
        {props.render?.(props.error, () => props.retry())}
      </Show>
    </div>
  );
}
