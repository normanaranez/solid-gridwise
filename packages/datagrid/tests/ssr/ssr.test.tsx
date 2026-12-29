import { renderToString } from 'solid-js/web';
import { createDataGrid, DataGrid, localStorageAdapter, themes, type FetchPageResult, type UseDataGridOptions } from '../../src';
import { createGridInfiniteQuery } from '../../src/solidQuery';
import { QueryClient, QueryClientProvider } from '@tanstack/solid-query';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

// Server rendering must not touch window/document/localStorage, and must
// produce the grid's skeleton so hydration has something to match.
describe('server rendering', () => {
  it('has no DOM globals in this environment', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders a client-data grid', () => {
    const html = renderToString(() => <DataGrid columns={flatColumns} data={makePeople(50)} getRowId={(r) => r.id} height={400} />);
    expect(html).toContain('role="grid"');
    expect(html).toContain('First name');
  });

  it('renders grouped columns, selection, theme and RTL', () => {
    const html = renderToString(() => (
      <DataGrid
        columns={groupedColumns}
        data={makePeople(10)}
        getRowId={(r) => r.id}
        selectionMode="multiple"
        checkboxSelection
        theme={themes.material}
        colorMode="dark"
        dir="rtl"
        floatingFilters
      />
    ));
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('data-dg-mode="dark"');
  });

  it('renders a server-data grid without fetching', () => {
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => ({ rows: [], nextCursor: null }));
    const html = renderToString(() => <DataGrid columns={flatColumns} fetchPage={fetchPage} getRowId={(r) => r.id} />);
    expect(html).toContain('role="grid"');
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it('does not touch storage while rendering on the server', () => {
    const html = renderToString(() => (
      <DataGrid columns={flatColumns} data={makePeople(5)} getRowId={(r) => r.id} storage={localStorageAdapter('ssr')} storageKey="ssr" />
    ));
    expect(html).toContain('role="grid"');
  });
});

// Solid only: the same promises for `createDataGrid`, which React checks through `<DataGrid>` above.
describe('headless on the server', () => {
  const Probe = (props: UseDataGridOptions<Person>) => {
    const grid = createDataGrid<Person>(() => props);
    return (
      <p>
        {grid.data.status}:{grid.rows.length}:{String(grid.configApi.hydrated)}
      </p>
    );
  };
  const text = (html: string) => html.replace(/<!--.*?-->|<[^>]+>/g, '');

  it('has the client rows in the first render', () => {
    expect(text(renderToString(() => <Probe columns={flatColumns} data={makePeople(5)} getRowId={(r) => r.id} />))).toBe('success:5:true');
  });

  it('shows server data as loading without fetching, grouped or not', () => {
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => ({ rows: [], nextCursor: null }));
    const fetchGroups = vi.fn(async () => ({ groups: [], nextCursor: null }));
    expect(text(renderToString(() => <Probe columns={flatColumns} fetchPage={fetchPage} getRowId={(r) => r.id} />))).toBe('loading:0:true');
    const grouped = () => (
      <Probe columns={flatColumns} fetchPage={fetchPage} fetchGroups={fetchGroups} getRowId={(r) => r.id} initialConfig={{ grouping: ['city'] }} />
    );
    expect(text(renderToString(grouped))).toBe('loading:0:true');
    expect(fetchPage).not.toHaveBeenCalled();
    expect(fetchGroups).not.toHaveBeenCalled();
  });

  it('does not read the storage', () => {
    const storage = localStorageAdapter('ssr');
    const get = vi.spyOn(storage, 'get');
    expect(text(renderToString(() => <Probe columns={flatColumns} data={makePeople(5)} getRowId={(r) => r.id} storage={storage} />))).toBe('success:5:false');
    expect(get).not.toHaveBeenCalled();
  });

  it('the Solid Query adapter shows loading without fetching', () => {
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => ({ rows: [], nextCursor: null }));
    const App = () => {
      const query = createGridInfiniteQuery<Person>(() => ({ queryKey: ['p'], fetchPage }));
      return <Probe columns={flatColumns} dataSource={query.dataSource} getRowId={(r) => r.id} />;
    };
    const html = renderToString(() => (
      <QueryClientProvider client={new QueryClient()}>
        <App />
      </QueryClientProvider>
    ));
    expect(text(html)).toBe('loading:0:true');
    expect(fetchPage).not.toHaveBeenCalled();
  });
});
