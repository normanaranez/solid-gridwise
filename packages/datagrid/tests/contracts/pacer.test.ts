// Spike 5 (DECISIONS S14): solid-pacer at the waits React's grid uses.
import { createDebouncer, createThrottler } from '@tanstack/solid-pacer';
import { createRoot } from 'solid-js';

describe('solid-pacer contract', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it.each([200, 250, 300])('debounce %ims runs only the last call, after the wait', (wait) => {
    const fn = vi.fn();
    const [debouncer, dispose] = createRoot((d) => [createDebouncer(fn, { wait }), d]);
    debouncer.maybeExecute('a');
    vi.advanceTimersByTime(wait - 1);
    debouncer.maybeExecute('ab');
    vi.advanceTimersByTime(wait - 1);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn.mock.calls).toEqual([['ab']]);
    dispose();
  });

  it.each([16, 100])('throttle %ims runs the first call at once and one trailing call per window', (wait) => {
    const fn = vi.fn();
    const [throttler, dispose] = createRoot((d) => [createThrottler(fn, { wait }), d]);
    throttler.maybeExecute(1);
    throttler.maybeExecute(2);
    throttler.maybeExecute(3);
    expect(fn.mock.calls).toEqual([[1]]);
    vi.advanceTimersByTime(wait);
    expect(fn.mock.calls).toEqual([[1], [3]]);
    dispose();
  });

  it('cancel drops the pending call', () => {
    const fn = vi.fn();
    const [debouncer, dispose] = createRoot((d) => [createDebouncer(fn, { wait: 300 }), d]);
    debouncer.maybeExecute('a');
    debouncer.cancel();
    vi.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
    dispose();
  });

  it('drops pending calls when the owner goes away', () => {
    const fn = vi.fn();
    const [debouncer, dispose] = createRoot((d) => [createDebouncer(fn, { wait: 300 }), d]);
    debouncer.maybeExecute('a');
    dispose();
    vi.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
  });

  it('flushes on unmount when asked to, for the layout save', () => {
    const fn = vi.fn();
    const [debouncer, dispose] = createRoot((d) => [createDebouncer(fn, { wait: 300, onUnmount: (x) => x.flush() }), d]);
    debouncer.maybeExecute('layout');
    dispose();
    expect(fn.mock.calls).toEqual([['layout']]);
    vi.advanceTimersByTime(1000);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
