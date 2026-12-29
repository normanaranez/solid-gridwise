// Solid-only: what React's tests of this group take for granted, and what could break only in Solid.
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createEffect, createSignal, onCleanup, onMount, Show } from 'solid-js';
import { DataGrid, DataGridThemeProvider, themes, type DataGridProps, type DataGridRef, type FetchPageResult, type GridColumnDef } from '../../src';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

const id = (p: Person) => p.id;
const root = () => screen.getByRole('grid').closest<HTMLElement>('.dg-root')!;
const cell = (rowId: string, columnId: string) => document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [data-col-id="${columnId}"]`)!;
const header = (columnId: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${columnId}"]`)!;

describe('theme', () => {
  it('follows the provider, and the grid’s own props win', () => {
    const [mode, setMode] = createSignal<'light' | 'dark'>('dark');
    const [own, setOwn] = createSignal<'light' | undefined>();
    render(() => (
      <DataGridThemeProvider theme={themes.material} colorMode={mode()} density="compact">
        <DataGrid columns={flatColumns} data={makePeople(2)} getRowId={id} {...(own() ? { colorMode: own()! } : {})} />
      </DataGridThemeProvider>
    ));
    expect(root().dataset).toMatchObject({ dgMode: 'dark', dgTheme: 'material' });
    setMode('light');
    expect(root().dataset.dgMode).toBe('light');
    setMode('dark');
    setOwn('light');
    expect(root().dataset.dgMode).toBe('light');
  });
});

describe('states', () => {
  it('shows skeleton rows while loading, then the rows, then the end of the list', async () => {
    let resolve!: (page: FetchPageResult<Person>) => void;
    render(() => <DataGrid columns={flatColumns} getRowId={id} fetchPage={() => new Promise<FetchPageResult<Person>>((r) => (resolve = r))} />);
    expect(screen.getByRole('grid')).toHaveAttribute('aria-busy', 'true');
    expect(document.querySelectorAll('.dg-skeleton').length).toBeGreaterThan(0);
    await waitFor(() => expect(resolve).toBeDefined());
    resolve({ rows: makePeople(3), nextCursor: null });
    expect(await screen.findByText('First1')).toBeInTheDocument();
    expect(document.querySelector('.dg-skeleton')).toBeNull();
    expect(screen.getByText('End of data')).toBeInTheDocument();
  });

  it('makes the app’s loading and empty elements once', () => {
    const made = vi.fn();
    const Custom = (props: { text: string }) => {
      made(props.text);
      return <p>{props.text}</p>;
    };
    const [data, setData] = createSignal<Person[]>([]);
    render(() => <DataGrid columns={flatColumns} data={data()} getRowId={id} emptyState={<Custom text="nothing" />} />);
    render(() => <DataGrid columns={flatColumns} fetchPage={() => new Promise<never>(() => undefined)} getRowId={id} loadingState={<Custom text="wait" />} />);
    expect(made.mock.calls).toEqual([['nothing'], ['wait']]);
    expect(screen.getByText('nothing')).toBeInTheDocument();
    expect(screen.getByText('wait')).toBeInTheDocument();
    setData(makePeople(1));
    expect(screen.queryByText('nothing')).toBeNull();
    expect(screen.getByText('First1')).toBeInTheDocument();
  });

  it('says when a filter hides every row, and clears it', async () => {
    render(() => <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={id} initialConfig={{ globalFilter: 'zzz' }} />);
    // The chips above the rows have the same button.
    await userEvent.click(within(screen.getByRole('grid')).getByRole('button', { name: 'Clear all filters' }));
    expect(screen.getByText('First1')).toBeInTheDocument();
  });

  it('shows an error with Retry, or the app’s own', async () => {
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => {
      if (fetchPage.mock.calls.length === 1) throw new Error('no network');
      return { rows: makePeople(2), nextCursor: null };
    });
    render(() => <DataGrid columns={flatColumns} fetchPage={fetchPage} getRowId={id} />);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('no network');
    await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('First1')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    render(() => (
      <DataGrid columns={flatColumns} fetchPage={() => Promise.reject(new Error('down'))} getRowId={id} errorState={(e) => <b>Custom: {(e as Error).message}</b>} />
    ));
    expect(await screen.findByText(/Custom:/)).toHaveTextContent('Custom: down');
  });

  it('calls onScrollEnd once when the last row is on screen', async () => {
    const onScrollEnd = vi.fn();
    render(() => <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={id} onScrollEnd={onScrollEnd} />);
    await waitFor(() => expect(onScrollEnd).toHaveBeenCalledTimes(1));
  });
});

