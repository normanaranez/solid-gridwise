// Solid only: saved views and stored layouts in a real grid, beyond the twins in ViewsPanel.test.tsx.
import { createSignal } from 'solid-js';
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type ConfigChangeMeta, type DataGridProps, type DataGridRef, type GridColumnDef, type GridConfig, type GridView, type StorageAdapter } from '../../src';

interface Item {
  id: string;
  name: string;
  age: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', age: 2 },
  { id: 'b', name: 'Bob', age: 1 },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }, { accessorKey: 'age', header: 'Age' }];
const layout = (part: Partial<GridConfig>): GridView['config'] => ({ version: 1, columnOrder: [], columnSizing: {}, columnVisibility: {}, columnPinning: { left: [], right: [] }, sorting: [], columnFilters: [], alignment: {}, ...part });
const byAge: GridView = { id: 'age', name: 'By age', config: layout({ sorting: [{ id: 'age', desc: true }] }) };

const memory = (seed: Record<string, string> = {}) => {
  const items = new Map(Object.entries(seed));
  return { items, get: vi.fn((key: string) => items.get(key) ?? null), set: vi.fn((key: string, value: string) => void items.set(key, value)), remove: vi.fn((key: string) => void items.delete(key)) } satisfies StorageAdapter & { items: Map<string, string> };
};
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) => {
  let ref!: DataGridRef<Item>;
  const utils = render(() => <DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} height={400} {...props} />);
  return { ref, ...utils };
};
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const inSidebar = { sidebar: { views: true, defaultTab: 'views' }, initialConfig: { sidebarOpen: true } } satisfies Partial<DataGridProps<Item>>;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** In the sidebar's panel: the toolbar's Views button has the current view's name too. */
const inPanel = (name: string | RegExp) => within(screen.getByRole('tabpanel')).getByRole('button', { name });
const save = (name: string) => {
  fireEvent.input(screen.getByRole('textbox', { name: 'View name' }), { target: { value: name } });
  fireEvent.click(button('Save as new view'));
};

