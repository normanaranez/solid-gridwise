import { createComputed, createMemo, createSignal, on, Show } from 'solid-js';
import { createDebouncer } from '@tanstack/solid-pacer';
import type { RowData } from '@tanstack/solid-table';
import { dateOpNeedsValue, isColumnFilterValue, type ColumnFilterValue } from '@gridwise/core';
import type { GridColumn } from '../../types';
import { isSystemColumn } from '../../core/columns';
import { getFilterType } from '../../features/filter/ColumnFilter';
import { describeFilter } from '../../features/filter/FilterChips';
import { ById } from '../ById';
import { ControlledInput } from '../ControlledInput';
import { useGridUi } from '../GridContext';
import { IconFilter } from '../Icons';
import { px } from '../px';

function toText(v: ColumnFilterValue | undefined): string {
  if (!v) return '';
  if (v.kind === 'text') return v.value ?? '';
  if (v.kind === 'number') return v.value === undefined ? '' : String(v.value);
  if (v.kind === 'date') return (dateOpNeedsValue(v.op) && v.value) || '';
  return v.values.join(', ');
}

/** A compact filter input under each column header ("floating filter"). */
function FloatingFilter<TData extends RowData>(props: { column: GridColumn<TData> }) {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  const id = props.column.id;
  const type = createMemo(() => getFilterType(props.column.columnDef.meta));
  const value = createMemo(() => {
    const raw = grid.config.columnFilters.find((f) => f.id === id)?.value;
    return isColumnFilterValue(raw) ? raw : undefined;
  });
  const [text, setText] = createSignal(toText(value()));
  createComputed(on(value, (v) => setText(toText(v)), { defer: true }));

  /** The filter when it has several conditions. An input holds one: typing would erase the others. */
  const several = createMemo(() => {
    const v = value();
    return v && v.kind !== 'set' && v.more?.length ? v : undefined;
  });
  const commit = createDebouncer(
    (s: string) => {
      // Text typed before a filter with several conditions arrived would erase them.
      if (several()) return;
      const v = value();
      if (type() === 'number') {
        const n = s.trim() === '' ? undefined : Number(s);
        const op = v?.kind === 'number' ? v.op : 'equals';
        grid.actions.setColumnFilter(id, n === undefined ? undefined : { kind: 'number', op, value: n });
      } else if (type() === 'date') {
        grid.actions.setColumnFilter(id, s ? { kind: 'date', op: v?.kind === 'date' && dateOpNeedsValue(v.op) ? v.op : 'on', value: s } : undefined);
      } else {
        grid.actions.setColumnFilter(id, s ? { kind: 'text', op: v?.kind === 'text' ? v.op : 'contains', value: s } : undefined);
      }
    },
    { wait: 250 },
  );

  const label = () => `${grid.locale.filter} ${grid.getLabel(id)}`;
  const canFilter = createMemo(() => !isSystemColumn(id) && props.column.getCanFilter());
  const width = () => px(props.column.getSize());
  return (
    <Show
      when={canFilter()}
      fallback={<div role="gridcell" class="h-full shrink-0 border-e border-b border-dg-border bg-dg-header" style={{ width: width() }} />}
    >
      <div
        role="gridcell"
        class={`flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header px-1 ${ui.classNames.filterCell ?? ''}`}
        style={{ width: width() }}
      >
        <Show
          when={type() === 'set' || several()}
          fallback={
            <ControlledInput
              type={type() === 'number' ? 'number' : type() === 'date' ? 'date' : 'text'}
              aria-label={label()}
              value={text()}
              onInput={(s) => {
                setText(s);
                commit.maybeExecute(s);
              }}
              // Keeps Escape and the arrows from a grid this one is nested in.
              onKeyDown={(e) => e.stopPropagation()}
              class="h-6 w-full min-w-0 rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-dg-text outline-none focus-visible:border-dg-accent"
            />
          }
        >
          <button
            type="button"
            class="flex h-6 w-full items-center gap-1 truncate rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-start text-dg-muted"
            aria-label={label()}
            onClick={() => ui.setFilterOpenFor(id)}
          >
            <IconFilter />
            <span class="truncate">
              <Show when={several()} fallback={toText(value())}>
                {(filter) => describeFilter(filter(), grid.locale)}
              </Show>
            </span>
          </button>
        </Show>
      </div>
    </Show>
  );
}

export function FilterRow<TData extends RowData>() {
  const ui = useGridUi<TData>();
  return (
    <div role="row" aria-rowindex={ui.headerRowCount} class="flex" style={{ height: px(Math.max(32, ui.rowHeight)), width: px(ui.layout.totalWidth) }}>
      <Show when={ui.layout.start.length}>
        <div class="dg-pinned-start sticky start-0 z-20 flex" style={{ width: px(ui.layout.startWidth) }}>
          <ById each={ui.layout.start}>{(column) => <FloatingFilter column={column()} />}</ById>
        </div>
      </Show>
      <div class="flex" style={{ width: px(ui.layout.centerWidth) }}>
        <div aria-hidden="true" class="shrink-0" style={{ width: px(ui.layout.centerOffset) }} />
        <ById each={ui.layout.visibleCenter}>{(column) => <FloatingFilter column={column()} />}</ById>
      </div>
      <Show when={ui.layout.end.length}>
        <div class="dg-pinned-end sticky end-0 z-20 flex" style={{ width: px(ui.layout.endWidth) }}>
          <ById each={ui.layout.end}>{(column) => <FloatingFilter column={column()} />}</ById>
        </div>
      </Show>
    </div>
  );
}
