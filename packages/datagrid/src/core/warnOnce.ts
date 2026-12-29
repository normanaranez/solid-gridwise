import { createEffect } from 'solid-js';
import { warnOnce } from '@gridwise/core';

/** Logs the message once per page load while `condition` holds, in development only. */
export function useWarnOnce(condition: () => boolean, message: () => string): void {
  createEffect(() => {
    if (condition()) warnOnce(message());
  });
}
