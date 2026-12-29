// No React twin: what Solid's live reads and native events could get wrong (docs/DECISIONS.md S16, S17).
import { createSignal } from 'solid-js';
import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, de, type CellEditorProps, type CellEditParams, type DataGridProps, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  price: number;
  on: boolean;
  status: string;
}
const items: Item[] = [
  { id: 'a', name: 'Ada', price: 10, on: true, status: 'open' },
  { id: 'b', name: 'Bob', price: 20, on: false, status: 'done' },
  { id: 'c', name: 'Cy', price: 30, on: true, status: 'open' },
];
const options = () => [{ label: 'Open', value: 'open' }, { label: 'Done', value: 'done' }];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true } },
  { accessorKey: 'on', header: 'On', meta: { dataType: 'boolean', editable: true, validate: () => 'Locked' } },
  { accessorKey: 'status', header: 'Status', meta: { editable: true, editor: 'select', editorOptions: options() } },
];
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) =>
  render(() => <DataGrid<Item> columns={columns} data={items} getRowId={(r) => r.id} height={400} {...props} />);
const cell = (row: string, col: string) => document.querySelector<HTMLElement>(`[data-row-id="${row}"] [role="gridcell"][data-col-id="${col}"]`)!;
const focus = (row: string, col: string) => {
  fireEvent.mouseDown(cell(row, col));
  fireEvent.mouseUp(cell(row, col));
};
const key = (k: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(screen.getByRole('grid'), { key: k, ...init });
const rowIds = () => [...document.querySelectorAll<HTMLElement>('[data-row-id]')].sort((x, y) => Number(x.dataset.index) - Number(y.dataset.index)).map((r) => r.dataset.rowId);
const sorted = { initialConfig: { sorting: [{ id: 'price', desc: false }] } };
const editPrice = (row: string, value: string) => {
  focus(row, 'price');
  key('Enter');
  const box = screen.getByRole('textbox', { name: 'Edit Price' });
  fireEvent.input(box, { target: { value } });
  return box;
};

describe('an edit that sorts the rows', () => {
  test('Enter goes to the row that was below', async () => {
    renderGrid(sorted);
    fireEvent.keyDown(editPrice('a', '25'), { key: 'Enter' });
    expect(rowIds()).toEqual(['b', 'a', 'c']);
    await waitFor(() => expect(cell('b', 'price')).toHaveFocus());
  });

  test('Tab opens the cell that was next', async () => {
    renderGrid({ ...sorted, columns: columns.slice(0, 2) });
    fireEvent.keyDown(editPrice('a', '35'), { key: 'Tab' });
    expect(rowIds()).toEqual(['b', 'c', 'a']);
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Edit Name' })).toHaveValue('Bob'));
  });

  test('a fill selects the rows it filled', () => {
    renderGrid({ initialConfig: { sorting: [{ id: 'price', desc: true }] }, fillHandle: true });
    // On screen: c 30, b 20, a 10. Filling b and a makes all three equal, so they go back to the order of the data.
    focus('c', 'price');
    key('ArrowDown', { shiftKey: true });
    key('ArrowDown', { shiftKey: true });
    key('d', { ctrlKey: true });
    expect(rowIds()).toEqual(['a', 'b', 'c']);
    // From c, the first row filled from, to a, the last: both ends are still in the selection.
    for (const id of ['a', 'b', 'c']) expect(cell(id, 'price')).toHaveAttribute('data-range');
  });
});

describe('editors', () => {
  test('a refused checkbox goes back to its value', () => {
    renderGrid();
    const box = screen.getAllByRole<HTMLInputElement>('checkbox', { name: 'Edit On' })[0]!;
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    expect(cell('a', 'on')).toHaveAttribute('data-edit-error');
  });

  test('a new column list keeps the open editor, its text and its choice', async () => {
    const [list, setList] = createSignal(columns);
    render(() => <DataGrid<Item> columns={list()} data={items} getRowId={(r) => r.id} height={400} editMode="row" />);
    focus('a', 'name');
    key('Enter');
    const name = screen.getByRole('textbox', { name: 'Edit Name' });
    const status = screen.getByRole('combobox', { name: 'Edit Status' });
    fireEvent.input(name, { target: { value: 'Half' } });
    fireEvent.change(status, { target: { value: '1' } });
    setList(columns.map((c) => ({ ...c, meta: { ...c.meta, ...(c.meta?.editorOptions ? { editorOptions: options() } : {}) } })) as GridColumnDef<Item>[]);
    expect(screen.getByRole('textbox', { name: 'Edit Name' })).toBe(name);
    expect(name).toHaveValue('Half');
    expect(status).toHaveValue('1');
  });

  test("a custom editor follows the draft and gets its keys before the grid's", () => {
    const keys = vi.fn();
    const Editor = (props: CellEditorProps) => (
      <input aria-label={props.ariaLabel} value={String(props.value)} onInput={(e) => props.onChange(e.currentTarget.value.toUpperCase())} onKeyDown={(e) => keys(e.key)} />
    );
    renderGrid({ columns: [{ accessorKey: 'name', header: 'Name', meta: { editable: true, editor: Editor } }] });
    focus('a', 'name');
    key('Enter');
    const box = screen.getByRole('textbox', { name: 'Edit Name' });
    fireEvent.input(box, { target: { value: 'zoe' } });
    expect(box).toHaveValue('ZOE');
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(keys).toHaveBeenCalledWith('Enter');
    expect(cell('a', 'name')).toHaveTextContent('ZOE');
  });
});

test('leaving an editor still saves after earlier saves changed the rows', async () => {
  const [data, setData] = createSignal(items);
  const saved: unknown[] = [];
  const onCellEdit = async ({ rowId, columnId, newValue }: CellEditParams<Item>) => {
    saved.push(newValue);
    await new Promise((r) => setTimeout(r, 5));
    setData((rows) => rows.map((r) => (r.id === rowId ? { ...r, [columnId]: newValue } : r)));
  };
  render(() => <DataGrid<Item> columns={columns} data={data()} getRowId={(r) => r.id} height={400} onCellEdit={onCellEdit} />);
  for (const text of ['One', 'Two', 'Three']) {
    fireEvent.dblClick(cell('a', 'name'));
    const box = screen.getByRole('textbox', { name: 'Edit Name' });
    fireEvent.input(box, { target: { value: text } });
    fireEvent.focusOut(box);
    expect(screen.queryByRole('textbox', { name: 'Edit Name' })).toBeNull();
    await waitFor(() => expect(data()[0]!.name).toBe(text));
  }
  expect(saved).toEqual(['One', 'Two', 'Three']);
});

test('editing texts come from the locale', async () => {
  let reject!: (error: unknown) => void;
  renderGrid({ locale: de, onCellEdit: () => new Promise<void>((_, no) => (reject = no)) });
  const spoken = () => document.querySelector('.dg-sr[role="status"]');
  focus('a', 'price');
  key('Enter');
  const box = screen.getByRole('textbox', { name: de.editCell('Price') });
  fireEvent.input(box, { target: { value: 'x' } });
  fireEvent.keyDown(box, { key: 'Enter' });
  expect(box).toHaveAccessibleDescription(de.invalidValue);
  fireEvent.input(box, { target: { value: '12' } });
  fireEvent.keyDown(box, { key: 'Enter' });
  await waitFor(() => expect(spoken()).toHaveTextContent(de.editSaving));
  reject(undefined);
  await waitFor(() => expect(cell('a', 'price')).toContainElement(screen.getByRole('img', { name: de.editSaveFailed })));
  await waitFor(() => expect(spoken()).toHaveTextContent(de.editSaveFailed));
});

test('the other editing announcements come from the locale', async () => {
  renderGrid({ locale: de, fillHandle: true });
  const spoken = (text: string) => waitFor(() => expect(document.querySelector('.dg-sr[role="status"]')).toHaveTextContent(text));
  focus('a', 'name');
  key('Delete');
  await spoken(de.cellsCleared(1));
  focus('b', 'name');
  key('d', { ctrlKey: true });
  await spoken(de.cellsFilled(1));
  focus('b', 'price');
  fireEvent.paste(screen.getByRole('grid'), { clipboardData: { getData: () => 'x' } });
  await spoken(de.pasteSkipped(1));
  focus('c', 'on');
  key(' ', { code: 'Space' });
  await spoken(de.editInvalid('Locked'));
});

test('a custom editor gets every prop, and onCancel discards', () => {
  let got!: CellEditorProps;
  const Editor = (props: CellEditorProps) => ((got = props), <button aria-label={props.ariaLabel}>{String(props.value)}</button>);
  const choices = options();
  renderGrid({
    columns: [{ accessorKey: 'name', header: 'Name', meta: { editable: true, editor: Editor, editorOptions: choices, validate: (v) => (v === 'bad' ? 'No' : null) } }],
  });
  focus('a', 'name');
  key('Q');
  expect(got.row).toBe(items[0]);
  expect(got.columnId).toBe('name');
  expect(got.options).toBe(choices);
  expect(got.ariaLabel).toBe('Edit Name');
  expect(got.initialText).toBe('Q');
  expect(got.error).toBeUndefined();
  got.onChange('bad');
  got.onCommit();
  expect(got.error).toBe('No');
  expect(got.value).toBe('bad');
  got.onCancel();
  expect(screen.queryByRole('button', { name: 'Edit Name' })).toBeNull();
  expect(cell('a', 'name')).toHaveTextContent('Ada');
});

test('valueParser reads typed and pasted text', () => {
  const onCellEdit = vi.fn();
  const valueParser = vi.fn((text: string) => Number(text.replace('%', '')) / 100);
  renderGrid({ onCellEdit, columns: [{ accessorKey: 'price', header: 'Price', meta: { dataType: 'number', editable: true, valueParser } }] });
  fireEvent.keyDown(editPrice('a', '12%'), { key: 'Enter' });
  expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'a', newValue: 0.12, source: 'editor' }));
  expect(valueParser).toHaveBeenLastCalledWith('12%', items[0]);
  focus('b', 'price');
  fireEvent.paste(screen.getByRole('grid'), { clipboardData: { getData: () => '50%' } });
  expect(onCellEdit).toHaveBeenLastCalledWith(expect.objectContaining({ rowId: 'b', newValue: 0.5, source: 'paste' }));
});

test('Escape on a cell dismisses its error', () => {
  renderGrid();
  fireEvent.click(screen.getAllByRole('checkbox', { name: 'Edit On' })[0]!);
  focus('a', 'on');
  expect(cell('a', 'on')).toHaveAttribute('aria-invalid', 'true');
  key('Escape');
  expect(cell('a', 'on')).not.toHaveAttribute('aria-invalid');
  expect(cell('a', 'on')).not.toHaveAttribute('data-edit-error');
});

test('the editor and the fill handle take their class names', () => {
  renderGrid({ fillHandle: true, classNames: { editor: 'my-editor', fillHandle: 'my-handle' } });
  focus('a', 'name');
  expect(document.querySelector('[data-dg-fill-handle]')).toHaveClass('my-handle');
  key('Enter');
  expect(screen.getByRole('textbox', { name: 'Edit Name' })).toHaveClass('dg-editor', 'my-editor');
});
