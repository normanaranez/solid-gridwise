import { createSignal } from 'solid-js';
import { fireEvent, render, screen, within } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { DataGrid, type GridColumnDef } from '../../src';
import { CellErrorBoundary } from '../../src/components/Body/CellErrorBoundary';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

/* --------------------------------- helpers -------------------------------- */

const headerOf = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`);
  if (!el) throw new Error(`no header for ${id}`);
  return el;
};

const justifyOf = (el: Element | null | undefined): string | undefined => el?.className.match(/justify-(start|center|end)/)?.[1];

/** Alignment of the header label (its content wrapper). */
const headerAlign = (id: string) => justifyOf(headerOf(id).querySelector(':scope > div'));

/** Alignments of every rendered body cell of a column (deduplicated). */
const cellAligns = (id: string) => {
  const cells = Array.from(document.querySelectorAll(`[role="gridcell"][data-col-id="${id}"]`));
  expect(cells.length).toBeGreaterThan(0);
  return [...new Set(cells.map(justifyOf))];
};

/** Text of one column's cells, in row order. */
const columnText = (id: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-row-id]'))
    .sort((a, b) => Number(a.getAttribute('aria-rowindex')) - Number(b.getAttribute('aria-rowindex')))
    .map((row) => row.querySelector(`[role="gridcell"][data-col-id="${id}"]`)?.textContent ?? '');

/* -------------------------------- alignment ------------------------------- */

describe('alignment independence', () => {
  it('defaults: numbers right (header follows), text left', () => {
    render(() => <DataGrid columns={flatColumns} data={makePeople(5)} getRowId={(r) => r.id} />);
    expect(headerAlign('age')).toBe('end');
    expect(cellAligns('age')).toEqual(['end']);
    expect(headerAlign('firstName')).toBe('start');
    expect(cellAligns('firstName')).toEqual(['start']);
  });

  it('a header alignment in config does not change the cells, and vice versa', () => {
    render(
      () => <DataGrid
        columns={flatColumns}
        data={makePeople(5)}
        getRowId={(r) => r.id}
        initialConfig={{ alignment: { firstName: { headerAlign: 'right' }, lastName: { align: 'center' } } }}
      />,
    );
    expect(headerAlign('firstName')).toBe('end');
    expect(cellAligns('firstName')).toEqual(['start']);
    expect(cellAligns('lastName')).toEqual(['center']);
    expect(headerAlign('lastName')).toBe('start');
  });

  it('meta.headerAlign and meta.align are independent', () => {
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name', meta: { align: 'right', headerAlign: 'center' } },
    ];
    render(() => <DataGrid columns={columns} data={makePeople(3)} getRowId={(r) => r.id} />);
    expect(headerAlign('firstName')).toBe('center');
    expect(cellAligns('firstName')).toEqual(['end']);
  });
});

describe('header popovers', () => {
  it('clicking inside the column filter popover does not sort the column', async () => {
    const onSortChange = vi.fn();
    render(() => <DataGrid columns={flatColumns} data={makePeople(5)} getRowId={(r) => r.id} onSortChange={onSortChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Filter First name' }));
    const dialog = await screen.findByRole('dialog', { name: 'Filter First name' });
    await userEvent.click(dialog);
    expect(onSortChange).not.toHaveBeenCalled();
  });
});

/* ---------------------------- cell error boundary -------------------------- */

describe('CellErrorBoundary', () => {
  let consoleError: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    // Keep the test output clean, whatever is logged for a caught error.
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    consoleError.mockRestore();
  });

  it('renders the fallback for a throwing cell while the rest of the grid renders', () => {
    const onRenderError = vi.fn<(e: unknown, info: { rowId: string; columnId: string }) => void>();
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name' },
      {
        accessorKey: 'city',
        header: 'City',
        cell: (ctx) => {
          if (ctx.row.original.id === '2') throw new Error('bad cell');
          return <b>{String(ctx.getValue())}</b>;
        },
      },
    ];
    render(() => <DataGrid columns={columns} data={makePeople(4)} getRowId={(r) => r.id} onRenderError={onRenderError} />);

    const grid = screen.getByRole('grid');
    expect(within(grid).getAllByRole('img', { name: 'Error' })).toHaveLength(1);
    const badRow = grid.querySelector('[data-row-id="2"]') as HTMLElement;
    expect(within(badRow).getByRole('img', { name: 'Error' })).toBeInTheDocument();
    expect(within(badRow).getByText('First2')).toBeInTheDocument();
    // Every other row and cell still renders.
    expect(within(grid).getByText('First1')).toBeInTheDocument();
    expect(within(grid).getByText('Paris')).toBeInTheDocument();
    expect(within(grid).getByText('Tokyo')).toBeInTheDocument();
    expect(within(grid).getByText('Lima')).toBeInTheDocument();
    expect(onRenderError).toHaveBeenCalledWith(expect.any(Error), { rowId: '2', columnId: 'city' });
  });

  it('retries rendering when resetKey changes', () => {
    const Boom = (props: { fail: boolean }) => {
      if (props.fail) throw new Error('x');
      return <span>ok</span>;
    };
    const [fail, setFail] = createSignal(true);
    const [resetKey, setResetKey] = createSignal(1);
    render(() => (
      <CellErrorBoundary fallback={<span>fallback</span>} resetKey={resetKey()}>
        <Boom fail={fail()} />
      </CellErrorBoundary>
    ));
    expect(screen.getByText('fallback')).toBeInTheDocument();
    setFail(false);
    expect(screen.getByText('fallback')).toBeInTheDocument();
    setResetKey(2);
    expect(screen.getByText('ok')).toBeInTheDocument();
  });

  it('catches non-Error throws (e.g. a thrown null)', () => {
    const ThrowsNull = (): never => {
      throw null;
    };
    render(
      () => <CellErrorBoundary fallback={<span>fallback</span>}>
        <ThrowsNull />
      </CellErrorBoundary>,
    );
    expect(screen.getByText('fallback')).toBeInTheDocument();
  });
});

/* ----------------------------------- RTL ---------------------------------- */

describe('RTL', () => {
  it('sets dir="rtl" on the grid root', () => {
    render(() => <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} dir="rtl" />);
    const root = screen.getByRole('grid').closest('.dg-root');
    expect(root).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText('First1')).toBeInTheDocument();
  });

  it('leaves dir unset by default and sets ltr when asked', () => {
    const { unmount } = render(() => <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} />);
    expect(screen.getByRole('grid').closest('.dg-root')).not.toHaveAttribute('dir');
    unmount();
    render(() => <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} dir="ltr" />);
    expect(screen.getByRole('grid').closest('.dg-root')).toHaveAttribute('dir', 'ltr');
  });

  it('uses logical alignment classes, so "left" means start in RTL', () => {
    render(() => <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} dir="rtl" />);
    const content = document.querySelector('[role="gridcell"][data-col-id="firstName"] .dg-cell-content');
    expect(content?.className).toContain('text-start');
  });
});

/* --------------------------------- sorting -------------------------------- */

describe('sorting from the header', () => {
  // Ages 24, 23, 22, 21, 20 in data order.
  const data = makePeople(5).reverse();

  it('click on a text column toggles ascending, then descending, then unsorted', () => {
    const onSortChange = vi.fn();
    render(() => <DataGrid columns={flatColumns} data={data} getRowId={(r) => r.id} onSortChange={onSortChange} />);
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'none');
    expect(columnText('lastName')).toEqual(['Last5', 'Last4', 'Last3', 'Last2', 'Last1']);

    fireEvent.click(headerOf('lastName'));
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'ascending');
    expect(columnText('lastName')).toEqual(['Last1', 'Last2', 'Last3', 'Last4', 'Last5']);
    expect(onSortChange).toHaveBeenLastCalledWith([{ id: 'lastName', desc: false }]);

    fireEvent.click(headerOf('lastName'));
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'descending');
    expect(columnText('lastName')).toEqual(['Last5', 'Last4', 'Last3', 'Last2', 'Last1']);

    fireEvent.click(headerOf('lastName'));
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'none');
    expect(columnText('lastName')).toEqual(['Last5', 'Last4', 'Last3', 'Last2', 'Last1']);
  });

  it('a numeric column also sorts ascending first (no TanStack auto desc-first)', () => {
    render(() => <DataGrid columns={flatColumns} data={data} getRowId={(r) => r.id} />);
    fireEvent.click(headerOf('age'));
    expect(headerOf('age')).toHaveAttribute('aria-sort', 'ascending');
    expect(columnText('age')).toEqual(['20', '21', '22', '23', '24']);
    fireEvent.click(headerOf('age'));
    expect(headerOf('age')).toHaveAttribute('aria-sort', 'descending');
    expect(columnText('age')).toEqual(['24', '23', '22', '21', '20']);
  });

  it('Enter on a focused header sorts it', () => {
    render(() => <DataGrid columns={flatColumns} data={data} getRowId={(r) => r.id} />);
    const header = headerOf('firstName');
    header.focus();
    fireEvent.keyDown(header, { key: 'Enter', code: 'Enter' });
    expect(headerOf('firstName')).toHaveAttribute('aria-sort', 'ascending');
    expect(columnText('firstName')).toEqual(['First1', 'First2', 'First3', 'First4', 'First5']);
    fireEvent.keyDown(headerOf('firstName'), { key: 'Enter', code: 'Enter' });
    expect(headerOf('firstName')).toHaveAttribute('aria-sort', 'descending');
  });

  it('Shift+Enter adds a column to a multi-sort', () => {
    const onSortChange = vi.fn();
    render(() => <DataGrid columns={flatColumns} data={data} getRowId={(r) => r.id} onSortChange={onSortChange} />);
    fireEvent.keyDown(headerOf('city'), { key: 'Enter', code: 'Enter' });
    fireEvent.keyDown(headerOf('lastName'), { key: 'Enter', code: 'Enter', shiftKey: true });
    expect(onSortChange).toHaveBeenLastCalledWith([
      { id: 'city', desc: false },
      { id: 'lastName', desc: false },
    ]);
    expect(headerOf('city')).toHaveAttribute('aria-sort', 'ascending');
    expect(headerOf('lastName')).toHaveAttribute('aria-sort', 'ascending');
    // Plain Enter replaces the multi-sort.
    fireEvent.keyDown(headerOf('firstName'), { key: 'Enter', code: 'Enter' });
    expect(onSortChange).toHaveBeenLastCalledWith([{ id: 'firstName', desc: false }]);
  });

  it('does not sort a column with sortable: false, or a group header', () => {
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'age', header: 'Age', meta: { sortable: false } },
      ...groupedColumns.slice(0, 1),
    ];
    const onSortChange = vi.fn();
    render(() => <DataGrid columns={columns} data={data} getRowId={(r) => r.id} onSortChange={onSortChange} />);
    fireEvent.click(headerOf('age'));
    fireEvent.keyDown(headerOf('age'), { key: 'Enter', code: 'Enter' });
    fireEvent.click(headerOf('name'));
    expect(onSortChange).not.toHaveBeenCalled();
    expect(headerOf('age')).not.toHaveAttribute('aria-sort');
  });
});
