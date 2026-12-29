import { mergeProps } from 'solid-js';
import { createTable, type RowData, type SolidTable, type TableOptions } from '@tanstack/solid-table';
import type { GridFeatures } from './features';

/**
 * `createTable` with an options object that never grows (docs/DECISIONS.md S5).
 *
 * The adapter merges the previous options into the new ones on every state change, so an option that is `undefined`
 * is looked up in every older copy and one read doubles in cost with each update. The first merged object already
 * holds getters to the live options, so it is kept and returned every time.
 */
export function createGridTable<TData extends RowData>(options: TableOptions<GridFeatures, TData>): SolidTable<GridFeatures, TData> {
  type Options = TableOptions<GridFeatures, TData>;
  let merged: Options | undefined;
  return createTable<GridFeatures, TData>(
    mergeProps(options, {
      mergeOptions: (defaults: Options, next: Partial<Options>): Options => (merged ??= mergeProps(defaults, next) as Options),
    }) as Options,
  );
}
