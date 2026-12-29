// Solid-only: React covers its hook through the features that warn.
import { createRoot, createSignal } from 'solid-js';
import { resetWarnings } from '@gridwise/core';
import { useWarnOnce } from '../../src/core/warnOnce';

it('warns once, when the condition starts to hold', () => {
  resetWarnings();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const [wrong, setWrong] = createSignal(false);
  const dispose = createRoot((d) => {
    useWarnOnce(wrong, () => 'pass getRowId');
    return d;
  });
  expect(warn).not.toHaveBeenCalled();
  setWrong(true);
  setWrong(false);
  setWrong(true);
  expect(warn).toHaveBeenCalledTimes(1);
  expect(String(warn.mock.calls[0]?.[0])).toContain('pass getRowId');
  dispose();
  warn.mockRestore();
});
