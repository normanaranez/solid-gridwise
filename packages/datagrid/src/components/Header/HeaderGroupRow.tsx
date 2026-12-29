import { createMemo, For, Show } from 'solid-js';
import type { HeaderGroup, RowData } from '@tanstack/solid-table';
import type { GridFeatures } from '../../core/features';
import type { GridHeader } from '../../types';
import { useGridUi } from '../GridContext';
import { px } from '../px';
import { HeaderCell, PlaceholderHeaderCell } from './HeaderCell';

type Group<TData extends RowData> = HeaderGroup<GridFeatures, TData>;

/** Renders one region's headers, keyed by id (docs/DECISIONS.md S6). */
function RegionHeaders<TData extends RowData>(props: { headers: GridHeader<TData>[]; level: number }) {
  const byId = createMemo(() => new Map(props.headers.map((h) => [h.id, h])));
  const ids = createMemo(() => props.headers.map((h) => h.id));
  return (
    <For each={ids()}>
      {(id) => {
        // A header can leave the list just before its element goes: keep the last one until then.
        const header = createMemo<GridHeader<TData>>((previous) => byId().get(id) ?? previous, byId().get(id)!);
        return (
          <Show when={!header().isPlaceholder} fallback={<PlaceholderHeaderCell width={header().getSize()} />}>
            <HeaderCell
              header={header()}
              // A leaf column shallower than this row has empty placeholders above it: span them, so its label is centred.
              rowSpan={header().subHeaders.length ? 1 : props.level - header().column.depth + 1}
            />
          </Show>
        );
      }}
    </For>
  );
}

/** Center headers that overlap the rendered column window, plus the leading spacer width. */
export function windowHeaders<TData extends RowData>(
  headers: GridHeader<TData>[],
  range: [number, number],
): { offset: number; headers: GridHeader<TData>[] } {
  let x = 0;
  let offset = -1;
  const out: GridHeader<TData>[] = [];
  for (const h of headers) {
    const w = h.getSize();
    if (x + w > range[0] && x < range[1]) {
      if (offset < 0) offset = x;
      out.push(h);
    }
    x += w;
  }
  return { offset: Math.max(0, offset), headers: out };
}

export function HeaderGroupRow<TData extends RowData>(props: {
  level: number;
  start: Group<TData> | undefined;
  center: Group<TData> | undefined;
  end: Group<TData> | undefined;
}) {
  const ui = useGridUi<TData>();
  const win = createMemo(() => windowHeaders(props.center?.headers ?? [], ui.layout.centerRange));
  return (
    <div role="row" aria-rowindex={props.level + 1} class="flex" style={{ height: px(ui.headerHeight), width: px(ui.layout.totalWidth) }}>
      <Show when={ui.layout.start.length}>
        <div class="dg-pinned-start sticky start-0 z-20 flex bg-dg-header" style={{ width: px(ui.layout.startWidth) }}>
          <RegionHeaders level={props.level} headers={props.start?.headers ?? []} />
        </div>
      </Show>
      <div class="flex" style={{ width: px(ui.layout.centerWidth) }}>
        <div aria-hidden="true" class="shrink-0" style={{ width: px(win().offset) }} />
        <RegionHeaders level={props.level} headers={win().headers} />
      </div>
      <Show when={ui.layout.end.length}>
        <div class="dg-pinned-end sticky end-0 z-20 flex bg-dg-header" style={{ width: px(ui.layout.endWidth) }}>
          <RegionHeaders level={props.level} headers={props.end?.headers ?? []} />
        </div>
      </Show>
    </div>
  );
}
