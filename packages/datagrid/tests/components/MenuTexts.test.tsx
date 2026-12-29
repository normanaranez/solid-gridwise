// Solid only: every text of the toolbar, the sidebar, the menus and the dialog comes from the locale.
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef, type GridLocale } from '../../src';

interface Item {
  id: string;
  name: string;
  net: number;
}
const data: Item[] = [{ id: 'a', name: 'Ada', net: 1 }];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { id: 'group', header: 'Group', columns: [{ accessorKey: 'net', header: 'Net' }] },
];

/** A locale whose texts are their own keys in brackets. */
const marked = (...keys: (keyof GridLocale)[]) => Object.fromEntries(keys.map((key) => [key, `[${key}]`])) as Partial<GridLocale>;
const texts = () =>
  [...document.querySelectorAll('*')]
    .flatMap((el) => ['aria-label', 'aria-roledescription', 'placeholder', 'title'].map((name) => el.getAttribute(name)))
    .concat(document.body.textContent)
    .join('\n');
const expectAll = (keys: string[]) => expect(keys.filter((key) => !texts().includes(`[${key}]`))).toEqual([]);

const renderGrid = (props: Partial<DataGridProps<Item>> = {}) => {
  let ref!: DataGridRef<Item>;
  const utils = render(() => <DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} height={400} {...props} />);
  return { ref, ...utils };
};
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
afterEach(() => vi.restoreAllMocks());

describe('texts from the locale', () => {
  it('the header menu', () => {
    const keys = ['sortAscending', 'sortDescending', 'clearSort', 'pinLeft', 'pinRight', 'unpin', 'renameColumn', 'alignLeft', 'alignCenter', 'alignRight', 'autosizeColumn', 'autosizeAll', 'sizeColumnsToFit', 'hideColumn', 'resetColumn', 'resetColumns'] as const;
    renderGrid({ locale: { ...marked(...keys), columnMenu: (column) => `[columnMenu ${column}]` }, columnRenaming: true });
    expect(screen.getByRole('button', { name: '[columnMenu Name]' })).toBeInTheDocument();
    fireEvent.contextMenu(header('name'));
    expectAll([...keys]);
  });

  it('the cell menu', () => {
    const keys = ['copy', 'copyWithHeaders', 'exportCsv', 'exportExcel'] as const;
    renderGrid({ locale: { ...marked(...keys), filterByValue: (value) => `[filterByValue ${value}]` }, cellContextMenu: true });
    fireEvent.contextMenu(document.querySelector('[data-row-id="a"] [data-col-id="name"]')!);
    expectAll([...keys, 'filterByValue Ada']);
  });

  it('the toolbar', () => {
    const keys = ['searchPlaceholder', 'density', 'densityCompact', 'densityStandard', 'densityComfortable', 'undo', 'redo', 'export', 'shortcuts'] as const;
    renderGrid({ locale: marked(...keys), toolbarControls: { density: true, undoRedo: true, export: true, shortcuts: true } });
    expectAll([...keys]);
  });

  it('the export menu', async () => {
    const keys = ['export', 'exportScope', 'exportScopeSelected', 'exportScopeLoaded', 'exportScopeAll'] as const;
    renderGrid({
      locale: { ...marked(...keys), exportProgress: (loaded, total) => `[exportProgress ${loaded}/${total}]` },
      data: undefined,
      dataSource: { rows: data, hasNextPage: false, isFetching: false, isLoading: false, error: null, fetchNextPage: () => undefined, retry: () => undefined },
      fetchAllForExport: ({ onProgress }) => {
        onProgress(20, 80);
        return new Promise(() => undefined);
      },
      exportDefaults: { scope: 'all' },
      selectionMode: 'multiple',
      toolbarControls: { export: true },
    });
    fireEvent.click(within(document.querySelector<HTMLElement>('[data-row-id="a"]')!).getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: '[export]' }));
    const menu = within(await screen.findByRole('dialog'));
    expectAll([...keys]);
    fireEvent.click(menu.getByRole('button', { name: '[export]' }));
    await waitFor(() => expectAll(['exportProgress 20/80']));
  });

  it('the sidebar', () => {
    const keys = ['columns', 'filters', 'searchColumns', 'columnItemRoleDescription', 'pin', 'unpin', 'pinLeft', 'pinRight', 'cellAlignment', 'headerAlignment', 'alignLeft', 'alignCenter', 'alignRight', 'close'] as const;
    renderGrid({
      locale: { ...marked(...keys), showColumn: (column) => `[showColumn ${column}]`, dragColumn: (column) => `[dragColumn ${column}]` },
      sidebar: { filters: true },
      initialConfig: { sidebarOpen: true },
    });
    expectAll([...keys, 'showColumn Name', 'dragColumn Group']);
  });

  it('the filters panel without a column to filter', () => {
    renderGrid({
      locale: marked('noFilterableColumns'),
      columns: [{ accessorKey: 'name', header: 'Name', enableColumnFilter: false }],
      sidebar: { tabs: ['filters'] },
      initialConfig: { sidebarOpen: true },
    });
    expectAll(['noFilterableColumns']);
  });

  it('the shortcuts dialog', () => {
    const { ref } = renderGrid({ locale: { ...marked('shortcutsTitle', 'close'), shortcutLabels: { undo: '[label undo]' } as GridLocale['shortcutLabels'] } });
    ref.openShortcuts();
    expectAll(['shortcutsTitle', 'close', 'label undo']);
  });
});

