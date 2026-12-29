import { DataGrid, type GridColumnDef } from '@gridwise/solid';
import { personColumns } from './columns';
import { createFetchPeople, type Person } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// Half of the requests fail. Failed pages show a retry button; a broken cell
// renderer only breaks its own cell.
const flakyFetch = createFetchPeople({ failureRate: 0.5 });

const columns: GridColumnDef<Person>[] = [
  ...personColumns,
  {
    id: 'fragile',
    header: 'Fragile cell',
    cell: (c) => {
      const { rating } = c.row.original;
      if (rating < 2) throw new Error('Cannot render low ratings');
      return `★ ${rating}`;
    },
  },
];

export default function ErrorHandling() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={columns}
      fetchPage={flakyFetch}
      getRowId={(r) => r.id}
      height={420}
      onRenderError={(error, info) => console.warn('cell failed', info, error)}
      errorState={(error, retry) => (
        <div role="alert" class="text-center">
          <p class="mb-2">{error instanceof Error ? error.message : 'Something went wrong.'}</p>
          <button type="button" class="rounded-md border px-3 py-1" onClick={() => retry()}>
            Try again
          </button>
        </div>
      )}
    />
  );
}
