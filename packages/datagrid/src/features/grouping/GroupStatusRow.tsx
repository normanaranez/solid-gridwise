import { For, Show } from 'solid-js';
import { useGridUi } from '../../components/GridContext';
import { px } from '../../components/px';
import type { ServerNode } from '@gridwise/core';

export type MoreNode = Extract<ServerNode, { __dgServer: 'more' }>;

/**
 * The last row of a server group level: loading skeleton, or an error with Retry. Once it is rendered (it is
 * virtualized, so only near the end of what's loaded) the body loads the next page.
 */
export function GroupStatusRow(props: { node: MoreNode; index: number; start: number }) {
  const ui = useGridUi();
  const { grid } = ui;
  const error = () => props.node.status === 'error';
  return (
    <div
      role="row"
      aria-rowindex={ui.headerRowCount + props.index + 1}
      aria-level={props.node.depth + 1}
      aria-busy={error() ? undefined : 'true'}
      data-row-id={props.node.id}
      class="absolute start-0 top-0 flex items-center border-b border-dg-border"
      style={{ transform: `translateY(${props.start}px)`, width: px(ui.layout.totalWidth), height: px(ui.rowHeight) }}
    >
      <Show
        when={error()}
        fallback={
          <For each={ui.layout.displayColumns.slice(0, 12)}>
            {(c, i) => (
              <div role="gridcell" class="dg-cell shrink-0" style={{ width: px(c.getSize()), 'padding-inline-start': i() === 0 ? px(props.node.depth * 16) : undefined }}>
                <div class="dg-skeleton h-3 w-3/4 rounded" />
              </div>
            )}
          </For>
        }
      >
        <div
          role="gridcell"
          aria-colspan={ui.layout.displayColumns.length}
          class="sticky start-0 flex items-center gap-2 px-3 text-dg-danger"
          style={{ 'padding-inline-start': px(12 + props.node.depth * 16) }}
        >
          <span>{grid.locale.groupLoadError}</span>
          <button
            type="button"
            class="rounded-dg border border-dg-border px-2 py-0.5 text-xs text-dg-text hover:bg-dg-hover"
            onClick={() => grid.serverGroups?.retry(props.node)}
          >
            {grid.locale.retry}
          </button>
        </div>
      </Show>
    </div>
  );
}
