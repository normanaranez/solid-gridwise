// No React twin: an app that really moves its rows, and what a drag leaves behind.
import { createSignal, Show } from 'solid-js';
import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef, type RowDropEvent } from '../../src';

interface Item {
  id: string;
  name: string;
}
const items: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
  { id: 'c', name: 'Cy' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const rowEl = (id: string) => document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)!;
const grip = (id: string) => rowEl(id).querySelector<HTMLButtonElement>('[data-dg-drag-handle]')!;
const order = () =>
  [...document.querySelectorAll<HTMLElement>('[data-row-id]')].sort((x, y) => Number(x.dataset.index) - Number(y.dataset.index)).map((r) => r.dataset.rowId);
const announcer = () => document.querySelector('.dg-sr[role="status"]');
const key = (k: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key: k });
const preview = () => document.querySelector<HTMLElement>('[data-dg-drag-preview]');

/** An app that moves the dropped row in its data, or takes it out. */
function renderApp(change: (list: Item[], e: RowDropEvent<Item>) => Item[], props: Partial<DataGridProps<Item>> = {}) {
  const [data, setData] = createSignal(items);
  const [shown, setShown] = createSignal(true);
  render(() => (
    <Show when={shown()}>
      <DataGrid<Item> columns={columns} data={data()} getRowId={(r) => r.id} height={400} rowDrag onRowDrop={(e) => setData((list) => change(list, e))} {...props} />
    </Show>
  ));
  return { setShown };
}
const move = (list: Item[], { rowId, targetRowId, position }: RowDropEvent<Item>) => {
  const rest = list.filter((r) => r.id !== rowId);
  rest.splice(rest.findIndex((r) => r.id === targetRowId) + (position === 'after' ? 1 : 0), 0, list.find((r) => r.id === rowId)!);
  return rest;
};

describe('an app that moves the row', () => {
  it('the row keeps its element, and its grip has focus after a keyboard drop', async () => {
    renderApp(move);
    const element = rowEl('a');
    grip('a').focus();
    key(' ');
    key('ArrowDown');
    key(' ');
    expect(order()).toEqual(['b', 'a', 'c']);
    expect(rowEl('a')).toBe(element);
    await waitFor(() => expect(grip('a')).toHaveFocus());
    await waitFor(() => expect(announcer()).toHaveTextContent('Moved Ada after Bob'));
  });

  it('the move is announced when the app takes the row out of this grid', async () => {
    renderApp((list, e) => list.filter((r) => r.id !== e.rowId));
    grip('a').focus();
    key(' ');
    key('ArrowDown');
    key(' ');
    expect(order()).toEqual(['b', 'c']);
    await waitFor(() => expect(announcer()).toHaveTextContent('Moved Ada after Bob'));
  });
});

describe('a pointer drag', () => {
  let original: typeof document.elementFromPoint;
  beforeEach(() => {
    original = document.elementFromPoint;
    document.elementFromPoint = () => null;
  });
  afterEach(() => {
    document.elementFromPoint = original;
  });

  it('moves one preview element with the pointer', () => {
    renderApp(move);
    fireEvent.mouseDown(grip('a'), { button: 0, clientX: 10, clientY: 10 });
    fireEvent.mouseMove(document, { clientX: 12, clientY: 12 });
    expect(preview()).toBeNull();
    fireEvent.mouseMove(document, { clientX: 20, clientY: 20 });
    const element = preview();
    expect(element).not.toBeNull();
    fireEvent.mouseMove(document, { clientX: 30, clientY: 40 });
    expect(preview()).toBe(element);
    expect(element!.style.transform).toBe('translate(42px, 52px)');
    fireEvent.mouseUp(document);
  });

  it('leaves nothing behind when the grid goes in the middle of it', () => {
    const { setShown } = renderApp(move);
    const removed = vi.spyOn(document, 'removeEventListener');
    fireEvent.mouseDown(grip('a'), { button: 0, clientX: 10, clientY: 10 });
    fireEvent.mouseMove(document, { clientX: 30, clientY: 40 });
    expect(document.body.style.cursor).toBe('grabbing');
    setShown(false);
    expect(document.body.style.cursor).toBe('');
    expect(preview()).toBeNull();
    expect(removed.mock.calls.map(([type]) => type)).toEqual(expect.arrayContaining(['mousemove', 'mouseup']));
    removed.mockRestore();
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true);
  });
});

it('the grip column comes first, and classNames.rowDragHandle reaches every grip', () => {
  renderApp(move, { selectionMode: 'multiple', renderDetail: () => <p>Detail</p>, classNames: { rowDragHandle: 'my-grip' } });
  expect(screen.getAllByRole('columnheader').slice(0, 2).map((h) => h.textContent)).toEqual(['Drag to move row', 'Details']);
  expect(document.querySelectorAll('.my-grip')).toHaveLength(3);
});
