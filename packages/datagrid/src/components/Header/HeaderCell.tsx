import { createEffect, createMemo, createSignal, onCleanup, Show, type JSX } from 'solid-js';
import { useSortable } from '@dnd-kit/solid/sortable';
import type { RowData } from '@tanstack/solid-table';
import type { GridHeader } from '../../types';
import { useGridUi } from '../GridContext';
import { px } from '../px';
import { IconFilter, IconMenu } from '../Icons';
import { Popover } from '../Menu/Popover';
import { HeaderContent } from './HeaderContent';
import { HeaderMenu } from './HeaderMenu';
import { RenameInput } from './RenameInput';
import { acceptsSibling, nearestCenter, SORTABLE_PLUGINS } from '../../features/dnd/columnDrag';
import { useDndDescribedBy } from '../../features/dnd/HeaderDndContext';
import { ColumnFilter } from '../../features/filter/ColumnFilter';
import { ResizeHandle } from '../../features/resize/ResizeHandle';
import { SortIndicator } from '../../features/sort/SortIndicator';
import { isRenamable, isSystemColumn } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

export interface HeaderCellProps<TData extends RowData> {
  header: GridHeader<TData>;
  /** Number of header rows this cell spans (leaf columns span the remaining rows). */
  rowSpan: number;
}

