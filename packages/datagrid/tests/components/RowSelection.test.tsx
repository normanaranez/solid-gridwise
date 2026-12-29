// Solid only: React's own tests cover row selection through its hooks (`unit/createDataGrid`) and in the browser.
import { createSignal } from 'solid-js';
import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  age: number;
}
const data: Item[] = ['Ada', 'Bob', 'Cleo', 'Dan'].map((name, i) => ({ id: name[0]!.toLowerCase(), name, age: 20 + i }));
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
];
let api!: DataGridRef<Item>;
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) =>
  render(() => <DataGrid<Item> ref={(r) => (api = r)} columns={columns} data={data} getRowId={(r) => r.id} height={400} {...props} />);
const row = (id: string) => document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!;
const cell = (id: string, column: string) => row(id).querySelector<HTMLElement>(`[role="gridcell"][data-col-id="${column}"]`)!;
const box = (id: string) => row(id).querySelector<HTMLInputElement>('input[type="checkbox"]')!;
const selectAll = () => screen.getByRole<HTMLInputElement>('checkbox', { name: 'Select all rows' });
/** The bar above the rows; the drag live region is a `status` too. */
const banner = () => screen.queryAllByRole('status').find((el) => el.querySelector('button')) ?? null;
const selected = () => api.getSelectedRows().map((r) => r.id);

describe('the checkbox column', () => {
  it('shows for multiple selection, unless turned off, and for single selection only when asked for', () => {
    const [props, setProps] = createSignal<Partial<DataGridProps<Item>>>({});
    render(() => <DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} height={400} {...props()} />);
    const boxes = () => screen.queryAllByRole('checkbox').length;
    expect(boxes()).toBe(0);
    setProps({ checkboxSelection: true });
    expect(boxes()).toBe(0);
    setProps({ selectionMode: 'multiple' });
    expect(boxes()).toBe(5);
    setProps({ selectionMode: 'multiple', checkboxSelection: false });
    expect(boxes()).toBe(0);
    setProps({ selectionMode: 'single' });
    expect(boxes()).toBe(0);
    setProps({ selectionMode: 'single', checkboxSelection: true });
    expect(boxes()).toBe(4);
    expect(screen.queryByRole('checkbox', { name: 'Select all rows' })).toBeNull();
  });

  it('selects rows, a Shift range, and everything, with a mixed state between', async () => {
    const onSelectionChange = vi.fn();
    renderGrid({ selectionMode: 'multiple', checkboxSelection: true, onSelectionChange });
    await userEvent.click(box('a'));
    expect(onSelectionChange).toHaveBeenLastCalledWith({ mode: 'some', selectedIds: ['a'] }, [data[0]]);
    expect(box('a')).toBeChecked();
    expect(row('a')).toHaveAttribute('aria-selected', 'true');
    expect(selectAll()).not.toBeChecked();
    expect(selectAll()).toBePartiallyChecked();
    fireEvent.click(box('c'), { shiftKey: true });
    expect(selected()).toEqual(['a', 'b', 'c']);
    expect(document.querySelector('.dg-root')).toHaveTextContent('3 selected');
    await userEvent.click(selectAll());
    expect(selected()).toEqual(['a', 'b', 'c', 'd']);
    expect(selectAll()).toBeChecked();
    expect(selectAll()).not.toBePartiallyChecked();
    await userEvent.click(selectAll());
    expect(selected()).toEqual([]);
    // Every loaded row is all there is: no offer to select more.
    expect(banner()).toBeNull();
  });

  it('is disabled for rows that cannot be selected, and select all leaves them out', async () => {
    renderGrid({ selectionMode: 'multiple', isRowSelectable: (r) => r.id !== 'b' });
    expect(box('b')).toBeDisabled();
    await userEvent.click(selectAll());
    expect(selected()).toEqual(['a', 'c', 'd']);
    // Not everything is selected, and the box says so, though the click ticked it.
    expect(selectAll()).not.toBeChecked();
    expect(selectAll()).toBePartiallyChecked();
  });

  it('does not select through the row, sort, or start a cell range', async () => {
    const onRowClick = vi.fn();
    renderGrid({ selectionMode: 'multiple', onRowClick });
    await userEvent.click(box('a'));
    await userEvent.click(box('b'));
    expect(selected()).toEqual(['a', 'b']);
    expect(onRowClick).not.toHaveBeenCalled();
    expect(document.querySelector('[data-focused]')).toBeNull();
  });

  it('keeps its elements when the selection changes', async () => {
    renderGrid({ selectionMode: 'multiple' });
    const before = [selectAll(), box('a'), box('b')];
    await userEvent.click(box('a'));
    expect([selectAll(), box('a'), box('b')]).toEqual(before);
    expect(box('a')).toHaveFocus();
  });
});

