import { createMemo, For, Show } from 'solid-js';
import { useGridUi } from '../GridContext';
import { IconArrowDown, IconArrowUp, IconClose } from '../Icons';

const iconButton = 'rounded p-0.5 text-dg-muted hover:bg-dg-hover hover:text-dg-text disabled:opacity-30 disabled:hover:bg-transparent';

/** Grouped columns in order, with keyboard-friendly reorder and remove buttons. */
export function RowGroupsSection() {
  const { grid } = useGridUi();
  const t = () => grid.locale;
  const grouping = createMemo(() => grid.config.grouping ?? []);
  const move = (i: number, delta: -1 | 1) => {
    const next = [...grouping()];
    const j = i + delta;
    [next[i], next[j]] = [next[j]!, next[i]!];
    grid.actions.setGrouping(next);
  };
  return (
    <section role="region" aria-label={t().rowGroups} class="rounded-dg border border-dg-border p-2 text-xs">
      <h3 class="mb-1.5 font-semibold">{t().rowGroups}</h3>
      <Show when={grouping().length} fallback={<p class="text-dg-muted">{t().rowGroupsEmpty}</p>}>
        <ol class="flex flex-col gap-1">
          <For each={grouping()}>
            {(id, i) => {
              const label = () => grid.getLabel(id);
              return (
                <li class="flex items-center gap-1 rounded-dg border border-dg-border bg-dg-header px-2 py-1">
                  <span class="text-dg-muted tabular-nums">{i() + 1}.</span>
                  <span class="flex-1 truncate">{label()}</span>
                  <button type="button" aria-label={t().moveGroupUp} class={iconButton} disabled={i() === 0} onClick={() => move(i(), -1)}>
                    <IconArrowUp width={12} height={12} />
                  </button>
                  <button
                    type="button"
                    aria-label={t().moveGroupDown}
                    class={iconButton}
                    disabled={i() === grouping().length - 1}
                    onClick={() => move(i(), 1)}
                  >
                    <IconArrowDown width={12} height={12} />
                  </button>
                  <button
                    type="button"
                    aria-label={`${t().ungroup} ${label()}`}
                    class={`${iconButton} hover:text-dg-danger`}
                    onClick={() => grid.actions.setGrouping(grouping().filter((g) => g !== id))}
                  >
                    <IconClose width={12} height={12} />
                  </button>
                </li>
              );
            }}
          </For>
        </ol>
      </Show>
    </section>
  );
}
