// Solid-only: moving, resizing and renaming columns where Solid or the newer dnd-kit could differ from React. The drags
// themselves need a layout, so they run in a browser (e2e/column-drag.spec.ts).
import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { createSignal, onMount } from 'solid-js';
import { DataGrid, type ConfigChangeMeta, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  first: string;
  last: string;
}
const data: Item[] = [{ id: 'a', name: 'Ada', first: 'A', last: 'L' }];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', size: 200, meta: { lockPosition: true } },
  { id: 'group', header: 'Group', columns: [{ accessorKey: 'first', header: 'First', size: 100 }, { accessorKey: 'last', header: 'Last', size: 100 }] },
];
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) => {
  let ref!: DataGridRef<Item>;
  const changes: ConfigChangeMeta[] = [];
  render(() => (
    <DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} onConfigChange={(_, change) => changes.push(change)} {...props} />
  ));
  return { ref, changes };
};
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const handle = (name: string) => screen.getByRole('separator', { name: `Resize ${name}` });
const width = (id: string) => parseFloat(header(id).style.width);

describe('moving columns', () => {
  it('describes every header as React does, with the instructions inside the grid', () => {
    renderGrid();
    const description = document.getElementById(header('first').getAttribute('aria-describedby')!)!;
    expect(description.closest('.dg-root')).not.toBeNull();
    expect(description).toHaveTextContent(/space/i);
    expect(header('first')).toHaveAttribute('aria-disabled', 'false');
    expect(header('name')).toHaveAttribute('aria-disabled', 'true');
    for (const id of ['name', 'first', 'group']) {
      expect(header(id)).not.toHaveAttribute('aria-pressed');
      expect(header(id)).not.toHaveAttribute('aria-grabbed');
      expect(header(id)).toHaveAttribute('role', 'columnheader');
    }
    expect(screen.getAllByRole('status').filter((el) => el.id.startsWith('DndLiveRegion-'))).toHaveLength(1);
  });

  it('keeps movable: false columns where the user finds them, and others still move around them', () => {
    const { ref } = renderGrid({
      columns: [{ accessorKey: 'name', header: 'Name', meta: { movable: false } }, { accessorKey: 'first', header: 'First' }],
    });
    expect(header('name')).toHaveAttribute('aria-disabled', 'true');
    expect(header('first')).toHaveAttribute('aria-disabled', 'false');
    expect(ref.getConfig().columnOrder).toEqual(['name', 'first']);
  });

  it('gives two grids their own instructions', () => {
    renderGrid();
    renderGrid();
    const ids = [...document.querySelectorAll('[role="columnheader"]')].map((h) => h.getAttribute('aria-describedby'));
    expect(new Set(ids).size).toBe(2);
  });

  it('leaves nothing behind when the grid goes', () => {
    const { unmount } = render(() => <DataGrid columns={columns} data={data} getRowId={(r) => r.id} />);
    unmount();
    expect(document.querySelector('[id^="Dnd"], [id^="dnd"]')).toBeNull();
  });
});

