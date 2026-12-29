import { createMemo, createSignal, For, Show } from 'solid-js';
import type { ExportFormat, ExportScope } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { Popover } from '../../components/Menu/Popover';

const FORMATS: ExportFormat[] = ['csv', 'xlsx'];
const SCOPES: ExportScope[] = ['selected', 'loaded', 'all'];

/** Export options: format and row scope, with a progress bar and cancel for server-wide exports. */
export function ExportMenu(props: { anchor: HTMLElement | null; open: boolean; onClose: () => void }) {
  const ui = useGridUi();
  const { grid } = ui;
  const t = () => grid.locale;
  const [pickedFormat, setFormat] = createSignal<ExportFormat>();
  const format = () => pickedFormat() ?? ui.props.exportDefaults?.format ?? 'csv';
  const scopes = createMemo(() => {
    const selection = grid.selection.state;
    const offered: Record<ExportScope, boolean> = {
      selected: selection.mode === 'all' || selection.selectedIds.length > 0,
      loaded: grid.data.isServer,
      all: !grid.data.isServer || !!grid.options.fetchAllForExport,
    };
    return SCOPES.filter((s) => offered[s]);
  });
  const scopeLabel = (s: ExportScope) => (s === 'selected' ? t().exportScopeSelected : s === 'loaded' ? t().exportScopeLoaded : t().exportScopeAll);
  const [pickedScope, setScope] = createSignal<ExportScope>();
  // What the user picked, else `exportDefaults`, else the usual rows, as long as the menu offers it.
  const scope = createMemo(
    () => [pickedScope(), ui.props.exportDefaults?.scope].find((s) => s && scopes().includes(s)) ?? (grid.data.isServer ? 'loaded' : 'all'),
  );

  return (
    <Popover open={props.open} anchor={props.anchor} container={ui.portal} onClose={props.onClose} label={t().export} placement="bottom-end">
      <div class="flex w-64 flex-col gap-3 p-2">
        <fieldset class="flex flex-col gap-1">
          <legend class="mb-1 text-xs text-dg-muted">{t().export}</legend>
          <For each={FORMATS}>
            {(f) => (
              <label class="flex items-center gap-2">
                <input type="radio" name="dg-export-format" checked={format() === f} onChange={() => setFormat(f)} />
                {f === 'csv' ? t().exportCsv : t().exportExcel}
              </label>
            )}
          </For>
        </fieldset>
        <fieldset class="flex flex-col gap-1">
          <legend class="mb-1 text-xs text-dg-muted">{t().exportScope}</legend>
          <For each={scopes()}>
            {(s) => (
              <label class="flex items-center gap-2">
                <input type="radio" name="dg-export-scope" checked={scope() === s} onChange={() => setScope(s)} />
                {scopeLabel(s)}
              </label>
            )}
          </For>
        </fieldset>
        <Show
          when={ui.exportProgress}
          fallback={
            <button
              type="button"
              class="rounded-dg bg-dg-accent px-3 py-1.5 text-dg-accent-text"
              onClick={() => void ui.exportData({ format: format(), scope: scope() }).then(props.onClose, props.onClose)}
            >
              {t().export}
            </button>
          }
        >
          {(progress) => (
            <div class="flex flex-col gap-1" role="status" aria-live="polite">
              <span class="text-xs">{t().exportProgress(progress().loaded, progress().total)}</span>
              {/* Without a total the bar has no value, and Solid can't unset a `value` once it is there. */}
              <Show when={progress().total} fallback={<progress class="w-full accent-[var(--dg-accent)]" />}>
                {(total) => <progress class="w-full accent-[var(--dg-accent)]" max={total()} value={progress().loaded} />}
              </Show>
              <button type="button" class="self-end rounded-dg px-2 py-1 text-xs hover:bg-dg-hover" onClick={() => ui.cancelExport()}>
                {t().cancel}
              </button>
            </div>
          )}
        </Show>
      </div>
    </Popover>
  );
}
