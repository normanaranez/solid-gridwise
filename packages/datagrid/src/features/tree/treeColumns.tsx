import { untrack } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridColumnDef, TreeDataCommonOptions } from '../../types';
import { asShape, resolveColumnId, type ColumnDefShape } from '../../core/columns';
import { aggregate, exportOnly, leafDescendantsOf, SET_LEAF_READER, TREE_COLUMN_ID, type TreeModel } from '@gridwise/core';

/** Mutable holder so column accessors always read the latest tree. */
export interface TreeRef<TData> {
  current: TreeModel<TData> | null;
}

/** Reads `a.b.c` from an object, like TanStack's `accessorKey`. */
function readPath(row: unknown, key: string): unknown {
  let value: unknown = row;
  for (const part of key.split('.')) {
    if (value === null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

/**
 * Wraps every leaf column's accessor for tree data: filler rows (no data) read
 * as `undefined`, and columns with `meta.aggregation` show the aggregate of a
 * parent's leaf rows, so sorting, filtering and export all see the same value.
 */
export function wrapColumnsForTree<TData extends RowData>(
  defs: ReadonlyArray<GridColumnDef<TData>>,
  tree: TreeRef<TData>,
): GridColumnDef<TData>[] {
  const wrap = (shape: ColumnDefShape): ColumnDefShape => {
    if (shape.columns?.length) return { ...shape, columns: shape.columns.map(wrap) };
    const { accessorFn, accessorKey } = shape;
    if (typeof accessorFn !== 'function' && typeof accessorKey !== 'string') return shape;
    const read = (row: TData, index: number): unknown =>
      typeof accessorFn === 'function'
        ? (accessorFn as (row: TData, index: number) => unknown)(row, index)
        : readPath(row, accessorKey as string);
    const base = (row: TData, index: number): unknown => (tree.current?.fillers.has(row) ? undefined : read(row, index));
    const agg = shape.meta?.aggregation;
    // Editable columns get a leaf reader that sees edits (set by the edit overlay).
    let leafRead = base;
    const wrapped = (row: TData, index: number): unknown => {
      const model = tree.current;
      if (agg && model && (model.children.get(row)?.length ?? 0) > 0) {
        return aggregate(agg, leafDescendantsOf(model, row).map((leaf) => leafRead(leaf, 0)));
      }
      return base(row, index);
    };
    if (agg) {
      (wrapped as typeof wrapped & { [SET_LEAF_READER]?: unknown })[SET_LEAF_READER] = (fn: (row: TData, index: number) => unknown) => {
        leafRead = fn;
      };
    }
    const next: ColumnDefShape = { ...shape, id: resolveColumnId(shape), accessorFn: wrapped };
    delete next.accessorKey;
    return next;
  };
  return defs.map((def) => wrap(asShape(def)) as unknown as GridColumnDef<TData>);
}

/** The automatic tree column: indentation, expand button and the row's label. */
export function createTreeColumn<TData extends RowData>(
  getOptions: () => TreeDataCommonOptions<TData>['column'],
  header: string,
  labelOf: (row: TData) => string,
  tree: TreeRef<TData>,
): GridColumnDef<TData> {
  const shape: ColumnDefShape = {
    id: TREE_COLUMN_ID,
    header,
    accessorFn: (row: TData) => labelOf(row),
    // Untracked: an inline `treeData` is a new object each time, and must not rebuild the column model.
    size: untrack(getOptions)?.size ?? 260,
    minSize: untrack(getOptions)?.minSize ?? 120,
    // Phase 4.10 adds React's TreeCell here (indentation, expand button, child count); it needs the grid's context.
    meta: {
      label: header,
      filterType: 'text',
      // Exports show the hierarchy with indentation; copied names have none.
      exportValue: exportOnly(
        (value: unknown, row: unknown) => `${'    '.repeat(tree.current?.depth.get(row as TData) ?? 0)}${String(value ?? '')}`,
      ),
    },
  };
  return shape as unknown as GridColumnDef<TData>;
}
