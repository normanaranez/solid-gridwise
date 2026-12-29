import { createMemo, createSignal, createUniqueId, For, onCleanup, Show } from 'solid-js';
import { CollisionPriority, CollisionType, type CollisionDetector, type Draggable } from '@dnd-kit/abstract';
import { DragDropManager, type DragEndEvent } from '@dnd-kit/dom';
import { DragDropProvider, DragOverlay, useDroppable } from '@dnd-kit/solid';
import { useSortable } from '@dnd-kit/solid/sortable';
import { useGridUi } from '../../components/GridContext';
import { IconClose, IconGroup } from '../../components/Icons';
import { px } from '../../components/px';
import { draggedRect, nearestCenter, SORTABLE_PLUGINS } from '../dnd/columnDrag';
import type { DndAnnouncerOptions } from '../dnd/DndAnnouncer';
import { DndLiveRegion } from '../dnd/DndLiveRegion';
import { dndPlugins, focusAfterKeyboardDrag, sensors } from '../dnd/HeaderDndContext';

export const GROUP_PANEL_ID = '__group_panel__';

/** Class strings and icon sizes for each `groupPanelSize`; `small` is the original look. */
const SIZES = {
  small: { text: 'text-xs', chip: 'gap-1 px-2 py-0.5', button: 'px-1.5 py-0.5', icon: 12, lead: 14 },
  medium: { text: 'text-sm', chip: 'gap-1.5 px-2.5 py-1', button: 'px-2 py-1', icon: 14, lead: 16 },
  large: { text: 'text-base', chip: 'gap-1.5 px-3 py-1.5', button: 'px-2.5 py-1.5', icon: 16, lead: 18 },
} as const;
type SizeClasses = (typeof SIZES)[keyof typeof SIZES];

/** `dg-group-chip` (styles.css) tints a chip with the theme's text colour, so it stands out in every theme. */
const CHIP = 'dg-group-chip inline-flex items-center rounded-full border';

/** By keyboard there is no pointer to be over the panel: a lifted header moves among the columns only. */
const byPointer = (source: Draggable): boolean => !(source.manager?.dragOperation.activatorEvent instanceof KeyboardEvent);

/** The panel takes a header as soon as the pointer is over it, before any column does. */
const pointerOver: CollisionDetector = ({ dragOperation, droppable }) => {
  if (!droppable.shape?.containsPoint(dragOperation.position.current)) return null;
  return { id: droppable.id, value: 1, type: CollisionType.PointerIntersection, priority: CollisionPriority.Highest };
};

function GroupChip(props: {
  id: string;
  index: number;
  s: SizeClasses;
  collisionDetector: CollisionDetector;
  describedBy: string;
  onRemove: () => void;
}) {
  const { grid } = useGridUi();
  const { id } = props;
  const label = () => grid.getLabel(id);
  const sortable = useSortable({
    id,
    get index() {
      return props.index;
    },
    collisionDetector: props.collisionDetector,
    plugins: SORTABLE_PLUGINS,
  });
  const isDragging = createMemo(() => sortable.isDragging());
  const over = createMemo(() => sortable.isDropTarget() && !isDragging());
  return (
    <span ref={sortable.ref} data-dg-group-chip={id} class={`${CHIP} ${props.s.chip} ${isDragging() ? 'opacity-40' : ''} ${over() ? 'ring-2 ring-dg-accent' : ''}`}>
      <Show when={props.index > 0}>
        <span aria-hidden="true" class="text-dg-muted">
          ›
        </span>
      </Show>
      <span
        ref={sortable.handleRef}
        role="button"
        tabIndex={0}
        aria-disabled="false"
        aria-pressed={isDragging() || undefined}
        aria-roledescription={grid.locale.groupChipRoleDescription}
        aria-describedby={props.describedBy}
        class="cursor-grab touch-none rounded-dg"
      >
        {label()}
      </span>
      <button type="button" aria-label={`${grid.locale.ungroup} ${label()}`} class="rounded-full hover:text-dg-danger" onClick={() => props.onRemove()}>
        <IconClose width={props.s.icon} height={props.s.icon} />
      </button>
    </span>
  );
}

/**
 * "Group by" drop zone: drag a header here (it lands where it's dropped among the chips), or use the header menu.
 * Chips are sortable in their own drag context, by pointer or keyboard; one let go outside the panel is ungrouped.
 */