describe('resizing columns', () => {
  it('follows the mouse and records one change', () => {
    // Widths are committed once per frame, so on a slow machine the release is a commit of its own. The clock is ours
    // here, and the drag always takes several frames.
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const { ref, changes } = renderGrid();
    fireEvent.mouseDown(handle('First'), { clientX: 100 });
    expect(handle('First')).toHaveAttribute('data-resizing');
    fireEvent.mouseMove(document, { clientX: 130 });
    vi.advanceTimersByTime(20);
    fireEvent.mouseMove(document, { clientX: 150 });
    expect(width('first')).toBe(150);
    vi.advanceTimersByTime(20);
    fireEvent.mouseUp(document, { clientX: 150 });
    expect(handle('First')).not.toHaveAttribute('data-resizing');
    expect(width('first')).toBe(150);
    expect(handle('First')).toHaveAttribute('aria-valuenow', '150');
    expect(new Set(changes.map((c) => c.type))).toEqual(new Set(['resize']));
    // One undo step for the whole drag, however many frames it took.
    ref.undo();
    expect(width('first')).toBe(100);
    expect(ref.canUndo()).toBe(false);
  });

  it('spreads a group’s change over its children', () => {
    renderGrid();
    fireEvent.mouseDown(handle('Group'), { clientX: 0 });
    fireEvent.mouseMove(document, { clientX: 100 });
    fireEvent.mouseUp(document, { clientX: 100 });
    expect([width('first'), width('last'), width('group')]).toEqual([150, 150, 300]);
  });

  it('grows to the left in a right-to-left grid', () => {
    renderGrid({ dir: 'rtl' });
    fireEvent.mouseDown(handle('First'), { clientX: 100 });
    fireEvent.mouseMove(document, { clientX: 60 });
    fireEvent.mouseUp(document, { clientX: 60 });
    expect(width('first')).toBe(140);
  });

  it('tells the app every width once the resize is over', async () => {
    const onColumnSizingChange = vi.fn();
    renderGrid({ onColumnSizingChange });
    fireEvent.mouseDown(handle('First'), { clientX: 0 });
    fireEvent.mouseMove(document, { clientX: 20 });
    fireEvent.mouseMove(document, { clientX: 30 });
    fireEvent.mouseUp(document, { clientX: 30 });
    await waitFor(() => expect(onColumnSizingChange).toHaveBeenCalled());
    expect(onColumnSizingChange).toHaveBeenCalledTimes(1);
    expect(onColumnSizingChange).toHaveBeenCalledWith(expect.objectContaining({ first: 130 }));
  });

  it('never sorts from the handle, and a column can opt out', () => {
    const { ref } = renderGrid({ columns: [columns[1]!, { accessorKey: 'name', header: 'Name', meta: { resizable: false } }] });
    fireEvent.click(handle('First'));
    fireEvent.dblClick(handle('First'));
    expect(ref.getConfig().sorting).toEqual([]);
    expect(screen.queryByRole('separator', { name: 'Resize Name' })).toBeNull();
  });

  it('fits the content on a double-click and with autosizeColumns, one undo step each', () => {
    const { ref } = renderGrid();
    fireEvent.dblClick(handle('First'));
    // jsdom measures every text as 0 wide, so the column takes its smallest size.
    expect(width('first')).toBeLessThan(100);
    expect(width('last')).toBe(100);
    ref.undo();
    expect(width('first')).toBe(100);
    ref.autosizeColumns(['name']);
    expect(width('name')).toBeLessThan(200);
    expect(width('first')).toBe(100);
    ref.autosizeColumns();
    expect(width('last')).toBeLessThan(100);
  });

  it('can size to fit from the app’s own onMount', () => {
    function App() {
      let ref!: DataGridRef<Item>;
      onMount(() => ref.sizeColumnsToFit());
      return <DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} />;
    }
    render(() => <App />);
    expect(width('name') + width('first') + width('last')).toBe(1200);
  });

  it('keeps the scrollbar’s room only with fitColumns', () => {
    const [fit, setFit] = createSignal(true);
    render(() => <DataGrid columns={columns} data={data} getRowId={(r) => r.id} fitColumns={fit()} />);
    const gutter = () => screen.getByRole('grid').style.getPropertyValue('scrollbar-gutter');
    expect(gutter()).toBe('stable');
    setFit(false);
    expect(gutter()).toBe('');
  });
});

describe('renaming columns', () => {
  it('keeps the header element, and never saves a text box that is taken away', () => {
    const [cols, setCols] = createSignal(columns);
    const changes: ConfigChangeMeta[] = [];
    render(() => (
      <DataGrid<Item> columns={cols()} data={data} getRowId={(r) => r.id} columnRenaming onConfigChange={(_, change) => changes.push(change)} />
    ));
    const before = header('first');
    before.focus();
    fireEvent.keyDown(before, { key: 'F2' });
    const box = screen.getByRole<HTMLInputElement>('textbox', { name: 'New name for First' });
    expect(box).toHaveFocus();
    expect([box.selectionStart, box.selectionEnd]).toEqual([0, 5]);
    expect(header('first')).toBe(before);
    fireEvent.input(box, { target: { value: 'Half typed' } });
    setCols([columns[0]!]);
    expect(box.isConnected).toBe(false);
    expect(changes.filter((c) => c.type === 'rename')).toEqual([]);
  });
});

