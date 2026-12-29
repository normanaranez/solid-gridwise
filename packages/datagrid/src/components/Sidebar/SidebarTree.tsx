import { createEffect, createMemo, For, Show } from 'solid-js';
import { useSortable } from '@dnd-kit/solid/sortable';
import { getLeafIds, toSearchText, type ColumnNode } from '@gridwise/core';
import type { Align, PinSide } from '../../types';
import { ById } from '../ById';
import { useGridUi } from '../GridContext';
import { acceptsSibling, nearestCenter, SORTABLE_PLUGINS } from '../../features/dnd/columnDrag';
import { ColumnDndContext, useDndDescribedBy } from '../../features/dnd/HeaderDndContext';
import { IconAlignCenter, IconAlignLeft, IconAlignRight, IconGrip, IconGroup } from '../Icons';

function TriStateCheckbox(props: { checked: boolean; indeterminate: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  let box!: HTMLInputElement;
  createEffect(() => (box.indeterminate = props.indeterminate));
  return (
    <input
      ref={box}
      type="checkbox"
      class="size-4 accent-[var(--dg-accent)]"
      aria-label={props.label}
      checked={props.checked}
      disabled={props.disabled}
      aria-checked={props.indeterminate ? 'mixed' : props.checked}
      onChange={() => {
        props.onChange();
        // The browser has flipped the box already: show the state again, which the change may not have reached (S17).
        box.checked = props.checked;
        box.indeterminate = props.indeterminate;
      }}
    />
  );
}

const ALIGNS: Align[] = ['left', 'center', 'right'];
const alignIcons = { left: IconAlignLeft, center: IconAlignCenter, right: IconAlignRight };

function TreeItem(props: { node: ColumnNode; index: number; dragDisabled: boolean }) {
  const ui = useGridUi();
  const { grid } = ui;
  const t = () => grid.locale;
  const id = props.node.id;
  const meta = () => grid.getColumnInfo(id)?.meta;
  const label = () => grid.getLabel(id);
  const leaves = createMemo(() => getLeafIds(props.node));
  const visibleCount = createMemo(() => leaves().filter((leaf) => grid.config.columnVisibility[leaf] !== false).length);
  const isGroup = createMemo(() => props.node.children.length > 0);
  const pinSide = () => grid.actions.getPinSide(id) || '';
  const currentAlign = createMemo(() => {
    const align = grid.actions.getAlign(id);
    return isGroup() ? align.headerAlign : align.align;
  });
  const grouping = () => grid.config.grouping ?? [];
  const grouped = createMemo(() => grouping().includes(id));
  const groupLabel = () => (grouped() ? `${t().ungroup} ${label()}` : t().groupByColumn(label()));
  const disabled = createMemo(() => props.dragDisabled || !grid.actions.canMoveColumn(id));
  const sortable = useSortable({
    id,
    get index() {
      return props.index;
    },
    get group() {
      return props.node.parentId ?? 'root';
    },
    get disabled() {
      return disabled();
    },
    get data() {
      return { parentId: props.node.parentId, kind: 'sidebar' as const };
    },
    get accept() {
      return acceptsSibling(props.node.parentId);
    },
    collisionDetector: nearestCenter,
    plugins: SORTABLE_PLUGINS,
  });
  const describedBy = useDndDescribedBy();
  const isDragging = createMemo(() => sortable.isDragging());
  const over = createMemo(() => sortable.isDropTarget() && !isDragging());

  return (
    <li ref={sortable.ref} style={{ opacity: isDragging() ? 0.5 : 1 }} class="flex flex-col" aria-label={label()}>
      <div class={`flex items-center gap-1.5 rounded-dg px-1 py-1 hover:bg-dg-hover ${over() ? 'ring-1 ring-dg-accent' : ''}`}>
        <button
          ref={sortable.handleRef}
          type="button"
          class="cursor-grab rounded p-0.5 text-dg-muted disabled:cursor-default disabled:opacity-30"
          aria-label={t().dragColumn(label())}
          disabled={disabled()}
          role="button"
          tabIndex={0}
          aria-disabled={disabled()}
          aria-pressed={isDragging() || undefined}
          aria-roledescription={t().columnItemRoleDescription}
          aria-describedby={describedBy}
        >
          <IconGrip />
        </button>
        <TriStateCheckbox
          label={t().showColumn(label())}
          checked={visibleCount() === leaves().length}
          indeterminate={visibleCount() > 0 && visibleCount() < leaves().length}
          disabled={meta()?.hideable === false}
          onChange={() => grid.actions.setVisibility([id], visibleCount() !== leaves().length)}
        />
        <span class={`flex-1 truncate ${isGroup() ? 'font-semibold' : ''}`}>{label()}</span>
        <Show when={props.node.parentId === null && meta()?.pinnable !== false}>
          <select
            aria-label={`${t().pin} ${label()}`}
            class="h-6 rounded-dg border border-dg-input-border bg-dg-input px-1 text-xs"
            // Longer texts in other languages would squeeze the column's name out.
            style={{ 'max-width': '96px' }}
            value={pinSide()}
            onChange={(e) => {
              grid.actions.pinColumn(id, (e.currentTarget.value || false) as PinSide | false);
              e.currentTarget.value = pinSide();
            }}
          >
            <option value="">{t().unpin}</option>
            <option value="left">{t().pinLeft}</option>
            <option value="right">{t().pinRight}</option>
          </select>
        </Show>
        <Show when={!isGroup() && grid.groupingEnabled && ui.props.showGroupPanel}>
          <button
            type="button"
            aria-label={groupLabel()}
            aria-pressed={grouped()}
            title={groupLabel()}
            onClick={() => grid.actions.setGrouping(grouped() ? grouping().filter((g) => g !== id) : [...grouping(), id])}
            class={`rounded p-0.5 ${grouped() ? 'text-dg-accent' : 'text-dg-muted'}`}
          >
            <IconGroup />
          </button>
        </Show>
        <div role="radiogroup" aria-label={`${isGroup() ? t().headerAlignment : t().cellAlignment} ${label()}`} class="flex">
          <For each={ALIGNS}>
            {(a) => {
              const Icon = alignIcons[a];
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={currentAlign() === a}
                  aria-label={a === 'left' ? t().alignLeft : a === 'center' ? t().alignCenter : t().alignRight}
                  onClick={() => grid.actions.setAlign(id, isGroup() ? 'header' : 'cell', a)}
                  class={`rounded p-0.5 ${currentAlign() === a ? 'text-dg-accent' : 'text-dg-muted'}`}
                >
                  <Icon />
                </button>
              );
            }}
          </For>
        </div>
      </div>
      <Show when={isGroup()}>
        <TreeLevel nodes={props.node.children} parentId={id} dragDisabled={props.dragDisabled} />
      </Show>
    </li>
  );
}

