import { createMemo, type JSX } from 'solid-js';
import type { HeaderContext, RowData } from '@tanstack/solid-table';
import type { GridFeatures } from '../../core/features';
import type { GridHeader } from '../../types';
import { live } from '../live';

/** Renders a column's `header`, as CellContent does for cells: called once, with a context that stays current. */
export function HeaderContent<TData extends RowData>(props: { header: GridHeader<TData> }): JSX.Element {
  const context = live(() => props.header.getContext(), {
    header: () => props.header,
    column: () => props.header.column,
  }) as HeaderContext<GridFeatures, TData, unknown>;
  const template = createMemo(() => props.header.column.columnDef.header);
  const content = (): JSX.Element => {
    const current = template();
    return typeof current === 'function' ? (current as (c: typeof context) => JSX.Element)(context) : (current as JSX.Element);
  };
  return <>{content()}</>;
}
