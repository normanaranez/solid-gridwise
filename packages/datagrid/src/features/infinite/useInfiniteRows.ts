import { createComputed, createEffect, createMemo, createSignal, on, onCleanup, untrack } from 'solid-js';
import { action } from '../../core/action';
import type { FetchPage, FilterItem, SortItem } from '../../types';
import { sameCursor, stableStringify } from '@gridwise/core';

export interface DataQuery {
  sorting: SortItem[];
  columnFilters: FilterItem[];
  globalFilter: string;
  grouping: string[];
}

const EMPTY_KEYS: string[] = [];

export type InfiniteStatus = 'idle' | 'loading' | 'loadingMore' | 'error' | 'success';

export interface InfiniteRowsState<TData> {
  rows: TData[];
  status: InfiniteStatus;
  error: unknown;
  hasNextPage: boolean;
  totalCount: number | undefined;
  /** Number of pages loaded so far. */
  pageCount: number;
}

export interface InfiniteRowsApi<TData> extends InfiniteRowsState<TData> {
  fetchNextPage: () => void;
  retry: () => void;
  refresh: () => void;
  isFetching: boolean;
}

/**
 * Loads pages from `fetchPage` on demand. Only one request is in flight at a
 * time; when the query (sort/filter/search) changes the in-flight request is
 * aborted and loading restarts from the first page. `options` is read live, like a component's props.
 */
export function useInfiniteRows<TData>(options: {
  fetchPage: FetchPage<TData> | undefined;
  pageSize: number;
  query: DataQuery;
  /** When false, nothing is fetched and the status stays 'idle'. Default true. */
  enabled?: boolean;
  /** Passed to `fetchPage` as `groupKeys`. Default []. */
  groupKeys?: string[];
  /** The error text when an empty page's `nextCursor` doesn't move (`locale.serverCursorStuck`). */
  stuckCursorMessage: string;
  /** Pagination: load only this page, replacing the rows, instead of appending pages as the user scrolls. */
  paged?: { pageIndex: number };
}): InfiniteRowsApi<TData> {
  const fetchPage = createMemo(() => ((options.enabled ?? true) ? options.fetchPage : undefined));
  const queryKey = createMemo(() => `${stableStringify(options.query)}|${options.pageSize}`);
  const pagedIndex = createMemo(() => options.paged?.pageIndex);
  const startsLoading = !!untrack(fetchPage);
  const [state, setState] = createSignal<InfiniteRowsState<TData>>({
    rows: [],
    status: startsLoading ? 'loading' : 'idle',
    error: null,
    hasNextPage: startsLoading,
    totalCount: undefined,
    pageCount: 0,
  });

  let cursor: unknown;
  let inFlight: AbortController | null = null;
  let generation = 0;
  // Pagination: the cursor that leads to each page, learnt from the page before it.
  const cursors = new Map<number, unknown>();

  const load = action((first: boolean) => {
    const fetcher = fetchPage();
    if (!fetcher) return;
    if (inFlight && !first) return; // prevent duplicate requests
    inFlight?.abort();
    const controller = new AbortController();
    inFlight = controller;
    const paged = pagedIndex();
    const gen = first ? ++generation : generation;
    if (first) cursor = undefined;
    if (paged !== undefined) cursor = cursors.get(paged);
    const index = paged ?? (first ? 0 : state().pageCount);
    setState((s) =>
      first
        ? // A new page keeps the known total, so the pager doesn't lose "of 3" and its Last button while it loads.
          { rows: [], status: 'loading', error: null, hasNextPage: true, totalCount: paged !== undefined ? s.totalCount : undefined, pageCount: 0 }
        : { ...s, status: 'loadingMore', error: null },
    );
    const q = options.query;
    const asked = cursor;
    fetcher({
      pageParam: asked,
      pageIndex: index,
      pageSize: options.pageSize,
      sorting: q.sorting,
      columnFilters: q.columnFilters,
      globalFilter: q.globalFilter,
      grouping: q.grouping,
      groupKeys: options.groupKeys ?? EMPTY_KEYS,
      signal: controller.signal,
    }).then(
      (result) => {
        if (controller.signal.aborted || gen !== generation) return;
        inFlight = null;
        if (paged !== undefined && result.nextCursor != null) cursors.set(paged + 1, result.nextCursor);
        // An empty page that points back at itself would be requested forever: show it as a failed load.
        if (paged === undefined && !first && !result.rows.length && result.nextCursor != null && sameCursor(result.nextCursor, asked)) {
          setState((s) => ({ ...s, status: 'error', error: new Error(options.stuckCursorMessage) }));
          return;
        }
        cursor = result.nextCursor ?? undefined;
        const hasNextPage = result.nextCursor !== null && result.nextCursor !== undefined;
        setState((s) => ({
          rows: s.rows.concat(result.rows),
          status: 'success',
          error: null,
          hasNextPage,
          totalCount: result.totalCount ?? s.totalCount,
          pageCount: s.pageCount + 1,
        }));
      },
      (error: unknown) => {
        if (controller.signal.aborted || gen !== generation) return;
        inFlight = null;
        setState((s) => ({ ...s, status: 'error', error }));
      },
    );
  });

  // Cursors belong to one query and one page size: with another they point into the wrong rows.
  createComputed(on(queryKey, () => cursors.clear(), { defer: true }));

  // First page, and a fresh first page whenever the query changes (with pagination, the page shown).
  createEffect(
    on([queryKey, fetchPage, pagedIndex], ([, fetcher]) => {
      if (!fetcher) return;
      load(true);
      onCleanup(() => {
        inFlight?.abort();
        inFlight = null;
      });
    }),
  );

  // One memo per member, so the rows keep their identity while only the status changes.
  const rows = createMemo(() => state().rows);
  const status = createMemo(() => state().status);

  return {
    get rows() {
      return rows();
    },
    get status() {
      return status();
    },
    get error() {
      return state().error;
    },
    get hasNextPage() {
      return state().hasNextPage;
    },
    get totalCount() {
      return state().totalCount;
    },
    get pageCount() {
      return state().pageCount;
    },
    get isFetching() {
      return status() === 'loading' || status() === 'loadingMore';
    },
    fetchNextPage: action(() => {
      const s = state();
      // Pages replace each other; the body's "near the end" check must not append the next one.
      if (pagedIndex() !== undefined || !s.hasNextPage || s.status === 'error' || inFlight) return;
      load(false);
    }),
    retry: action(() => load(state().pageCount === 0)),
    refresh: () => load(true),
  };
}
