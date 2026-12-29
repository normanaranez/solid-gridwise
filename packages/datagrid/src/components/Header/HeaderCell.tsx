import { createMemo, Show, type JSX } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { GridHeader } from '../../types';
import { useGridUi } from '../GridContext';
import { px } from '../px';
import { HeaderContent } from './HeaderContent';
import { SortIndicator } from '../../features/sort/SortIndicator';
import { isRenamable, isSystemColumn } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

export interface HeaderCellProps<TData extends RowData> {
  header: GridHeader<TData>;
  /** Number of header rows this cell spans (leaf columns span the remaining rows). */
  rowSpan: number;
}

/**
 * One header. Its buttons and menus arrive with their groups in Phase 4: moving, resizing and renaming (4.2), the filter
 * (4.3) and the column menu (4.5).
 */
export function HeaderCell<TData extends RowData>(props: HeaderCellProps<TData>) {
  const ui = useGridUi<TData>();
  // A header keeps its column for life; only the objects around it are replaced.
  const id = props.header.column.id;
  const isSystem = isSystemColumn(id);
  const column = () => props.header.column;
  const isGroup = createMemo(() => props.header.subHeaders.length > 0 || column().columns.length > 0);
  const headerAlign = createMemo(() => ui.grid.actions.getAlign(id).headerAlign);
  const headerBg = () => column().columnDef.meta?.headerBgColor;
  const renamed = createMemo(() => isRenamable(ui.grid.getColumnInfo(id)) && !!ui.grid.config.columnLabels?.[id]);
  const sorted = createMemo(() => column().getIsSorted());
  const canSort = createMemo(() => !isGroup() && column().getCanSort());
  const multiSort = createMemo(() => ui.grid.config.sorting.length > 1);
  const ariaColIndex = () => ui.layout.ariaColIndex.get(props.header.getLeafHeaders()[0]?.column.id ?? id);

  const onClick = (e: MouseEvent) => {
    if (!canSort()) return;
    column().getToggleSortingHandler()?.(e);
  };
  const onKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (e) => {
    if (e.target !== e.currentTarget || e.defaultPrevented) return;
    if (e.key === 'Enter' && canSort()) {
      e.preventDefault();
      column().toggleSorting(undefined, e.shiftKey);
    }
  };

  // Spanning rows: grow upwards over the placeholders above (painted on top of them, as `relative` comes later).
  const span = (): JSX.CSSProperties =>
    props.rowSpan > 1 ? { height: px(ui.headerHeight * props.rowSpan), 'margin-top': px(-ui.headerHeight * (props.rowSpan - 1)) } : {};

  return (
    <div
      role="columnheader"
      tabIndex={0}
      aria-roledescription={isSystem ? undefined : ui.grid.locale.columnHeaderRoleDescription}
      aria-colindex={ariaColIndex()}
      aria-colspan={isGroup() ? props.header.colSpan : undefined}
      aria-sort={sorted() === 'asc' ? 'ascending' : sorted() === 'desc' ? 'descending' : canSort() ? 'none' : undefined}
      data-col-id={id}
      data-header-group={isGroup() || undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      class={`dg-cell group/header relative flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header text-dg-header-text select-none ${canSort() ? 'cursor-pointer' : ''} ${ui.classNames.headerCell ?? ''}`}
      style={{
        ...span(),
        width: px(props.header.getSize()),
        'font-weight': 'var(--dg-header-font-weight)',
        'background-color': headerBg() || undefined,
      }}
    >
      <div class={`flex min-w-0 flex-1 items-center gap-1 ${justify[headerAlign()]}`}>
        <span class={`truncate ${textAlign[headerAlign()]}`}>
          <Show when={renamed()} fallback={<HeaderContent header={props.header} />}>
            {ui.grid.getLabel(id)}
          </Show>
        </span>
        <SortIndicator direction={sorted()} index={column().getSortIndex()} multi={multiSort()} />
      </div>
    </div>
  );
}

export function PlaceholderHeaderCell(props: { width: number }) {
  return <div aria-hidden="true" class="h-full shrink-0 border-e border-dg-border bg-dg-header" style={{ width: px(props.width) }} />;
}
