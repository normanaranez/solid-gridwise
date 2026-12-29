import { batch, createComputed, createMemo, createSignal, createUniqueId, For, Index, Match, on, Show, Switch, untrack } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import {
  isColumnFilterValue,
  isFilterEmpty,
  normalizeFilter,
  stableStringify,
  type ColumnFilterValue,
  type DateFilterValue,
  type FilterJoin,
  type NumberFilterValue,
  type TextFilterValue,
} from '@gridwise/core';
import type { FilterType, GridColumn, GridColumnMeta } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { useLocale } from '../i18n/LocaleProvider';
import { joinConditions, splitConditions, type ConditionFilter } from './conditions';
import { DateFilter } from './filters/DateFilter';
import { NumberFilter } from './filters/NumberFilter';
import { SetFilter, type SetFilterOptions } from './filters/SetFilter';
import { TextFilter } from './filters/TextFilter';

export function getFilterType(meta: GridColumnMeta | undefined): FilterType {
  if (meta?.filterType) return meta.filterType;
  if (meta?.dataType === 'number') return 'number';
  if (meta?.dataType === 'date') return 'date';
  return 'text';
}

/** What the grid stores for a filter, as a key; the same for no filter and an unfinished one. */
const filterKey = (v: ColumnFilterValue | undefined) => stableStringify((v && normalizeFilter(v)) ?? '');

const DEFAULT_CONDITION = {
  text: { kind: 'text', op: 'contains' },
  number: { kind: 'number', op: 'equals' },
  date: { kind: 'date', op: 'on' },
} as const satisfies Record<string, ConditionFilter>;

/**
 * The filter editor for one column, chosen by `meta.filterType`. The grid stores only finished filters, so the editor
 * keeps what the user entered (a condition without its value) as a draft. `active: false` (a collapsed sidebar
 * section) drops the draft. A filter with several conditions shows one block for each.
 */
