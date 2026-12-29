// No React twin: what React checks only in passing. ARIA on every part of the grid, its states, and what is drawn.
import { createSignal } from 'solid-js';
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type FetchAllParams, type FetchPageResult, type GridColumnDef } from '../../src';
import { useGridUi } from '../../src/components/GridContext';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

const id = (r: Person) => r.id;
function renderGrid(props: Partial<DataGridProps<Person>> = {}) {
  const ref: { current: DataGridRef<Person> | null } = { current: null };
  render(() => <DataGrid<Person> ref={(api) => (ref.current = api)} columns={flatColumns} data={makePeople(3)} getRowId={id} rowHeight={40} {...props} />);
  return ref;
}
const grid = () => document.querySelector<HTMLElement>('[role="grid"], [role="treegrid"]')!;
const rows = () => [...document.querySelectorAll<HTMLElement>('[data-row-id]')];
const tabStops = () => [...grid().querySelectorAll<HTMLElement>('[tabindex="0"]'), ...(grid().tabIndex === 0 ? [grid()] : [])];
const click = (cell: Element) => {
  fireEvent.mouseDown(cell);
  fireEvent.mouseUp(cell);
  fireEvent.click(cell);
};

describe('accessibility', () => {
  it('counts and numbers its rows and columns, headers included', () => {
    renderGrid({ columns: groupedColumns, selectionMode: 'multiple', checkboxSelection: false });
    expect(grid()).toHaveAttribute('role', 'grid');
    expect(grid()).toHaveAttribute('aria-rowcount', '5');
    expect(grid()).toHaveAttribute('aria-colcount', '5');
    expect(grid()).toHaveAttribute('aria-multiselectable', 'true');
    expect(grid()).not.toHaveAttribute('aria-busy');
    expect(rows().map((r) => r.getAttribute('aria-rowindex'))).toEqual(['3', '4', '5']);
    expect([...rows()[0]!.querySelectorAll('[role="gridcell"]')].map((c) => c.getAttribute('aria-colindex'))).toEqual(['1', '2', '3', '4', '5']);
    expect(screen.getByRole('columnheader', { name: /^Joined/ })).toHaveAttribute('aria-colindex', '5');
  });

  it('says which rows are selected, and is a single-select grid unless told otherwise', () => {
    renderGrid({ selectionMode: 'single' });
    expect(grid()).not.toHaveAttribute('aria-multiselectable');
    click(rows()[1]!.querySelector('[role="gridcell"]')!);
    expect(rows().map((r) => r.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
  });

  it('the body is one tab stop, which moves with the focused cell', () => {
    const ref = renderGrid();
    const inBody = () => tabStops().filter((e) => e.getAttribute('role') !== 'columnheader');
    expect(inBody()).toEqual([grid()]);
    ref.current!.focus();
    const first = rows()[0]!.querySelector('[data-col-id="firstName"]');
    expect(inBody()).toEqual([first]);
    fireEvent.keyDown(grid(), { key: 'ArrowDown', code: 'ArrowDown' });
    expect(inBody()).toEqual([rows()[1]!.querySelector('[data-col-id="firstName"]')]);
  });

  it('has no landmark, and one live region, until a feature needs more', () => {
    renderGrid({ sidebar: { enabled: false } });
    const root = document.querySelector('.dg-root')!;
    expect(root.querySelectorAll('nav, aside, main, header, footer, section, [role="navigation"], [role="complementary"], [role="region"]')).toHaveLength(0);
    expect(root.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
  });

  it('Enter opens the editor of an editable cell, and leaves the others alone', () => {
    const ref = renderGrid({ columns: [{ ...flatColumns[0]!, meta: { editable: true } }, ...flatColumns.slice(1)] });
    ref.current!.focus();
    fireEvent.keyDown(grid(), { key: 'ArrowRight', code: 'ArrowRight' });
    fireEvent.keyDown(grid(), { key: 'Enter', code: 'Enter' });
    expect(document.querySelector('.dg-editor')).toBeNull();
    fireEvent.keyDown(grid(), { key: 'ArrowLeft', code: 'ArrowLeft' });
    fireEvent.keyDown(grid(), { key: 'Enter', code: 'Enter' });
    expect(document.querySelector('.dg-editor')).toHaveValue('First1');
  });
});

describe('states', () => {
  it('names the loading state, says when more rows load, and shows an error under loaded rows', async () => {
    const answers: { ok: (p: FetchPageResult<Person>) => void; fail: (e: Error) => void }[] = [];
    const ref = renderGrid({ data: undefined, fetchPage: () => new Promise((ok, fail) => void answers.push({ ok, fail })) });
    await waitFor(() => expect(answers).toHaveLength(1));
    // 8 rows of placeholders, one for each column.
    expect(document.querySelectorAll('.dg-skeleton')).toHaveLength(8 * flatColumns.length);
    answers[0]!.ok({ rows: makePeople(3), nextCursor: 'b' });
    await screen.findByText('First1');
    await waitFor(() => expect(answers).toHaveLength(2));
    expect(screen.getByText('Loading more rows…')).toBeInTheDocument();
    answers[1]!.fail(new Error('offline'));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not load data');
    expect(screen.getByText('First1')).toBeInTheDocument();
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(answers).toHaveLength(3));
    answers[2]!.ok({ rows: [{ ...makePeople(1)[0]!, id: '9', firstName: 'Zoe' }], nextCursor: null });
    expect(await screen.findByText('Zoe')).toBeInTheDocument();
    expect(ref.current).not.toBeNull();
  });

  it('draws placeholders for at most 12 columns, and the app’s own loading state is named', () => {
    const many: GridColumnDef<Person>[] = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, header: `C${i}`, accessorFn: (r) => r.city }));
    renderGrid({ data: undefined, columns: many, fetchPage: () => new Promise<never>(() => undefined) });
    expect(document.querySelectorAll('.dg-skeleton')).toHaveLength(8 * 12);
    renderGrid({ data: undefined, fetchPage: () => new Promise<never>(() => undefined), loadingState: <p>wait</p> });
    expect(screen.getByRole('status', { name: 'Loading…' })).toHaveTextContent('wait');
  });
});

