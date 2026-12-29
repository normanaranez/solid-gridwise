import { createEffect, createMemo, ErrorBoundary, on, onMount, type JSX } from 'solid-js';

interface CellErrorBoundaryProps {
  fallback: JSX.Element;
  onError?: (error: unknown) => void;
  /** Changing the key (e.g. the cell value) retries rendering. */
  resetKey?: unknown;
  children: JSX.Element;
}

/** Catches errors thrown by a custom cell renderer so one cell can't crash the grid. */
export function CellErrorBoundary(props: CellErrorBoundaryProps): JSX.Element {
  const Failed = (failed: { error: unknown; reset: () => void }) => {
    // On mount, so an error is reported once and never while rendering on a server, as React's componentDidCatch.
    onMount(() => props.onError?.(failed.error));
    // A memo, so only a different key retries, not every update that reads the same one.
    const resetKey = createMemo(() => props.resetKey);
    createEffect(on(resetKey, () => failed.reset(), { defer: true }));
    return props.fallback;
  };
  return <ErrorBoundary fallback={(error, reset) => <Failed error={error} reset={reset} />}>{props.children}</ErrorBoundary>;
}