export function ColumnFilter<TData extends RowData>(props: { column: GridColumn<TData>; active?: boolean }) {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  const t = useLocale();
  const id = props.column.id;
  const type = createMemo(() => getFilterType(props.column.columnDef.meta));
  const label = () => grid.getLabel(id);
  const value = createMemo(() => {
    const raw = grid.config.columnFilters.find((f) => f.id === id)?.value;
    return isColumnFilterValue(raw) ? raw : undefined;
  });
  const onChange = (v: ColumnFilterValue | undefined) => grid.actions.setColumnFilter(id, v);

  const key = createMemo(() => filterKey(value()));
  const [draft, setDraft] = createSignal<{ value: ColumnFilterValue | undefined; sent: string } | null>(null);
  // Compared when the filter changes, not on every update: an app may apply its `config` prop later.
  createComputed(on(key, (k) => setDraft((d) => (d?.sent === k ? d : null)), { defer: true }));
  createComputed(() => {
    if (props.active === false) setDraft(null);
  });
  const shown = createMemo(() => {
    const d = draft();
    return d ? d.value : value();
  });
  const onEdit = (v: ColumnFilterValue | undefined) => {
    const sent = filterKey(v);
    // Compared with what was sent last: the app may not have applied it yet.
    const last = draft()?.sent ?? key();
    // Together, so the draft is there when the filter it was sent as arrives.
    batch(() => {
      setDraft({ value: v, sent });
      if (sent !== last) onChange(v);
    });
  };

  let root!: HTMLDivElement;
  const radioName = createUniqueId();
  /** The filter shown, when it can have conditions and is of this column's type. */
  const joined = createMemo(() => {
    const v = shown();
    return v && v.kind !== 'set' && v.kind === type() ? v : undefined;
  });
  const join = (): FilterJoin => (joined()?.join === 'or' ? 'or' : 'and');
  /** The conditions to show; undefined for one that isn't there yet. */
  const blocks = createMemo((): (ConditionFilter | undefined)[] => {
    const filter = joined();
    const conditions = filter ? splitConditions(filter) : [];
    // An app's own filterFn doesn't know a second condition. A server and tree data don't use it.
    const customFn = props.column.columnDef.filterFn !== 'grid' && !grid.table.options.manualFiltering;
    const offered = ui.props.filterConditions === 2 && !customFn && conditions.length === 1 && !isFilterEmpty(conditions[0]);
    return offered || !conditions.length ? [...conditions, undefined] : conditions;
  });
  const setCondition = (index: number, v: ConditionFilter | undefined) =>
    onEdit(joinConditions(blocks().flatMap((c, i) => (i === index ? (v ?? []) : (c ?? []))), join()));
  const setJoin = (next: FilterJoin) => {
    const kind = type();
    if (kind !== 'set') onEdit(joinConditions(blocks().map((c) => c ?? DEFAULT_CONDITION[kind]), next));
  };
  const removeCondition = (index: number) => {
    // Every block has one menu.
    root.querySelectorAll('select')[index - 1]?.focus();
    setCondition(index, undefined);
  };
  const Editor = (editor: { value: ConditionFilter | undefined; index: number; label: string }) => {
    const edit = (v: ConditionFilter | undefined) => setCondition(editor.index, v);
    return (
      <Switch>
        <Match when={type() === 'text'}>
          <TextFilter value={editor.value as TextFilterValue | undefined} onChange={edit} label={editor.label} />
        </Match>
        <Match when={type() === 'number'}>
          <NumberFilter value={editor.value as NumberFilterValue | undefined} onChange={edit} label={editor.label} />
        </Match>
        <Match when={type() === 'date'}>
          <DateFilter value={editor.value as DateFilterValue | undefined} onChange={edit} label={editor.label} presets={editor.index === 0} />
        </Match>
      </Switch>
    );
  };

  // The other columns' filters and the search, as a key: an editor that stays open (the sidebar's Filters tab) asks
  // for options again when they change, even if the row count doesn't.
  const others = () => grid.config.columnFilters.filter((f) => f.id !== id);
  const contextKey = createMemo(() => stableStringify([others(), grid.config.globalFilter]));
  const filterOptions = createMemo(() => props.column.columnDef.meta?.filterOptions);
  const loader = createMemo(() => ui.props.getFilterOptions);
  const isServer = createMemo(() => grid.data.isServer);
  const rowCount = createMemo(() => grid.rows.length);
  // Only these make new options, as in React. Anything else, such as this column's own filter, would load an open
  // server list again on each click and take the ticked checkbox away.
  const options = createMemo(
    on([type, filterOptions, loader, isServer, rowCount, contextKey], ([kind, fixed, load, server]): SetFilterOptions => {
      if (kind !== 'set') return [];
      if (fixed) return [...fixed];
      if (load && server) {
        const columnFilters = others();
        const { globalFilter } = grid.config;
        return (signal) => load(id, { signal, columnFilters, globalFilter });
      }
      const values = new Set<string>();
      for (const v of props.column.getFacetedUniqueValues().keys()) values.add(v === null || v === undefined ? '' : String(v));
      const { code } = untrack(t);
      return [...values].sort((a, b) => a.localeCompare(b, code));
    }),
  );
  const setValue = () => {
    const v = value();
    return v?.kind === 'set' ? v : undefined;
  };

  return (
    <div ref={root} class="flex w-64 flex-col gap-2 p-2">
      <Show when={type() !== 'set'} fallback={<SetFilter value={setValue()} onChange={onChange} label={label()} options={options()} />}>
        <Editor value={blocks()[0]} index={0} label={label()} />
        <Show when={blocks().length > 1}>
          <div role="radiogroup" aria-label={`${label()} ${t().filterJoin}`} class="flex gap-2 text-xs">
            <For each={['and', 'or'] as const}>
              {(j) => (
                <label class="flex items-center gap-1">
                  <input type="radio" name={radioName} checked={join() === j} onChange={() => setJoin(j)} />
                  {j === 'and' ? t().filterAnd : t().filterOr}
                </label>
              )}
            </For>
          </div>
        </Show>
        {/* By place, not by value: a condition is a new object with every key press, and its text box has to stay. */}
        <Index each={blocks().slice(1)}>
          {(condition, i) => {
            const name = () => `${label()} ${t().filterConditionNumber(i + 2)}`;
            return (
              <div role="group" aria-label={name()} class="flex flex-col gap-2">
                <Editor value={condition()} index={i + 1} label={name()} />
                <Show when={condition()}>
                  <div class="flex justify-end">
                    <button type="button" class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover" onClick={() => removeCondition(i + 1)}>
                      {t().filterRemoveCondition}
                    </button>
                  </div>
                </Show>
              </div>
            );
          }}
        </Index>
      </Show>
      <div class="flex justify-end">
        <button
          type="button"
          class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover disabled:opacity-40"
          disabled={!value()}
          onClick={() =>
            batch(() => {
              setDraft(null);
              onChange(undefined);
            })
          }
        >
          {t().clearFilter}
        </button>
      </div>
    </div>
  );
}
