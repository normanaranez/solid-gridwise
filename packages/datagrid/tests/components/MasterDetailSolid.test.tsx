// No React twin: options React's tests leave out, and what Solid's live reads could get wrong in a panel.
import { createSignal, onCleanup, onMount } from 'solid-js';
import { fireEvent, render, screen, within } from '@solidjs/testing-library';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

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
const rowEl = (id: string) => document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!;
const toggle = (id: string) => fireEvent.click(within(rowEl(id)).getByRole('button', { name: /Expand row|Collapse row/ }));
const panel = (id: string) => rowEl(id).querySelector<HTMLElement>('[role="region"]');

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const ref: { current: DataGridRef<Item> | null } = { current: null };
  render(() => (
    <DataGrid<Item>
      ref={(api) => (ref.current = api)}
      columns={columns}
      data={items}
      getRowId={(r) => r.id}
      height={400}
      {...('renderDetail' in props ? {} : { renderDetail: (row: { original: Item }) => <p>About {row.original.name}</p> })}
      {...props}
    />
  ));
  return ref;
}

describe('when the data changes', () => {
  it('an open panel is updated in place and keeps what was typed in it', () => {
    const [data, setData] = createSignal(items);
    const mounted = vi.fn();
    const removed = vi.fn();
    const Form = (props: { item: Item }) => {
      onMount(mounted);
      onCleanup(removed);
      return (
        <label>
          Note for {props.item.name}
          <input />
        </label>
      );
    };
    const renderDetail = vi.fn((row: { original: Item }) => <Form item={row.original} />);
    renderGrid({
      get data() {
        return data();
      },
      renderDetail,
    });
    toggle('b');
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Note for Bob' });
    input.focus();
    fireEvent.input(input, { target: { value: 'half typed' } });

    setData((prev) => prev.map((r) => ({ ...r, name: r.id === 'b' ? 'Bea' : r.name })));
    expect(screen.getByRole('textbox', { name: 'Note for Bea' })).toBe(input);
    // Another place in the list, too.
    setData((prev) => [{ id: 'z', name: 'Zed' }, ...prev]);
    expect(panel('b')).toHaveAttribute('aria-label', 'Details for row 4');
    expect(input).toHaveFocus();
    expect(input.value).toBe('half typed');
    expect(renderDetail).toHaveBeenCalledTimes(1);
    expect(mounted).toHaveBeenCalledTimes(1);
    expect(removed).not.toHaveBeenCalled();
  });

  it('a panel is removed, with what it started, when it closes', () => {
    const removed = vi.fn();
    const Content = () => {
      onCleanup(removed);
      return <p>Content</p>;
    };
    renderGrid({ renderDetail: () => <Content /> });
    toggle('a');
    toggle('a');
    expect(removed).toHaveBeenCalledTimes(1);
    expect(panel('a')).toBeNull();
  });
});

describe('panel options', () => {
  it('detailHeight fixes the height, and can change while a panel is open', () => {
    const [height, setHeight] = createSignal<number | 'auto'>(140);
    renderGrid({
      get detailHeight() {
        return height();
      },
    });
    toggle('a');
    expect(panel('a')!.style.height).toBe('140px');
    setHeight('auto');
    expect(panel('a')!.style.height).toBe('');
  });

  it('a panel that throws shows the error text and leaves the rest of the grid alone', () => {
    renderGrid({
      renderDetail: (row) => {
        if (row.original.id === 'a') throw new Error('broken panel');
        return <p>About {row.original.name}</p>;
      },
    });
    toggle('a');
    toggle('b');
    expect(panel('a')!.querySelector('.text-dg-danger')).not.toBeNull();
    expect(panel('b')).toHaveTextContent('About Bob');
    expect(rowEl('a')).toHaveTextContent('Ada');
  });

  it('the expand column comes before the checkboxes, and is named for screen readers', () => {
    renderGrid({ selectionMode: 'multiple' });
    const [expand, select] = screen.getAllByRole('columnheader');
    expect(expand).toHaveTextContent('Details');
    expect(within(select!).getByRole('checkbox')).toBeInTheDocument();
  });

  it('renderDetail can be turned on and off, and is ignored with tree data', () => {
    const [on, setOn] = createSignal(false);
    const [tree, setTree] = createSignal(false);
    renderGrid({
      get renderDetail() {
        return on() ? (row: { original: Item }) => <p>About {row.original.name}</p> : undefined;
      },
      get treeData() {
        return tree() ? { getDataPath: (r: Item) => [r.name] } : undefined;
      },
    } as Partial<DataGridProps<Item>>);
    expect(screen.queryByRole('button', { name: 'Expand row' })).toBeNull();
    setOn(true);
    toggle('a');
    expect(panel('a')).toHaveTextContent('About Ada');
    setTree(true);
    expect(document.querySelector('[data-dg-detail]')).toBeNull();
    expect(screen.queryByRole('columnheader', { name: 'Details' })).toBeNull();
  });
});

it('closing works for all panels at once, and reports each one that was open', () => {
  const onDetailExpandedChange = vi.fn();
  const ref = renderGrid({ onDetailExpandedChange });
  toggle('a');
  toggle('c');
  onDetailExpandedChange.mockClear();
  ref.current!.collapseAll();
  expect(onDetailExpandedChange.mock.calls).toEqual([
    [items[0], false],
    [items[2], false],
  ]);
});

describe('a grid inside a panel', () => {
  it.each([
    ['floating filter box', () => within(panel('a')!).getByRole('textbox', { name: 'Filter Name' })],
    ['column menu button', () => within(panel('a')!).getByRole('button', { name: 'Name column menu' })],
  ])('Escape in its %s stays there', async (_, find) => {
    renderGrid({ renderDetail: () => <DataGrid<Item> columns={columns} data={items} getRowId={(r) => r.id} height={200} floatingFilters /> });
    toggle('a');
    const control = find();
    control.focus();
    fireEvent.keyDown(control, { key: 'Escape' });
    await new Promise((r) => setTimeout(r, 40));
    expect(control).toHaveFocus();
  });
});
