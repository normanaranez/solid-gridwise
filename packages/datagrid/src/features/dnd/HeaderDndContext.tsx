import { createContext, createSignal, createUniqueId, onCleanup, useContext, type JSX } from 'solid-js';
import { RestrictToHorizontalAxis, RestrictToVerticalAxis } from '@dnd-kit/abstract/modifiers';
import { Accessibility, defaultPreset, DragDropManager, PointerActivationConstraints, type DragEndEvent } from '@dnd-kit/dom';
import { DragDropProvider, DragOverlay, KeyboardSensor, PointerSensor } from '@dnd-kit/solid';
import { useGridUi } from '../../components/GridContext';
import { draggedRect, getDragData, type DropRect } from './columnDrag';
import { DndLiveRegion } from './DndLiveRegion';
import { DndAnnouncer, type DndAnnouncerOptions } from './DndAnnouncer';

/** How the grid's drags start and move: by pointer after 6 px, or by keyboard. */
export const sensors = [
  PointerSensor.configure({ activationConstraints: [new PointerActivationConstraints.Distance({ value: 6 })] }),
  KeyboardSensor.configure({
    // Enter is reserved for sorting on headers; Space picks a column up.
    keyboardCodes: {
      start: ['Space'],
      cancel: ['Escape'],
      end: ['Space', 'Enter'],
      up: ['ArrowUp'],
      down: ['ArrowDown'],
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
    },
  }),
];

/** dnd-kit's plugins, with the grid's announcer in place of its own. */
export const dndPlugins = (announcer: DndAnnouncerOptions) => [
  ...defaultPreset.plugins.filter((plugin) => plugin !== Accessibility),
  DndAnnouncer.configure(announcer),
];

/**
 * Gives a dragged item focus back after a keyboard drag, as in React: the arrow keys also move the grid's focused cell,
 * and moving the item in the page takes its focus. dnd-kit does it itself only after a drop animation.
 */
export function focusAfterKeyboardDrag({ source, activatorEvent }: DragEndEvent['operation']): void {
  const element = source?.handle ?? source?.element;
  if (!(activatorEvent instanceof KeyboardEvent) || !(element instanceof HTMLElement)) return;
  requestAnimationFrame(() => {
    if (document.activeElement !== element) element.focus();
  });
}

const DescribedBy = createContext<string>();

/** The id of the drag instructions, for a draggable's `aria-describedby`. */
export const useDndDescribedBy = (): string | undefined => useContext(DescribedBy);

/**
 * dnd-kit context for reordering columns. `onMove` applies the move rules and
 * returns false when a drop is not allowed (e.g. into another parent).
 */
export function ColumnDndContext(props: {
  children: JSX.Element;
  /** `dropRect` is where the dragged item was let go, for drop zones that care where. */
  onMove: (activeId: string, overId: string, dropRect?: DropRect | null) => boolean;
  getLabel: (id: string) => string;
  axis: 'horizontal' | 'vertical' | 'free';
}) {
  const ui = useGridUi();
  const t = () => ui.grid.locale;
  const label = (id: unknown) => props.getLabel(String(id));
  const uid = createUniqueId();
  const describedBy = `DndDescribedBy-${uid}`;
  const [announcement, setAnnouncement] = createSignal('');

  // dnd-kit reports the dragged column as its own drop target right after the start. Said aloud, that would replace
  // "Picked up"; coming back to it later is announced.
  let leftHome = false;
  const announcer: DndAnnouncerOptions = {
    announce: setAnnouncement,
    onDragStart: ({ operation }) => {
      leftHome = false;
      return t().columnDragPickedUp(label(operation.source?.id));
    },
    onDragOver: ({ operation: { source, target } }) => {
      if (!leftHome && target && target.id === source?.id) return undefined;
      leftHome = true;
      const name = label(source?.id);
      if (!target) return t().columnDragNoTarget(name);
      const over = getDragData(target.data);
      if (!over) return t().columnDragOverGroupPanel(name);
      return over.parentId === getDragData(source?.data)?.parentId ? t().columnDragOver(name, label(target.id)) : t().columnDragOutsideGroup(name);
    },
    onDragEnd: ({ operation: { source, target }, canceled }) => {
      const name = label(source?.id);
      if (canceled) return t().columnDragCancelled(name);
      if (!target) return t().columnDropCancelled;
      return getDragData(target.data) ? t().columnDropped(name, label(target.id)) : t().columnDroppedOnGroupPanel(name);
    },
  };
  const plugins = dndPlugins(announcer);

  // The provider makes a new manager whenever a prop it was built from changes, and the headers would keep the old one.
  const manager = new DragDropManager({ sensors, plugins });
  onCleanup(() => manager.destroy());

  const onDragEnd = ({ canceled, operation }: DragEndEvent) => {
    const { source, target } = operation;
    focusAfterKeyboardDrag(operation);
    if (canceled || !source || !target || source.id === target.id) return;
    props.onMove(String(source.id), String(target.id), draggedRect(operation, manager));
  };

  return (
    <DragDropProvider
      manager={manager}
      sensors={sensors}
      plugins={plugins}
      modifiers={props.axis === 'free' ? [] : [props.axis === 'horizontal' ? RestrictToHorizontalAxis : RestrictToVerticalAxis]}
      onDragEnd={onDragEnd}
    >
      <DescribedBy.Provider value={describedBy}>{props.children}</DescribedBy.Provider>
      <DndLiveRegion describedBy={describedBy} id={`DndLiveRegion-${uid}`} instructions={t().columnDragInstructions} announcement={announcement()} />
      <DragOverlay dropAnimation={null}>
        {(source) => <div class="rounded-dg bg-dg-menu px-3 py-1.5 font-semibold text-dg-text shadow-dg-menu">{label(source.id)}</div>}
      </DragOverlay>
    </DragDropProvider>
  );
}
