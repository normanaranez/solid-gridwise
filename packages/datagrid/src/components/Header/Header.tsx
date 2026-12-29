import { Index, Show } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import { useGridUi } from '../GridContext';
import { px } from '../px';
import { FilterRow } from './FilterRow';
import { HeaderGroupRow } from './HeaderGroupRow';

/** Sticky header: grouped header rows and the optional floating filter row. */
export function Header<TData extends RowData>() {
  const ui = useGridUi<TData>();
  const start = () => ui.grid.table.getStartHeaderGroups();
  const center = () => ui.grid.table.getCenterHeaderGroups();
  const end = () => ui.grid.table.getEndHeaderGroups();
  const levels = () => Array.from({ length: Math.max(start().length, center().length, end().length) }, (_, level) => level);

  return (
    <div
      role="rowgroup"
      data-dg-sticky="top"
      class={`sticky top-0 z-30 bg-dg-header ${ui.classNames.header ?? ''}`}
      style={{ width: px(ui.layout.totalWidth) }}
    >
      <Index each={levels()}>
        {(level) => <HeaderGroupRow level={level()} start={start()[level()]} center={center()[level()]} end={end()[level()]} />}
      </Index>
      <Show when={ui.props.floatingFilters}>
        <FilterRow />
      </Show>
    </div>
  );
}
