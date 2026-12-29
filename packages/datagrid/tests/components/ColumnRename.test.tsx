import { fireEvent, render, screen } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type ConfigChangeMeta, type DataGridProps, type DataGridRef, type GridColumnDef, type GridConfig } from '../../src';
import { act } from '../helpers/hooks';

interface Item {
  id: string;
  name: string;
  email: string;
  salary: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', email: 'ada@x.io', salary: 2 },
  { id: 'b', name: 'Bob', email: 'bob@x.io', salary: 1 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { id: 'contact', header: 'Contact', columns: [{ accessorKey: 'email', header: 'Email' }] },
  { accessorKey: 'salary', header: () => <em>Pay</em>, meta: { label: 'Salary' } },
];

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const ref: { current: DataGridRef<Item> | null } = { current: null };
  const onConfigChange = vi.fn<(c: GridConfig, change: ConfigChangeMeta) => void>();
  const utils = render(() => (
    <DataGrid<Item> ref={(api) => (ref.current = api)} columns={columns} data={data} getRowId={(r) => r.id} height={400} columnRenaming onConfigChange={onConfigChange} {...props} />
  ));
  return { ref, onConfigChange, ...utils };
}
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const input = () => screen.queryByRole('textbox', { name: /^New name for/ }) as HTMLInputElement | null;
const startRename = (id: string) => {
  act(() => header(id).focus());
  fireEvent.keyDown(header(id), { key: 'F2' });
  return input()!;
};
const rename = (id: string, text: string) => {
  const box = startRename(id);
  fireEvent.change(box, { target: { value: text } });
  fireEvent.keyDown(box, { key: 'Enter' });
};

describe('renaming a column', () => {
  test('F2 on a header opens it, and Escape keeps the old title', () => {
    const { onConfigChange } = renderGrid();
    const box = startRename('email');
    fireEvent.change(box, { target: { value: 'Nope' } });
    fireEvent.keyDown(box, { key: 'Escape' });
    expect(input()).toBeNull();
    expect(header('email')).toHaveTextContent('Email');
    expect(header('email')).toHaveFocus();
    expect(onConfigChange).not.toHaveBeenCalled();
  });

  test('leaving the text box saves', () => {
    renderGrid();
    const box = startRename('email');
    fireEvent.change(box, { target: { value: 'Mail' } });
    fireEvent.blur(box);
    expect(input()).toBeNull();
    expect(header('email')).toHaveTextContent('Mail');
  });

  test('Enter that confirms an IME composition does not save', () => {
    renderGrid();
    const box = startRename('email');
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true });
    expect(input()).not.toBeNull();
  });

  test('an empty name restores the original', () => {
    const { ref } = renderGrid({ initialConfig: { columnLabels: { email: 'Mail' } } });
    expect(header('email')).toHaveTextContent('Mail');
    rename('email', '  ');
    expect(header('email')).toHaveTextContent('Email');
    expect(ref.current!.getConfig()).not.toHaveProperty('columnLabels');
  });

  test('clicks and keys in the text box do not sort or reach the grid', () => {
    const { ref } = renderGrid();
    const box = startRename('email');
    fireEvent.click(box);
    expect(fireEvent.keyDown(box, { key: ' ' })).toBe(true);
    expect(fireEvent.keyDown(box, { key: 'ArrowLeft' })).toBe(true);
    expect(ref.current!.getConfig().sorting).toEqual([]);
    expect(input()).toBe(box);
  });

  test('column groups can be renamed', () => {
    renderGrid();
    rename('contact', 'Reach');
    expect(header('contact')).toHaveTextContent('Reach');
  });

  test('renamable: false locks a column, and a component header needs renamable: true', () => {
    const { unmount } = renderGrid({ columns: [{ accessorKey: 'name', header: 'Name', meta: { renamable: false } }, columns[2]!] });
    for (const id of ['name', 'salary']) {
      fireEvent.keyDown(header(id), { key: 'F2' });
      expect(input()).toBeNull();
    }
    unmount();
    renderGrid({ columns: [{ ...columns[2]!, meta: { label: 'Salary', renamable: true } } as GridColumnDef<Item>] });
    expect(header('salary').querySelector('em')).not.toBeNull();
    rename('salary', 'Income');
    expect(header('salary')).toHaveTextContent('Income');
    expect(header('salary').querySelector('em')).toBeNull();
  });
});

describe('a renamed column', () => {
  const renamed = { initialConfig: { columnLabels: { email: 'Work email' } } };

  test('shows without columnRenaming too, so a saved name survives turning the option off', () => {
    renderGrid({ ...renamed, columnRenaming: false });
    expect(header('email')).toHaveTextContent('Work email');
  });

  test('is one undo step', () => {
    const { ref } = renderGrid();
    rename('email', 'Mail');
    act(() => ref.current!.undo());
    expect(header('email')).toHaveTextContent('Email');
    act(() => ref.current!.redo());
    expect(header('email')).toHaveTextContent('Mail');
  });

  test('a view without renamed titles restores them', () => {
    const { ref } = renderGrid();
    const view = ref.current!.getConfig();
    rename('email', 'Mail');
    act(() => ref.current!.setConfig(view));
    expect(header('email')).toHaveTextContent('Email');
  });
});
