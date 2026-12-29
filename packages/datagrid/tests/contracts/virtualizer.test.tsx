// Spike 1: a 10,000-row grid renders only a window, and follows new data and sorting.
import { fireEvent, render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createSignal } from 'solid-js';
import { DataGrid } from '../../src';

const make = (count: number, prefix = 'Row') =>
  Array.from({ length: count }, (_, i) => ({ id: String(i), name: `${prefix} ${String(i).padStart(5, '0')}` }));
const texts = () => screen.getAllByRole('gridcell').map((el) => el.textContent);

describe('virtualizer contract', () => {
  it('renders a window of 10,000 rows and says how many there are', () => {
    render(() => <DataGrid aria-label="Rows" data={make(10_000)} getRowId={(r) => r.id} columns={[{ accessorKey: 'name', header: 'Name' }]} />);
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '10001');
    expect(texts()[0]).toBe('Row 00000');
    expect(texts().length).toBeGreaterThan(5);
    expect(texts().length).toBeLessThan(60);
  });

  it('follows sorting, new data and a shorter list', async () => {
    const [data, setData] = createSignal(make(10_000));
    render(() => <DataGrid aria-label="Rows" data={data()} getRowId={(r) => r.id} columns={[{ accessorKey: 'name', header: 'Name' }]} />);
    const header = screen.getByRole('columnheader', { name: /^Name/ });
    await userEvent.click(header);
    await userEvent.click(header);
    expect(texts()[0]).toBe('Row 09999');
    setData(make(3, 'New'));
    expect(texts()).toEqual(['New 00002', 'New 00001', 'New 00000']);
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '4');
  });

  it('follows scrolling, so the scroller reached it once it was in the page', async () => {
    render(() => <DataGrid aria-label="Rows" data={make(10_000)} getRowId={(r) => r.id} columns={[{ accessorKey: 'name', header: 'Name' }]} />);
    const scroller = screen.getByRole('grid');
    scroller.scrollTop = parseFloat(document.querySelector<HTMLElement>('[data-row-id]')!.style.height) * 500;
    fireEvent.scroll(scroller);
    expect(await screen.findByText('Row 00505')).toBeInTheDocument();
    expect(screen.queryByText('Row 00000')).not.toBeInTheDocument();
  });
});
