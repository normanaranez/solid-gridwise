import { createMemo, type JSX } from 'solid-js';
import type { Cell, CellContext, RowData } from '@tanstack/solid-table';
import type { GridFeatures } from '../../core/features';

/**
 * A stand-in for an object that TanStack replaces when the data changes. It is the same object for the cell's whole
 * life and reads the current one, so `({ row }) => …` can destructure it without the cell being rendered again.
 */
function live<T extends object>(current: () => T, overrides: Partial<Record<PropertyKey, () => unknown>> = {}): T {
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

/**
 * Renders a column's `cell` (docs/DECISIONS.md S7). The function is called once with one context object: reads inside
 * its JSX update in place, and reads in its body run it again only when that value changes.
 */
export function CellContent<TData extends RowData>(props: { cell: Cell<GridFeatures, TData> }): JSX.Element {
  const cell = () => props.cell;
  const value = createMemo(() => cell().getValue());
  const original = createMemo(() => cell().row.original);
  const row = live(() => cell().row, { original });
  const context = live(() => cell().getContext(), {
    row: () => row,
    getValue: () => value,
    renderValue: () => value,
  }) as CellContext<GridFeatures, TData, unknown>;
  // Its own memo: reading it through `cell()` below would render the cell again for every new row object.
  const template = createMemo(() => cell().column.columnDef.cell);
  const content = (): JSX.Element => {
    const current = template();
    return typeof current === 'function' ? (current as (c: typeof context) => JSX.Element)(context) : (current as JSX.Element);
  };
  return <>{content()}</>;
}
