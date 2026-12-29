// No React twin: the pager's elements across pages, and pages with other features.
import { createSignal } from 'solid-js';
import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type FetchPageParams, type FetchPageResult, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  n: number;
}
const items: Item[] = Array.from({ length: 60 }, (_, i) => ({ id: `r${i}`, n: i }));
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'n', header: 'N' }];
const pager = () => screen.queryByRole('navigation', { name: 'Pagination' });
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const select = () => screen.getByRole<HTMLSelectElement>('combobox', { name: 'Rows per page' });
const firstRow = () => document.querySelector('[data-index="0"]')?.getAttribute('data-row-id');

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const ref: { current: DataGridRef<Item> | null } = { current: null };
  render(() => <DataGrid<Item> ref={(api) => (ref.current = api)} columns={columns} data={items} getRowId={(r) => r.id} height={400} pagination {...props} />);
  return ref;
}

describe('the pager', () => {
  it('keeps its elements, and the focused button its focus, from page to page', () => {
    renderGrid();
    const bar = pager();
    const next = button('Next page');
    next.focus();
    fireEvent.click(next);
    expect(pager()).toBe(bar);
    expect(button('Next page')).toBe(next);
    expect(next).toHaveFocus();
    expect(bar).toHaveTextContent('26–50 of 60');
  });

  it('shows a page size that is not among the choices, also when it is set from code', () => {
    const ref = renderGrid({ pageSize: 15 });
    const options = () => [...select().options].map((o) => o.value);
    expect(options()).toEqual(['10', '15', '25', '50', '100']);
    expect(select().value).toBe('15');
    ref.current!.setPagination({ pageSize: 40 });
    expect(options()).toEqual(['10', '25', '40', '50', '100']);
    expect(select().value).toBe('40');
    expect(pager()).toHaveTextContent('Page 1 of 2');
  });

  it('comes and goes with the pagination prop', () => {
    const [on, setOn] = createSignal(false);
    renderGrid({
      get pagination() {
        return on();
      },
    });
    expect(pager()).toBeNull();
    setOn(true);
    expect(pager()).toHaveTextContent('1–25 of 60');
    setOn(false);
    expect(pager()).toBeNull();
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '61');
  });

  it('says 0 rows when a search finds nothing', async () => {
    renderGrid();
    fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    await waitFor(() => expect(pager()).toHaveTextContent('0–0 of 0'));
    expect(button('Next page')).toBeDisabled();
  });
});

describe('a new page', () => {
  it('starts at its top, and leaves focus alone when it is not in the grid', async () => {
    renderGrid();
    const grid = screen.getByRole('grid');
    const cell = document.querySelector('[data-row-id="r3"] [data-col-id="n"]')!;
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    grid.scrollTop = 300;
    button('Next page').focus();
    fireEvent.click(button('Next page'));
    expect(grid.scrollTop).toBe(0);
    expect(firstRow()).toBe('r25');
    await new Promise((r) => setTimeout(r, 40));
    expect(button('Next page')).toHaveFocus();
  });

  it('of another size keeps focus in the grid while the server loads it', async () => {
    const fetchPage = vi.fn(
      ({ pageIndex, pageSize }: FetchPageParams) =>
        new Promise<FetchPageResult<Item>>((done) =>
          setTimeout(() => done({ rows: items.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize), nextCursor: pageIndex + 1, totalCount: 60 }), 40),
        ),
    );
    const ref = renderGrid({ data: undefined, fetchPage, pageSize: 10 });
    await waitFor(() => expect(firstRow()).toBe('r0'));
    ref.current!.setPagination({ pageIndex: 1 });
    await waitFor(() => expect(firstRow()).toBe('r10'));
    const cell = document.querySelector<HTMLElement>('[data-row-id="r12"] [data-col-id="n"]')!;
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    cell.focus();
    expect(cell).toHaveFocus();
    ref.current!.setPagination({ pageSize: 25 });
    await waitFor(() => expect(firstRow()).toBe('r0'));
    // The first row of the page that was left, as in React.
    await waitFor(() => expect(document.activeElement?.closest('[data-row-id]')).toHaveAttribute('data-row-id', 'r10'));
  });
});
