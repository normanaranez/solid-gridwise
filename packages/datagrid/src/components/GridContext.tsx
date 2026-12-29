import { createContext, useContext } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { Virtualizer } from '@tanstack/solid-virtual';
import type { DataGridInstance } from '../core/useDataGrid';
import type { ClassNameSlot, DataGridProps } from '../types';
import type { ColumnLayout } from './layout';

/** An element of the grid, null until it is in the page. Reading it in an effect follows it. */
export interface ElementRef<T extends HTMLElement> {
  readonly current: T | null;
}

/** What the grid's parts share. Every member is a getter: read it where it is used, never destructure it. */
export interface GridUiContextValue<TData extends RowData = RowData> {
  grid: DataGridInstance<TData>;
  /** All of `<DataGrid>`'s props, including the UI-only ones `createDataGrid` doesn't take. */
  props: DataGridProps<TData>;
  rootRef: ElementRef<HTMLDivElement>;
  scrollRef: ElementRef<HTMLDivElement>;
  /** Where popovers and live regions go, inside the grid so its theme applies. Null until the grid is in the page. */
  portal: HTMLElement | null;
  layout: ColumnLayout<TData>;
  rowVirtualizer: Virtualizer<HTMLDivElement, HTMLDivElement>;
  columnVirtualizer: Virtualizer<HTMLDivElement, HTMLDivElement>;
  dynamicRowHeight: boolean;
  headerRowCount: number;
  /** The column whose filter is open in a popover. */
  filterOpenFor: string | null;
  setFilterOpenFor: (columnId: string | null) => void;
  classNames: Partial<Record<ClassNameSlot, string>>;
  rowHeight: number;
  headerHeight: number;
  isRtl: boolean;
  /** Focuses a grid cell (e.g. after an editor closes). */
  focusCell: (rowId: string, columnId: string) => void;
  /** Sizes columns to their content; every column without ids. */
  autosize: (columnIds?: string[]) => void;
}

export const GridUiContext = createContext<GridUiContextValue>();

export function useGridUi<TData extends RowData = RowData>(): GridUiContextValue<TData> {
  const ctx = useContext(GridUiContext);
  if (!ctx) throw new Error('[datagrid] Grid components must be rendered inside <DataGrid>.');
  return ctx as unknown as GridUiContextValue<TData>;
}