describe('clicking a row', () => {
  it('selects it, toggles with Ctrl and extends with Shift, unless checkboxSelection is set to true', () => {
    renderGrid({ selectionMode: 'multiple' });
    fireEvent.click(cell('a', 'name'));
    fireEvent.click(cell('c', 'name'), { ctrlKey: true });
    expect(selected()).toEqual(['a', 'c']);
    fireEvent.click(cell('d', 'name'), { shiftKey: true });
    expect(selected()).toEqual(['c', 'd']);
  });

  it('does nothing with checkboxSelection', () => {
    renderGrid({ selectionMode: 'multiple', checkboxSelection: true });
    fireEvent.click(cell('a', 'name'));
    expect(selected()).toEqual([]);
  });
});

describe('selecting across pages', () => {
  it('is offered once every loaded row is selected, and can be cleared', async () => {
    const onSelectionChange = vi.fn();
    renderGrid({ data: undefined, fetchPage: async () => ({ rows: data, nextCursor: null, totalCount: 100 }), selectionMode: 'multiple', onSelectionChange });
    await waitFor(() => expect(row('d')).not.toBeNull());
    expect(banner()).toBeNull();
    await userEvent.click(selectAll());
    expect(banner()).toHaveTextContent('4 selected');
    await userEvent.click(screen.getByRole('button', { name: /100/ }));
    expect(onSelectionChange).toHaveBeenLastCalledWith({ mode: 'all', excludedIds: [] }, data);
    expect(banner()).toHaveTextContent('100');
    await userEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(banner()).toBeNull();
    expect(api.getSelectionState()).toEqual({ mode: 'some', selectedIds: [] });
  });
});

it('ref.selectAll selects the loaded rows, or every row on the server', async () => {
  renderGrid({ data: undefined, fetchPage: async () => ({ rows: data, nextCursor: null, totalCount: 100 }), selectionMode: 'multiple' });
  await waitFor(() => expect(row('d')).not.toBeNull());
  api.selectAll();
  expect(api.getSelectionState()).toEqual({ mode: 'some', selectedIds: ['a', 'b', 'c', 'd'] });
  api.selectAll({ acrossPages: true });
  expect(api.getSelectionState()).toEqual({ mode: 'all', excludedIds: [] });
  expect(selectAll()).toBeChecked();
  api.clearSelection();
  expect(selected()).toEqual([]);
});

it('Ctrl+A selects every cell', () => {
  renderGrid({ selectionMode: 'multiple' });
  fireEvent.mouseDown(cell('a', 'name'));
  fireEvent.mouseUp(cell('a', 'name'));
  fireEvent.keyDown(screen.getByRole('grid'), { key: 'a', ctrlKey: true });
  expect(document.querySelectorAll('[data-range]')).toHaveLength(8);
  expect(selected()).toEqual([]);
});

describe('copying', () => {
  const written: string[] = [];
  const clipboard = () => {
    written.length = 0;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void written.push(text) } });
  };
  afterEach(() => void Reflect.deleteProperty(navigator, 'clipboard'));

  it('takes the range, or else the selected rows, or else the focused cell', async () => {
    clipboard();
    renderGrid({ selectionMode: 'multiple' });
    expect(await api.copySelection()).toBe('');
    fireEvent.mouseDown(cell('b', 'name'));
    fireEvent.mouseUp(cell('b', 'name'));
    expect(await api.copySelection()).toBe('Bob');
    await userEvent.click(box('a'));
    await userEvent.click(box('c'));
    expect(await api.copySelection()).toBe('Ada\t20\nCleo\t22');
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown', shiftKey: true });
    expect(await api.copySelection()).toBe('Bob\nCleo');
    expect(written).toEqual(['Bob', 'Ada\t20\nCleo\t22', 'Bob\nCleo']);
  });

  it('puts the headers first with copyHeaders, renamed ones too, and works from the keyboard', async () => {
    clipboard();
    renderGrid({ copyHeaders: true, initialConfig: { columnLabels: { name: 'Who' } } });
    fireEvent.mouseDown(cell('a', 'name'));
    fireEvent.mouseUp(cell('a', 'name'));
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowRight', shiftKey: true });
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'c', ctrlKey: true });
    await waitFor(() => expect(written).toEqual(['Who\tAge\nAda\t20']));
  });

  it('selects no range with cellSelection off', () => {
    renderGrid({ cellSelection: false });
    fireEvent.mouseDown(cell('a', 'name'));
    fireEvent.mouseUp(cell('a', 'name'));
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown', shiftKey: true });
    expect(document.querySelector('[data-range]')).toBeNull();
  });
});
