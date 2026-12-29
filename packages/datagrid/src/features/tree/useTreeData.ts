import { createEffect, createMemo, on, untrack, type Accessor } from 'solid-js';
import type { ExpandedState, RowData, Updater } from '@tanstack/solid-table';
import type { FilterItem, GridColumnDef, TreeDataOptions } from '../../types';
import {
  buildTree,
  defaultExpandedIds,
  filterTree,
  isColumnFilterValue,
  matchFilter,
  matchGlobal,
  type GridLocale,
  type TreeModel,
  type TreeSource,
  type VisibleTree,
} from '@gridwise/core';
import { asShape, resolveColumnId, type ColumnDefShape } from '../../core/columns';
import { createTreeColumn, wrapColumnsForTree, type TreeRef } from './treeColumns';

type TreeKind = 'path' | 'children' | 'parentId';

function kindOf<TData extends RowData>(tree: TreeDataOptions<TData> | undefined): TreeKind | null {
  if (!tree) return null;
  if (typeof tree.getDataPath === 'function') return 'path';
  if (typeof tree.getChildren === 'function') return 'children';
  if (typeof tree.getParentId === 'function') return 'parentId';
  return null;
}

/**
 * Step 1 (before the column model is built): adds the tree column and wraps the
 * other columns' accessors. Returns the columns to use and the shared tree ref.
 * `options` is read live, like a component's props.
 */
export function useTreeColumns<TData extends RowData>(options: {
  columns: ReadonlyArray<GridColumnDef<TData>>;
  treeData: TreeDataOptions<TData> | undefined;
  locale: GridLocale;
}) {
  const userColumns = createMemo(() => options.columns);
  const kind = createMemo(() => kindOf(options.treeData));
  const header = createMemo(() => options.treeData?.column?.header ?? options.locale.treeColumn);
  // `useTreeModel` replaces `current` with a getter over its model.
  const treeRef: TreeRef<TData> = { current: null };

  const columns = createMemo<ReadonlyArray<GridColumnDef<TData>>>(() => {
    if (!kind()) return userColumns();
    const labelOf = (row: TData): string => {
      const model = treeRef.current;
      if (model?.fillers.has(row)) return model.pathLabel.get(row) ?? '';
      const getLabel = untrack(() => options.treeData)?.getLabel;
      if (getLabel) return getLabel(row);
      return model?.pathLabel.get(row) ?? '';
    };
    return [
      createTreeColumn<TData>(() => options.treeData?.column, header(), labelOf, treeRef),
      ...wrapColumnsForTree(userColumns(), treeRef),
    ];
  });

  return { columns, kind, treeRef };
}

export interface TreeState<TData> {
  model: TreeModel<TData>;
  visible: VisibleTree<TData>;
  /** Row id of any node, including filler rows. */
  idOf: (row: TData) => string;
  nodeById: Map<string, TData>;
  allIds: string[];
}

/**
 * Step 2 (once the rows are known): builds the tree, filters it on the client,
 * assigns ids and opens the default-expanded rows. `params` is read live, like a component's props.
 */
