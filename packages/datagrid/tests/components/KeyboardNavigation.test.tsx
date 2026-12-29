// Solid-only: React checks these keys through its editing, range and grouping tests, which come with their groups.
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { DataGrid, type DataGridProps, type DataGridRef } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const setup = (props: Partial<DataGridProps<Person>> = {}, rows = 40) => {
  render(() => <DataGrid columns={flatColumns} data={makePeople(rows)} getRowId={(r) => r.id} rowHeight={40} {...props} />);
  const grid = screen.getByRole('grid');
  const cell = (rowId: string, columnId: string) => grid.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [data-col-id="${columnId}"]`)!;
  const pick = (rowId: string, columnId: string) => {
    fireEvent.mouseDown(cell(rowId, columnId));
    fireEvent.mouseUp(cell(rowId, columnId));
  };
  const focused = () => {
    const el = grid.querySelector('[data-focused]');
    return el ? `${el.closest('[data-row-id]')!.getAttribute('data-row-id')}:${el.getAttribute('data-col-id')}` : null;
  };
  const press = (key: string, more: KeyboardEventInit = {}) => fireEvent.keyDown(grid, { key, code: key, ...more });
  return { grid, cell, pick, focused, press };
};
const ctrl = { ctrlKey: true };

describe('moving with the keyboard', () => {
  it('arrows, Home, End, and Ctrl+Home and Ctrl+End move the focused cell and cancel the scroll', async () => {
    const { pick, focused, press, cell } = setup({}, 12);
    pick('2', 'lastName');
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe('3:lastName');
    await waitFor(() => expect(cell('3', 'lastName')).toHaveFocus());
    press('ArrowRight');
    expect(focused()).toBe('3:age');
    press('ArrowUp');
    expect(focused()).toBe('2:age');
    press('ArrowLeft');
    expect(focused()).toBe('2:lastName');
    press('End');
    expect(focused()).toBe('2:city');
    press('Home');
    expect(focused()).toBe('2:firstName');
    press('End', ctrl);
    expect(focused()).toBe('12:city');
    press('Home', ctrl);
    expect(focused()).toBe('1:firstName');
  });

  it('PageDown and PageUp move by what fits on screen, less the header', () => {
    const { pick, focused, press } = setup({}, 40);
    pick('1', 'age');
    press('PageDown');
    // 600px (jsdom's height here) is 15 rows of 40px, and the header takes one.
    expect(focused()).toBe('15:age');
    press('PageUp');
    expect(focused()).toBe('1:age');
  });

  it('starts at the first cell when nothing is focused', () => {
    const { focused, press } = setup();
    press('ArrowDown');
    expect(focused()).toBe('1:firstName');
  });

  it('Shift and an arrow extend the range', () => {
    const { pick, press, grid } = setup();
    pick('1', 'firstName');
    press('ArrowDown', { shiftKey: true });
    press('ArrowRight', { shiftKey: true });
    expect(grid.querySelectorAll('[data-range]')).toHaveLength(4);
    press('ArrowLeft', { shiftKey: true });
    press('ArrowUp', { shiftKey: true });
    expect(grid.querySelectorAll('[data-range]')).toHaveLength(1);
  });

  it('left and right follow the screen in a right-to-left grid', () => {
    const { pick, focused, press } = setup({ dir: 'rtl' });
    pick('1', 'lastName');
    press('ArrowLeft');
    expect(focused()).toBe('1:age');
    press('ArrowRight');
    press('ArrowRight');
    expect(focused()).toBe('1:firstName');
  });
});

describe('shortcuts', () => {
  it('align, pin, undo, redo and select act on the focused cell', () => {
    let ref!: DataGridRef<Person>;
    const { pick, press, grid } = setup({ selectionMode: 'multiple', ref: (r: DataGridRef<Person>) => (ref = r) } as Partial<DataGridProps<Person>>);
    pick('2', 'city');
    fireEvent.keyDown(grid, { key: 'C', code: 'KeyC', ctrlKey: true, shiftKey: true });
    expect(ref.getConfig().alignment).toEqual({ city: { align: 'center' } });
    fireEvent.keyDown(grid, { key: 'P', code: 'KeyP', ctrlKey: true, shiftKey: true });
    expect(ref.getConfig().columnPinning.left).toEqual(['city']);
    fireEvent.keyDown(grid, { key: 'z', code: 'KeyZ', ctrlKey: true });
    fireEvent.keyDown(grid, { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(ref.getConfig()).toMatchObject({ alignment: {}, columnPinning: { left: [] } });
    ref.redo();
    expect(ref.getConfig().alignment).toEqual({ city: { align: 'center' } });
    press(' ', { code: 'Space' });
    expect(ref.getSelectedRows().map((r) => r.id)).toEqual(['2']);
  });

  it('aligns the header of a group when the focus is on it', () => {
    let ref!: DataGridRef<Person>;
    render(() => <DataGrid ref={ref} columns={[{ id: 'g', header: 'Group', columns: [...flatColumns] }]} data={makePeople(2)} getRowId={(r) => r.id} />);
    const header = screen.getByRole('columnheader', { name: /^Group/ });
    header.focus();
    fireEvent.keyDown(header, { key: 'L', code: 'KeyL', ctrlKey: true, shiftKey: true });
    expect(ref.getConfig().alignment).toEqual({ g: { headerAlign: 'left' } });
  });

  it('can be turned off, disabled one by one and bound to another key', () => {
    let ref!: DataGridRef<Person>;
    const [hotkeys, setHotkeys] = createSignal<DataGridProps<Person>['hotkeys']>({ bindings: { alignLeft: null, alignCenter: 'Mod+Shift+K' } });
    render(() => <DataGrid ref={ref} hotkeys={hotkeys()} columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} />);
    const grid = screen.getByRole('grid');
    fireEvent.mouseDown(within(grid).getByText('Last1'));
    const key = (k: string) => fireEvent.keyDown(grid, { key: k, code: `Key${k}`, ctrlKey: true, shiftKey: true });
    key('L');
    key('C');
    expect(ref.getConfig().alignment).toEqual({});
    key('K');
    expect(ref.getConfig().alignment).toEqual({ lastName: { align: 'center' } });
    setHotkeys({ enabled: false });
    key('R');
    expect(fireEvent.keyDown(grid, { key: 'ArrowDown', code: 'ArrowDown' })).toBe(true);
    expect(ref.getConfig().alignment).toEqual({ lastName: { align: 'center' } });
    setHotkeys(undefined);
    key('R');
    expect(ref.getConfig().alignment).toEqual({ lastName: { align: 'right' } });
  });

  it('stay in their own grid', () => {
    render(() => (
      <>
        <DataGrid aria-label="A" columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} />
        <DataGrid aria-label="B" columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} />
      </>
    ));
    const [a, b] = [screen.getByRole('grid', { name: 'A' }), screen.getByRole('grid', { name: 'B' })];
    fireEvent.keyDown(a, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(a.querySelector('[data-focused]')).not.toBeNull();
    expect(b.querySelector('[data-focused]')).toBeNull();
  });
});

describe('classNames and names', () => {
  it('puts each class on its part', () => {
    const [data, setData] = createSignal(makePeople(1));
    render(() => (
      <DataGrid
        aria-label="Staff"
        columns={flatColumns}
        data={data()}
        getRowId={(r) => r.id}
        classNames={{ root: 'c-root', header: 'c-header', headerCell: 'c-head', body: 'c-body', row: 'c-row', cell: 'c-cell', overlay: 'c-overlay' }}
      />
    ));
    const grid = screen.getByRole('grid', { name: 'Staff' });
    expect(grid.closest('.dg-root')).toHaveClass('c-root');
    const count = (c: string) => document.querySelectorAll(`.${c}`).length;
    expect(['c-header', 'c-head', 'c-body', 'c-row', 'c-cell', 'c-overlay'].map(count)).toEqual([1, 4, 1, 1, 4, 0]);
    setData([]);
    expect(screen.getByRole('status', { name: 'No rows to show' })).toHaveClass('c-overlay');
  });

  it('formats values and applies defaultColumn', () => {
    render(() => (
      <DataGrid
        columns={[{ accessorKey: 'age', header: 'Age', meta: { valueFormatter: (v) => `${String(v)} years` } }]}
        defaultColumn={{ size: 222 }}
        data={makePeople(1)}
        getRowId={(r) => r.id}
      />
    ));
    expect(screen.getByRole('gridcell', { name: '20 years' }).style.width).toBe('222px');
  });
});
