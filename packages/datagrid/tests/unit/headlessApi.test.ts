// Solid only: every member of what `createDataGrid` returns does what its description says.
import { createRoot, createSignal } from 'solid-js';
import { createDataGrid, memoryStorageAdapter, type FetchPage, type FetchPageParams, type GridColumnDef, type GridConfigInput, type UseDataGridOptions } from '../../src';
import { waitFor } from '../helpers/hooks';

interface P {
  id: string;
  first: string;
  last: string;
  age: number;
}
const people: P[] = [
  { id: '1', first: 'Ada', last: 'Lovelace', age: 36 },
  { id: '2', first: 'Alan', last: 'Turing', age: 41 },
  { id: '3', first: 'Grace', last: 'Hopper', age: 85 },
];
const columns: GridColumnDef<P>[] = [
  { id: 'id', accessorKey: 'id', header: 'Id', meta: { movable: false, hideable: false, pinnable: false, renamable: false } },
  {
    id: 'name',
    header: 'Name',
    columns: [
      { accessorKey: 'first', header: 'First name', meta: { editable: true, validate: (v) => (v ? undefined : 'Required') } },
      { accessorKey: 'last', header: 'Last name', meta: { editable: true } },
    ],
  },
  { accessorKey: 'age', header: 'Age', meta: { align: 'right', filterType: 'number' } },
];

let dispose = () => {};
afterEach(() => dispose());
function setup(extra: Partial<UseDataGridOptions<P>> = {}) {
  const [options, setOptions] = createSignal<UseDataGridOptions<P>>({ columns, data: people, getRowId: (p) => p.id, ...extra });
  const grid = createRoot((d) => {
    dispose = d;
    return createDataGrid<P>(options);
  });
  return { grid, options, set: (next: Partial<UseDataGridOptions<P>>) => setOptions((o) => ({ ...o, ...next })) };
}

describe('columns', () => {
  it('describes them: tree, index, info, labels, locale and options', () => {
    const { grid, options, set } = setup({ locale: { noRows: 'Nada' } });
    expect(grid.columnTree.map((n) => [n.id, n.children.map((c) => c.id)])).toEqual([['id', []], ['name', ['first', 'last']], ['age', []]]);
    expect(grid.columnIndex.get('last')).toMatchObject({ parentId: 'name', depth: 1 });
    expect(grid.getColumnInfo('age')).toMatchObject({ label: 'Age', isGroup: false });
    expect(grid.getColumnInfo('nope')).toBeUndefined();
    expect([grid.getLabel('first'), grid.getLabel('nope')]).toEqual(['First name', 'nope']);
    expect(grid.locale.noRows).toBe('Nada');
    set({ locale: { noRows: 'Nichts' } });
    expect(grid.locale.noRows).toBe('Nichts');
    expect(grid.options).toBe(options());
    expect(grid.table.getRowModel().rows).toHaveLength(3);
  });

  it('moves them, within the rules', () => {
    const onColumnOrderChange = vi.fn();
    const { grid } = setup({ onColumnOrderChange });
    expect([grid.actions.canMoveColumn('id'), grid.actions.canMoveColumn('age')]).toEqual([false, true]);
    expect(grid.actions.moveColumn('first', 'age')).toBe(false);
    expect(grid.actions.moveColumn('last', 'first')).toBe(true);
    expect(grid.config.columnOrder).toEqual(['id', 'last', 'first', 'age']);
    expect(onColumnOrderChange).toHaveBeenCalledExactlyOnceWith(['id', 'last', 'first', 'age'], { columnId: 'last' });
  });

  it('pins them, group and all', () => {
    const onColumnPinningChange = vi.fn();
    const { grid } = setup({ onColumnPinningChange });
    grid.actions.pinColumn('first', 'left');
    expect(grid.config.columnPinning).toEqual({ left: ['first', 'last'], right: [] });
    expect(grid.actions.getPinSide('last')).toBe('left');
    expect(onColumnPinningChange).toHaveBeenCalledWith({ left: ['first', 'last'], right: [] }, { columnIds: ['first', 'last'], side: 'left' });
    const sides = [1, 2, 3].map(() => (grid.actions.cyclePin('age'), grid.actions.getPinSide('age')));
    expect(sides).toEqual(['left', 'right', false]);
    grid.actions.pinColumn('id', 'left');
    expect(grid.actions.getPinSide('id')).toBe(false);
  });

  it('aligns, hides, sizes, renames and resets them', () => {
    const { grid } = setup();
    expect(grid.actions.getAlign('age')).toMatchObject({ align: 'right' });
    grid.actions.setAlign('age', 'header', 'center');
    expect(grid.actions.getAlign('age')).toEqual({ align: 'right', headerAlign: 'center' });
    grid.actions.setVisibility(['name', 'id'], false);
    expect(grid.config.columnVisibility).toEqual({ first: false, last: false });
    grid.actions.setColumnSizes({ age: 90 });
    expect(grid.table.getColumn('age')!.getSize()).toBe(90);
    grid.actions.renameColumn('age', 'Years');
    grid.actions.renameColumn('id', 'Nope');
    expect([grid.getLabel('age'), grid.getLabel('id')]).toEqual(['Years', 'Id']);
    expect(grid.config.columnLabels).toEqual({ age: 'Years' });
    grid.actions.resetColumn('age');
    expect(grid.getLabel('age')).toBe('Age');
    expect(grid.config.columnSizing).toEqual({});
    expect(grid.actions.getAlign('age').headerAlign).not.toBe('center');
    grid.actions.resetColumns();
    expect(grid.config).toEqual(grid.configApi.defaultConfig);
  });
});