describe('the Views button in the toolbar', () => {
  it('shows with built-in views, applies one, closes and names it', async () => {
    renderGrid({ views: [byAge] });
    fireEvent.click(button('Views'));
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Views' })).getByRole('button', { name: /^By age/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(header('age')).toHaveAttribute('aria-sort', 'descending');
    expect(button('By age')).toHaveFocus();
    fireEvent.click(header('name'));
    expect(button(/^By age/)).toContainElement(screen.getByLabelText('Modified'));
  });

  it('Escape in the name box keeps the views open; a second one closes them', async () => {
    renderGrid({ views: [byAge] });
    fireEvent.click(button('Views'));
    await screen.findByRole('dialog', { name: 'Views' });
    save('Mine');
    fireEvent.click(button('Rename Mine'));
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Rename Mine' }), { key: 'Escape' });
    const mine = within(screen.getByRole('dialog', { name: 'Views' })).getByRole('button', { name: /^Mine/ });
    fireEvent.keyDown(mine, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('renaming a view', () => {
  const rename = (text: string) => {
    renderGrid(inSidebar);
    save('Mine');
    fireEvent.click(button('Rename Mine'));
    const box = screen.getByRole('textbox', { name: 'Rename Mine' });
    expect(box).toHaveFocus();
    expect(box).toHaveValue('Mine');
    fireEvent.input(box, { target: { value: text } });
    return box;
  };

  it('is saved when the box loses focus', () => {
    rename('Ours').blur();
    expect(inPanel(/^Ours/)).toBeInTheDocument();
  });

  it('is not saved by the focus the box loses after Escape', () => {
    const box = rename('Ours');
    fireEvent.keyDown(box, { key: 'Escape' });
    fireEvent.focusOut(box);
    expect(inPanel(/^Mine/)).toBeInTheDocument();
  });

  it('keeps the name when the box is empty', () => {
    fireEvent.submit(rename('  '));
    expect(inPanel(/^Mine/)).toBeInTheDocument();
  });
});

describe('the views panel', () => {
  it('saves changes to the current view, and never over a built-in one', () => {
    renderGrid({ ...inSidebar, views: [byAge] });
    fireEvent.click(inPanel(/^By age/));
    fireEvent.click(header('name'));
    expect(screen.getAllByLabelText('Modified')).not.toHaveLength(0);
    expect(screen.queryByRole('button', { name: /^Save “/ })).toBeNull();
    save('Mine');
    fireEvent.click(header('name'));
    fireEvent.click(button('Save “Mine”'));
    expect(screen.queryByLabelText('Modified')).toBeNull();
    fireEvent.click(inPanel(/^By age/));
    fireEvent.click(inPanel(/^Mine/));
    expect(header('name')).toHaveAttribute('aria-sort', 'descending');
  });

  it('keeps the focused button while other views change, and disarms a delete that loses focus', () => {
    const { ref } = renderGrid(inSidebar);
    save('Mine');
    const remove = button('Delete Mine');
    remove.focus();
    fireEvent.click(remove);
    expect(remove).toHaveTextContent('Delete');
    ref.views.saveAsNew('Other');
    expect(button('Delete Mine')).toBe(remove);
    expect(remove).toHaveFocus();
    remove.blur();
    expect(remove).not.toHaveTextContent('Delete');
    fireEvent.click(remove);
    expect(inPanel(/^Mine/)).toBeInTheDocument();
  });

  it('takes its texts from the locale', () => {
    const keys = ['views', 'viewName', 'saveView', 'saveAsNewView', 'renameView', 'duplicateView', 'deleteView', 'setDefaultView', 'defaultView', 'viewModified', 'noView', 'builtIn', 'copySuffix', 'newViewName'] as const;
    const seen = () => [...document.querySelectorAll('*')].flatMap((el) => [el.getAttribute('aria-label'), el.getAttribute('placeholder')]).concat(document.body.textContent).join('\n');
    const [views, setViews] = createSignal<GridView[]>([]);
    let ref!: DataGridRef<Item>;
    render(() => <DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} height={400} {...inSidebar} views={views()} locale={Object.fromEntries(keys.map((key) => [key, `[${key}]`]))} />);
    let text = seen();
    setViews([byAge]);
    fireEvent.click(button('[saveAsNewView]'));
    ref.views.duplicate(ref.views.activeView!.id);
    ref.views.setDefault(ref.views.activeView!.id);
    fireEvent.click(header('name'));
    text += seen();
    expect(keys.filter((key) => !text.includes(`[${key}]`))).toEqual([]);
  });
});

describe('a stored layout', () => {
  it('comes back in a new grid, with the user’s views, under the storage key', async () => {
    const storage = memory();
    const first = renderGrid({ ...inSidebar, storage, storageKey: 'mine' });
    fireEvent.click(header('age'));
    save('Kept');
    first.unmount();
    expect([...storage.items.keys()].sort()).toEqual(['mine:config', 'mine:views']);
    renderGrid({ storage, storageKey: 'mine', sidebar: inSidebar.sidebar });
    await waitFor(() => expect(header('age')).toHaveAttribute('aria-sort', 'ascending'));
    expect(inPanel(/^Kept/)).toBeInTheDocument();
  });

  it('goes through migrate when it was saved under an older configVersion', async () => {
    const storage = memory();
    const first = renderGrid({ storage });
    fireEvent.click(header('age'));
    first.unmount();
    const migrate = vi.fn((config: Record<string, unknown>) => ({ ...config, sorting: [{ id: 'name', desc: true }] }));
    renderGrid({ storage, configVersion: 2, migrate });
    await waitFor(() => expect(header('name')).toHaveAttribute('aria-sort', 'descending'));
    expect(migrate).toHaveBeenCalledWith(expect.objectContaining({ sorting: [{ id: 'age', desc: false }] }), 1);
  });

  it('starts on the default view, once', async () => {
    const storage = memory();
    storage.items.set('datagrid:views', JSON.stringify({ views: [], activeViewId: null, defaultViewId: 'age' }));
    const { ref } = renderGrid({ storage, views: [byAge] });
    await waitFor(() => expect(header('age')).toHaveAttribute('aria-sort', 'descending'));
    expect(ref.views.activeView?.name).toBe('By age');
    ref.views.clearActive();
    ref.resetConfig();
    expect(header('age')).toHaveAttribute('aria-sort', 'none');
    expect(ref.views.activeView).toBeUndefined();
  });

  it('keeps the view that was active instead of the default one', async () => {
    const storage = memory();
    const byName: GridView = { id: 'name', name: 'By name', config: layout({ sorting: [{ id: 'name', desc: true }] }) };
    const first = renderGrid({ ...inSidebar, storage, views: [byAge, byName] });
    fireEvent.click(button('Set as default By age'));
    expect(header('age')).toHaveAttribute('aria-sort', 'descending');
    fireEvent.click(inPanel(/^By name/));
    first.unmount();
    const { ref } = renderGrid({ storage, views: [byAge, byName] });
    await waitFor(() => expect(header('name')).toHaveAttribute('aria-sort', 'descending'));
    expect(ref.views.activeView?.name).toBe('By name');
  });
});

describe('the layout from the outside', () => {
  it('config is shown as given, and changes only reach onConfigChange', () => {
    const [config, setConfig] = createSignal(layout({ sorting: [{ id: 'age', desc: true }] }));
    const seen: [GridConfig, ConfigChangeMeta][] = [];
    render(() => <DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} height={400} config={config()} onConfigChange={(next, change) => seen.push([next, change])} />);
    expect(header('age')).toHaveAttribute('aria-sort', 'descending');
    fireEvent.click(header('name'));
    expect(header('age')).toHaveAttribute('aria-sort', 'descending');
    expect(seen.at(-1)![0].sorting).toEqual([{ id: 'name', desc: false }]);
    setConfig(seen.at(-1)![0]);
    expect(header('name')).toHaveAttribute('aria-sort', 'ascending');
  });

  it('the ref reads, sets, exports, imports, undoes and resets it', () => {
    const { ref } = renderGrid({ initialConfig: { sorting: [{ id: 'age', desc: true }] } });
    ref.setConfig({ density: 'compact' });
    expect(ref.getConfig()).toMatchObject({ density: 'compact', sorting: [{ id: 'age', desc: true }] });
    const json = ref.exportConfig();
    ref.undo();
    expect(ref.getConfig().density).not.toBe('compact');
    ref.redo();
    expect(ref.getConfig().density).toBe('compact');
    fireEvent.click(header('name'));
    ref.importConfig(json);
    expect(header('age')).toHaveAttribute('aria-sort', 'descending');
    ref.importConfig('not json');
    expect(ref.getConfig().density).toBe('compact');
    ref.resetConfig();
    expect(ref.getConfig().density).not.toBe('compact');
    expect(header('age')).toHaveAttribute('aria-sort', 'descending');
  });

  it('Ctrl+Z and Ctrl+Shift+Z undo and redo a layout change', () => {
    renderGrid();
    fireEvent.click(header('age'));
    const grid = screen.getByRole('grid');
    grid.focus();
    fireEvent.keyDown(grid, { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(header('age')).toHaveAttribute('aria-sort', 'none');
    fireEvent.keyDown(grid, { key: 'Z', code: 'KeyZ', ctrlKey: true, shiftKey: true });
    expect(header('age')).toHaveAttribute('aria-sort', 'ascending');
  });
});
