import { SortableKeyboardPlugin } from '@dnd-kit/dom/sortable';

/** Where a dragged item was let go, for drop zones that care where. */
export interface DropRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ColumnDragData {
  parentId: string | null;
  kind: 'header' | 'sidebar';
}

/** The drag data of a column; `null` for other drop targets (the group-by panel). */
export function getDragData(data: unknown): ColumnDragData | null {
  if (typeof data !== 'object' || data === null || !('parentId' in data)) return null;
  return data as ColumnDragData;
}

/**
 * Only columns with the same parent as the dragged one are drop targets, so a wide group header snaps to its nearest
 * *sibling* instead of a child of some other group (which the move rules would then refuse).
 */
export const acceptsSibling = (parentId: string | null) => (source: { data: unknown }) => {
  const data = getDragData(source.data);
  return data !== null && data.parentId === parentId;
};

/** Without dnd-kit's `OptimisticSortingPlugin`, which moves elements that Solid owns (docs/DECISIONS.md S12). */
export const SORTABLE_PLUGINS = [SortableKeyboardPlugin];