describe('sorting columns', () => {
  const people: Item[] = [
    { id: '1', name: 'Bob', first: 'x', last: '1' },
    { id: '2', name: 'Ada', first: 'x', last: '2' },
    { id: '3', name: 'Cid', first: 'w', last: '3' },
  ];
  const flat: GridColumnDef<Item>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'first', header: 'First' },
    { accessorKey: 'last', header: 'Last', meta: { sortable: false } },
  ];
  const names = () => [...document.querySelectorAll('[role="gridcell"][data-col-id="name"]')].map((c) => c.textContent);

  it('sorts by click, adds a column with Shift, numbers them and reports each change', () => {
    const onSortChange = vi.fn();
    renderGrid({ columns: flat, data: people, onSortChange });
    fireEvent.click(header('first'));
    expect(onSortChange).toHaveBeenLastCalledWith([{ id: 'first', desc: false }]);
    expect(names()).toEqual(['Cid', 'Bob', 'Ada']);
    fireEvent.keyDown(header('name'), { key: 'Enter', shiftKey: true });
    expect(onSortChange).toHaveBeenLastCalledWith([{ id: 'first', desc: false }, { id: 'name', desc: false }]);
    expect(names()).toEqual(['Cid', 'Ada', 'Bob']);
    expect(header('first')).toHaveTextContent('First1');
    expect(header('name')).toHaveTextContent('Name2');
    fireEvent.click(header('first'));
    expect(header('first')).toHaveAttribute('aria-sort', 'descending');
    fireEvent.click(header('first'));
    expect(header('first')).toHaveAttribute('aria-sort', 'none');
  });

  it('leaves sortable: false columns alone', () => {
    const { ref } = renderGrid({ columns: flat, data: people });
    fireEvent.click(header('last'));
    fireEvent.keyDown(header('last'), { key: 'Enter' });
    expect(header('last')).not.toHaveAttribute('aria-sort');
    expect(ref.getConfig().sorting).toEqual([]);
  });

  it('leaves the rows to the server with manualSorting', () => {
    const { ref } = renderGrid({ columns: flat, data: people, manualSorting: true });
    fireEvent.click(header('name'));
    expect(ref.getConfig().sorting).toEqual([{ id: 'name', desc: false }]);
    expect(names()).toEqual(['Bob', 'Ada', 'Cid']);
  });
});

describe('pinning columns', () => {
  it('pins a group whole from the keyboard, reports it, and skips pinnable: false', () => {
    const onColumnPinningChange = vi.fn();
    renderGrid({
      columns: [{ accessorKey: 'name', header: 'Name', meta: { pinnable: false } }, columns[1]!],
      onColumnPinningChange,
    });
    const pin = (id: string) => {
      header(id).focus();
      fireEvent.keyDown(header(id), { key: 'P', code: 'KeyP', ctrlKey: true, shiftKey: true });
    };
    pin('name');
    expect(onColumnPinningChange).not.toHaveBeenCalled();
    pin('first');
    expect(onColumnPinningChange).toHaveBeenCalledTimes(1);
    expect(onColumnPinningChange).toHaveBeenCalledWith({ left: ['first', 'last'], right: [] }, { columnIds: ['first', 'last'], side: 'left' });
    for (const id of ['group', 'first', 'last']) expect(header(id).closest('.dg-pinned-start')).not.toBeNull();
    expect(header('name').closest('.dg-pinned-start')).toBeNull();
  });
});

describe('grid size', () => {
  it('is 480px tall and full width, and takes pixels or any CSS length', () => {
    const [size, setSize] = createSignal<Pick<DataGridProps<Item>, 'height' | 'width'>>({});
    render(() => <DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} {...size()} />);
    const style = screen.getByRole('grid').closest<HTMLElement>('.dg-root')!.style;
    expect([style.height, style.width]).toEqual(['480px', '100%']);
    setSize({ height: 300, width: 500 });
    expect([style.height, style.width]).toEqual(['300px', '500px']);
    setSize({ height: '100%', width: '60rem' });
    expect([style.height, style.width]).toEqual(['100%', '60rem']);
  });
});
