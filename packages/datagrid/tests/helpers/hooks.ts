import { createRoot, createSignal, mergeProps } from 'solid-js';

export { waitFor } from '@solidjs/testing-library';

/**
 * React Testing Library's `renderHook` for a Solid primitive, so a twin keeps React's assertions. The primitive runs
 * once; `props` is a live object like a component's, so pass it on with getters or `mergeProps`, never spread it.
 */
export function renderHook<R, P extends object = object>(use: (props: P) => R, options: { initialProps?: P } = {}) {
  const [props, setProps] = createSignal((options.initialProps ?? {}) as P);
  const { api, dispose } = createRoot((dispose) => ({ api: use(mergeProps(props) as P), dispose }));
  roots.add(dispose);
  return {
    /** React's `result.current`: here always the same object, with live members. */
    result: { current: api },
    rerender: (next: P) => void setProps(() => next),
    unmount: () => {
      roots.delete(dispose);
      dispose();
    },
  };
}
const roots = new Set<() => void>();
afterEach(() => {
  for (const dispose of roots) dispose();
  roots.clear();
});

/** React flushes renders and effects in `act`. Solid has already done so when a write returns. */
export function act(run: () => Promise<unknown>): Promise<void>;
export function act(run: () => unknown): void;
export function act(run: () => unknown): void | Promise<void> {
  const result = run();
  if (result instanceof Promise) return result.then(async () => void (await Promise.resolve()));
}

