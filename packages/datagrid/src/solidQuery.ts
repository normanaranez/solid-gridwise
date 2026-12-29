/**
 * Solid Query adapter: drives the grid's infinite loading with
 * `useInfiniteQuery`, so pages are cached and shared like any other query.
 */
import { createMemo, createSignal } from 'solid-js';
import { unwrap } from 'solid-js/store';
import { isServer } from 'solid-js/web';
import { useInfiniteQuery, type QueryKey } from '@tanstack/solid-query';
import type { ExternalDataSource, FetchPage, FilterItem, SortItem } from './types';
import type { DataQuery } from './features/infinite/useInfiniteRows';
import { stableStringify } from '@gridwise/core';

/** Options for `createGridInfiniteQuery`. */
export interface UseGridInfiniteQueryOptions<TData> {
  /** Base query key. The grid's sort and filters are appended, so each combination is cached separately. */
  queryKey: QueryKey;
  /** Loads one page of rows; the same function the grid's `fetchPage` prop takes. */
  fetchPage: FetchPage<TData>;
  /** Rows per page. @default 100 */
  pageSize?: number;
  /** Solid Query `staleTime` for the pages. Default: Solid Query's own default. */
  staleTime?: number;
}

/** What `createGridInfiniteQuery` returns. */
export interface GridInfiniteQuery<TData> {
  /** Pass to `<DataGrid dataSource={...} />`. */
  dataSource: ExternalDataSource<TData>;
  /** Spread onto `<DataGrid>` so sort/filter changes refetch from page 1. */
  gridProps: {
    onSortChange: (sorting: SortItem[]) => void;
    onFilterChange: (filters: FilterItem[], globalFilter: string) => void;
  };
  /** The sort and filters the current query was made with. */
  query: DataQuery;
}

/**
 * Loads server rows for the grid with Solid Query's `useInfiniteQuery`. Pass `dataSource` and spread `gridProps`
 * onto `<DataGrid>`. The options are a function, so signals you read in it reach the query.
 */
export function createGridInfiniteQuery<TData>(options: () => UseGridInfiniteQueryOptions<TData>): GridInfiniteQuery<TData> {
  const [query, setQuery] = createSignal<DataQuery>({ sorting: [], columnFilters: [], globalFilter: '', grouping: [] });

  // Solid Query doesn't say which page a cursor is for, so remember it from the page that returned the cursor.
  const pageOfCursor = new Map<string, number>();
  const result = useInfiniteQuery(() => {
    const { queryKey, fetchPage, pageSize = 100, staleTime } = options();
    const asked = query();
    return {
      queryKey: [...queryKey, asked],
      queryFn: async ({ pageParam, signal }: { pageParam: unknown; signal: AbortSignal }) => {
        const pageIndex = pageParam === undefined ? 0 : (pageOfCursor.get(stableStringify(pageParam)) ?? 0);
        const page = await fetchPage({
          pageParam,
          pageIndex,
          pageSize,
          sorting: asked.sorting,
          columnFilters: asked.columnFilters,
          globalFilter: asked.globalFilter,
          grouping: asked.grouping,
          groupKeys: [],
          signal,
        });
        if (page.nextCursor != null) pageOfCursor.set(stableStringify(page.nextCursor), pageIndex + 1);
        return page;
      },
      initialPageParam: undefined as unknown,
      getNextPageParam: (last: { nextCursor?: unknown }) => (last.nextCursor === null ? undefined : last.nextCursor),
      // Solid Query would fetch while rendering on the server; the grid renders its loading state there, as in React.
      enabled: !isServer,
      ...(staleTime === undefined ? {} : { staleTime }),
    };
  });

  // Reading `data` before there is any suspends the app's nearest <Suspense>, so the status is checked first. It also
  // comes wrapped in a store: the grid needs the app's own row objects.
  const pages = createMemo(() => (result.isPending || result.isLoadingError ? undefined : unwrap(result.data)?.pages));
  const rows = createMemo(() => pages()?.flatMap((p) => p.rows) ?? []);

  return {
    dataSource: {
      get rows() {
        return rows();
      },
      get hasNextPage() {
        return result.hasNextPage;
      },
      get isFetching() {
        return isServer ? result.isPending : result.isFetching;
      },
      get isLoading() {
        return isServer ? result.isPending : result.isLoading;
      },
      get error() {
        return result.error;
      },
      fetchNextPage: () => {
        if (result.hasNextPage && !result.isFetchingNextPage) void result.fetchNextPage();
      },
      retry: () => void result.refetch(),
      get totalCount() {
        return pages()?.at(-1)?.totalCount;
      },
    },
    gridProps: {
      onSortChange: (sorting) => void setQuery((q) => ({ ...q, sorting })),
      onFilterChange: (columnFilters, globalFilter) => void setQuery((q) => ({ ...q, columnFilters, globalFilter })),
    },
    get query() {
      return query();
    },
  };
}