describe('callbacks and selection', () => {
  it('calls the row and cell callbacks with the row, column, value and event', () => {
    const calls: string[] = [];
    const props: Partial<DataGridProps<Person>> = {
      onCellClick: (c) => calls.push(`cell ${c.row.id} ${c.columnId} ${String(c.value)} ${c.event.type}`),
      onCellContextMenu: (c) => calls.push(`menu ${c.row.id} ${c.columnId} ${c.event.type}`),
      onRowClick: (row, e) => calls.push(`row ${row.id} ${e.type}`),
      onRowDoubleClick: (row, e) => calls.push(`double ${row.id} ${e.type}`),
    };
    render(() => <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={id} {...props} />);
    fireEvent.click(cell('2', 'city'));
    fireEvent.dblClick(cell('2', 'city'));
    expect(fireEvent.contextMenu(cell('3', 'age'))).toBe(false);
    expect(calls).toEqual(['cell 2 city Berlin click', 'row 2 click', 'double 2 dblclick', 'menu 3 age contextmenu']);
  });

  it('selects rows by click and says so', () => {
    render(() => <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={id} selectionMode="single" />);
    const row = (rowId: string) => cell(rowId, 'age').closest('[role="row"]');
    expect(row('1')).toHaveAttribute('aria-selected', 'false');
    fireEvent.click(cell('1', 'age'));
    expect(row('1')).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(cell('2', 'age'));
    expect(row('1')).toHaveAttribute('aria-selected', 'false');
    expect(row('2')).toHaveAttribute('aria-selected', 'true');
  });

  it('selects a cell range with the mouse and marks its edges', () => {
    render(() => <DataGrid columns={flatColumns} data={makePeople(4)} getRowId={id} />);
    fireEvent.mouseDown(cell('1', 'firstName'));
    fireEvent.mouseEnter(cell('2', 'lastName'));
    fireEvent.mouseUp(document);
    expect(document.querySelectorAll('[data-range]')).toHaveLength(4);
    expect(cell('1', 'firstName')).toHaveAttribute('data-edge-top', 'true');
    expect(cell('1', 'firstName')).not.toHaveAttribute('data-edge-bottom');
    expect(cell('2', 'lastName')).toHaveAttribute('data-edge-end', 'true');
    fireEvent.mouseEnter(cell('4', 'city'));
    expect(document.querySelectorAll('[data-range]')).toHaveLength(4);
  });

  it('moves the focus to the first cell when the grid itself gets it', async () => {
    render(() => <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={id} />);
    const grid = screen.getByRole('grid');
    expect(grid).toHaveAttribute('tabindex', '0');
    grid.focus();
    await waitFor(() => expect(cell('1', 'firstName')).toHaveFocus());
    expect(cell('1', 'firstName')).toHaveAttribute('tabindex', '0');
    expect(grid).toHaveAttribute('tabindex', '-1');
  });
});