/** One header. */
export function HeaderCell<TData extends RowData>(props: HeaderCellProps<TData>) {
  const ui = useGridUi<TData>();
  // A header keeps its column for life; only the objects around it are replaced.
  const id = props.header.column.id;
  const isSystem = isSystemColumn(id);
  const column = () => props.header.column;
  const isGroup = createMemo(() => props.header.subHeaders.length > 0 || column().columns.length > 0);
  const headerAlign = createMemo(() => ui.grid.actions.getAlign(id).headerAlign);
  const headerBg = () => column().columnDef.meta?.headerBgColor;
  const label = () => ui.grid.getLabel(id);
  const [renaming, setRenaming] = createSignal(false);
  const renamable = createMemo(() => isRenamable(ui.grid.getColumnInfo(id)));
  const canRename = () => !!ui.props.columnRenaming && renamable();
  const renamed = createMemo(() => renamable() && !!ui.grid.config.columnLabels?.[id]);
  const sorted = createMemo(() => column().getIsSorted());
  const canSort = createMemo(() => !isGroup() && column().getCanSort());
  const canFilter = createMemo(() => !isGroup() && !isSystem && column().getCanFilter());
  const filtered = createMemo(() => !isGroup() && column().getIsFiltered());
  const filterOpen = createMemo(() => ui.filterOpenFor === id);
  const filterLabel = () => `${ui.grid.locale.filter} ${label()}`;
  let filterButton: HTMLButtonElement | undefined;
  const [menuOpen, setMenuOpen] = createSignal(false);
  let menuButton: HTMLButtonElement | undefined;
  const multiSort = createMemo(() => ui.grid.config.sorting.length > 1);
  const ariaColIndex = () => ui.layout.ariaColIndex.get(props.header.getLeafHeaders()[0]?.column.id ?? id);

  // Sibling-group drag & drop is disabled while the column is locked or not movable.
  const dragDisabled = createMemo(() => !ui.grid.actions.canMoveColumn(id));
  const parentId = createMemo(() => ui.grid.columnIndex.get(id)?.parentId ?? null);
  const sortable = useSortable({
    id,
    get index() {
      return props.header.index;
    },
    get group() {
      return parentId() ?? 'root';
    },
    get disabled() {
      return dragDisabled() || isSystem;
    },
    get data() {
      return { parentId: parentId(), kind: 'header' as const };
    },
    get accept() {
      return acceptsSibling(parentId());
    },
    collisionDetector: nearestCenter,
    plugins: SORTABLE_PLUGINS,
  });
  const describedBy = useDndDescribedBy();
  const isDragging = createMemo(() => sortable.isDragging());
  const over = createMemo(() => sortable.isDropTarget() && !isDragging());

  // Enter on a lifted column sorts it before dnd-kit drops it, as in React, unless an arrow key has already moved focus
  // into the grid. dnd-kit takes the key on the document, so only a listener on the window comes first.
  let element: HTMLDivElement | undefined;
  createEffect(() => {
    if (!isDragging()) return;
    const sortOnDrop = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && e.target === element && canSort()) column().toggleSorting(undefined, e.shiftKey);
    };
    window.addEventListener('keydown', sortOnDrop, true);
    onCleanup(() => window.removeEventListener('keydown', sortOnDrop, true));
  });

  const onClick = (e: MouseEvent) => {
    if (!canSort()) return;
    column().getToggleSortingHandler()?.(e);
  };
  const onKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (e) => {
    if (e.target !== e.currentTarget) return;
    // Before `defaultPrevented`: in an editable grid the grid's own F2 has seen the key and leaves it to the header.
    if (e.key === 'F2' && canRename()) {
      e.preventDefault();
      setRenaming(true);
      return;
    }
    // dnd-kit's keyboard sensor has seen the key first (Space picks the column up).
    if (e.defaultPrevented || isDragging()) return;
    if (e.key === 'Enter' && canSort()) {
      e.preventDefault();
      column().toggleSorting(undefined, e.shiftKey);
    } else if (e.key === 'ArrowDown' && e.altKey && canFilter()) {
      e.preventDefault();
      ui.setFilterOpenFor(id);
    } else if ((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu') {
      e.preventDefault();
      setMenuOpen(true);
    }
  };

  // Spanning rows: grow upwards over the placeholders above (painted on top of them, as `relative` comes later).
  const span = (): JSX.CSSProperties =>
    props.rowSpan > 1 ? { height: px(ui.headerHeight * props.rowSpan), 'margin-top': px(-ui.headerHeight * (props.rowSpan - 1)) } : {};

  return (
    <div
      ref={(el) => {
        element = el;
        if (!isSystem) sortable.ref(el);
      }}
      role="columnheader"
      tabIndex={0}
      aria-roledescription={isSystem ? undefined : ui.grid.locale.columnHeaderRoleDescription}
      aria-describedby={isSystem ? undefined : describedBy}
      aria-disabled={isSystem ? undefined : dragDisabled()}
      aria-colindex={ariaColIndex()}
      aria-colspan={isGroup() ? props.header.colSpan : undefined}
      aria-sort={sorted() === 'asc' ? 'ascending' : sorted() === 'desc' ? 'descending' : canSort() ? 'none' : undefined}
      data-col-id={id}
      data-header-group={isGroup() || undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => {
        if (isSystem) return;
        e.preventDefault();
        setMenuOpen(true);
      }}
      class={`dg-cell group/header relative flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header text-dg-header-text select-none ${canSort() ? 'cursor-pointer' : ''} ${over() ? 'bg-dg-hover' : ''} ${ui.classNames.headerCell ?? ''}`}
      style={{
        ...span(),
        width: px(props.header.getSize()),
        opacity: isDragging() ? 0.5 : 1,
        'font-weight': 'var(--dg-header-font-weight)',
        // While a column is dragged over it, the hover colour marks the drop target.
        'background-color': (!over() && headerBg()) || undefined,
      }}
    >
      <Show when={over()}>
        <span aria-hidden="true" class="absolute inset-y-1 start-0 w-0.5 rounded bg-dg-accent" />
      </Show>
      <div class={`flex min-w-0 flex-1 items-center gap-1 ${justify[headerAlign()]}`}>
        <Show
          when={renaming()}
          fallback={
            <span class={`truncate ${textAlign[headerAlign()]}`}>
              <Show when={renamed()} fallback={<HeaderContent header={props.header} />}>
                {label()}
              </Show>
            </span>
          }
        >
          <RenameInput id={id} onClose={() => setRenaming(false)} />
        </Show>
        <SortIndicator direction={sorted()} index={column().getSortIndex()} multi={multiSort()} />
      </div>
      <Show when={filtered()}>
        <span class="shrink-0 text-dg-accent" role="img" aria-label={ui.grid.locale.activeFilters}>
          <IconFilter fill="currentColor" width={12} height={12} />
        </span>
      </Show>
      <Show when={!renaming() && !isSystem}>
        <span
          class={`absolute inset-y-0 end-1.5 flex items-center gap-0.5 bg-dg-header ps-1 opacity-0 group-hover/header:opacity-100 focus-within:opacity-100 ${menuOpen() || filterOpen() ? 'opacity-100' : ''}`}
          style={{ 'background-color': headerBg() }}
        >
          <Show when={canFilter()}>
            <button
              ref={filterButton}
              type="button"
              aria-label={filterLabel()}
              aria-haspopup="dialog"
              aria-expanded={filterOpen()}
              onKeyDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                ui.setFilterOpenFor(filterOpen() ? null : id);
              }}
              class={`rounded p-0.5 hover:bg-dg-hover ${filtered() ? 'text-dg-accent' : 'text-dg-muted'}`}
            >
              <IconFilter fill={filtered() ? 'currentColor' : 'none'} />
            </button>
          </Show>
          <button
            ref={menuButton}
            type="button"
            aria-label={ui.grid.locale.columnMenu(label())}
            aria-haspopup="menu"
            aria-expanded={menuOpen()}
            onKeyDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((o) => !o);
            }}
            class="rounded p-0.5 text-dg-muted hover:bg-dg-hover"
          >
            <IconMenu />
          </button>
        </span>
      </Show>
      <Show when={column().getCanResize() && !isSystem}>
        <ResizeHandle
          header={props.header}
          label={ui.grid.locale.resizeColumn(label())}
          onAutosize={() => ui.autosize(props.header.getLeafHeaders().map((h) => h.column.id))}
        />
      </Show>
      <Show when={menuOpen()}>
        <HeaderMenu
          column={column()}
          isGroup={isGroup()}
          anchor={menuButton ?? null}
          open
          onClose={() => setMenuOpen(false)}
          onRename={canRename() ? () => setRenaming(true) : undefined}
        />
      </Show>
      <Popover open={filterOpen()} anchor={filterButton ?? null} container={ui.portal} onClose={() => ui.setFilterOpenFor(null)} label={filterLabel()}>
        <ColumnFilter column={column()} />
      </Popover>
    </div>
  );
}

export function PlaceholderHeaderCell(props: { width: number }) {
  return <div aria-hidden="true" class="h-full shrink-0 border-e border-dg-border bg-dg-header" style={{ width: px(props.width) }} />;
}
