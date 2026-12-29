import { mergeProps } from 'solid-js';
import { createTable, type RowData, type SolidTable, type TableOptions } from '@tanstack/solid-table';
import type { GridFeatures } from './features';

/**
 * `createTable`, with state the adapter can't list (docs/DECISIONS.md S5).
 *
 * The adapter watches every key of `state` it can list, and on any change sets the table's options again. That wakes
 * everything that reads the table, whatever changed, and merges the options into a copy that grows each time. TanStack
 * itself looks each key up by name, so with keys that aren't enumerable a change reaches only what reads that key.
 *
 * `options.state` must be one object with getters for the life of the table.
 */
export function createGridTable<TData extends RowData>(options: TableOptions<GridFeatures, TData>): SolidTable<GridFeatures, TData> {
  const getters = Object.getOwnPropertyDescriptors(options.state ?? {});
  for (const getter of Object.values(getters)) getter.enumerable = false;
  const state = Object.defineProperties({}, getters);
  return createTable<GridFeatures, TData>(mergeProps(options, { state }) as TableOptions<GridFeatures, TData>);
}
