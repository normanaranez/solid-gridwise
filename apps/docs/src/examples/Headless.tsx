import { For } from 'solid-js';
import { createDataGrid } from '@gridwise/solid/headless';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(20);

// `createDataGrid` gives you the same state, persistence, sorting and filtering
// with your own markup. Here: a plain <table>.
export default function Headless() {
  const grid = createDataGrid(() => ({ columns: personColumns.slice(0, 6), data, getRowId: (r) => r.id, storageKey: 'headless' }));
  return (
    <div class="overflow-x-auto">
      <input
        type="search"
        placeholder="Search…"
        aria-label="Search"
        class="mb-2 rounded-md border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        value={grid.config.globalFilter ?? ''}
        onInput={(e) => grid.actions.setGlobalFilter(e.currentTarget.value)}
      />
      <table class="w-full text-sm">
        <thead>
          <tr>
            <For each={grid.table.getVisibleLeafColumns()}>
              {(col) => {
                const sorted = () => col.getIsSorted();
                return (
                  <th class="border-b p-2 text-start" aria-sort={sorted() === 'asc' ? 'ascending' : sorted() === 'desc' ? 'descending' : 'none'}>
                    <button type="button" onClick={(e) => col.getToggleSortingHandler()?.(e)}>
                      {grid.getLabel(col.id)} {sorted() === 'asc' ? '▲' : sorted() === 'desc' ? '▼' : ''}
                    </button>
                  </th>
                );
              }}
            </For>
          </tr>
        </thead>
        <tbody>
          <For each={grid.rows}>
            {(row) => (
              <tr class="odd:bg-zinc-50 dark:odd:bg-zinc-900">
                <For each={row.getVisibleCells()}>{(cell) => <td class="p-2">{String(cell.getValue() ?? '')}</td>}</For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}
