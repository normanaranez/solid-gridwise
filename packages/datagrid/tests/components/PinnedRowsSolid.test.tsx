// No React twin: pinned rows that change while the grid is open, and how they follow the columns.
import { createSignal, onCleanup } from 'solid-js';
import { fireEvent, render, screen } from '@solidjs/testing-library';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  amount: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', amount: 10 },
  { id: 'b', name: 'Bob', amount: 20 },
];
const total = (amount: number): Item => ({ id: 'total', name: 'Total', amount });
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'amount', header: 'Amount', meta: { aggregation: 'sum', dataType: 'number' } },
];
const pinned = (side: 'top' | 'bottom') => [...document.querySelectorAll<HTMLElement>(`[data-pinned="${side}"]`)];
const cells = (row: HTMLElement) => [...row.querySelectorAll<HTMLElement>('[role="gridcell"]')].map((c) => `${c.dataset.colId}:${c.textContent}`);

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const ref: { current: DataGridRef<Item> | null } = { current: null };
  render(() => (
    <DataGrid<Item> ref={(api) => (ref.current = api)} columns={columns} data={data} getRowId={(r) => r.id} height={400} {...props} />
  ));
  return ref;
}

describe('rows that change', () => {
  it('are updated in place, also after many changes', () => {
    const [amount, setAmount] = createSignal(0);
    const removed = vi.fn();
    const Amount = (props: { value: number }) => {
      onCleanup(removed);
      return <output>{props.value}</output>;
    };
    renderGrid({
      columns: [columns[0]!, { ...columns[1]!, cell: ({ row }) => <Amount value={row.original.amount} /> } as GridColumnDef<Item>],
      get pinnedBottomRows() {
        return [total(amount())];
      },
    });
    const row = pinned('bottom')[0]!;
    const output = row.querySelector('output')!;
    const started = performance.now();
    // An option merged into a growing copy doubles in cost with each change: 40 would never finish (S5).
    for (let i = 1; i <= 40; i++) setAmount(i);
    expect(performance.now() - started).toBeLessThan(1000);
    expect(pinned('bottom')[0]).toBe(row);
    expect(row.querySelector('output')).toBe(output);
    expect(output.textContent).toBe('40');
    expect(removed).not.toHaveBeenCalled();
  });

  it('can be added and taken away, and the row numbers follow', () => {
    const [top, setTop] = createSignal<Item[]>([]);
    renderGrid({
      get pinnedTopRows() {
        return top();
      },
      pinnedBottomRows: [total(30)],
    });
    const rowIndex = (row: Element) => Number(row.getAttribute('aria-rowindex'));
    const first = () => document.querySelector('[data-row-id="a"]')!;
    expect(rowIndex(first())).toBe(2);
    setTop([total(1), total(2)]);
    expect(pinned('top').map(rowIndex)).toEqual([2, 3]);
    expect(rowIndex(first())).toBe(4);
    expect(pinned('bottom').map(rowIndex)).toEqual([6]);
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '6');
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    setTop([]);
    expect(pinned('top')).toHaveLength(0);
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
  });
});

describe('columns', () => {
  it('order, pinning and hidden columns apply, and checkbox cells stay empty', () => {
    const ref = renderGrid({ pinnedTopRows: [total(30)], selectionMode: 'multiple' });
    expect(cells(pinned('top')[0]!)).toEqual(['__select__:', 'name:Total', 'amount:30']);
    ref.current!.setConfig({ columnPinning: { left: ['amount'], right: [] } });
    expect(cells(pinned('top')[0]!)).toEqual(['__select__:', 'amount:30', 'name:Total']);
    ref.current!.setConfig({ columnVisibility: { name: false } });
    expect(cells(pinned('top')[0]!)).toEqual(['__select__:', 'amount:30']);
  });
});

it('sit above the footer totals, in one sticky block', () => {
  renderGrid({ pinnedBottomRows: [total(1)], showFooterTotals: true });
  const block = document.querySelector<HTMLElement>('[role="grid"] > [data-dg-sticky="bottom"]')!;
  expect(document.querySelectorAll('[role="grid"] > [data-dg-sticky="bottom"]')).toHaveLength(1);
  const [rows, footer] = block.children;
  expect(rows!.contains(pinned('bottom')[0]!)).toBe(true);
  expect(footer).toHaveTextContent('30');
});

it('are not reached by the keyboard, and clicking them focuses nothing', () => {
  const onRowClick = vi.fn();
  renderGrid({ pinnedTopRows: [total(1)], onRowClick });
  fireEvent.mouseDown(pinned('top')[0]!.querySelector('[role="gridcell"]')!);
  fireEvent.click(pinned('top')[0]!);
  expect(onRowClick).not.toHaveBeenCalled();
  expect(document.querySelector('[data-focused]')).toBeNull();
});
