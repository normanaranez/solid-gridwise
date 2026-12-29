// Solid only: the headless grid in every data mode, read the way a Solid app reads it. React covers most of this through
// `<DataGrid>`; those tests arrive with the interface in Phase 4.
import { createEffect, createRoot, createSignal } from 'solid-js';
import { createDataGrid, type DataGridInstance, type FetchGroups, type FetchPageParams, type GridColumnDef, type UseDataGridOptions } from '../../src';
import { act, waitFor } from '../helpers/hooks';

interface Item {
  id: string;
  name: string;
  team: string;
  score: number;
  parent?: string;
}
const make = (n: number): Item[] =>
  Array.from({ length: n }, (_, i) => ({ id: `r${i}`, name: `Name ${i}`, team: i % 2 ? 'odd' : 'even', score: i }));
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'team', header: 'Team' },
  { accessorKey: 'score', header: 'Score', meta: { editable: true, editor: 'number', filterType: 'number' } },
];

const disposers: (() => void)[] = [];
afterEach(() => disposers.splice(0).forEach((dispose) => dispose()));

function setup(initial: Partial<UseDataGridOptions<Item>> = {}) {
  const [options, setOptions] = createSignal<UseDataGridOptions<Item>>({ columns, getRowId: (r) => r.id, ...initial });
  const grid = createRoot((dispose) => {
    disposers.push(dispose);
    return createDataGrid<Item>(options);
  });
  return { grid, set: (next: Partial<UseDataGridOptions<Item>>) => setOptions((o) => ({ ...o, ...next })) };
}
const ids = (grid: DataGridInstance<Item>) => grid.rows.map((r) => r.id);
/** How often something that reads the grid runs, as a component's JSX would. */
function watch(read: () => unknown) {
  let runs = 0;
  createRoot((dispose) => {
    disposers.push(dispose);
    createEffect(() => {
      read();
      runs++;
    });
  });
  return () => runs;
}

describe('client data', () => {
  it('sorts, filters and follows new data', () => {
    const { grid, set } = setup({ data: make(5) });
    grid.actions.setSorting([{ id: 'score', desc: true }]);
    expect(ids(grid)).toEqual(['r4', 'r3', 'r2', 'r1', 'r0']);
    grid.actions.setColumnFilter('score', { kind: 'number', op: 'greaterThan', value: 2 });
    expect(ids(grid)).toEqual(['r4', 'r3']);
    set({ data: make(7) });
    expect(ids(grid)).toEqual(['r6', 'r5', 'r4', 'r3']);
    expect(grid.data).toMatchObject({ status: 'success', isServer: false, totalCount: 7 });
  });

  it('keeps the app row objects as they are', () => {
    const data = make(3);
    const { grid } = setup({ data });
    expect(grid.rows[1]!.original).toBe(data[1]);
  });

  it('an options object with the same values does not wake what reads the grid', () => {
    const { grid, set } = setup({ data: make(3) });
    const rows = watch(() => grid.rows);
    const tree = watch(() => grid.columnTree);
    const headers = watch(() => grid.table.getHeaderGroups());
    const views = watch(() => grid.views.state);
    set({ onSortChange: () => undefined, getRowId: (r) => r.id });
    expect([rows(), tree(), headers(), views()]).toEqual([1, 1, 1, 1]);
    grid.actions.setDensity('compact');
    grid.actions.setColumnSizes({ team: 90 });
    expect([rows(), tree(), headers(), views()]).toEqual([1, 1, 1, 1]);
    grid.actions.setSorting([{ id: 'score', desc: true }]);
    expect([rows(), tree(), headers(), views()]).toEqual([2, 1, 1, 1]);
  });

  it('an action inside an effect does not subscribe it to the grid', () => {
    const { grid } = setup({ data: make(3) });
    const runs = watch(() => grid.actions.pinColumn('team', 'left'));
    grid.actions.pinColumn('team', false);
    grid.actions.setSorting([{ id: 'name', desc: false }]);
    expect(runs()).toBe(1);
    expect(grid.actions.getPinSide('team')).toBe(false);
  });

  it('two actions in a row build on each other, and the change is there right away', () => {
    const { grid } = setup({ data: make(3) });
    grid.actions.setVisibility(['name'], false);
    grid.actions.setVisibility(['team'], false);
    expect(grid.config.columnVisibility).toEqual({ name: false, team: false });
    expect(grid.table.getVisibleLeafColumns().map((c) => c.id)).toEqual(['score']);
    grid.history.undo();
    grid.history.undo();
    expect(grid.config.columnVisibility).toEqual({});
  });
});

