import { createContext, useContext } from 'solid-js';
import type { RowData } from '@tanstack/solid-table';
import type { Virtualizer } from '@tanstack/solid-virtual';
import type { DataGridInstance } from '../core/useDataGrid';
import type { FillUi } from '../features/fill/useFillHandle';
import type { RowDragUi } from '../features/rowDrag/useRowDrag';
import type { CellMenuTarget } from '../features/menu/CellMenu';
import type { ClassNameSlot, DataGridProps, ExportOptions } from '../types';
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
  /** The quick search box, for its shortcut. */
  searchRef: { current: HTMLInputElement | null };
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
  /** Row mode: moves to the next or previous editor of the row. */
  moveRowEditor: (rowId: string, columnId: string, move: 'next' | 'previous') => void;
  /** The fill handle. */
  fill: FillUi;
  /** Dragging rows by their grip. */
  rowDrag: RowDragUi<TData>;
  /** Whether rows or columns are being moved in the page right now: a blur then isn't the user leaving (S16). */
  isMoving: () => boolean;
  /** Sizes columns to their content; every column without ids. */
  autosize: (columnIds?: string[]) => void;
  sizeColumnsToFit: () => void;
  /** Opens the grid's menu on a cell (`cellContextMenu`). */
  openCellMenu: (target: CellMenuTarget) => void;
  /** Copies the selected cells. */
  copyRange: (withHeaders: boolean) => void;
  exportData: (options: ExportOptions) => Promise<void>;
  /** How far a server-wide export is; null when none runs. */
  exportProgress: { loaded: number; total?: number } | null;
  cancelExport: () => void;
  exportMenuOpen: boolean;
  setExportMenuOpen: (open: boolean) => void;
  openShortcuts: () => void;
  /** A shortcut as the user's platform writes it, e.g. `⌘⇧L`. Undefined when it is off. */
  formatHotkey: (action: string) => string | undefined;
}

export const GridUiContext = createContext<GridUiContextValue>();

export function useGridUi<TData extends RowData = RowData>(): GridUiContextValue<TData> {
  const ctx = useContext(GridUiContext);
  if (!ctx) throw new Error('[datagrid] Grid components must be rendered inside <DataGrid>.');
  return ctx as unknown as GridUiContextValue<TData>;
}
