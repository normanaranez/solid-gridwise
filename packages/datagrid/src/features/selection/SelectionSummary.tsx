import { createMemo, For, Show } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import { selectionSummaryTexts, summarizeSelection, type SummaryColumn } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';
import { useGridUi } from '../../components/GridContext';

/** The average, count, minimum, maximum and sum of the selected cells (`showSelectionSummary`). */
export function SelectionSummary<TData extends RowData>() {
  const { grid } = useGridUi<TData>();
  const texts = createMemo(() => {
    const { table } = grid;
    const bounds = table.getSelectedCellCount() > 1 ? table.getCellSelectionBounds() : null;
    if (!bounds) return [];
    const columns: (SummaryColumn | undefined)[] = [];
    for (const [id, index] of Object.entries(table.getCellSelectionColumnIndexes())) columns[index] = isSystemColumn(id) ? undefined : table.getColumn(id);
    return selectionSummaryTexts(summarizeSelection(bounds, table.getRowModel().rows, columns), grid.locale);
  });
  return (
    <Show when={texts().length}>
      {/* Not live: it changes with every cell a range grows by. */}
      <span class="dg-selection-summary flex flex-wrap justify-end gap-x-4 px-2" style={{ 'margin-inline-start': 'auto' }} aria-live="off">
        <For each={texts()}>{(text) => <span>{text}</span>}</For>
      </span>
    </Show>
  );
}