describe('headers', () => {
  it('keep their element, focus and component state while sorting, renaming and resizing', () => {
    let ref!: DataGridRef<Person>;
    const cleaned = vi.fn();
    const Title = () => {
      onCleanup(cleaned);
      return <i>City!</i>;
    };
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name' },
      { accessorKey: 'city', header: ({ column }) => <span>{column.getIsSorted() || 'unsorted'}<Title /></span> },
    ];
    render(() => <DataGrid ref={ref} columns={columns} data={makePeople(3)} getRowId={id} />);
    const city = header('city');
    city.focus();
    fireEvent.click(city);
    expect(city).toHaveTextContent('ascCity!');
    ref.setConfig({ ...ref.getConfig(), columnSizing: { city: 300 }, columnLabels: { firstName: 'Given name' } });
    expect(header('city')).toBe(city);
    expect(city).toHaveFocus();
    expect(city.style.width).toBe('300px');
    expect(cell('1', 'city').style.width).toBe('300px');
    expect(header('firstName')).toHaveTextContent('Given name');
    expect(cleaned).not.toHaveBeenCalled();
  });

  it('follow hidden, reordered and pinned columns', () => {
    let ref!: DataGridRef<Person>;
    render(() => <DataGrid ref={ref} columns={flatColumns} data={makePeople(2)} getRowId={id} />);
    const age = cell('1', 'age');
    ref.setConfig({ columnVisibility: { lastName: false }, columnPinning: { left: ['city'], right: [] } });
    expect(header('lastName')).toBeNull();
    expect(cell('1', 'lastName')).toBeNull();
    expect(cell('1', 'city').closest('.dg-pinned-start')).not.toBeNull();
    expect(header('city')).toHaveAttribute('aria-colindex', '1');
    expect(cell('1', 'age')).toBe(age);
    expect(age).toHaveAttribute('aria-colindex', '3');
  });

  it('number their rows after every header level', () => {
    render(() => <DataGrid columns={groupedColumns} data={makePeople(2)} getRowId={id} />);
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '4');
    expect(cell('1', 'age').closest('[role="row"]')).toHaveAttribute('aria-rowindex', '3');
  });
});

describe('ref', () => {
  it('its actions subscribe the caller to nothing, and it is ready in the app’s own onMount and effects', () => {
    const [trigger, setTrigger] = createSignal(0);
    const runs = vi.fn();
    const App = () => {
      let ref!: DataGridRef<Person>;
      createEffect(() => {
        trigger();
        runs(ref.getConfig().globalFilter ?? '');
        ref.setSearch('First1');
      });
      return <DataGrid ref={ref} columns={flatColumns} data={makePeople(3)} getRowId={id} />;
    };
    render(() => <App />);
    expect(runs).toHaveBeenCalledTimes(1);
    expect(screen.getByText('1 of 3 rows')).toBeInTheDocument();
    setTrigger(1);
    expect(runs.mock.calls.map((c) => c[0])).toEqual(['', 'First1']);
  });

  it('scrolls to a row from the app’s own onMount, which runs before the grid’s', () => {
    // jsdom has no layout: without a height the target is clamped to 0.
    const height = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(40_000);
    const scrollTo = vi.spyOn(HTMLElement.prototype, 'scrollTo').mockImplementation(() => undefined);
    const App = () => {
      let ref!: DataGridRef<Person>;
      onMount(() => ref.scrollToRow(500));
      return <DataGrid ref={ref} columns={flatColumns} data={makePeople(1000)} getRowId={id} rowHeight={40} />;
    };
    render(() => <App />);
    expect(scrollTo.mock.calls.some(([to]) => (to as unknown as ScrollToOptions).top! > 19_000)).toBe(true);
    scrollTo.mockRestore();
    height.mockRestore();
  });

  it('undoes a layout change and reports it', () => {
    let ref!: DataGridRef<Person>;
    render(() => <DataGrid ref={ref} columns={flatColumns} data={makePeople(3)} getRowId={id} />);
    fireEvent.click(header('age'));
    expect(ref.canUndo()).toBe(true);
    ref.undo();
    expect(header('age')).toHaveAttribute('aria-sort', 'none');
    expect(ref.canRedo()).toBe(true);
  });
});

it('leaves no error behind when it is removed while loading and focused', async () => {
  const [shown, setShown] = createSignal(true);
  const errors = vi.spyOn(console, 'error');
  render(() => (
    <Show when={shown()}>
      <DataGrid columns={flatColumns} data={makePeople(100)} getRowId={id} dynamicRowHeight />
    </Show>
  ));
  screen.getByRole('grid').focus();
  setShown(false);
  await new Promise((r) => setTimeout(r, 150));
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});