describe('selection', () => {
  it('reports the rows, the count and each checkbox', () => {
    const seen: string[][] = [];
    const { grid } = setup({ data: make(4), selectionMode: 'multiple', onSelectionChange: (_, rows) => seen.push(rows.map((r) => r.id)) });
    const box = watch(() => grid.selection.checkState('r1'));
    grid.selection.toggle('r1', 1);
    grid.selection.toggle('r3', 3, true);
    expect(seen).toEqual([['r1'], ['r1', 'r2', 'r3']]);
    expect(grid.selection.count).toBe(3);
    expect(grid.selection.checkState('r1')).toBe('checked');
    expect(box()).toBeGreaterThan(1);
  });

  it('rows that may not be selected are left out', () => {
    const { grid } = setup({ data: make(4), selectionMode: 'multiple', isRowSelectable: (r) => r.score !== 2 });
    grid.selection.toggle('r1', 1);
    grid.selection.toggle('r3', 3, true);
    expect(grid.selection.selectedRows().map((r) => r.id)).toEqual(['r1', 'r3']);
  });
});

describe('client grouping', () => {
  it('opens groups by default once, and a collapsed one stays collapsed', () => {
    const { grid, set } = setup({ data: make(4), groupDefaultExpanded: -1, initialConfig: { grouping: ['team'] } });
    expect(grid.grouped).toBe(true);
    expect(grid.rows).toHaveLength(6);
    grid.rows[0]!.toggleExpanded();
    expect(grid.rows).toHaveLength(4);
    set({ data: make(4) });
    expect(grid.rows).toHaveLength(4);
  });

  it('a group checkbox follows its rows', () => {
    const { grid } = setup({ data: make(4), selectionMode: 'multiple', initialConfig: { grouping: ['team'] } });
    const group = grid.rows[0]!.id;
    grid.selection.toggle(group, 0);
    expect(grid.selection.checkState(group)).toBe('checked');
    grid.selection.toggle('r0');
    expect(grid.selection.checkState(group)).toBe('mixed');
  });
});

describe('server data', () => {
  it('loads pages, and a new sort starts over', async () => {
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: make(4).slice(p.pageIndex * 2, p.pageIndex * 2 + 2), nextCursor: p.pageIndex ? null : 1, totalCount: 4 }));
    const { grid } = setup({ fetchPage, pageSize: 2 });
    expect(grid.data).toMatchObject({ status: 'loading', isServer: true });
    await waitFor(() => expect(ids(grid)).toEqual(['r0', 'r1']));
    grid.data.fetchNextPage();
    await waitFor(() => expect(ids(grid)).toEqual(['r0', 'r1', 'r2', 'r3']));
    expect(grid.data).toMatchObject({ hasNextPage: false, totalCount: 4 });
    grid.actions.setSorting([{ id: 'name', desc: true }]);
    await waitFor(() => expect(fetchPage.mock.lastCall![0]).toMatchObject({ pageIndex: 0, sorting: [{ id: 'name', desc: true }] }));
  });

  it('groups on the server: a level per request, then the rows of an open group', async () => {
    const fetchGroups = vi.fn<FetchGroups>(async () => ({ groups: [{ key: 'even', count: 2 }, { key: 'odd', count: 1 }], nextCursor: null }));
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: make(4).filter((r) => r.team === p.groupKeys[0]), nextCursor: null }));
    const { grid } = setup({ fetchPage, fetchGroups, selectionMode: 'multiple', initialConfig: { grouping: ['team'] } });
    expect(grid.data.status).toBe('loading');
    await waitFor(() => expect(grid.rows).toHaveLength(2));
    expect(grid.data.totalCount).toBe(3);
    const { signal, ...asked } = fetchGroups.mock.calls[0]![0];
    expect(signal.aborted).toBe(false);
    expect(asked).toEqual({ pageParam: undefined, pageIndex: 0, pageSize: 100, sorting: [], columnFilters: [], globalFilter: '', grouping: ['team'], groupKeys: [] });
    expect(fetchPage).not.toHaveBeenCalled();
    grid.rows[0]!.toggleExpanded();
    // The placeholder row asks for the page when it renders.
    const more = grid.rows[1]!.original as never;
    grid.serverGroups!.loadMore(more);
    await waitFor(() => expect(grid.allRowIds).toEqual(['r0', 'r2']));
    grid.selection.toggle(grid.rows[0]!.id);
    expect(grid.selection.selectedRows().map((r) => r.id)).toEqual(['r0', 'r2']);
    grid.actions.setGrouping([]);
    expect(grid.serverGroups).toBeNull();
  });

  it('stops its requests when the grid goes away', () => {
    const signals: AbortSignal[] = [];
    const fetchPage = (p: FetchPageParams) => (signals.push(p.signal), new Promise<never>(() => undefined));
    setup({ fetchPage });
    disposers.splice(0).forEach((dispose) => dispose());
    expect(signals.map((s) => s.aborted)).toEqual([true]);
  });
});

