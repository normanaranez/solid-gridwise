// No React twin: React's newer hotkeys core does this by itself (docs/DECISIONS.md S30).
import { fireEvent, render, screen, waitFor } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';
import { DataGrid, type HotkeysOptions } from '../../src';

const setup = (hotkeys?: HotkeysOptions) => {
  render(() => <DataGrid columns={[{ accessorKey: 'name', header: 'Name' }]} data={[{ id: 'a', name: 'Ada' }]} getRowId={(r) => r.id} height={300} hotkeys={hotkeys} />);
  return (init: KeyboardEventInit) => fireEvent.keyDown(screen.getByRole('grid'), init);
};
const dialog = () => screen.queryByRole('dialog');

describe('shortcuts with Shift and a symbol', () => {
  test.each([
    ['US', 'Slash'],
    ['German', 'Minus'],
    ['French', 'KeyM'],
  ])('? opens the shortcuts on a %s keyboard', async (_, code) => {
    const press = setup();
    press({ key: '?', code, shiftKey: true });
    await waitFor(() => expect(dialog()).toBeInTheDocument());
  });

  test('another symbol typed on the US ? key does not', async () => {
    const press = setup();
    press({ key: '_', code: 'Slash', shiftKey: true });
    await new Promise((r) => setTimeout(r, 30));
    expect(dialog()).toBeNull();
  });

  test('a layout without the symbol uses the place of the key', async () => {
    const press = setup();
    press({ key: ',', code: 'Slash', shiftKey: true });
    await waitFor(() => expect(dialog()).toBeInTheDocument());
  });

  test("an app's own Shift and symbol shortcut works too", async () => {
    const press = setup({ bindings: { help: 'Mod+Shift+;' } });
    press({ key: ':', code: 'Period', shiftKey: true, ctrlKey: true });
    await waitFor(() => expect(dialog()).toBeInTheDocument());
  });
});
