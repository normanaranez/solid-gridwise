import { renderHook } from '@solidjs/testing-library';
import { QueryClient, QueryClientProvider } from '@tanstack/solid-query';
import { Suspense, type ParentProps } from 'solid-js';
import { describe, expect, it, vi } from 'vitest';
import { createGridInfiniteQuery } from '../../src/solidQuery';
import type { FetchPage, FetchPageParams } from '../../src';
import { act, waitFor } from '../helpers/hooks';

describe('createGridInfiniteQuery', () => {
  it('passes each page its pageIndex, also when React Query refetches every page', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = (props: ParentProps) => <QueryClientProvider client={client}>{props.children}</QueryClientProvider>;
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: [{ id: String(p.pageIndex) }], nextCursor: { after: p.pageIndex } }));
    const { result } = renderHook(() => createGridInfiniteQuery<{ id: string }>(() => ({ queryKey: ['t'], fetchPage })), { wrapper });
    await waitFor(() => expect(result.dataSource.rows).toHaveLength(1));
    act(() => result.dataSource.fetchNextPage());
    await waitFor(() => expect(result.dataSource.rows).toHaveLength(2));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1]);
    // A refetch reloads page 0 then page 1 again, with cursors rebuilt as new objects.
    act(() => result.dataSource.retry());
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(4));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1, 0, 1]);
  });

  // Solid only from here: what the adapter does about Solid Query's stores and Suspense.
  it('never suspends the app, and hands out the rows as the app made them', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const row = { id: 'a' };
    let suspended = 0;
    const Fallback = () => {
      suspended++;
      return <p>suspended</p>;
    };
    const wrapper = (props: ParentProps) => (
      <QueryClientProvider client={client}>
        <Suspense fallback={<Fallback />}>{props.children}</Suspense>
      </QueryClientProvider>
    );
    const { result } = renderHook(
      () => createGridInfiniteQuery<{ id: string }>(() => ({ queryKey: ['s'], fetchPage: async () => ({ rows: [row], nextCursor: null, totalCount: 1 }) })),
      { wrapper },
    );
    expect(result.dataSource).toMatchObject({ rows: [], isLoading: true });
    await waitFor(() => expect(result.dataSource.rows[0]).toBe(row));
    expect(result.dataSource).toMatchObject({ isLoading: false, hasNextPage: false, totalCount: 1 });
    expect(suspended).toBe(0);
  });

  it('a new sort loads its own first page', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = (props: ParentProps) => <QueryClientProvider client={client}>{props.children}</QueryClientProvider>;
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: [{ id: p.sorting[0]?.id ?? 'none' }], nextCursor: null }));
    const { result } = renderHook(() => createGridInfiniteQuery<{ id: string }>(() => ({ queryKey: ['q'], fetchPage })), { wrapper });
    await waitFor(() => expect(result.dataSource.rows).toEqual([{ id: 'none' }]));
    result.gridProps.onSortChange([{ id: 'name', desc: true }]);
    await waitFor(() => expect(result.dataSource.rows).toEqual([{ id: 'name' }]));
    expect(result.query.sorting).toEqual([{ id: 'name', desc: true }]);
  });

  it('reports a failed load, and retry loads again', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = (props: ParentProps) => <QueryClientProvider client={client}>{props.children}</QueryClientProvider>;
    const fetchPage = vi.fn(async () => ({ rows: [{ id: 'a' }], nextCursor: null })).mockRejectedValueOnce(new Error('down'));
    const { result } = renderHook(() => createGridInfiniteQuery<{ id: string }>(() => ({ queryKey: ['e'], fetchPage })), { wrapper });
    await waitFor(() => expect(result.dataSource.error).toEqual(new Error('down')));
    expect(result.dataSource.rows).toEqual([]);
    result.dataSource.retry();
    await waitFor(() => expect(result.dataSource.rows).toEqual([{ id: 'a' }]));
    expect(result.dataSource.error).toBeNull();
  });

  it('passes the page size on, and keeps pages for as long as staleTime says', async () => {
    const client = new QueryClient();
    const wrapper = (props: ParentProps) => <QueryClientProvider client={client}>{props.children}</QueryClientProvider>;
    const fetchPage = vi.fn<FetchPage<{ id: string }>>(async () => ({ rows: [{ id: 'a' }], nextCursor: null }));
    const mount = () => renderHook(() => createGridInfiniteQuery<{ id: string }>(() => ({ queryKey: ['k'], fetchPage, pageSize: 7, staleTime: Infinity })), { wrapper });
    const first = mount();
    await waitFor(() => expect(first.result.dataSource.rows).toHaveLength(1));
    first.cleanup();
    expect(mount().result.dataSource.rows).toEqual([{ id: 'a' }]);
    expect(fetchPage.mock.calls.map(([p]) => p.pageSize)).toEqual([7]);
  });
});