describe('pagination', () => {
  it('pages through the rows, reports changes and stays where shrinking data put it', () => {
    const onPaginationChange = vi.fn();
    const { grid, set } = setup({ data: make(10), pagination: true, pageSize: 3, onPaginationChange });
    expect(onPaginationChange).not.toHaveBeenCalled();
    grid.pagination!.setPagination({ pageIndex: 9 });
    expect(ids(grid)).toEqual(['r9']);
    set({ data: make(5) });
    expect(ids(grid)).toEqual(['r3', 'r4']);
    set({ data: make(10) });
    expect(grid.pagination).toMatchObject({ pageIndex: 1, pageCount: 4, rowCount: 10 });
    grid.actions.setSorting([{ id: 'score', desc: true }]);
    expect(grid.pagination!.pageIndex).toBe(0);
    expect(onPaginationChange.mock.calls.map(([s]) => s.pageIndex)).toEqual([3, 1, 0]);
  });
});

describe('tree data', () => {
  const data: Item[] = [
    { id: 'a', name: 'A', team: 'x', score: 0 },
    { id: 'b', name: 'B', team: 'x', score: 2, parent: 'a' },
    { id: 'c', name: 'C', team: 'y', score: 3, parent: 'a' },
  ];
  const total: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }, { accessorKey: 'score', header: 'Score', meta: { aggregation: 'sum', editable: true, editor: 'number' } }];

  it('nests, totals and filters', () => {
    const { grid } = setup({ columns: total, data, treeData: { getParentId: (r) => r.parent, getLabel: (r) => r.name, defaultExpanded: -1 } });
    expect(ids(grid)).toEqual(['a', 'b', 'c']);
    expect(grid.rows[0]!.getValue('score')).toBe(5);
    grid.tree!.collapseAll();
    expect(ids(grid)).toEqual(['a']);
    grid.tree!.expandAll();
    grid.actions.setGlobalFilter('C');
    expect(ids(grid)).toEqual(['a', 'c']);
  });

  it('a total follows an edited child, and selecting the parent selects the children', () => {
    const { grid } = setup({ columns: total, data, selectionMode: 'multiple', treeData: { getParentId: (r) => r.parent, getLabel: (r) => r.name, defaultExpanded: -1 } });
    grid.editing.start('b', 'score');
    grid.editing.setDraft('b', 'score', '10');
    grid.editing.commit();
    expect(grid.rows[0]!.getValue('score')).toBe(13);
    grid.selection.toggle('a');
    expect(grid.selection.count).toBe(3);
    grid.selection.toggle('b');
    expect(grid.selection.checkState('a')).toBe('mixed');
  });

  it('an inline treeData object does not rebuild the columns', () => {
    const { grid, set } = setup({ columns: total, data, treeData: { getParentId: (r) => r.parent, getLabel: (r) => r.name } });
    const index = watch(() => grid.columnIndex);
    set({ treeData: { getParentId: (r) => r.parent, getLabel: (r) => r.name } });
    expect(index()).toBe(1);
  });
});

