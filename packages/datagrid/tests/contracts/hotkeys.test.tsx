// Spike 4 (DECISIONS S13): solid-hotkeys 0.25.3 (core 0.33) with the grid's options behaves as React's core 0.47 does.
import { fireEvent, render, screen } from '@solidjs/testing-library';
import { createHotkeys, formatForDisplay } from '@tanstack/solid-hotkeys';
import { createSignal, type JSX } from 'solid-js';

type Log = (entry: string) => void;

/** A grid-shaped element with the options React's useGridHotkeys passes. */
function HotkeyGrid(props: { name: string; log: Log; enabled?: boolean; redo?: boolean; children?: JSX.Element }) {
  const [root, setRoot] = createSignal<HTMLElement | null>(null);
  let body: HTMLDivElement | undefined;
  const run = (action: string) => (event: KeyboardEvent) => {
    const panel = (event.target as Element | null)?.closest('[data-dg-detail]');
    if (panel && body?.contains(panel)) return;
    event.preventDefault();
    props.log(`${props.name}:${action}`);
  };
  createHotkeys(
    () => [
      { hotkey: 'ArrowDown', callback: run('down') },
      { hotkey: 'Mod+Z', callback: run('undo') },
      { hotkey: 'Space', callback: run('toggle') },
      { hotkey: 'Shift+/' as 'Shift+A', callback: run('help') },
      ...(props.redo ? [{ hotkey: 'Mod+Y' as const, callback: run('redo') }] : []),
    ],
    () => ({
      target: root(),
      enabled: props.enabled ?? true,
      ignoreInputs: true,
      preventDefault: false,
      stopPropagation: false,
      conflictBehavior: 'allow',
    }),
  );
  return (
    <div ref={setRoot} role="grid" tabindex="-1" aria-label={props.name}>
      <div ref={body} role="rowgroup">
        <div role="row">
          <div role="gridcell" tabindex="0">{`${props.name} cell`}</div>
          <div role="gridcell">
            <input aria-label={`${props.name} input`} />
          </div>
        </div>
        {props.children}
      </div>
    </div>
  );
}

function setup() {
  const log = vi.fn<Log>();
  const appKeys = vi.fn();
  const [enabled, setEnabled] = createSignal(true);
  const view = render(() => (
    <div role="presentation" on:keydown={(e) => appKeys(e.key)}>
      <HotkeyGrid name="A" log={log} enabled={enabled()} />
      <HotkeyGrid name="B" log={log} redo>
        <div role="row">
          <div role="gridcell" data-dg-detail>
            <div tabindex="-1" role="note">
              Panel text
            </div>
            <HotkeyGrid name="Inner" log={log} />
          </div>
        </div>
      </HotkeyGrid>
    </div>
  ));
  return { view, log, appKeys, setEnabled, cell: (name: string) => screen.getByText(`${name} cell`), calls: () => log.mock.calls.map(([e]) => e) };
}
const down = { key: 'ArrowDown', code: 'ArrowDown' };

describe('solid-hotkeys contract', () => {
  it('a key in one grid fires only that grid', () => {
    const { cell, calls } = setup();
    fireEvent.keyDown(cell('A'), down);
    fireEvent.keyDown(cell('B'), { key: ' ', code: 'Space' });
    expect(calls()).toEqual(['A:down', 'B:toggle']);
  });

  it('a key in a nested grid stays there, also one that only the outer grid uses', () => {
    const { cell, calls } = setup();
    fireEvent.keyDown(cell('Inner'), down);
    fireEvent.keyDown(cell('Inner'), { key: 'y', code: 'KeyY', ctrlKey: true });
    expect(calls()).toEqual(['Inner:down']);
    fireEvent.keyDown(cell('B'), { key: 'y', code: 'KeyY', ctrlKey: true });
    expect(calls()).toEqual(['Inner:down', 'B:redo']);
  });

  it("leaves keys from plain content in a grid's own detail panel to the panel", () => {
    const { calls } = setup();
    fireEvent.keyDown(screen.getByText('Panel text'), down);
    expect(calls()).toEqual([]);
  });

  it('ignores keys typed into an input', () => {
    const { calls } = setup();
    fireEvent.keyDown(screen.getByLabelText('A input'), down);
    fireEvent.keyDown(screen.getByLabelText('A input'), { key: ' ', code: 'Space' });
    expect(calls()).toEqual([]);
  });

  it('matches modifiers exactly', () => {
    const { cell, calls } = setup();
    fireEvent.keyDown(cell('A'), { key: 'z', code: 'KeyZ', ctrlKey: true, metaKey: true });
    fireEvent.keyDown(cell('A'), { key: 'z', code: 'KeyZ', ctrlKey: true, shiftKey: true });
    expect(calls()).toEqual([]);
    fireEvent.keyDown(cell('A'), { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(calls()).toEqual(['A:undo']);
  });

  it('matches Shift+/', () => {
    const { cell, calls } = setup();
    fireEvent.keyDown(cell('A'), { key: '?', code: 'Slash', shiftKey: true });
    expect(calls()).toEqual(['A:help']);
  });

  it('turns off and on again', () => {
    const { cell, calls, setEnabled } = setup();
    setEnabled(false);
    fireEvent.keyDown(cell('A'), down);
    expect(calls()).toEqual([]);
    setEnabled(true);
    fireEvent.keyDown(cell('A'), down);
    expect(calls()).toEqual(['A:down']);
  });

  it('never stops an app key handler above the grid', () => {
    const { cell, appKeys } = setup();
    fireEvent.keyDown(cell('A'), down);
    expect(appKeys).toHaveBeenCalledWith('ArrowDown');
  });

  it('stops listening once unmounted, and several grids cause no conflict warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { view, log } = setup();
    const grid = screen.getByRole('grid', { name: 'A' });
    view.unmount();
    document.body.append(grid);
    fireEvent.keyDown(grid, down);
    grid.remove();
    expect(log).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('formats shortcuts for display the same as core 0.47 does in React', () => {
    for (const platform of ['mac', 'windows'] as const) {
      expect(KEYS.map((k) => formatForDisplay(k, { platform }))).toEqual(REACT_047[platform]);
    }
  });
});

// Recorded from React's @tanstack/hotkeys 0.47.0.
const KEYS = ['Mod+Shift+Z', 'Mod+C', 'Alt+ArrowDown', 'Shift+/', 'Mod+Shift+L', 'Delete', 'Space', 'Alt+Enter'] as Parameters<
  typeof formatForDisplay
>[0][];
const REACT_047 = {
  mac: ['⇧ ⌘ Z', '⌘ C', '⌥ ↓', '⇧ /', '⇧ ⌘ L', '⌦', '␣', '⌥ ↵'],
  windows: ['Ctrl+Shift+Z', 'Ctrl+C', 'Alt+↓', 'Shift+/', 'Ctrl+Shift+L', '⌦', '␣', 'Alt+↵'],
};