function TreeLevel(props: { nodes: ColumnNode[]; parentId: string | null; dragDisabled: boolean }) {
  const indexes = createMemo(() => new Map(props.nodes.map((n, i) => [n.id, i])));
  return (
    <ul class={props.parentId ? 'ms-5 border-s border-dg-border ps-1' : ''} role="group">
      <ById each={props.nodes}>{(node, id) => <TreeItem node={node()} index={indexes().get(id) ?? 0} dragDisabled={props.dragDisabled} />}</ById>
    </ul>
  );
}

function filterTree(nodes: ColumnNode[], match: (id: string) => boolean): ColumnNode[] {
  return nodes.flatMap((n) => {
    const children = filterTree(n.children, match);
    return match(n.id) || children.length ? [{ ...n, children: match(n.id) ? n.children : children }] : [];
  });
}

/** Column tree with visibility, pinning, alignment and drag-to-reorder (same rules as the header). */
export function SidebarTree(props: { search: string }) {
  const { grid } = useGridUi();
  const q = createMemo(() => toSearchText(props.search.trim()));
  const nodes = createMemo(() => (q() ? filterTree(grid.columnTree, (id) => toSearchText(grid.getLabel(id)).includes(q())) : grid.columnTree));
  return (
    <ColumnDndContext axis="vertical" onMove={(activeId, overId) => grid.actions.moveColumn(activeId, overId)} getLabel={grid.getLabel}>
      <TreeLevel nodes={nodes()} parentId={null} dragDisabled={!!q()} />
    </ColumnDndContext>
  );
}
