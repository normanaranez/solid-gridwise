import { useSearchParams } from '@solidjs/router';
import { DataGrid, type GridConfig } from '@gridwise/solid';
import { personColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(500);

function parse<T>(raw: string | undefined, fallback: T): T {
  try {
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

// Recipe: keep sorting and filters in the URL so a link reproduces the view.
// The grid validates whatever it is given, so a hand-edited URL can't break it.
export default function UrlState() {
  const [params, setParams] = useSearchParams<{ sort: string; filters: string }>();
  // `initialConfig` is read once, when the grid is made.
  const initialConfig: Partial<GridConfig> = {
    sorting: parse<GridConfig['sorting']>(params.sort, []),
    columnFilters: parse<GridConfig['columnFilters']>(params.filters, []),
  };
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={personColumns}
      data={data}
      getRowId={(r) => r.id}
      height={400}
      initialConfig={initialConfig}
      onConfigChange={(config) =>
        setParams({ sort: JSON.stringify(config.sorting), filters: JSON.stringify(config.columnFilters) }, { replace: true, scroll: false })
      }
    />
  );
}
