import { createComputed, createMemo, createSignal, on, Show } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridColumn } from '../../types';
import { ById } from '../ById';
import { useGridUi } from '../GridContext';
import { ColumnFilter } from '../../features/filter/ColumnFilter';
import { isSystemColumn } from '../../core/columns';

/** Every filterable column with its filter editor. */
export function FiltersPanel() {
  const { grid } = useGridUi();
  const columns = createMemo(() => grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id) && c.getCanFilter()));
  return (
    <Show when={columns().length > 0} fallback={<p class="p-2 text-dg-muted">{grid.locale.noFilterableColumns}</p>}>
      <div class="flex flex-col">
        <ById each={columns()}>{(column) => <FilterSection column={column()} />}</ById>
      </div>
    </Show>
  );
}

/** Opens when its column gets a filter; after that only the user closes it, so emptying a value doesn't. */
function FilterSection(props: { column: GridColumn<RowData> }) {
  const { grid } = useGridUi();
  const filtered = createMemo(() => props.column.getIsFiltered());
  const [open, setOpen] = createSignal(false);
  createComputed(on(filtered, (now) => now && setOpen(true)));
  return (
    // `open` is off only when the attribute is gone.
    <details class="border-b border-dg-border" open={open() || undefined} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary class="cursor-pointer px-2 py-1.5 font-medium">
        {grid.getLabel(props.column.id)}
        <Show when={filtered()}>
          <span class="ms-1.5 inline-block size-2 rounded-full bg-dg-accent" aria-label={grid.locale.activeFilters} />
        </Show>
      </summary>
      <ColumnFilter column={props.column} active={open()} />
    </details>
  );
}
