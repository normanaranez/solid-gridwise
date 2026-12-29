// No React twin: tree options React's tests leave out, and what Solid's live reads could get wrong with them.
import { createSignal, type JSX } from 'solid-js';
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  path: string[];
  size: number;
}
const items: Item[] = [
  { id: 'cv', path: ['Documents', 'cv.pdf'], size: 10 },
  { id: 'tax', path: ['Documents', 'Taxes', '2025.pdf'], size: 30 },
  { id: 'cat', path: ['Pictures', 'cat.png'], size: 5 },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'size', header: 'Size', meta: { dataType: 'number', aggregation: 'sum' } }];
const treeCells = () => [...document.querySelectorAll<HTMLElement>('[role="gridcell"][data-col-id="dg-tree"]')];
const labels = () => treeCells().map((c) => c.textContent);
const rowWith = (text: string) => screen.getAllByRole('row').find((r) => r.hasAttribute('data-row-id') && r.textContent?.includes(text))!;
const path = (r: Item) => r.path;

function renderTree(props: Partial<DataGridProps<Item>> = {}) {
  const ref: { current: DataGridRef<Item> | null } = { current: null };
  render(() => (
    <DataGrid<Item>
      ref={(api) => (ref.current = api)}
      columns={columns}
      data={items}
      getRowId={(r) => r.id}
      height={400}
      treeData={{ getDataPath: path, defaultExpanded: -1 }}
      {...props}
    />
  ));
  return ref;
}

describe('the tree column', () => {
  it('shows the number of children and the label the app draws', () => {
    renderTree({
      treeData: {
        getDataPath: path,
        defaultExpanded: 1,
        column: { header: 'Name', showChildCount: true, renderLabel: (row, label): JSX.Element => <b data-depth={row.depth}>{label.toUpperCase()}</b> },
      },
    });
    expect(screen.getByRole('columnheader', { name: /Name/ })).toBeInTheDocument();
    expect(labels()).toEqual(['DOCUMENTS(2)', 'CV.PDF', 'TAXES(1)', 'PICTURES(1)', 'CAT.PNG']);
    expect(screen.getByText('CV.PDF')).toHaveAttribute('data-depth', '1');
  });

  it('is indented by depth, with no button on a leaf', () => {
    renderTree();
    const inner = (text: string) => within(rowWith(text)).getAllByRole('gridcell')[0]!.querySelector<HTMLElement>('span')!;
    expect(inner('Documents').style.paddingInlineStart).toBe('0px');
    expect(inner('2025.pdf').style.paddingInlineStart).toBe('36px');
    expect(within(rowWith('2025.pdf')).queryByRole('button')).toBeNull();
  });

  it('opens and closes everything from the header menu', async () => {
    renderTree({ treeData: { getDataPath: path } });
    const pick = async (name: string) => {
      fireEvent.contextMenu(screen.getByRole('columnheader', { name: /Group/ }));
      fireEvent.click(await screen.findByRole('menuitem', { name }));
    };
    await pick('Expand all');
    expect(labels()).toHaveLength(6);
    await pick('Collapse all');
    await waitFor(() => expect(labels()).toEqual(['Documents', 'Pictures']));
  });
});

describe('when the data changes', () => {
  it('counts, totals and labels follow, the elements stay, and closed parents stay closed', () => {
    const [data, setData] = createSignal(items);
    renderTree({
      get data() {
        return data();
      },
      // Inline: a new object with new functions on every read.
      get treeData() {
        return { getDataPath: (r: Item) => r.path, defaultExpanded: -1, column: { showChildCount: true } };
      },
    });
    fireEvent.click(within(rowWith('Pictures')).getByRole('button', { name: 'Collapse row' }));
    const row = rowWith('Documents');
    const toggle = within(row).getByRole('button', { name: 'Collapse row' });
    setData([...items, { id: 'new', path: ['Documents', 'new.txt'], size: 2 }, { id: 'dog', path: ['Pictures', 'dog.png'], size: 1 }]);
    expect(labels()).toEqual(['Documents(3)', 'cv.pdf', 'Taxes(1)', '2025.pdf', 'new.txt', 'Pictures(2)']);
    expect(row.querySelector('[data-col-id="size"]')).toHaveTextContent('42');
    expect(rowWith('Documents')).toBe(row);
    expect(toggle.isConnected).toBe(true);
  });
});

describe('tree options', () => {
  it('isOpenByDefault decides per row', () => {
    renderTree({ treeData: { getDataPath: path, isOpenByDefault: (_row, depth) => depth === 0 } });
    expect(labels()).toEqual(['Documents', 'cv.pdf', 'Taxes', 'Pictures', 'cat.png']);
  });

  it('a matching parent keeps its children, unless excludeChildrenWhenFiltering', () => {
    const [exclude, setExclude] = createSignal(false);
    const ref = renderTree({
      get treeData() {
        return { getDataPath: path, defaultExpanded: -1, excludeChildrenWhenFiltering: exclude() };
      },
    });
    ref.current!.setSearch('Documents');
    expect(labels()).toEqual(['Documents', 'cv.pdf', 'Taxes', '2025.pdf']);
    setExclude(true);
    expect(labels()).toEqual(['Documents']);
  });

  it('selectDescendants={false} selects a parent alone', () => {
    const onSelectionChange = vi.fn();
    renderTree({
      selectionMode: 'multiple',
      onSelectionChange,
      treeData: { getChildren: (r: Item) => (r.id === 'cv' ? [items[1]!] : undefined), getLabel: (r) => r.id, defaultExpanded: -1, selectDescendants: false },
      data: [items[0]!],
    });
    expect(labels()).toEqual(['cv', 'tax']);
    fireEvent.click(within(rowWith('cv')).getByRole('checkbox'));
    expect((onSelectionChange.mock.calls.at(-1)![1] as Item[]).map((r) => r.id)).toEqual(['cv']);
    expect(rowWith('tax')).toHaveAttribute('aria-selected', 'false');
  });

  it('Alt+Enter and ← ← work from the keyboard', async () => {
    renderTree();
    const cell = treeCells()[1]!;
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    const press = (init: KeyboardEventInit) => fireEvent.keyDown(screen.getByRole('treegrid'), init);
    press({ key: 'ArrowLeft', code: 'ArrowLeft' });
    await waitFor(() => expect(treeCells()[0]).toHaveFocus());
    press({ key: 'Enter', code: 'Enter', altKey: true });
    expect(labels()).toEqual(['Documents', 'Pictures', 'cat.png']);
  });
});