describe('sorting, filters and the rest of the layout', () => {
  it('sorts, filters, searches and clears', () => {
    const onFilterChange = vi.fn();
    const onSortChange = vi.fn();
    const { grid } = setup({ onFilterChange, onSortChange });
    grid.actions.setSorting([{ id: 'age', desc: true }]);
    expect(onSortChange).toHaveBeenCalledWith([{ id: 'age', desc: true }]);
    grid.actions.setColumnFilter('age', { kind: 'number', op: 'greaterThan', value: 40 });
    expect(grid.allRowIds).toEqual(['3', '2']);
    grid.actions.setGlobalFilter('turing');
    expect(grid.allRowIds).toEqual(['2']);
    expect(onFilterChange).toHaveBeenLastCalledWith(grid.config.columnFilters, 'turing');
    grid.actions.clearFilters();
    expect([grid.config.columnFilters, grid.config.globalFilter]).toEqual([[], '']);
    expect(onFilterChange).toHaveBeenLastCalledWith([], '');
    grid.actions.setColumnFilter('age', undefined);
    expect(grid.rows).toHaveLength(3);
  });

  it('density, grouping and the sidebar', () => {
    const { grid } = setup();
    grid.actions.toggleSidebar();
    expect(grid.config.sidebarOpen).toBe(true);
    expect(grid.history.canUndo).toBe(false);
    grid.actions.toggleSidebar(false);
    expect(grid.config.sidebarOpen).toBe(false);
    grid.actions.setDensity('compact');
    expect(grid.config.density).toBe('compact');
    grid.actions.setGrouping(['last']);
    expect([grid.groupingEnabled, grid.grouped, grid.isGroupRow(grid.rows[0]!)]).toEqual([true, true, true]);
    expect(grid.tree).toBeNull();
    expect(grid.serverGroups).toBeNull();
  });

  it('configApi changes, replaces and resets the layout', () => {
    const onConfigChange = vi.fn();
    const { grid } = setup({ onConfigChange });
    expect(grid.configApi.hydrated).toBe(true);
    grid.configApi.update((c) => ({ ...c, density: 'compact' }), { type: 'density', density: 'compact' });
    expect(onConfigChange).toHaveBeenLastCalledWith(expect.objectContaining({ density: 'compact' }), { type: 'density', density: 'compact' });
    grid.configApi.setConfig({ columnOrder: ['age', 'gone'], sidebarOpen: true });
    expect(grid.configApi.config.columnOrder[0]).toBe('age');
    expect(grid.configApi.config.columnOrder).not.toContain('gone');
    grid.configApi.reset();
    expect(grid.config).toEqual({ ...grid.configApi.defaultConfig, sidebarOpen: true });
  });

  it('is not hydrated until an async storage has answered', async () => {
    const storage = memoryStorageAdapter();
    const { grid } = setup({ storage: { ...storage, get: async (key) => storage.get(key) } });
    expect(grid.configApi.hydrated).toBe(false);
    await waitFor(() => expect(grid.configApi.hydrated).toBe(true));
  });
});