describe('editing', () => {
  it('shows the value at once, marks it while saving, and takes a failed save back', async () => {
    let fail!: (error: Error) => void;
    const onCellEdit = vi.fn(() => new Promise<void>((_, reject) => (fail = reject)));
    const { grid } = setup({ data: make(2), onCellEdit });
    grid.editing.start('r0', 'name');
    grid.editing.setDraft('r0', 'name', 'Zed');
    grid.editing.commit();
    expect(grid.rows[0]!.getValue('name')).toBe('Zed');
    expect(grid.editing.getStatus('r0', 'name')).toBe('saving');
    fail(new Error('No'));
    await waitFor(() => expect(grid.editing.getError('r0', 'name')).toBe('No'));
    expect(grid.rows[0]!.getValue('name')).toBe('Name 0');
    expect(grid.history.canUndo).toBe(false);
  });

  it('the app data takes over from the edited value', async () => {
    const box: { save?: (name: string) => void } = {};
    const { grid, set } = setup({ data: make(2), onCellEdit: (e) => box.save!(String(e.newValue)) });
    box.save = (name) => set({ data: make(2).map((r) => (r.id === 'r0' ? { ...r, name } : r)) });
    grid.editing.start('r0', 'name');
    grid.editing.setDraft('r0', 'name', 'Zed');
    await act(async () => grid.editing.commit());
    expect(grid.rows[0]!.original.name).toBe('Zed');
    set({ data: make(2) });
    expect(grid.rows[0]!.getValue('name')).toBe('Name 0');
  });

  it('ends when its row is gone', () => {
    const { grid, set } = setup({ data: make(3) });
    grid.editing.start('r2', 'name');
    expect(grid.editing.active).toEqual({ rowId: 'r2', columnId: 'name' });
    set({ data: make(2) });
    expect(grid.editing.active).toBeNull();
  });

  it('typing in one cell wakes nothing that only follows the open cell', () => {
    const { grid } = setup({ data: make(3) });
    grid.editing.start('r0', 'name');
    const active = watch(() => grid.editing.active);
    const draft = watch(() => grid.editing.getDraft('r0', 'name'));
    grid.editing.setDraft('r0', 'name', 'a');
    grid.editing.setDraft('r0', 'name', 'ab');
    expect([active(), draft()]).toEqual([1, 3]);
  });

  it('pastes over the selected cell as one undo step', () => {
    const { grid } = setup({ data: make(3) });
    const cell = grid.rows[0]!.getAllCells().find((c) => c.column.id === 'name')!;
    grid.table.setCellSelection([{ anchorRowId: 'r0', anchorColumnId: 'name', focusRowId: 'r0', focusColumnId: 'name' }] as never);
    expect(cell.getValue()).toBe('Name 0');
    grid.editing.paste('A\nB');
    expect(grid.rows.map((r) => r.getValue('name'))).toEqual(['A', 'B', 'Name 2']);
    grid.history.undo();
    expect(grid.rows.map((r) => r.getValue('name'))).toEqual(['Name 0', 'Name 1', 'Name 2']);
  });
});

describe('master-detail', () => {
  it('forgets the panel of a row that is gone', () => {
    const { grid, set } = setup({ data: make(3), renderDetail: () => null });
    grid.rows[1]!.toggleExpanded();
    expect(grid.rows[1]!.getIsExpanded()).toBe(true);
    set({ data: make(1) });
    set({ data: make(3) });
    expect(grid.rows[1]!.getIsExpanded()).toBe(false);
    expect(grid.groupingEnabled).toBe(false);
  });
});

it('warns once when an option is ignored', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  setup({ pagination: true, dataSource: { rows: [], hasNextPage: false, isFetching: false, isLoading: false, error: null, fetchNextPage: () => undefined, retry: () => undefined } });
  expect(warn.mock.calls.flat().join()).toContain('[solid-gridwise] `pagination` is ignored');
  warn.mockRestore();
});
