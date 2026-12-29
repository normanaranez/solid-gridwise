import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, createDataGrid, type DataGridRef, type DataGridInstance, type FetchPageParams, type GridColumnDef, type UseDataGridOptions } from '../../src';
import { act } from '../helpers/hooks';

interface Item {
  id: string;
  a: string;
  b: string;
}
const data: Item[] = [
  { id: '1', a: 'A1', b: 'B1' },
  { id: '2', a: 'A2', b: 'B2' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'a', header: 'A' },
  { accessorKey: 'b', header: 'B' },
];

function renderHeadless(options: Partial<UseDataGridOptions<Item>> = {}) {
  const current: { grid: DataGridInstance<Item> | null } = { grid: null };
  function Probe() {
    current.grid = createDataGrid<Item>(() => ({ columns, data, getRowId: (r) => r.id, ...options }));
    return null;
  }
  render(() => <Probe />);
  return () => current.grid!;
}

describe('column events use the onXChange names', () => {
  test('onColumnOrderChange gets the new order and the moved column', () => {
    const onColumnOrderChange = vi.fn();
    const grid = renderHeadless({ onColumnOrderChange });
    act(() => void grid().actions.moveColumn('b', 'a'));
    expect(onColumnOrderChange).toHaveBeenCalledWith(['b', 'a'], { columnId: 'b' });
  });

  test('onColumnPinningChange gets the whole pinning and what changed', () => {
    const onColumnPinningChange = vi.fn();
    const grid = renderHeadless({ onColumnPinningChange });
    act(() => grid().actions.pinColumn('b', 'left'));
    expect(onColumnPinningChange).toHaveBeenCalledWith({ left: ['b'], right: [] }, { columnIds: ['b'], side: 'left' });
  });

  test('onColumnSizingChange gets the sizes', async () => {
    const onColumnSizingChange = vi.fn();
    const grid = renderHeadless({ onColumnSizingChange });
    act(() => grid().table.setColumnSizing({ a: 222 }));
    await waitFor(() => expect(onColumnSizingChange).toHaveBeenCalledWith(expect.objectContaining({ a: 222 })));
  });
});

describe('renamed props', () => {
  test('cellSelection={false} turns cell range selection off', () => {
    const grid = renderHeadless({ cellSelection: false });
    expect(grid().table.options.enableCellSelection).toBe(false);
  });

  test('loadMoreThreshold asks for the next page earlier', async () => {
    const page = (start: number) => Array.from({ length: 60 }, (_, i) => ({ id: String(start + i), a: `A${start + i}`, b: '' }));
    const fetchPage = vi.fn(async (p: FetchPageParams<number>) => ({ rows: page(p.pageParam ?? 0), nextCursor: (p.pageParam ?? 0) + 60 }));
    render(() => <DataGrid<Item> columns={columns} fetchPage={fetchPage} getRowId={(r) => r.id} height={300} loadMoreThreshold={100} />);
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
  });
});

describe('ref selectAll and expandAll', () => {
  test('selectAll takes an options object', () => {
    let ref!: DataGridRef<Item>;
    render(() => <DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} height={300} selectionMode="multiple" />);
    act(() => ref.selectAll({ acrossPages: false }));
    expect(ref.getSelectedRows().map((r) => r.id)).toEqual(['1', '2']);
  });

  test('expandAll and collapseAll open and close row groups', () => {
    let ref!: DataGridRef<Item>;
    render(() => <DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} height={300} showGroupPanel initialConfig={{ grouping: ['b'] }} />);
    const dataRows = () => document.querySelectorAll('[role="row"][data-row-id="1"], [role="row"][data-row-id="2"]').length;
    expect(dataRows()).toBe(0);
    act(() => ref.expandAll());
    expect(dataRows()).toBe(2);
    act(() => ref.collapseAll());
    expect(dataRows()).toBe(0);
  });
});

describe('default hotkeys', () => {
  test('a grid shortcut cancels the browser action (Ctrl+Shift+R aligns, it does not reload)', async () => {
    render(() => <DataGrid columns={columns} data={data} getRowId={(r) => r.id} />);
    const cell = screen.getByRole('gridcell', { name: 'A1' });
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    const allowed = fireEvent.keyDown(screen.getByRole('grid'), { key: 'R', code: 'KeyR', ctrlKey: true, shiftKey: true });
    expect(allowed).toBe(false);
    await waitFor(() => expect(screen.getByRole('gridcell', { name: 'A1' }).className).toMatch(/text-right|justify-end/));
  });
});
