import { createEffect, createMemo, For, Match, Show, Switch, untrack } from 'solid-js';
import { createThrottler } from '@tanstack/solid-pacer';
import type { RowData } from '@tanstack/solid-table';
import type { GridRow } from '../../types';
import { useGridUi } from '../GridContext';
import { px } from '../px';
import { Row, SkeletonRow } from './Row';
import { isNearEnd, isServerNode } from '@gridwise/core';
import { GroupRow } from '../../features/grouping/GroupRow';
import { DetailRow } from '../../features/detail/DetailRow';
import { GroupStatusRow, type MoreNode } from '../../features/grouping/GroupStatusRow';

export const LOADING_MORE_ROWS = 3;

/** The node of a row that loads the rest of a server group level. */
const moreNode = (row: { original: unknown } | undefined): MoreNode | undefined =>
  isServerNode(row?.original) && row.original.__dgServer === 'more' ? row.original : undefined;

/** The virtualized body. Triggers the next page when the user scrolls near the end. */
export function VirtualBody<TData extends RowData>(props: { threshold: number }) {
  const ui = useGridUi<TData>();
  const rows = () => ui.grid.rows;
  const data = () => ui.grid.data;
  const items = () => ui.rowVirtualizer.getVirtualItems();
  // The virtualizer reuses its item objects by position, so rows are rendered by key (docs/DECISIONS.md S6, S15).
  const keys = createMemo(() => items().map((item) => String(item.key)));
  const byKey = createMemo(() => new Map(items().map((item) => [String(item.key), item])));
  const firstIndex = createMemo(() => items()[0]?.index ?? 0);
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

  // Server groups page through "more" rows, which load once they are rendered. Start the ones within `threshold` rows
  // below the window too, like the top-level infinite scroll does. One effect for both, from the top down: in an effect
  // of their own the rendered rows would come last, as Solid runs a parent's effects first, and the groups on screen
  // would wait for the ones below them.
  createEffect(() => {
    const { serverGroups } = ui.grid;
    const last = lastIndex();
    if (!serverGroups || last < 0) return;
    const end = Math.min(rowCount() - 1, last + props.threshold);
    for (let i = firstIndex(); i <= end; i++) {
      const node = moreNode(rows()[i]);
      // Not while it loads, and an error waits for Retry.
      if (node?.status === 'idle' || node?.status === 'success') serverGroups.loadMore(node);
    }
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
                <Switch fallback={
                    <Row
                      row={current()}
                      index={item().index}
                      start={item().start}
                      detail={
                        <Show when={ui.props.renderDetail && current().getCanExpand() && current().getIsExpanded()}>
                          <DetailRow row={current()} index={item().index} />
                        </Show>
                      }
                    />
                  }
                >
                  <Match when={moreNode(current())}>{(node) => <GroupStatusRow node={node()} index={item().index} start={item().start} />}</Match>
                  <Match when={ui.grid.isGroupRow(current())}>
                    <GroupRow row={current()} index={item().index} start={item().start} />
                  </Match>
                </Switch>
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
