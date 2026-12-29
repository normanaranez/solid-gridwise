// Spike 1 (DECISIONS S5): solid-table through createGridTable stays correct and flat in cost over many state changes.
import { createEffect, createRoot, createSignal } from 'solid-js';
import type { ColumnSizingState, SortingState } from '@tanstack/solid-table';
import { createGridTable } from '../../src/core/createGridTable';
import { gridFeatures } from '../../src/core/features';

type Row = { id: string; n: number };
const make = (count: number, from = 0): Row[] => Array.from({ length: count }, (_, i) => ({ id: `r${i}`, n: from + i }));

function setup() {
  let reads = 0;
  return createRoot((dispose) => {
    const [data, setData] = createSignal(make(3));
    const [sorting, setSorting] = createSignal<SortingState>([]);
    const [sizing, setSizing] = createSignal<ColumnSizingState>({});
    const [columns, setColumns] = createSignal([{ accessorKey: 'n' as const, id: 'n' }]);
    const table = createGridTable<Row>({
      features: gridFeatures,
      get data() {
        return data();
      },
      get columns() {
        return columns();
      },
      getRowId: (row) => row.id,
      // Present but undefined: the case that doubled in cost with every update.
      get getSubRows() {
        reads++;
        return undefined;
      },
      state: {
        get sorting() {
          return sorting();
        },
        get columnSizing() {
          return sizing();
        },
      },
    });
    return { table, setData, setSorting, setSizing, setColumns, lookups: () => reads, dispose };
  });
}

describe('solid-table contract', () => {
  it('sorting, new data and new columns arrive after thousands of state changes', () => {
    const { table, setData, setSorting, setColumns, dispose } = setup();
    for (let i = 0; i < 2000; i++) setSorting([{ id: 'n', desc: i % 2 === 0 }]);
    setSorting([{ id: 'n', desc: true }]);
    expect(table.getRowModel().rows.map((r) => r.id)).toEqual(['r2', 'r1', 'r0']);
    setData(make(4, 10));
    expect(table.getRowModel().rows.map((r) => r.getValue('n'))).toEqual([13, 12, 11, 10]);
    setColumns([{ accessorKey: 'n', id: 'n' }, { accessorKey: 'n', id: 'm' }]);
    expect(table.getAllLeafColumns().map((c) => c.id)).toEqual(['n', 'm']);
    dispose();
  });

  it('looks an undefined option up the same number of times however many changes came before', () => {
    const { table, setSorting, lookups, dispose } = setup();
    const cost = () => {
      const before = lookups();
      expect(table.options.getSubRows).toBeUndefined();
      return lookups() - before;
    };
    const change = (times: number) => {
      for (let i = 0; i < times; i++) setSorting([{ id: 'n', desc: i % 2 === 0 }]);
    };
    // Lookups, not time: stock solid-table doubles them with each change, and a clock would make the test flaky.
    change(1);
    const first = cost();
    change(9);
    expect(cost()).toBe(first);
    change(2000);
    expect(cost()).toBe(first);
    dispose();
  });

  it('a state change wakes only what reads that part of the state', () => {
    const { table, setSorting, setSizing, dispose } = setup();
    const runs = { headers: 0, rows: 0, size: 0 };
    const stop = createRoot((dispose) => {
      createEffect(() => (table.getHeaderGroups(), runs.headers++));
      createEffect(() => (table.getRowModel(), runs.rows++));
      createEffect(() => (table.getColumn('n')!.getSize(), runs.size++));
      return dispose;
    });
    setSizing({ n: 90 });
    expect(runs).toEqual({ headers: 1, rows: 1, size: 2 });
    setSorting([{ id: 'n', desc: true }]);
    expect(runs).toEqual({ headers: 1, rows: 2, size: 2 });
    stop();
    dispose();
  });
});
