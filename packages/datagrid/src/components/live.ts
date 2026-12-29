/**
 * A stand-in for an object that TanStack replaces when the data changes. It is the same object for its owner's whole
 * life and reads the current one, so `({ row }) => …` can destructure it without being rendered again.
 */
export function live<T extends object>(current: () => T, overrides: Partial<Record<PropertyKey, () => unknown>> = {}): T {
  return new Proxy(current(), {
    get(_, key) {
      const override = overrides[key];
      if (override) return override();
      const value: unknown = Reflect.get(current(), key);
      // Methods look the object up again when called, so a destructured one stays current too.
      if (typeof value !== 'function') return value;
      return (...args: unknown[]) => (Reflect.get(current(), key) as (...a: unknown[]) => unknown).apply(current(), args);
    },
    has: (_, key) => Reflect.has(current(), key),
  });
}
