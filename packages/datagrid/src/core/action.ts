import { batch, untrack } from 'solid-js';

/**
 * A handler as React has them: calling it never subscribes the caller to what it reads, and everything it writes
 * arrives together.
 */
export function action<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  return (...args) => untrack(() => batch(() => fn(...args)));
}
