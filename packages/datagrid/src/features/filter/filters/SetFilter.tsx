import { createEffect, createMemo, createSignal, For, on, onCleanup, Show } from 'solid-js';
import { toSearchText, type SetFilterValue } from '@gridwise/core';
import { ControlledInput } from '../../../components/ControlledInput';
import { useLocale } from '../../i18n/LocaleProvider';
import { inputClass, type FilterEditorProps } from './shared';

export type SetFilterOptions = string[] | ((signal: AbortSignal) => Promise<string[]> | string[]);

export interface SetFilterProps extends FilterEditorProps<SetFilterValue> {
  /** Distinct values: an array (client data) or a loader (server data). */
  options: SetFilterOptions;
}

export function SetFilter(props: SetFilterProps) {
  const t = useLocale();
  const [loaded, setLoaded] = createSignal<string[]>([]);
  const [pending, setPending] = createSignal(true);
  const [search, setSearch] = createSignal('');
  const all = createMemo(() => (Array.isArray(props.options) ? props.options : loaded()));
  const loading = () => !Array.isArray(props.options) && pending();

  createEffect(
    on(
      () => props.options,
      (options) => {
        if (Array.isArray(options)) return;
        let cancelled = false;
        const controller = new AbortController();
        onCleanup(() => {
          cancelled = true;
          controller.abort();
        });
        setPending(true);
        Promise.resolve(options(controller.signal)).then(
          (values) => {
            if (cancelled) return;
            setLoaded(values);
            setPending(false);
          },
          () => !cancelled && setPending(false),
        );
      },
    ),
  );

  const shown = createMemo(() => {
    const q = toSearchText(search().trim());
    return q ? all().filter((v) => toSearchText(v).includes(q)) : all();
  });

  // No filter value means everything is selected.
  const selected = createMemo(() => new Set(props.value?.values ?? all()));
  const allShownSelected = createMemo(() => shown().length > 0 && shown().every((v) => selected().has(v)));
  const commit = (next: Set<string>) =>
    props.onChange(next.size === all().length ? undefined : { kind: 'set', values: all().filter((v) => next.has(v)) });

  const toggleShown = () => {
    const next = new Set(selected());
    const remove = allShownSelected();
    for (const v of shown()) {
      if (remove) next.delete(v);
      else next.add(v);
    }
    commit(next);
  };
  const toggle = (v: string) => {
    const next = new Set(selected());
    if (next.has(v)) next.delete(v);
    else next.add(v);
    commit(next);
  };

  return (
    <div class="flex flex-col gap-2">
      <ControlledInput
        class={inputClass}
        placeholder={t().filterSearchValues}
        aria-label={`${props.label} ${t().filterSearchValues}`}
        value={search()}
        onInput={setSearch}
      />
      <div class="max-h-56 overflow-auto" role="group" aria-label={props.label} aria-busy={loading()}>
        <Show when={!loading()} fallback={<div class="p-2 text-dg-muted">{t().loading}</div>}>
          <label class="flex items-center gap-2 rounded-dg px-1 py-1 hover:bg-dg-hover">
            <input
              type="checkbox"
              checked={allShownSelected()}
              onChange={(e) => {
                toggleShown();
                // The app may not have accepted the change (S17).
                e.currentTarget.checked = allShownSelected();
              }}
            />
            <span>{t().filterSelectAll}</span>
          </label>
          <For each={shown()}>
            {(v) => (
              <label class="flex items-center gap-2 rounded-dg px-1 py-1 hover:bg-dg-hover">
                <input
                  type="checkbox"
                  checked={selected().has(v)}
                  onChange={(e) => {
                    toggle(v);
                    e.currentTarget.checked = selected().has(v);
                  }}
                />
                <span class="truncate">{v === '' ? `(${t().filterBlank})` : v}</span>
              </label>
            )}
          </For>
        </Show>
      </div>
    </div>
  );
}