export function GroupPanel() {
  const ui = useGridUi();
  const { grid } = ui;
  const t = () => grid.locale;
  const grouping = createMemo(() => grid.config.grouping ?? []);
  const size = () => ui.props.groupPanelSize ?? 'small';
  const s = () => SIZES[size()];
  const uid = createUniqueId();
  const describedBy = `DndDescribedBy-${uid}`;
  let panel!: HTMLDivElement;
  // In the header's drag context: the chips' own starts below.
  const droppable = useDroppable({ id: GROUP_PANEL_ID, data: { target: 'group-panel' }, accept: byPointer, collisionDetector: pointerOver });
  const [outside, setOutside] = createSignal(false);
  const [announcement, setAnnouncement] = createSignal('');

  /** Whether the middle of the dragged title has left the panel. */
  const isOutside = (operation: Parameters<typeof draggedRect>[0]) => {
    const rect = draggedRect(operation, manager);
    if (!rect) return false;
    const box = panel.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    return x < box.left || x > box.right || y < box.top || y > box.bottom;
  };
  // Outside the panel nothing is under the chip, so no chip is marked and letting go removes it.
  const collision: CollisionDetector = (input) => (isOutside(manager.dragOperation) ? null : nearestCenter(input));

  const remove = (id: string) => grid.actions.setGrouping(grouping().filter((g) => g !== id));
  const label = (id: unknown) => grid.getLabel(String(id));
  const position = (id: unknown) => grouping().indexOf(String(id)) + 1;

  // The chip's own place counts as a move only once it has left it (docs/DECISIONS.md S12).
  let leftHome = false;
  const announcer: DndAnnouncerOptions = {
    announce: setAnnouncement,
    onDragStart: ({ operation }) => {
      leftHome = false;
      return t().groupChipPickedUp(label(operation.source?.id));
    },
    // The target is gone once the chip is outside, so this hears of that too.
    onDragOver: ({ operation: { source, target } }) => {
      if (!leftHome && target && target.id === source?.id) return undefined;
      leftHome = true;
      return target ? t().groupChipMoved(label(source?.id), position(target.id), grouping().length) : t().groupChipOutside(label(source?.id));
    },
    onDragEnd: ({ operation, canceled }) => {
      const name = label(operation.source?.id);
      if (canceled) return t().groupChipCancelled(name);
      if (isOutside(operation)) return t().groupChipRemoved(name);
      return operation.target ? t().groupChipDropped(name, position(operation.target.id), grouping().length) : t().groupChipCancelled(name);
    },
  };
  const plugins = dndPlugins(announcer);
  const manager = new DragDropManager({ sensors, plugins });
  onCleanup(() => manager.destroy());

  const onDragEnd = ({ canceled, operation }: DragEndEvent) => {
    setOutside(false);
    focusAfterKeyboardDrag(operation);
    const { source, target } = operation;
    if (canceled || !source) return;
    const id = String(source.id);
    if (isOutside(operation)) return remove(id);
    if (!target || target.id === id) return;
    const next = grouping().filter((g) => g !== id);
    next.splice(grouping().indexOf(String(target.id)), 0, id);
    grid.actions.setGrouping(next);
  };

  return (
    <div
      ref={(el) => {
        panel = el;
        droppable.ref(el);
      }}
      role="region"
      aria-label={t().groupBy}
      data-dg-group-panel=""
      data-dg-size={size()}
      style={{ 'min-height': px(ui.props.groupPanelHeight ?? 40) }}
      class={`flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 ${s().text} ${droppable.isDropTarget() ? 'bg-dg-range' : ''}`}
    >
      <IconGroup aria-hidden="true" width={s().lead} height={s().lead} class="shrink-0 text-dg-muted" />
      <Show when={grouping().length === 0}>
        <span class="text-dg-muted">{t().groupPanelPlaceholder}</span>
      </Show>
      <DragDropProvider
        manager={manager}
        sensors={sensors}
        plugins={plugins}
        onDragOver={({ operation }) => void setOutside(!operation.target)}
        onDragEnd={onDragEnd}
      >
        <For each={grouping()}>
          {(id, i) => <GroupChip id={id} index={i()} s={s()} collisionDetector={collision} describedBy={describedBy} onRemove={() => remove(id)} />}
        </For>
        <DndLiveRegion describedBy={describedBy} id={`DndLiveRegion-${uid}`} instructions={t().groupChipInstructions} announcement={announcement()} />
        <DragOverlay dropAnimation={null}>
          {(source) => (
            <span
              data-dg-group-chip-preview=""
              class={`inline-flex items-center rounded-full border bg-dg-menu shadow-dg-menu ${s().chip} ${s().text} ${outside() ? 'border-dg-danger text-dg-danger' : 'border-dg-border text-dg-text'}`}
            >
              <Show when={outside()}>
                <IconClose aria-hidden="true" width={s().icon} height={s().icon} />
              </Show>
              {label(source.id)}
            </span>
          )}
        </DragOverlay>
      </DragDropProvider>
      <Show when={grouping().length}>
        <span class="ms-auto flex gap-1">
          <button type="button" class={`rounded-dg hover:bg-dg-hover ${s().button}`} onClick={() => grid.table.toggleAllRowsExpanded(true)}>
            {t().expandAll}
          </button>
          <button type="button" class={`rounded-dg hover:bg-dg-hover ${s().button}`} onClick={() => grid.table.toggleAllRowsExpanded(false)}>
            {t().collapseAll}
          </button>
        </span>
      </Show>
    </div>
  );
}