describe('what is drawn', () => {
  it('overscan and columnOverscan set how much is drawn outside the visible area, and can change', () => {
    const many: GridColumnDef<Person>[] = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, header: `C${i}`, size: 100, accessorFn: (r) => r.city }));
    const [over, setOver] = createSignal<number | undefined>();
    const [columnOver, setColumnOver] = createSignal<number | undefined>();
    renderGrid({
      columns: many,
      data: makePeople(200),
      get overscan() {
        return over();
      },
      get columnOverscan() {
        return columnOver();
      },
    });
    const drawn = () => [rows().length, rows()[0]!.querySelectorAll('[role="gridcell"]').length];
    const [r, c] = drawn() as [number, number];
    setOver(20);
    setColumnOver(6);
    // The defaults are 8 rows and 2 columns, and only the far side has any.
    expect(drawn()).toEqual([r + 12, c + 4]);
  });

  it('new row objects keep every element, the focus and a custom cell’s own state', () => {
    const [data, setData] = createSignal(makePeople(3));
    const Counter = (props: { name: string }) => {
      const [n, setN] = createSignal(0);
      return <button type="button" onClick={() => setN((x) => x + 1)}>{`${props.name} ${n()}`}</button>;
    };
    renderGrid({
      columns: [{ accessorKey: 'firstName', header: 'First name', cell: (c) => <Counter name={c.getValue() as string} /> }, ...flatColumns.slice(1)],
      get data() {
        return data();
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'First1 0' }));
    const button = screen.getByRole('button', { name: 'First1 1' });
    button.focus();
    const before = [...rows(), ...document.querySelectorAll('[role="gridcell"]')];
    setData((d) => d.map((p) => ({ ...p, firstName: `${p.firstName}!`, age: p.age + 1 })));
    expect([...rows(), ...document.querySelectorAll('[role="gridcell"]')]).toEqual(before);
    expect(button).toHaveFocus();
    expect(button).toHaveTextContent('First1! 1');
  });

  it('every length in a style has its unit', () => {
    renderGrid({ columns: groupedColumns, height: 300, width: 500 });
    const lengths = [...document.querySelectorAll<HTMLElement>('.dg-root, .dg-root *')].flatMap((e) => [...e.style].filter((p) => /^(width|height|top|left|inset|min-|max-)/.test(p)).map((p) => e.style.getPropertyValue(p)));
    expect(lengths.length).toBeGreaterThan(20);
    expect(lengths.filter((v) => !/^(-?[\d.]+(px|%)|0|auto|none|calc\(.*\)|max-content|100%)$/.test(v))).toEqual([]);
    expect(document.querySelector<HTMLElement>('.dg-root')!.style).toMatchObject({ width: '500px', height: '300px' });
  });
});