it('views: save, change, rename, duplicate, default, clear and remove', () => {
  const { grid } = setup({ views: [{ id: 'built-in', name: 'Built-in', config: { density: 'compact' } as GridConfigInput }] });
  const { views } = grid;
  const names = () => views.state.views.map((v) => v.name);
  views.apply('built-in');
  expect([grid.config.density, views.activeView?.name, views.activeView?.readOnly]).toEqual(['compact', 'Built-in', true]);
  views.saveAsNew('Mine');
  expect(names()).toEqual(['Built-in', 'Mine']);
  const mine = views.state.activeViewId!;
  expect(views.modified).toBe(false);
  grid.actions.setSorting([{ id: 'age', desc: false }]);
  expect(views.modified).toBe(true);
  views.saveActive();
  expect(views.modified).toBe(false);
  views.rename(mine, 'Ours');
  views.duplicate(mine);
  expect(names()).toHaveLength(3);
  expect(names()[1]).toBe('Ours');
  views.setDefault(mine);
  expect(views.state.defaultViewId).toBe(mine);
  views.clearActive();
  expect(views.activeView).toBeUndefined();
  views.remove(mine);
  expect(names()).not.toContain('Ours');
});

it('selection: every way to change it', () => {
  const { grid } = setup({ selectionMode: 'multiple' });
  const { selection } = grid;
  const selected = () => selection.selectedRows().map((p) => p.id);
  const plain = { shiftKey: false, metaKey: false, ctrlKey: false };
  selection.handleRowClick('1', 0, plain);
  selection.handleRowClick('3', 2, { ...plain, ctrlKey: true });
  expect(selected()).toEqual(['1', '3']);
  selection.setAnchor(1);
  selection.handleRowClick('3', 2, { ...plain, shiftKey: true });
  expect(selected()).toEqual(['2', '3']);
  selection.setRows(['1'], true);
  selection.setRows(['2'], false);
  expect([selected(), selection.isSelected('1'), selection.isSelected('2')]).toEqual([['1', '3'], true, false]);
  selection.selectAllAcrossPages();
  selection.toggle('2');
  expect(selection.state).toEqual({ mode: 'all', excludedIds: ['2'] });
  expect([selection.count, selection.checkState('2'), selection.checkState('3')]).toEqual([2, 'unchecked', 'checked']);
  selection.setState({ mode: 'some', selectedIds: ['2'] });
  expect(selected()).toEqual(['2']);
  selection.clear();
  expect(selection.count).toBe(0);
});

describe('editing', () => {
  it('opens, validates, cancels and commits', () => {
    const { grid } = setup();
    const { editing } = grid;
    const [row] = grid.rows;
    expect([editing.isEditable(row!, 'first'), editing.isEditable(row!, 'age'), editing.mode]).toEqual([true, false, 'cell']);
    editing.start('1', 'first', 'x');
    expect([editing.getDraft('1', 'first'), editing.activeRowId]).toEqual(['x', null]);
    editing.stop({ cancel: true });
    expect([editing.active, row!.getValue('first')]).toEqual([null, 'Ada']);
    editing.start('1', 'first');
    editing.setDraft('1', 'first', '');
    editing.commit();
    expect([editing.getError('1', 'first'), editing.active]).toEqual(['Required', { rowId: '1', columnId: 'first' }]);
    editing.setDraft('1', 'first', 'Augusta');
    expect(editing.getError('1', 'first')).toBeUndefined();
    editing.stop();
    expect(grid.rows[0]!.getValue('first')).toBe('Augusta');
  });

  it('edits a whole row at once, as one undo step', async () => {
    const onCellsEdit = vi.fn();
    const { grid } = setup({ editMode: 'row', onCellsEdit });
    grid.editing.start('2', 'last');
    expect([grid.editing.mode, grid.editing.activeRowId, grid.editing.getDraft('2', 'first')]).toEqual(['row', '2', 'Alan']);
    grid.editing.setDraft('2', 'first', 'A.');
    grid.editing.setDraft('2', 'last', 'T.');
    grid.editing.commit();
    expect(onCellsEdit.mock.calls[0]![0].map((e: { newValue: unknown }) => e.newValue)).toEqual(['A.', 'T.']);
    grid.history.undo();
    expect([grid.rows[1]!.getValue('first'), grid.rows[1]!.getValue('last'), grid.history.canRedo]).toEqual(['Alan', 'Turing', true]);
    grid.history.redo();
    expect(grid.rows[1]!.getValue('last')).toBe('T.');
  });

  it('clears the selected cells', () => {
    const { grid } = setup();
    grid.table.setCellSelection([{ anchorRowId: '2', anchorColumnId: 'last', focusRowId: '3', focusColumnId: 'last' }] as never);
    grid.editing.clear();
    expect(grid.rows.map((r) => r.getValue('last') || null)).toEqual(['Lovelace', null, null]);
  });
});

