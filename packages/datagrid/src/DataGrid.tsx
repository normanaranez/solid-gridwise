// The Phase 1 grid: just enough to prove the table, virtualizer, cells, error boundary, server rendering and packaging
// together. Phase 4 replaces it with React's component and markup.
import { createMemo, createSignal, For, onMount, Show, type JSX } from 'solid-js';
import { createVirtualizer } from '@tanstack/solid-virtual';
import type { ColumnDef, RowData } from '@tanstack/solid-table';
import { CellContent } from './components/Body/CellContent';
import { CellErrorBoundary } from './components/Body/CellErrorBoundary';
import { createGridTable } from './core/createGridTable';
import { gridFeatures, type GridFeatures } from './core/features';

export type GridColumnDef<TData extends RowData, TValue = unknown> = ColumnDef<GridFeatures, TData, TValue>;

export interface DataGridProps<TData extends RowData> {
  data: TData[];
  columns: ReadonlyArray<GridColumnDef<TData>>;
  getRowId: (row: TData, index: number) => string;
  height?: number | string;
  'aria-label'?: string;
  /** Called when a custom cell throws. */
  onRenderError?: (error: unknown, info: { rowId: string; columnId: string }) => void;
}

const ROW_HEIGHT = 40;

export function DataGrid<TData extends RowData>(props: DataGridProps<TData>): JSX.Element {
  // Handed to the virtualizer on mount, not from the `ref`: a ref runs before the element is in the page, where it has
  // no window yet, and the virtualizer would never listen to its scrolling (docs/DECISIONS.md S15).
  let scrollerElement!: HTMLDivElement;
  const [scroller, setScroller] = createSignal<HTMLDivElement | null>(null);
  onMount(() => setScroller(scrollerElement));
  const table = createGridTable<TData>({
    features: gridFeatures,
    get data() {
      return props.data;
    },
    get columns() {
      return props.columns;
    },
    getRowId: (row, index) => props.getRowId(row, index),
  });
  const rows = createMemo(() => table.getRowModel().rows);
  const rowById = createMemo(() => new Map(rows().map((row, index) => [row.id, { row, index }])));
  const virtualizer = createVirtualizer<HTMLDivElement, HTMLDivElement>({
    get count() {
      return rows().length;
    },
    getScrollElement: scroller,
    estimateSize: () => ROW_HEIGHT,
    // Read through `rows()` so a new order changes the keys.
    get getItemKey() {
      const list = rows();
      return (index: number) => list[index]?.id ?? index;
    },
    overscan: 5,
    initialRect: { width: 1024, height: 600 },
  });
  // Ids, not row or item objects: <For> compares by reference (docs/DECISIONS.md S6).
  const visibleIds = createMemo(() => virtualizer.getVirtualItems().flatMap((item) => rows()[item.index]?.id ?? []));
  const columnIds = createMemo(() => table.getVisibleLeafColumns().map((column) => column.id));
  const height = () => (typeof props.height === 'number' ? `${props.height}px` : (props.height ?? '600px'));

  const GridRow = (rowProps: { id: string }) => {
    // The row can leave the data just before its element goes: keep the last one until then.
    const entry = createMemo<{ row: ReturnType<typeof rows>[number]; index: number }>(
      (previous) => rowById().get(rowProps.id) ?? previous,
      rowById().get(rowProps.id)!,
    );
    return (
      <div
        role="row"
        class="dg-row absolute flex w-full"
        data-row-id={rowProps.id}
        aria-rowindex={entry().index + 2}
        style={{ height: `${ROW_HEIGHT}px`, transform: `translateY(${entry().index * ROW_HEIGHT}px)` }}
      >
        <For each={columnIds()}>
          {(columnId) => {
            const cell = createMemo(() => entry().row.getAllCells().find((c) => c.column.id === columnId)!);
            const hasRenderer = () => typeof props.columns.find((c) => c.id === columnId || ('accessorKey' in c && c.accessorKey === columnId))?.cell === 'function';
            return (
              <div role="gridcell" class="dg-cell w-40" data-col-id={columnId}>
                <Show when={hasRenderer()} fallback={String(cell().getValue() ?? '')}>
                  <CellErrorBoundary
                    resetKey={cell().getValue()}
                    onError={(error) => props.onRenderError?.(error, { rowId: rowProps.id, columnId })}
                    fallback={
                      <span class="text-dg-danger" role="img" aria-label="Render error" title="Render error">
                        ⚠ Render error
                      </span>
                    }
                  >
                    <CellContent cell={cell()} />
                  </CellErrorBoundary>
                </Show>
              </div>
            );
          }}
        </For>
      </div>
    );
  };

  return (
    <div
      role="grid"
      class="dg-root"
      aria-label={props['aria-label']}
      aria-rowcount={rows().length + 1}
      aria-colcount={columnIds().length}
    >
      <div role="row" class="flex" aria-rowindex={1}>
        <For each={columnIds()}>
          {(columnId) => (
            <div role="columnheader" class="dg-cell w-40">
              <button type="button" onClick={() => table.getColumn(columnId)?.toggleSorting()}>
                {String(table.getColumn(columnId)?.columnDef.header ?? columnId)}
              </button>
            </div>
          )}
        </For>
      </div>
      <div ref={scrollerElement} role="presentation" style={{ height: height(), overflow: 'auto' }}>
        <div role="rowgroup" class="relative" style={{ height: `${virtualizer.getTotalSize()}px` }}>
          <For each={visibleIds()}>{(id) => <GridRow id={id} />}</For>
        </div>
      </div>
    </div>
  );
}