describe('callbacks and names', () => {
  it('onColumnVisibilityChange runs when the user hides a column', async () => {
    const onColumnVisibilityChange = vi.fn();
    renderGrid({ onColumnVisibilityChange });
    fireEvent.contextMenu(screen.getByRole('columnheader', { name: /City/ }));
    fireEvent.click(await screen.findByText('Hide column'));
    expect(onColumnVisibilityChange.mock.calls).toEqual([[expect.objectContaining({ city: false })]]);
    expect(screen.queryByRole('columnheader', { name: /City/ })).toBeNull();
  });

  it('the function that exports every row gets the search, filters and sort on screen', () => {
    const fetchAllForExport = vi.fn<(params: FetchAllParams) => Promise<Person[]>>(() => new Promise(() => undefined));
    const ref = renderGrid({
      data: undefined,
      fetchPage: async () => ({ rows: makePeople(2), nextCursor: null }),
      fetchAllForExport,
      initialConfig: {
        sorting: [{ id: 'age', desc: true }],
        columnFilters: [{ id: 'city', value: { kind: 'set', values: ['Paris'] } }],
        globalFilter: 'first',
      },
    });
    const { sorting, columnFilters } = ref.current!.getConfig();
    void ref.current!.exportData({ format: 'csv', scope: 'all' });
    expect(columnFilters).toHaveLength(1);
    expect(fetchAllForExport.mock.calls).toEqual([
      [{ sorting, columnFilters, globalFilter: 'first', signal: expect.any(AbortSignal), onProgress: expect.any(Function) }],
    ]);
  });

  it('a part of the grid used outside one says so', () => {
    expect(() => render(() => <>{String(useGridUi())}</>)).toThrow('must be rendered inside <DataGrid>');
  });
});

describe('no rows', () => {
  it('says whether there are none, or none that match', async () => {
    const [data, setData] = createSignal<Person[]>([]);
    renderGrid({
      get data() {
        return data();
      },
    });
    expect(grid().parentElement).toHaveTextContent('No rows to show');
    setData(makePeople(3));
    fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    await waitFor(() => expect(grid().parentElement).toHaveTextContent('No rows match the current filters'));
  });
});

describe('the toolbar and sidebar', () => {
  it('classNames.toolbar and classNames.sidebar style them', () => {
    renderGrid({ classNames: { toolbar: 'my-toolbar', sidebar: 'my-sidebar' } });
    expect(screen.getByRole('searchbox').closest('.my-toolbar')).not.toBeNull();
    expect(screen.getByRole('tablist').closest('.my-sidebar')).not.toBeNull();
  });

  it('search: undefined hides the search box, as in React', () => {
    renderGrid({ toolbarControls: { search: undefined, density: true } });
    expect(screen.getByRole('combobox', { name: 'Density' })).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
});