describe('server data', () => {
  it('fails, retries and refreshes', async () => {
    const fetchPage = vi.fn<FetchPage<P>>(async () => ({ rows: people, nextCursor: null })).mockRejectedValueOnce(new Error('down'));
    const { grid } = setup({ data: undefined, fetchPage });
    await waitFor(() => expect(grid.data).toMatchObject({ status: 'error', error: new Error('down'), isFetching: false }));
    grid.data.retry();
    expect(grid.data).toMatchObject({ status: 'loading', isFetching: true });
    await waitFor(() => expect(grid.rows).toHaveLength(3));
    grid.data.refresh();
    expect(fetchPage).toHaveBeenCalledTimes(3);
    const { signal, ...asked } = fetchPage.mock.lastCall![0];
    expect(signal.aborted).toBe(false);
    expect(asked).toEqual({ pageParam: undefined, pageIndex: 0, pageSize: 100, sorting: [], columnFilters: [], globalFilter: '', grouping: [], groupKeys: [] });
  });

  it('takes rows from an external source', () => {
    const fetchNextPage = vi.fn();
    const retry = vi.fn();
    const source = { rows: people, hasNextPage: true, isFetching: false, isLoading: false, error: null, fetchNextPage, retry, totalCount: 9 };
    const { grid, set } = setup({ data: undefined, dataSource: source });
    expect(grid.data).toMatchObject({ status: 'success', hasNextPage: true, totalCount: 9, isServer: true });
    grid.data.fetchNextPage();
    grid.data.refresh();
    expect([fetchNextPage.mock.calls.length, retry.mock.calls.length]).toEqual([1, 1]);
    set({ dataSource: { ...source, isFetching: true } });
    expect(grid.data.status).toBe('loadingMore');
    set({ dataSource: { ...source, rows: [], isLoading: true } });
    expect(grid.data.status).toBe('loading');
    set({ dataSource: { ...source, error: 'broken' } });
    expect(grid.data).toMatchObject({ status: 'error', error: 'broken' });
  });

  it('pages on the server: the pager knows what it can', async () => {
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: [people[p.pageIndex]!], nextCursor: p.pageIndex + 1, ...(p.pageIndex ? { totalCount: 3 } : {}) }));
    const { grid } = setup({ data: undefined, fetchPage, pagination: true, pageSize: 1 });
    await waitFor(() => expect(grid.allRowIds).toEqual(['1']));
    expect(grid.pagination).toMatchObject({ pageCount: undefined, rowCount: undefined, canPreviousPage: false, canNextPage: true, pageSize: 1 });
    grid.pagination!.setPagination({ pageIndex: 1 });
    await waitFor(() => expect(grid.allRowIds).toEqual(['2']));
    expect(fetchPage.mock.lastCall![0]).toMatchObject({ pageIndex: 1, pageParam: 1 });
    expect(grid.pagination).toMatchObject({ pageIndex: 1, pageCount: 3, rowCount: 3, canPreviousPage: true, canNextPage: true });
    grid.pagination!.setPagination({ pageSize: 2 });
    expect(grid.pagination).toMatchObject({ pageIndex: 0, pageSize: 2 });
  });
});
