import { createEffect, createSignal, onCleanup } from 'solid-js';
import type { ElementRef } from '../../components/GridContext';

export interface StickyStacks {
  top: number;
  bottom: number;
}

/**
 * Heights of the sticky blocks at the top (header, pinned top rows) and bottom
 * (pinned bottom rows, totals) of the scroll element, measured because borders
 * and header rows make them differ from a multiple of the row height.
 */
export function useStickyStacks(scrollRef: ElementRef<HTMLElement>, deps: () => unknown): StickyStacks {
  const [size, setSize] = createSignal<StickyStacks>(
    { top: 0, bottom: 0 },
    { equals: (a, b) => a.top === b.top && a.bottom === b.bottom },
  );
  createEffect(() => {
    deps();
    const el = scrollRef.current;
    if (!el) return;
    const find = (side: string) => el.querySelector<HTMLElement>(`:scope > [data-dg-sticky="${side}"]`);
    const measure = () => void setSize({ top: find('top')?.offsetHeight ?? 0, bottom: find('bottom')?.offsetHeight ?? 0 });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    for (const side of ['top', 'bottom']) {
      const node = find(side);
      if (node) observer.observe(node);
    }
    onCleanup(() => observer.disconnect());
  });
  return {
    get top() {
      return size().top;
    },
    get bottom() {
      return size().bottom;
    },
  };
}
