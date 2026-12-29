import { createEffect, createMemo, on } from 'solid-js';
import { createVirtualizer, measureElement } from '@tanstack/solid-virtual';
import type { ElementRef } from '../../components/GridContext';

export interface GridVirtualizerOptions {
  /** Null until the grid is in the page (docs/DECISIONS.md S15). */
  scrollRef: ElementRef<HTMLDivElement>;
  rowCount: number;
  rowHeight: number;
  getRowHeight?: (index: number) => number;
  /** The same function until the rows change: a new one makes the virtualizer measure every row again. */
  getRowKey: (index: number) => string;
  dynamicRowHeight: boolean;
  overscan: number;
  /** Widths of the unpinned (center) columns, in display order. */
  centerColumnSizes: number[];
  startPinnedWidth: number;
  endPinnedWidth: number;
  columnOverscan: number;
  isRtl: boolean;
  /** Header height, so scrolled-to rows are not hidden under the sticky header. */
  headerHeight: number;
  /** Height of the sticky stack at the bottom (pinned bottom rows, totals), so scrolled-to rows stay clear of it. */
  footerHeight?: number;
}

/**
 * Row and column virtualizers. Pinned columns are rendered outside the column
 * virtualizer and never virtualized away; the virtualizer only sees the center
 * columns, padded by the pinned widths on each side. `options` is live.
 */
export function useGridVirtualizer(options: GridVirtualizerOptions) {
  const rowVirtualizer = createVirtualizer<HTMLDivElement, HTMLDivElement>({
    get count() {
      return options.rowCount;
    },
    getScrollElement: () => options.scrollRef.current,
    get estimateSize() {
      const height = options.rowHeight;
      return options.getRowHeight ?? (() => height);
    },
    get getItemKey() {
      return options.getRowKey;
    },
    get overscan() {
      return options.overscan;
    },
    get scrollPaddingStart() {
      return options.headerHeight;
    },
    get scrollPaddingEnd() {
      return options.footerHeight ?? 0;
    },
    initialRect: { width: 1024, height: 600 },
    get measureElement() {
      return options.dynamicRowHeight ? (el: HTMLDivElement) => el.getBoundingClientRect().height : measureElement;
    },
  });

  const columnVirtualizer = createVirtualizer<HTMLDivElement, HTMLDivElement>({
    horizontal: true,
    get count() {
      return options.centerColumnSizes.length;
    },
    getScrollElement: () => options.scrollRef.current,
    get estimateSize() {
      const sizes = options.centerColumnSizes;
      return (i: number) => sizes[i] ?? 150;
    },
    get overscan() {
      return options.columnOverscan;
    },
    get paddingStart() {
      return options.startPinnedWidth;
    },
    get paddingEnd() {
      return options.endPinnedWidth;
    },
    get isRtl() {
      return options.isRtl;
    },
    initialRect: { width: 1024, height: 600 },
  });

  // Column widths change on resize: re-measure the horizontal virtualizer.
  const sizeKey = createMemo(() => [options.startPinnedWidth, options.endPinnedWidth, ...options.centerColumnSizes].join(','));
  createEffect(on(sizeKey, () => columnVirtualizer.measure()));

  createEffect(
    on([() => options.rowHeight, () => options.dynamicRowHeight], ([, dynamic]) => {
      if (!dynamic) rowVirtualizer.measure();
    }),
  );

  return { rowVirtualizer, columnVirtualizer };
}