export function useTreeModel<TData extends RowData>(params: {
  kind: TreeKind | null;
  data: readonly TData[];
  treeData: TreeDataOptions<TData> | undefined;
  treeRef: TreeRef<TData>;
  getRowId: (row: TData, index: number) => string;
  columns: ReadonlyArray<GridColumnDef<TData>>;
  /** Filter on the client (false when the server filters). */
  clientFiltering: boolean;
  columnFilters: FilterItem[];
  globalFilter: string;
  setExpanded: (updater: Updater<ExpandedState>) => void;
}): Accessor<TreeState<TData> | null> {
  // Read when used, never a dependency: inline options are new objects each time.
  const optionsNow = () => untrack(() => params.treeData);
  const getRowId = (row: TData, index: number) => untrack(() => params.getRowId)(row, index);

  const model = createMemo(() => {
    const kind = params.kind;
    if (!kind) return null;
    const opts = optionsNow();
    let source: TreeSource<TData>;
    if (kind === 'path' && opts?.getDataPath) {
      const get = opts.getDataPath;
      source = { kind: 'path', getDataPath: (row) => get(row) };
    } else if (kind === 'children' && opts?.getChildren) {
      const get = opts.getChildren;
      source = { kind: 'children', getChildren: (row) => get(row) };
    } else if (kind === 'parentId' && opts?.getParentId) {
      const get = opts.getParentId;
      source = { kind: 'parentId', getParentId: (row) => get(row), getRowId: (row, i) => getRowId(row, i) };
    } else return null;
    return buildTree(params.data, source, () => Object.freeze({}) as TData);
  });
  // The column accessors read the model through this, so they never see an older one.
  Object.defineProperty(params.treeRef, 'current', { get: model });

  // Ids: fillers get a path-based id; real rows use getRowId with their index among siblings.
  const ids = createMemo(() => {
    const map = new Map<TData, string>();
    const byId = new Map<string, TData>();
    const m = model();
    if (!m) return { map, byId, all: [] as string[] };
    const assign = (list: readonly TData[]) =>
      list.forEach((node, i) => {
        const id = m.fillerIds.get(node) ?? getRowId(node, i);
        map.set(node, id);
        byId.set(id, node);
        assign(m.children.get(node) ?? []);
      });
    assign(m.roots);
    return { map, byId, all: m.all.map((n) => map.get(n) ?? '') };
  });

  // Getters for client-side filtering: every leaf column with an accessor.
  const getters = createMemo(() => {
    const out: { id: string; get: (row: TData) => unknown; global: boolean }[] = [];
    const walk = (defs: ReadonlyArray<ColumnDefShape>) =>
      defs.forEach((d) => {
        if (d.columns?.length) walk(d.columns);
        else if (typeof d.accessorFn === 'function') {
          const fn = d.accessorFn as (row: TData, index: number) => unknown;
          out.push({ id: resolveColumnId(d), get: (row) => fn(row, 0), global: d.enableGlobalFilter !== false });
        }
      });
    walk(params.columns.map(asShape));
    return out;
  });

  const excludeChildren = createMemo(() => params.treeData?.excludeChildrenWhenFiltering ?? false);
  const visible = createMemo<VisibleTree<TData> | null>(() => {
    const m = model();
    if (!m) return null;
    const filters = params.clientFiltering ? params.columnFilters.filter((f) => isColumnFilterValue(f.value)) : [];
    const search = params.clientFiltering ? params.globalFilter.trim() : '';
    if (!filters.length && !search) return { roots: m.roots, children: m.children };
    const read = getters();
    const byId = new Map(read.map((g) => [g.id, g.get]));
    const matches = (row: TData) =>
      filters.every((f) => {
        const get = byId.get(f.id);
        return !get || !isColumnFilterValue(f.value) || matchFilter(get(row), f.value);
      }) && (!search || read.some((g) => g.global && matchGlobal(g.get(row), search)));
    return filterTree(m, matches, excludeChildren());
  });

  // Open the default-expanded rows the first time each parent appears; after
  // that the user's own expand/collapse choices are kept across data updates.
  // An effect: it runs before the browser paints, and never on the server.
  const seen = new Set<string>();
  createEffect(
    on([model, ids], ([m, { map }]) => {
      if (!m) return;
      const opts = params.treeData;
      const idOf = (row: TData) => map.get(row) ?? '';
      const open = defaultExpandedIds(m, idOf, opts?.defaultExpanded ?? 0, opts?.isOpenByDefault).filter((id) => !seen.has(id));
      for (const node of m.all) if (m.children.get(node)?.length) seen.add(idOf(node));
      if (open.length) {
        params.setExpanded((prev) => (prev === true ? prev : { ...prev, ...Object.fromEntries(open.map((id) => [id, true])) }));
      }
    }),
  );

  return createMemo(() => {
    const m = model();
    const v = visible();
    const { map, byId, all } = ids();
    if (!m || !v) return null;
    return { model: m, visible: v, idOf: (row: TData) => map.get(row) ?? '', nodeById: byId, allIds: all };
  });
}
