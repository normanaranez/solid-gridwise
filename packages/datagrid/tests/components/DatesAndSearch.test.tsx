import { fireEvent, render, screen } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';
import { act } from '../helpers/hooks';

interface Item {
  id: string;
  name: string;
  city: string;
  team: string;
  hired: Date;
  left: string | null;
  score: number;
}
const data: Item[] = [
  { id: 'a', name: 'José', city: 'Málaga', team: 'One', hired: new Date(2026, 2, 15), left: '2026-05-02', score: 5 },
  { id: 'b', name: 'Bob', city: 'Oslo', team: 'One', hired: new Date(2025, 6, 1), left: '2026-04-09', score: 7 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'city', header: 'Població', meta: { filterType: 'set' } },
  { accessorKey: 'hired', header: 'Hired', meta: { dataType: 'date', aggregation: 'min' } },
  { accessorKey: 'left', header: 'Left', meta: { dataType: 'date', aggregation: 'max' } },
  { accessorKey: 'score', header: 'Score', meta: { exportValue: (v) => `${String(v)} pts`, valueFormatter: () => 'formatted' } },
];

async function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  await act(async () => void render(() => <DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} height={400} {...props} />));
}
const names = () => [...document.querySelectorAll('[role="gridcell"][data-col-id="name"]')].map((c) => c.textContent?.trim());

describe('searches ignore accents', () => {
  test('the quick search', async () => {
    await renderGrid({ initialConfig: { globalFilter: 'jose' } });
    expect(names()).toEqual(['José']);
  });

  test("a set filter's list", async () => {
    await renderGrid();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Filter Població' })));
    const box = await screen.findByRole('textbox', { name: /^Població / });
    await act(async () => void fireEvent.input(box, { target: { value: 'malaga' } }));
    expect(screen.getByRole('checkbox', { name: /Málaga/ })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Oslo/ })).toBeNull();
  });
});
