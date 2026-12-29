// No React twin: React tests its shortcuts one by one with their features. Here every one is tested in the same four ways.
import { createSignal } from 'solid-js';
import { fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { defaultHotkeys } from '@gridwise/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridHotkeyAction, type HotkeysOptions } from '../../src';
import { useGridHotkeys } from '../../src/features/hotkeys/useGridHotkeys';
import { flatColumns, makePeople, type Person } from '../fixtures';

/** A real key press for each default shortcut, typed on a US keyboard. */
const KEYS: Record<GridHotkeyAction, KeyboardEventInit> = {
  copy: { key: 'c', code: 'KeyC', ctrlKey: true },
  paste: { key: 'v', code: 'KeyV', ctrlKey: true },
  selectAll: { key: 'a', code: 'KeyA', ctrlKey: true },
  toggleRowSelection: { key: ' ', code: 'Space' },
  focusSearch: { key: 'f', code: 'KeyF', ctrlKey: true },
  openFilter: { key: 'ArrowDown', code: 'ArrowDown', altKey: true },
  alignLeft: { key: 'L', code: 'KeyL', ctrlKey: true, shiftKey: true },
  alignCenter: { key: 'C', code: 'KeyC', ctrlKey: true, shiftKey: true },
  alignRight: { key: 'R', code: 'KeyR', ctrlKey: true, shiftKey: true },
  cyclePin: { key: 'P', code: 'KeyP', ctrlKey: true, shiftKey: true },
  toggleSidebar: { key: 'b', code: 'KeyB', ctrlKey: true },
  undo: { key: 'z', code: 'KeyZ', ctrlKey: true },
  redo: { key: 'Z', code: 'KeyZ', ctrlKey: true, shiftKey: true },
  export: { key: 'e', code: 'KeyE', ctrlKey: true },
  help: { key: '?', code: 'Slash', shiftKey: true },
  toggleExpand: { key: 'Enter', code: 'Enter', altKey: true },
  clearCells: { key: 'Delete', code: 'Delete' },
  fillDown: { key: 'd', code: 'KeyD', ctrlKey: true },
};
const ACTIONS = Object.keys(KEYS) as GridHotkeyAction[];

function setup(initial?: HotkeysOptions) {
  const [options, setOptions] = createSignal(initial);
  const log = vi.fn<(entry: string) => void>();
  const actions = Object.fromEntries(ACTIONS.map((a) => [a, () => log(a)]));
  const Target = () => {
    const root: { current: HTMLElement | null } = { current: null };
    const body: { current: HTMLElement | null } = { current: null };
    const element = (
      <div ref={(el) => (root.current = el)}>
        <button type="button">Toolbar</button>
        <div ref={(el) => (body.current = el)} role="grid" tabindex="0">
          <input aria-label="Filter" />
        </div>
      </div>
    );
    useGridHotkeys(root, body, options, { actions, navigate: (key) => log(`navigate:${key}`), editable: true });
    return element;
  };
  render(() => <Target />);
  const press = (init: KeyboardEventInit, on: Element = screen.getByRole('grid')) => {
    log.mockClear();
    const free = fireEvent.keyDown(on, init);
    return { ran: log.mock.calls.map(([e]) => e), free };
  };
  return { press, setOptions };
}

describe('every shortcut', () => {
  it('has a key press here, and React’s default', () => {
    expect(new Set(ACTIONS)).toEqual(new Set(Object.keys(defaultHotkeys)));
  });

  it.each(ACTIONS)('%s: default, another key, null, and all turned off', (action) => {
    const { press, setOptions } = setup();
    expect(press(KEYS[action])).toEqual({ ran: [action], free: false });

    setOptions({ bindings: { [action]: 'Mod+Shift+K' } });
    const moved = { key: 'K', code: 'KeyK', ctrlKey: true, shiftKey: true };
    expect(press(moved)).toEqual({ ran: [action], free: false });
    expect(press(KEYS[action]).ran).not.toContain(action);

    setOptions({ bindings: { [action]: null } });
    expect(press(KEYS[action]).ran).not.toContain(action);

    setOptions({ enabled: false });
    expect(press(KEYS[action])).toEqual({ ran: [], free: true });
    setOptions(undefined);
    expect(press(KEYS[action]).ran).toEqual([action]);
  });

  it('is left to the browser in an input, and the ones for cells also in the toolbar', () => {
    const { press } = setup();
    // An input keeps the keys that type or edit text. Ctrl shortcuts are the hotkeys library's choice, so only these are listed.
    for (const a of ['toggleRowSelection', 'clearCells', 'help'] as const) expect(press(KEYS[a], screen.getByLabelText('Filter')), a).toEqual({ ran: [], free: true });
    const toolbar = screen.getByRole('button', { name: 'Toolbar' });
    const onlyCells = ACTIONS.filter((a) => press(KEYS[a], toolbar).ran.length === 0);
    expect(new Set(onlyCells)).toEqual(new Set(['clearCells', 'copy', 'fillDown', 'paste', 'selectAll', 'toggleRowSelection']));
  });
});

describe('shortcuts stay in their grid', () => {
  const log = vi.fn();
  beforeEach(() => document.addEventListener('keydown', log));
  afterEach(() => {
    document.removeEventListener('keydown', log);
    log.mockClear();
  });
  const grid = (label: string, props: Partial<DataGridProps<Person>> = {}) => (
    <DataGrid aria-label={label} columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} {...props} />
  );
  const focused = (label: string) => {
    const own = document.querySelector(`[aria-label="${label}"]`)!;
    return [...own.querySelectorAll<HTMLElement>('[data-focused]')]
      .filter((c) => c.closest('[role="grid"]') === own)
      .map((c) => `${c.closest<HTMLElement>('[data-row-id]')!.dataset.rowId}:${c.dataset.colId}`);
  };

  it('a grid in a detail panel and its parent never answer each other’s keys', () => {
    let outer!: DataGridRef<Person>;
    let inner!: DataGridRef<Person>;
    render(() =>
      grid('Outer', {
        ref: (r: DataGridRef<Person>) => (outer = r),
        renderDetail: () => grid('Inner', { ref: (r: DataGridRef<Person>) => (inner = r) } as Partial<DataGridProps<Person>>),
      } as Partial<DataGridProps<Person>>),
    );
    fireEvent.click(within(document.querySelector<HTMLElement>('[data-row-id="1"]')!).getByRole('button', { name: 'Expand row' }));
    const innerCell = screen.getByRole('grid', { name: 'Inner' }).querySelector('[data-row-id="2"] [data-col-id="city"]')!;
    fireEvent.mouseDown(innerCell);
    fireEvent.mouseUp(innerCell);
    fireEvent.keyDown(innerCell, KEYS.alignCenter);
    fireEvent.keyDown(innerCell, { key: 'ArrowUp', code: 'ArrowUp' });
    expect(inner.getConfig().alignment).toEqual({ city: { align: 'center' } });
    expect(focused('Inner')).toEqual(['1:city']);
    expect(outer.getConfig().alignment).toEqual({});
    expect(focused('Outer')).toEqual([]);
    // The page can still see every key: nothing is stopped on its way up.
    expect(log).toHaveBeenCalledTimes(2);
  });

  it('? opens the dialog of the grid it was pressed in', async () => {
    render(() => (
      <>
        {grid('A')}
        {grid('B')}
      </>
    ));
    fireEvent.keyDown(screen.getByRole('grid', { name: 'B' }), KEYS.help);
    const dialog = await screen.findByRole('dialog');
    expect(screen.getByRole('grid', { name: 'B' }).closest('.dg-root')).toContainElement(dialog);
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    fireEvent.keyDown(dialog, { key: 'Escape', code: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('a control in the header', () => {
  const setupGrid = () => {
    const ref: { current: DataGridRef<Person> | null } = { current: null };
    render(() => (
      <DataGrid<Person> ref={(api) => (ref.current = api)} columns={flatColumns} data={makePeople(5)} getRowId={(r) => r.id} height={400} floatingFilters />
    ));
    const cell = screen.getAllByRole('gridcell').find((c) => c.closest('[data-row-id]'))!;
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    return ref;
  };
  const controls: [string, () => HTMLElement][] = [
    ['the filter button', () => screen.getAllByRole('button', { name: /^Filter / }).find((b) => b.closest('[role="columnheader"]'))!],
    ['the menu button', () => screen.getAllByRole('button', { name: / column menu$/ })[0]!],
    ['a floating filter box', () => screen.getAllByRole('textbox', { name: /^Filter / })[0]!],
  ];

  it.each(controls)('%s keeps its keys from the grid’s shortcuts', async (_, find) => {
    setupGrid();
    const control = find();
    control.focus();
    for (const key of [KEYS.help, KEYS.toggleSidebar, KEYS.openFilter, KEYS.undo, { key: 'ArrowDown', code: 'ArrowDown' }, { key: 'PageDown', code: 'PageDown' }]) {
      expect(fireEvent.keyDown(control, key), JSON.stringify(key)).toBe(true);
    }
    await new Promise((r) => setTimeout(r, 40));
    expect(control).toHaveFocus();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('a cell editor', () => {
  it('made of buttons keeps its keys from the grid’s shortcuts', async () => {
    const ref: { current: DataGridRef<Person> | null } = { current: null };
    render(() => (
      <DataGrid<Person>
        ref={(api) => (ref.current = api)}
        columns={[{ accessorKey: 'firstName', header: 'First', meta: { editable: true, editor: () => <button type="button">Pick</button> } }]}
        data={makePeople(5)}
        getRowId={(r) => r.id}
        height={400}
      />
    ));
    ref.current!.startEditing(makePeople(1)[0]!.id, 'firstName');
    const button = await screen.findByRole('button', { name: 'Pick' });
    button.focus();
    for (const key of [KEYS.help, KEYS.toggleSidebar, KEYS.undo, KEYS.selectAll, { key: 'ArrowDown', code: 'ArrowDown' }, { key: 'PageDown', code: 'PageDown' }]) {
      expect(fireEvent.keyDown(button, key), JSON.stringify(key)).toBe(true);
    }
    await new Promise((r) => setTimeout(r, 40));
    expect(button).toHaveFocus();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
