import { createMemo, For, Show } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridPaginationApi } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { IconChevronRight } from '../../components/Icons';

const DEFAULT_SIZES = [10, 25, 50, 100];
const button = 'inline-flex h-7 w-7 items-center justify-center rounded-dg hover:bg-dg-hover disabled:pointer-events-none disabled:opacity-40';

/** Chevrons point the way pages go, so they flip in right-to-left layouts. */
function Chevron(props: { back?: boolean; double?: boolean }) {
  const One = () => <IconChevronRight width={14} height={14} class={props.back ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'} />;
  return (
    <span aria-hidden="true" class={props.double ? 'flex -space-x-2' : 'flex'}>
      <One />
      <Show when={props.double}>
        <One />
      </Show>
    </span>
  );
}

/** The pager bar under the grid (`pagination`): page size, the rows shown, the page, and the page buttons. */
export function Pager<TData extends RowData>() {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  const t = () => grid.locale;

  const Bar = (props: { page: GridPaginationApi }) => {
    const size = createMemo(() => props.page.pageSize);
    const sizes = createMemo(() => {
      const offered = ui.props.pageSizeOptions ?? DEFAULT_SIZES;
      return offered.includes(size()) ? offered : [...offered, size()].sort((a, b) => a - b);
    });
    const range = () => {
      const { pageIndex, pageSize, rowCount } = props.page;
      const before = pageIndex * pageSize;
      // While a server page loads there are no rows yet: show the range it will have.
      const loading = !grid.rows.length && grid.data.isFetching;
      const shown = loading ? Math.min(pageSize, Math.max(0, (rowCount ?? Infinity) - before)) : grid.rows.length;
      return t().pageRange(shown ? before + 1 : 0, before + shown, rowCount);
    };
    const goTo = (pageIndex: number) => props.page.setPagination({ pageIndex });
    return (
      <nav
        aria-label={t().pagination}
        class={`flex flex-wrap items-center justify-end gap-x-4 gap-y-1 border-t border-dg-border px-2 py-1 text-xs ${ui.classNames.pager ?? ''}`}
      >
        <label class="flex items-center gap-2">
          <span>{t().rowsPerPage}</span>
          <select
            class="h-7 rounded-dg border border-dg-input-border bg-dg-input px-1"
            onChange={(e) => props.page.setPagination({ pageSize: Number(e.currentTarget.value) })}
          >
            <For each={sizes()}>
              {(n) => (
                <option value={n} selected={n === size()}>
                  {n}
                </option>
              )}
            </For>
          </select>
        </label>
        <span>{range()}</span>
        <span>{t().pageStatus(props.page.pageIndex + 1, props.page.pageCount)}</span>
        <span class="flex items-center gap-0.5">
          <button type="button" class={button} aria-label={t().firstPage} title={t().firstPage} disabled={!props.page.canPreviousPage} onClick={() => goTo(0)}>
            <Chevron back double />
          </button>
          <button type="button" class={button} aria-label={t().previousPage} title={t().previousPage} disabled={!props.page.canPreviousPage} onClick={() => goTo(props.page.pageIndex - 1)}>
            <Chevron back />
          </button>
          <button type="button" class={button} aria-label={t().nextPage} title={t().nextPage} disabled={!props.page.canNextPage} onClick={() => goTo(props.page.pageIndex + 1)}>
            <Chevron />
          </button>
          <Show when={props.page.pageCount !== undefined}>
            <button type="button" class={button} aria-label={t().lastPage} title={t().lastPage} disabled={!props.page.canNextPage} onClick={() => goTo(props.page.pageCount! - 1)}>
              <Chevron double />
            </button>
          </Show>
        </span>
      </nav>
    );
  };

  return <Show when={grid.pagination}>{(page) => <Bar page={page()} />}</Show>;
}
