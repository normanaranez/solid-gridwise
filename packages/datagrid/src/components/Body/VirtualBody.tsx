import { createEffect, createMemo, For, Show, untrack } from 'solid-js';
import { createThrottler } from '@tanstack/solid-pacer';
import type { RowData } from '@tanstack/solid-table';
import type { GridRow } from '../../types';
import { useGridUi } from '../GridContext';
import { px } from '../px';
import { Row, SkeletonRow } from './Row';
import { isNearEnd, isServerNode } from '@gridwise/core';

export const LOADING_MORE_ROWS = 3;

/** The virtualized body. Triggers the next page when the user scrolls near the end. */
export function VirtualBody<TData extends RowData>(props: { threshold: number }) {
  const ui = useGridUi<TData>();
  const rows = () => ui.grid.rows;
  const data = () => ui.grid.data;
  const items = () => ui.rowVirtualizer.getVirtualItems();
  // The virtualizer reuses its item objects by position, so rows are rendered by key (docs/DECISIONS.md S6, S15).
  const keys = createMemo(() => items().map((item) => String(item.key)));
  const byKey = createMemo(() => new Map(items().map((item) => [String(item.key), item])));
  const lastIndex = createMemo(() => items()[items().length - 1]?.index ?? -1);
  const rowCount = createMemo(() => rows().length);
  let endFired = false;

  // Throttled "near the bottom" check (scroll fires far more often than needed).
  const check = createThrottler(
    (last: number) =>
      untrack(() => {
        const { hasNextPage, isFetching, status, fetchNextPage } = data();
        if (!isNearEnd(last, rowCount(), props.threshold)) return;
        if (hasNextPage && !isFetching && status !== 'error') fetchNextPage();
        if (!hasNextPage && rowCount() > 0 && last >= rowCount() - 1 && !endFired) {
          endFired = true;
          ui.props.onScrollEnd?.();
        }
      }),
    { wait: 100, leading: true, trailing: true },
  );

  createEffect(() => {
    const last = lastIndex();
    const { hasNextPage, isFetching } = data();
    void isFetching;
    if (hasNextPage) endFired = false;
    if (last >= 0 || rowCount() === 0) untrack(() => check.maybeExecute(last));
  });

  const showEnd = createMemo(() => data().isServer && !data().hasNextPage && rowCount() > 0 && data().status === 'success');

  return (
    <div
      role="rowgroup"
      class={`relative ${ui.classNames.body ?? ''}`}
      style={{ height: px(ui.rowVirtualizer.getTotalSize() + (showEnd() ? 32 : 0)), width: px(ui.layout.totalWidth) }}
    >
      <For each={keys()}>
        {(key) => {
          // The row and its place can go just before the element does: keep the last ones until then.
          const item = createMemo<{ index: number; start: number }>((previous) => byKey().get(key) ?? previous, byKey().get(key)!);
          const row = createMemo<GridRow<TData> | undefined>((previous) => {
            const current = rows()[item().index];
            return current?.id === key ? current : previous;
          });
          return (
            <Show when={row()} fallback={<SkeletonRow start={item().start} index={item().index} />}>
              {(current) => (
                // Group rows and the rows that load a group arrive with grouping (4.9).
                <Show when={!isServerNode(current().original) && !ui.grid.isGroupRow(current())}>
                  <Row row={current()} index={item().index} start={item().start} />
                </Show>
              )}
            </Show>
          );
        }}
      </For>
      <Show when={showEnd()}>
        <div
          class="absolute start-0 flex h-8 items-center justify-center text-xs text-dg-muted"
          style={{
            top: px(ui.rowVirtualizer.getTotalSize()),
            width: px(Math.min(ui.layout.totalWidth, ui.scrollRef.current?.clientWidth ?? ui.layout.totalWidth)),
          }}
        >
          {ui.grid.locale.endOfData}
        </div>
      </Show>
    </div>
  );
}