describe('menus', () => {
  it('open inside the grid, where its theme reaches them, and so does the dialog', () => {
    const { ref, container } = renderGrid();
    const root = container.querySelector('.dg-root');
    fireEvent.contextMenu(header('name'));
    expect(screen.getByRole('menu').closest('.dg-root')).toBe(root);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    ref.openShortcuts();
    expect(screen.getByRole('dialog').closest('.dg-root')).toBe(root);
  });

  it('move with Home and End', () => {
    renderGrid();
    fireEvent.contextMenu(header('name'));
    const press = (key: string) => (fireEvent.keyDown(document.activeElement!, { key }), document.activeElement);
    expect(press('End')).toHaveTextContent('Reset columns');
    expect(press('Home')).toHaveTextContent('Sort ascending');
  });
});

describe('what menu items may carry', () => {
  it('shows a disabled item with its shortcut and a line above it', () => {
    const onSelect = vi.fn();
    renderGrid({ getContextMenuItems: () => [{ id: 'one', label: 'One', onSelect }, { id: 'two', label: 'Two', onSelect, disabled: true, shortcut: 'Alt+2', separatorBefore: true }] });
    fireEvent.contextMenu(header('name'));
    const menu = screen.getByRole('menu');
    expect(within(menu).getAllByRole('separator')).toHaveLength(1);
    const two = within(menu).getByRole('menuitem', { name: /Two/ });
    expect(two).toHaveTextContent('Alt+2');
    expect(two).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(two);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('a column that may not be hidden can’t be, from the menu or the sidebar', () => {
    renderGrid({ columns: [{ accessorKey: 'name', header: 'Name', meta: { hideable: false } }], initialConfig: { sidebarOpen: true } });
    expect(screen.getByRole('checkbox', { name: 'Show Name' })).toBeDisabled();
    fireEvent.contextMenu(header('name'));
    expect(screen.queryByRole('menuitem', { name: 'Hide column' })).toBeNull();
  });
});

describe('export and search from the outside', () => {
  it('includeHeaders false writes only the rows', async () => {
    const blobs: Blob[] = [];
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: (blob: Blob) => (blobs.push(blob), 'blob:test') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: () => undefined });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const { ref } = renderGrid();
    await ref.exportData({ format: 'csv', includeHeaders: false });
    const text = new TextDecoder().decode(new Uint8Array(await blobs[0]!.arrayBuffer()).slice(3));
    expect(text).toContain('Ada');
    expect(text).not.toContain('Name');
  });

  it('Ctrl+F goes to the search box', () => {
    renderGrid();
    const grid = screen.getByRole('grid');
    grid.focus();
    fireEvent.keyDown(grid, { key: 'f', code: 'KeyF', ctrlKey: true });
    expect(screen.getByRole('searchbox')).toHaveFocus();
  });
});
