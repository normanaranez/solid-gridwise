// Solid only: what the twins of React's filter tests don't reach.
import { createSignal } from 'solid-js';
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { buildColumnTree, createDefaultConfig } from '@gridwise/core';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef, type GridConfig } from '../../src';
import { col } from '../fixtures';

interface Item {
  id: string;
  name: string;
  age: number;
  city: string;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', age: 20, city: 'Oslo' },
  { id: 'b', name: 'Bob', age: 30, city: 'Rome' },
  { id: 'c', name: 'Cleo', age: 40, city: 'Oslo' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  { accessorKey: 'city', header: 'City', meta: { filterType: 'set' } },
  { id: 'locked', accessorKey: 'id', header: 'Locked', meta: { filterable: false } },
];
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) =>
  render(() => <DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} height={400} {...props} />);
const rows = () => [...document.querySelectorAll('[role="row"][data-row-id]')].map((r) => r.getAttribute('data-row-id'));
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const open = async (label: string) => {
  fireEvent.click(screen.getByRole('button', { name: `Filter ${label}` }));
  return screen.findByRole('dialog', { name: `Filter ${label}` });
};
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

describe('the filter popover', () => {
  it('opens with Alt+ArrowDown on a header or a cell, takes the focus and gives it back on Escape', async () => {
    renderGrid();
    header('name').focus();
    fireEvent.keyDown(header('name'), { key: 'ArrowDown', altKey: true });
    const dialog = await screen.findByRole('dialog', { name: 'Filter Name' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await frame();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Filter Name' })).toHaveFocus();

    const cell = screen.getByRole('gridcell', { name: '30' });
    fireEvent.mouseDown(cell);
    cell.focus();
    fireEvent.keyDown(cell, { key: 'ArrowDown', altKey: true });
    expect(await screen.findByRole('dialog', { name: 'Filter Age' })).toBeInTheDocument();
  });

  it('keeps Tab inside and closes on a press outside', async () => {
    renderGrid();
    const dialog = await open('Name');
    await frame();
    await userEvent.type(within(dialog).getByLabelText('Name Value'), 'a');
    const clear = within(dialog).getByRole('button', { name: 'Clear filter' });
    clear.focus();
    await userEvent.tab();
    expect(within(dialog).getByLabelText('Name Condition')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(clear).toHaveFocus();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is not offered with meta.filterable false', () => {
    renderGrid({ floatingFilters: true });
    expect(screen.queryByLabelText('Filter Locked')).toBeNull();
    fireEvent.keyDown(header('locked'), { key: 'ArrowDown', altKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('the condition menus', () => {
  it.each([
    ['text', ['Contains', 'Does not contain', 'Equals', 'Starts with', 'Ends with', 'Blank', 'Not blank']],
    ['number', ['Equals', 'Not equal', 'Less than', 'Less than or equal', 'Greater than', 'Greater than or equal', 'Between', 'Blank', 'Not blank']],
    [
      'date',
      ['On', 'Before', 'After', 'Between', 'Today', 'Yesterday', 'Last 7 days', 'Last 30 days', 'This month', 'Last month', 'This quarter', 'This year', 'Last year', 'Blank', 'Not blank'],
    ],
  ] as const)('list every %s condition', async (filterType, texts) => {
    renderGrid({
      columns: [{ accessorKey: 'name', header: 'Name', meta: { filterType } }],
      dateFilterPresets: ['today', 'yesterday', 'last7Days', 'last30Days', 'thisMonth', 'lastMonth', 'thisQuarter', 'thisYear', 'lastYear'],
    });
    const options = within(await open('Name')).getAllByRole('option');
    expect(options.map((o) => o.textContent).sort()).toEqual([...texts].sort());
  });
});

describe('typing', () => {
  it('keeps the text box and what is typed in it', async () => {
    renderGrid();
    const dialog = await open('Age');
    await frame();
    const box = within(dialog).getByLabelText('Age Value');
    await userEvent.type(box, '30.0');
    expect(box).toHaveFocus();
    expect((box as HTMLInputElement).value).toBe('30.0');
    expect(rows()).toEqual(['b']);
  });

  it('does not erase a number that is not finished', async () => {
    renderGrid({ initialConfig: { columnFilters: [{ id: 'age', value: { kind: 'number', op: 'equals', value: 30 } }] } });
    const box = within(await open('Age')).getByLabelText('Age Value') as HTMLInputElement;
    const write = vi.spyOn(box, 'value', 'set');
    // Browsers give a half-typed number ("3e") the value ''.
    Object.defineProperty(box, 'value', { configurable: true, get: () => '', set: write });
    box.dispatchEvent(new InputEvent('input', { bubbles: true }));
    expect(rows()).toEqual(['a', 'b', 'c']);
    expect(write).not.toHaveBeenCalled();
  });
});

describe('set filters', () => {
  it('use the values in the data, or meta.filterOptions', async () => {
    renderGrid();
    const dialog = await open('City');
    expect(within(dialog).getAllByRole('checkbox').map((c) => c.closest('label')!.textContent)).toEqual(['(Select all)', 'Oslo', 'Rome']);
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Rome' }));
    expect(rows()).toEqual(['a', 'c']);
    await userEvent.click(within(dialog).getByRole('checkbox', { name: '(Select all)' }));
    expect(rows()).toEqual(['a', 'b', 'c']);
  });

  it('show the options of meta.filterOptions', async () => {
    renderGrid({ columns: [{ accessorKey: 'city', header: 'City', meta: { filterType: 'set', filterOptions: ['Rome', 'Paris'] } }] });
    const dialog = await open('City');
    expect(within(dialog).getAllByRole('checkbox').map((c) => c.closest('label')!.textContent)).toEqual(['(Select all)', 'Rome', 'Paris']);
  });

  it('put a tick back when the app does not accept the change', async () => {
    const onConfigChange = vi.fn();
    const config: GridConfig = createDefaultConfig({
      version: 1,
      tree: buildColumnTree(['name', 'age', 'city', 'locked'].map((id) => col(id))),
      alignment: {},
      columnVisibility: {},
      density: 'standard',
      sidebarOpen: false,
    });
    renderGrid({ config, onConfigChange });
    const box = within(await open('City')).getByRole('checkbox', { name: 'Rome' });
    await userEvent.click(box);
    expect(onConfigChange).toHaveBeenCalled();
    expect(box).toBeChecked();
  });

  // A tick asks for new rows, and a new row count loads the list again: React does the same (docs/DECISIONS.md S24).
  it('load a server list once while nothing about the rows changes, and again for the search', async () => {
    const getFilterOptions = vi.fn(async () => ['Oslo', 'Rome']);
    const [name, setName] = createSignal('People');
    let api!: DataGridRef<Item>;
    render(() => (
      <DataGrid<Item>
        ref={(r) => (api = r)}
        columns={columns}
        fetchPage={async () => ({ rows: data })}
        getRowId={(r) => r.id}
        getFilterOptions={getFilterOptions}
        height={400}
        aria-label={name()}
      />
    ));
    await waitFor(() => expect(rows()).toHaveLength(3));
    const dialog = await open('City');
    const box = await within(dialog).findByRole('checkbox', { name: 'Rome' });
    setName('Staff');
    expect(getFilterOptions).toHaveBeenCalledTimes(1);
    expect(box).toBeInTheDocument();
    api.setSearch('x');
    await waitFor(() => expect(getFilterOptions.mock.calls.length).toBeGreaterThan(1));
    expect(getFilterOptions).toHaveBeenLastCalledWith('city', expect.objectContaining({ globalFilter: 'x', columnFilters: [] }));
  });
});

describe('floating filters', () => {
  it('filter after a pause, keep the condition chosen elsewhere and follow outside changes', async () => {
    const onFilterChange = vi.fn();
    renderGrid({
      floatingFilters: true,
      onFilterChange,
      initialConfig: { columnFilters: [{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 20 } }] },
    });
    const box = screen.getByRole('spinbutton', { name: 'Filter Age' });
    expect(box).toHaveValue(20);
    await userEvent.clear(box);
    await userEvent.type(box, '30');
    expect(onFilterChange).not.toHaveBeenCalled();
    await waitFor(() => expect(rows()).toEqual(['c']));
    expect(onFilterChange).toHaveBeenCalledTimes(1);
    expect(onFilterChange).toHaveBeenCalledWith([{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 30 } }], '');
    fireEvent.click(screen.getByRole('button', { name: 'Clear all filters' }));
    expect(box).toHaveValue(null);
  });

  it('are one header row more, for screen readers and the keyboard', () => {
    renderGrid({ floatingFilters: true });
    expect(screen.getByRole('textbox', { name: 'Filter Name' }).closest('[role="row"]')).toHaveAttribute('aria-rowindex', '2');
    expect(document.querySelector('[data-row-id="a"]')).toHaveAttribute('aria-rowindex', '3');
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '5');
  });
});

describe('filter chips', () => {
  it('describe the filters and the search, and remove them one by one', async () => {
    renderGrid({
      initialConfig: {
        globalFilter: 'o',
        columnFilters: [
          { id: 'city', value: { kind: 'set', values: ['Oslo', 'Rome'] } },
          { id: 'name', value: { kind: 'text', op: 'contains', value: 'b' } },
        ],
      },
    });
    const chips = screen.getByRole('region', { name: 'Active filters' });
    expect(chips).toHaveTextContent('Search: “o”');
    expect(chips).toHaveTextContent('CityOslo, Rome');
    expect(chips).toHaveTextContent('Namecontains “b”');
    expect(within(header('name')).getByRole('img', { name: 'Active filters' })).toBeInTheDocument();
    await userEvent.click(within(chips).getByRole('button', { name: 'Clear search' }));
    await userEvent.click(within(chips).getByRole('button', { name: 'Clear filter City' }));
    expect(chips).toHaveTextContent('Namecontains “b”Clear all filters');
    await userEvent.click(within(chips).getByRole('button', { name: 'Clear all filters' }));
    expect(screen.queryByRole('region', { name: 'Active filters' })).toBeNull();
    expect(within(header('name')).queryByRole('img')).toBeNull();
  });
});

it('manualFiltering leaves the rows to the app', () => {
  renderGrid({ manualFiltering: true, initialConfig: { columnFilters: [{ id: 'name', value: { kind: 'text', op: 'contains', value: 'zzz' } }] } });
  expect(rows()).toEqual(['a', 'b', 'c']);
});
