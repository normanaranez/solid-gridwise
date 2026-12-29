import { DataGrid } from '@gridwise/solid';
import { createGridInfiniteQuery } from '@gridwise/solid/solid-query';
import { personColumns } from './columns';
import { fetchPeople } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// With Solid Query the pages live in the query cache: leave the page and come
// back, and the rows are still there.
export default function InfiniteSolidQuery() {
  const query = createGridInfiniteQuery(() => ({
    queryKey: ['people'],
    fetchPage: fetchPeople,
    pageSize: 100,
    staleTime: 60_000,
  }));
  return <DataGrid columns={personColumns} dataSource={query.dataSource} {...query.gridProps} getRowId={(r) => r.id} height={460} toolbarControls={allToolbarControls} sidebar={allSidebarTabs} />;
}
