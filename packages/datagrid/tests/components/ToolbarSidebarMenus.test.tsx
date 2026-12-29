// Solid only: what the twins of React's toolbar, sidebar and menu tests don't reach.
import { createSignal, type JSX } from 'solid-js';
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type ContextMenuParams, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  first: string;
  last: string;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', first: 'A', last: 'L' },
  { id: 'b', name: 'Bob', first: 'B', last: 'M' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { id: 'group', header: 'Group', columns: [{ accessorKey: 'first', header: 'First' }, { accessorKey: 'last', header: 'Last' }] },
];
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) => {
  let ref!: DataGridRef<Item>;
  const utils = render(() => <DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} height={400} {...props} />);
  return { ref, ...utils };
};
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`);
const cell = (row: string, id: string) => document.querySelector<HTMLElement>(`[data-row-id="${row}"] [role="gridcell"][data-col-id="${id}"]`)!;
const order = () => [...document.querySelectorAll('[role="columnheader"]')].map((h) => h.getAttribute('data-col-id'));
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const search = () => screen.getByRole('searchbox', { name: 'Search' });

describe('the toolbar prop', () => {
  it('wraps the built-in toolbar and keeps it while the app’s own controls change', () => {
    const [count, setCount] = createSignal(0);
    renderGrid({
      toolbar: (builtIn: JSX.Element) => (
        <div data-testid="mine">
          {builtIn}
          <output>{count()}</output>
        </div>
      ),
    });
    const box = within(screen.getByTestId('mine')).getByRole('searchbox');
    box.focus();
    fireEvent.input(box, { target: { value: 'ad' } });
    setCount(1);
    expect(screen.getByTestId('mine')).toHaveTextContent('1');
    expect(search()).toBe(box);
    expect(box).toHaveFocus();
    expect(box).toHaveValue('ad');
  });

  it('can replace it, and gets nothing to place with showToolbar false', () => {
    const { unmount } = renderGrid({ toolbar: () => <p>Mine</p> });
    expect(screen.getByText('Mine')).toBeInTheDocument();
    expect(screen.queryByRole('toolbar')).toBeNull();
    unmount();
    const toolbar = vi.fn(() => null);
    renderGrid({ toolbar, showToolbar: false });
    expect(toolbar).toHaveBeenCalledWith(null);
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
});

describe('the toolbar', () => {
  it('shows a search set from elsewhere, and drops what was still waiting', async () => {
    const { ref } = renderGrid();
    fireEvent.input(search(), { target: { value: 'ada' } });
    ref.setSearch('bob');
    expect(search()).toHaveValue('bob');
    await new Promise((r) => setTimeout(r, 300));
    expect(ref.getConfig().globalFilter).toBe('bob');
  });

  it('changes the density, and undo and redo follow', () => {
    const { ref } = renderGrid({ toolbarControls: { density: true, undoRedo: true } });
    const density = screen.getByRole('combobox', { name: 'Density' });
    const undo = screen.getByRole('button', { name: 'Undo' });
    expect(density).toHaveValue('standard');
    expect(undo).toBeDisabled();
    expect(undo.title).toMatch(/^Undo \(.+\)$/);
    fireEvent.change(density, { target: { value: 'compact' } });
    expect(ref.getConfig().density).toBe('compact');
    fireEvent.click(undo);
    expect(density).toHaveValue('standard');
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
    expect(density).toHaveValue('compact');
  });

  it('names no shortcut that is turned off', () => {
    renderGrid({ toolbarControls: { undoRedo: true }, hotkeys: { enabled: false } });
    expect(screen.getByRole('button', { name: 'Undo' }).title).toBe('Undo');
  });
});

describe('the export menu', () => {
  it('shows how far a server-wide export is, and cancels it', async () => {
    let options!: Parameters<NonNullable<DataGridProps<Item>['fetchAllForExport']>>[0];
    let finish!: (rows: Item[]) => void;
    const onExport = vi.fn();
    renderGrid({
      data: undefined,
      dataSource: { rows: data, hasNextPage: false, isFetching: false, isLoading: false, error: null, fetchNextPage: () => undefined, retry: () => undefined },
      fetchAllForExport: (given) => {
        options = given;
        return new Promise((resolve) => (finish = resolve));
      },
      exportDefaults: { scope: 'all' },
      toolbarControls: { export: true },
      onExport,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    const menu = within(await screen.findByRole('dialog', { name: 'Export' }));
    fireEvent.click(menu.getByRole('button', { name: 'Export' }));
    const bar = () => menu.getByRole('progressbar') as HTMLProgressElement;
    expect(bar()).not.toHaveAttribute('value');
    options.onProgress(20, 80);
    expect([bar().value, bar().max]).toEqual([20, 80]);
    options.onProgress(40, 80);
    expect(bar().value).toBe(40);
    fireEvent.click(menu.getByRole('button', { name: 'Cancel' }));
    expect(options.signal.aborted).toBe(true);
    finish(data);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Export' })).toBeNull());
    expect(onExport).not.toHaveBeenCalled();
  });
});

describe('the menus', () => {
  it('open from the keyboard on a header, move with the arrows, and give the focus back', async () => {
    renderGrid();
    header('name')!.focus();
    fireEvent.keyDown(header('name')!, { key: 'F10', shiftKey: true });
    const menu = await screen.findByRole('menu', { name: 'Name column menu' });
    await frame();
    const first = document.activeElement as HTMLElement;
    expect(first).toHaveTextContent('Sort ascending');
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(document.activeElement).toHaveTextContent('Sort descending');
    // "Clear sort" is disabled: skipped.
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toHaveTextContent('Filter');
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(within(menu).getAllByRole('menuitem').at(-1));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('button', { name: 'Name column menu' })).toHaveFocus();
  });

  it('follow the grid while they are open', () => {
    const { ref } = renderGrid();
    fireEvent.contextMenu(header('name')!);
    const ascending = () => within(screen.getByRole('menu')).getByRole('menuitemcheckbox', { name: 'Sort ascending' });
    const item = ascending();
    expect(item).toHaveAttribute('aria-checked', 'false');
    ref.setConfig({ sorting: [{ id: 'name', desc: false }] });
    expect(ascending()).toHaveAttribute('aria-checked', 'true');
    expect(ascending()).toBe(item);
  });

  it('lead from the header menu to the filter, and hide the column', async () => {
    renderGrid();
    fireEvent.contextMenu(header('name')!);
    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: /^Filter/ }));
    const filter = await screen.findByRole('dialog', { name: 'Filter Name' });
    await frame();
    expect(filter).toContainElement(document.activeElement as HTMLElement);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    fireEvent.contextMenu(header('name')!);
    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Hide column' }));
    expect(header('name')).toBeNull();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('getContextMenuItems changes the header menu too', () => {
    const onSelect = vi.fn();
    const getContextMenuItems = vi.fn((p: ContextMenuParams<Item>) => [...p.defaultItems.filter((i) => i.id === 'sortAsc'), { id: 'mine', label: 'Mine', onSelect }]);
    renderGrid({ getContextMenuItems });
    fireEvent.contextMenu(header('name')!);
    expect(getContextMenuItems.mock.calls[0]![0]).toMatchObject({ kind: 'header', columnId: 'name' });
    // The built-in item keeps its check mark.
    expect(within(screen.getByRole('menu')).getByRole('menuitemcheckbox', { name: 'Sort ascending' })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Mine' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('the cell menu moves to another cell, and goes when its row goes', () => {
    const [rows, setRows] = createSignal(data);
    render(() => <DataGrid<Item> columns={columns} data={rows()} getRowId={(r) => r.id} height={400} cellContextMenu />);
    fireEvent.contextMenu(cell('a', 'name'));
    expect(screen.getByRole('menu')).toHaveAccessibleName('Name: Ada');
    fireEvent.contextMenu(cell('b', 'first'));
    expect(screen.getByRole('menu')).toHaveAccessibleName('First: B');
    setRows([data[0]!]);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('the column list', () => {
  const open = (props: Partial<DataGridProps<Item>> = {}) => renderGrid({ initialConfig: { sidebarOpen: true }, ...props });
  const panel = () => within(screen.getByRole('complementary'));

  it('shows and hides columns, with a mixed mark on a group that is partly shown', () => {
    open();
    const group = panel().getByRole('checkbox', { name: 'Show Group' }) as HTMLInputElement;
    fireEvent.click(panel().getByRole('checkbox', { name: 'Show First' }));
    expect(order()).not.toContain('first');
    expect(group.indeterminate).toBe(true);
    expect(group).toHaveAttribute('aria-checked', 'mixed');
    fireEvent.click(group);
    expect(order()).toContain('first');
    expect([group.checked, group.indeterminate]).toEqual([true, false]);
    fireEvent.click(group);
    expect(order()).toEqual(['name']);
  });

  it('pins top-level columns only, and aligns', () => {
    const { ref } = open();
    expect(panel().queryByRole('combobox', { name: 'Pin First' })).toBeNull();
    const pin = panel().getByRole('combobox', { name: 'Pin Name' });
    fireEvent.change(pin, { target: { value: 'right' } });
    expect(ref.getConfig().columnPinning.right).toEqual(['name']);
    ref.undo();
    expect(pin).toHaveValue('');
    const align = within(panel().getByRole('radiogroup', { name: /alignment Name$/ }));
    fireEvent.click(align.getByRole('radio', { name: 'Align right' }));
    expect(align.getByRole('radio', { name: 'Align right' })).toHaveAttribute('aria-checked', 'true');
    expect(ref.getConfig().alignment).toEqual({ name: { align: 'right' } });
  });

  it('describes its grips, and turns dragging off while it is searched', async () => {
    open();
    const grip = (name: string) => panel().getByRole('button', { name: new RegExp(`${name}$`) });
    const description = document.getElementById(grip('First').getAttribute('aria-describedby')!)!;
    expect(description).toHaveTextContent(/space/i);
    expect(grip('First')).toBeEnabled();
    fireEvent.input(panel().getByRole('searchbox', { name: /Search columns/ }), { target: { value: 'first' } });
    await waitFor(() => expect(panel().queryByText('Name')).toBeNull());
    expect(panel().getByText('Group')).toBeInTheDocument();
    expect(grip('First')).toBeDisabled();
  });

  it('sits on the left when asked, and Ctrl+B toggles it only when there is one', async () => {
    const { ref, unmount } = open({ sidebar: { position: 'left' } });
    const grid = screen.getByRole('grid');
    expect(screen.getByRole('complementary').compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.keyDown(grid, { key: 'b', ctrlKey: true });
    await waitFor(() => expect(ref.getConfig().sidebarOpen).toBe(false));
    unmount();
    const off = renderGrid({ sidebar: { enabled: false } }).ref;
    fireEvent.keyDown(screen.getByRole('grid'), { key: 'b', ctrlKey: true });
    expect(off.getConfig().sidebarOpen).toBe(false);
  });
});

describe('the shortcuts dialog', () => {
  it('lists the shortcuts, keeps Tab inside and gives the focus back', () => {
    const { ref } = renderGrid();
    search().focus();
    ref.openShortcuts();
    const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    const close = within(dialog).getByRole('button', { name: 'Close' });
    expect(close).toHaveFocus();
    expect(within(dialog).getAllByRole('row').length).toBeGreaterThan(10);
    // No column can be edited, so there is nothing to paste into.
    expect(dialog).not.toHaveTextContent(/paste/i);
    expect(fireEvent.keyDown(close, { key: 'Tab' })).toBe(false);
    fireEvent.keyDown(close, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(search()).toHaveFocus();
  });

  it('closes with a press outside, not inside', () => {
    const { ref } = renderGrid();
    ref.openShortcuts();
    const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
    fireEvent.mouseDown(dialog);
    expect(dialog).toBeInTheDocument();
    fireEvent.mouseDown(dialog.parentElement!);
    expect(dialog).not.toBeInTheDocument();
  });
});
