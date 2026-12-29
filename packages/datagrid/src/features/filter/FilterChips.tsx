import { createMemo, Show } from 'solid-js';
import { dateFilterTexts, dateOpNeedsValue, isColumnFilterValue, type ColumnFilterValue, type GridLocale } from '@gridwise/core';
import { ById } from '../../components/ById';
import { useGridUi } from '../../components/GridContext';
import { IconClose } from '../../components/Icons';
import { splitConditions } from './conditions';

export function describeFilter(v: ColumnFilterValue, t: GridLocale): string {
  if (v.kind !== 'set' && v.more?.length) {
    const join = (v.join === 'or' ? t.filterOr : t.filterAnd).toLowerCase();
    return splitConditions(v).map((c) => describeFilter(c, t)).reduce((first, second) => t.filterJoined(first, join, second));
  }
  switch (v.kind) {
    case 'text': {
      const ops = { contains: t.filterContains, notContains: t.filterNotContains, equals: t.filterEquals, startsWith: t.filterStartsWith, endsWith: t.filterEndsWith, blank: t.filterBlank, notBlank: t.filterNotBlank };
      return v.op === 'blank' || v.op === 'notBlank' ? ops[v.op] : `${ops[v.op].toLowerCase()} “${v.value ?? ''}”`;
    }
    case 'number': {
      const sym = { equals: '=', notEquals: '≠', lessThan: '<', lessThanOrEqual: '≤', greaterThan: '>', greaterThanOrEqual: '≥' };
      const op = v.op;
      if (op === 'blank') return t.filterBlank;
      if (op === 'notBlank') return t.filterNotBlank;
      if (op === 'between') return `${v.value ?? ''} – ${v.valueTo ?? ''}`;
      return `${sym[op as keyof typeof sym]} ${v.value ?? ''}`;
    }
    case 'date': {
      const text = dateFilterTexts(t)[v.op];
      if (v.op === 'between') return `${v.value ?? ''} – ${v.valueTo ?? ''}`;
      // A preset can still hold the date entered before it was chosen.
      return v.value && dateOpNeedsValue(v.op) ? `${text.toLowerCase()} ${v.value}` : text;
    }
    case 'set':
      return v.values.length > 3 ? `${v.values.slice(0, 3).join(', ')} +${v.values.length - 3}` : v.values.join(', ');
  }
}

/** One chip per active filter with a remove button, plus "Clear all filters". */
export function FilterChips() {
  const { grid } = useGridUi();
  const t = () => grid.locale;
  const filters = createMemo(() => grid.config.columnFilters.filter((f) => isColumnFilterValue(f.value)));
  const search = () => grid.config.globalFilter ?? '';
  return (
    <Show when={filters().length > 0 || search()}>
      <div role="region" aria-label={t().activeFilters} class="flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 text-xs">
        <Show when={search()}>
          <span class="inline-flex items-center gap-1 rounded-full bg-dg-hover px-2 py-0.5">
            {t().search}: “{search()}”
            <button type="button" aria-label={t().clearSearch} class="rounded-full hover:text-dg-danger" onClick={() => grid.actions.setGlobalFilter('')}>
              <IconClose width={12} height={12} />
            </button>
          </span>
        </Show>
        <ById each={filters()}>
          {(filter, id) => (
            <span class="inline-flex items-center gap-1 rounded-full bg-dg-hover px-2 py-0.5">
              <strong class="font-semibold">{grid.getLabel(id)}</strong>
              {describeFilter(filter().value as ColumnFilterValue, t())}
              <button
                type="button"
                aria-label={`${t().clearFilter} ${grid.getLabel(id)}`}
                class="rounded-full hover:text-dg-danger"
                onClick={() => grid.actions.setColumnFilter(id, undefined)}
              >
                <IconClose width={12} height={12} />
              </button>
            </span>
          )}
        </ById>
        <button type="button" class="ms-1 rounded-dg px-1.5 py-0.5 text-dg-accent hover:bg-dg-hover" onClick={() => grid.actions.clearFilters()}>
          {t().clearAllFilters}
        </button>
      </div>
    </Show>
  );
}
