import { emptySelection, selectAllAcrossPages, setRowsSelected, toggleRow } from '@gridwise/core';
import { createMemo, createSignal } from 'solid-js';
import { action } from '../../core/action';
import type { SelectionMode, SelectionState } from '../../types';

export interface RowSelectionApi {
  state: SelectionState;
  isSelected: (id: string) => boolean;
  /** Click semantics: plain click selects only this row, Ctrl/Cmd toggles, Shift selects a range. */
  handleRowClick: (id: string, index: number, event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => void;
  toggle: (id: string, index?: number, shiftKey?: boolean) => void;
  setRows: (ids: readonly string[], value: boolean) => void;
  selectAllAcrossPages: () => void;
  clear: () => void;
  setState: (state: SelectionState) => void;
  /** Sets the anchor for the next Shift-click range (used by group rows, which select through `setRows`). */
  setAnchor: (index: number) => void;
}

/** `options` is read live, like a component's props. */
export function useRowSelection(options: {
  mode: SelectionMode;
  /** Row ids at a visible index: one id for a data row, a collapsed group's rows, nothing for an open group. */
  getRowIdsAt: (index: number) => string[];
  isSelectable: (id: string) => boolean;
  onChange?: (state: SelectionState) => void;
}): RowSelectionApi {
  const [state, setStateRaw] = createSignal<SelectionState>(emptySelection);
  let anchor: number | null = null;

  const setState = action((next: SelectionState) => {
    setStateRaw(next);
    options.onChange?.(next);
  });

  const selectedSet = createMemo(() => {
    const s = state();
    return new Set(s.mode === 'all' ? s.excludedIds : s.selectedIds);
  });
  const isSelected = (id: string) => (state().mode === 'all' ? !selectedSet().has(id) : selectedSet().has(id));

  const rangeIds = (from: number, to: number) => {
    const ids: string[] = [];
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
      for (const id of options.getRowIdsAt(i)) if (options.isSelectable(id)) ids.push(id);
    }
    return ids;
  };

  const toggle = action<Parameters<RowSelectionApi['toggle']>, void>((id, index, shiftKey) => {
    const mode = options.mode;
    if (mode === 'none' || !options.isSelectable(id)) return;
    if (shiftKey && mode === 'multiple' && anchor !== null && index !== undefined) {
      setState(setRowsSelected(state(), rangeIds(anchor, index), true));
      return;
    }
    if (index !== undefined) anchor = index;
    setState(toggleRow(state(), id, mode));
  });

  const handleRowClick = action<Parameters<RowSelectionApi['handleRowClick']>, void>((id, index, event) => {
    const mode = options.mode;
    if (mode === 'none' || !options.isSelectable(id)) return;
    if (event.shiftKey && mode === 'multiple' && anchor !== null) {
      setState(setRowsSelected(emptySelection, rangeIds(anchor, index), true));
      return;
    }
    anchor = index;
    if ((event.metaKey || event.ctrlKey) && mode === 'multiple') {
      setState(toggleRow(state(), id, mode));
      return;
    }
    setState({ mode: 'some', selectedIds: [id] });
  });

  return {
    get state() {
      return state();
    },
    isSelected,
    handleRowClick,
    toggle,
    setRows: action((ids: readonly string[], value: boolean) => setState(setRowsSelected(state(), ids.filter((id) => options.isSelectable(id)), value))),
    selectAllAcrossPages: () => setState(selectAllAcrossPages()),
    clear: () => setState(emptySelection),
    setState,
    setAnchor: (index) => {
      anchor = index;
    },
  };
}
