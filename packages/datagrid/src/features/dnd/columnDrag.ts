import { CollisionPriority, CollisionType, type CollisionDetector } from '@dnd-kit/abstract';
import { Feedback, type DragDropManager } from '@dnd-kit/dom';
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

type DragOperation = Pick<DragDropManager['dragOperation'], 'shape' | 'activatorEvent'>;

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

/**
 * Where the dragged title is. As in React, that is the small title under the pointer, not the whole item: a group in the
 * sidebar is several lines high. After an arrow key it is the item, which dnd-kit lines up with the target it chose.
 */
export function draggedRect({ shape, activatorEvent }: DragOperation, manager: DragDropManager | undefined): DropRect | null {
  if (!shape) return null;
  const { left, top, width, height } = shape.current.boundingRectangle;
  const title = activatorEvent instanceof KeyboardEvent ? null : manager?.registry.plugins.get(Feedback)?.overlay?.firstElementChild;
  return title instanceof HTMLElement ? { left, top, width: title.offsetWidth, height: title.offsetHeight } : { left, top, width, height };
}

/**
 * The column whose centre is nearest to the dragged title's. dnd-kit's own `closestCenter` prefers what the pointer is
 * over, so next to a wider or taller sibling a column would switch places sooner than in React (S12).
 */
export const nearestCenter: CollisionDetector = ({ dragOperation, droppable }) => {
  const rect = draggedRect(dragOperation, droppable.manager as DragDropManager | undefined);
  if (!rect || !droppable.shape) return null;
  const { x, y } = droppable.shape.center;
  return {
    id: droppable.id,
    value: 1 / (1 + Math.hypot(x - rect.left - rect.width / 2, y - rect.top - rect.height / 2)),
    type: CollisionType.Collision,
    priority: CollisionPriority.Normal,
  };
};

/** Without dnd-kit's `OptimisticSortingPlugin`, which moves elements that Solid owns (docs/DECISIONS.md S12). */
export const SORTABLE_PLUGINS = [SortableKeyboardPlugin];
