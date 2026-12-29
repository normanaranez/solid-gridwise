// No React twin: what Solid's effect order, keyed rows and live reads could get wrong with grouped rows.
import { createSignal } from 'solid-js';
import { render, screen, waitFor, within } from '@solidjs/testing-library';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type FetchGroupsParams, type GridColumnDef } from '../../src';

interface Person {
  id: string;
  name: string;
  dept: string;
  team: string;
  salary: number;
}
const people: Person[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', team: 'A', salary: 10 },
  { id: 'b', name: 'Bob', dept: 'Sales', team: 'B', salary: 20 },
  { id: 'c', name: 'Cy', dept: 'Tech', team: 'A', salary: 30 },
];
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'dept', header: 'Dept' },
  { accessorKey: 'team', header: 'Team' },
  { accessorKey: 'salary', header: 'Salary', meta: { dataType: 'number', aggregation: 'sum' } },
];
const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(() => (
    <DataGrid<Person> columns={columns} data={people} getRowId={(r) => r.id} height={500} showGroupPanel initialConfig={{ grouping: ['dept', 'team'] }} {...props} />
  ));
const rowWith = (text: string) => screen.getAllByRole('row').find((r) => r.hasAttribute('data-row-id') && r.textContent?.includes(text))!;

afterEach(() => vi.restoreAllMocks());

describe('server groups', () => {
  it('load from the top down: the ones on screen before the ones below it', async () => {
    const countries = Array.from({ length: 40 }, (_, i) => `C${String(i).padStart(2, '0')}`);
    const asked: string[] = [];
    const fetchGroups = vi.fn(async ({ groupKeys }: FetchGroupsParams) => {
      if (!groupKeys.length) return { groups: countries.map((key) => ({ key, count: 5 })) };
      asked.push(groupKeys[0] as string);
      return new Promise<never>(() => undefined);
    });
    renderGrid({ data: undefined, fetchPage: vi.fn(async () => ({ rows: [], nextCursor: null })), fetchGroups, groupDefaultExpanded: 1, height: 300 });
    await waitFor(() => expect(asked).toHaveLength(6));
    expect(asked).toEqual(countries.slice(0, 6));
  });
});

describe('group rows', () => {
  it('keep their element, and the focus in it, when their totals change', async () => {
    const [data, setData] = createSignal(people);
    renderGrid({
      get data() {
        return data();
      },
    });
    const row = rowWith('Sales');
    const toggle = within(row).getByRole('button', { name: 'Expand row' });
    toggle.focus();
    expect(row.querySelector('[data-col-id="salary"]')).toHaveTextContent('30');
    setData([...people, { id: 'd', name: 'Di', dept: 'Sales', team: 'A', salary: 5 }]);
    expect(row.querySelector('[data-col-id="salary"]')).toHaveTextContent('35');
    expect(row).toHaveTextContent('(3)');
    expect(rowWith('Sales')).toBe(row);
    expect(toggle).toHaveFocus();
  });

  it('the footer follows the data', () => {
    const [data, setData] = createSignal(people);
    renderGrid({
      showFooterTotals: true,
      get data() {
        return data();
      },
    });
    const footer = document.querySelector<HTMLElement>('[data-dg-sticky="bottom"]')!;
    expect(footer).toHaveTextContent('Total');
    expect(footer).toHaveTextContent('60');
    setData(people.slice(0, 1));
    expect(footer).toHaveTextContent('10');
  });
});
