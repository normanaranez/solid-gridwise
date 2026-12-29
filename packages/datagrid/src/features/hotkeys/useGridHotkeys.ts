import { createMemo } from 'solid-js';
import { EDITING_KEYS, NAVIGATION, resolveHotkeys, type NavigationKey } from '@gridwise/core';
import { createHotkeys, type CreateHotkeyDefinition } from '@tanstack/solid-hotkeys';
import { hotkeySpellings } from './shiftedSymbol';
import type { ElementRef } from '../../components/GridContext';
import type { GridHotkeyAction, HotkeysOptions } from '../../types';

export interface GridHotkeyHandlers {
  navigate: (key: NavigationKey, extend: boolean) => void;
  /** Live: an action that is missing leaves its key to the browser. */
  actions: Partial<Record<GridHotkeyAction, () => void>>;
  /** Whether a column is editable. Without one, the editing keys (F2, Backspace, Escape) aren't handled. */
  editable?: boolean;
}

/** Shortcuts that act on cells or rows: they work in the body, not in the toolbar. */
const BODY_ONLY = new Set<GridHotkeyAction>(['toggleRowSelection', 'copy', 'selectAll', 'paste', 'clearCells', 'fillDown']);

/**
 * Registers the grid's keyboard shortcuts on the grid element only, so they
 * never fire elsewhere on the page. Typing in inputs (search, filters) is ignored.
 */
export function useGridHotkeys(
  target: ElementRef<HTMLElement>,
  bodyTarget: ElementRef<HTMLElement>,
  options: () => HotkeysOptions | undefined,
  handlers: GridHotkeyHandlers,
): void {
  // Keys from inside one of this grid's detail panels belong to the panel (a form, a nested grid). Hotkeys share one
  // listener, so the grid checks this itself, and leaves such keys' default action alone.
  const run = (fn: () => void, accepts?: (event: KeyboardEvent) => boolean) => (event: KeyboardEvent) => {
    if (accepts && !accepts(event)) return;
    const panel = (event.target as Element | null)?.closest?.('[data-dg-detail]');
    if (panel && bodyTarget.current?.contains(panel)) return;
    // A row's drag grip handles its own keys (Space lifts the row).
    if ((event.target as Element | null)?.closest?.('[data-dg-drag-handle]')) return;
    event.preventDefault();
    fn();
  };

  const definitions = createMemo(() => {
    const current = options();
    const enabled = current?.enabled !== false;
    const bindings = resolveHotkeys(current);
    const list: CreateHotkeyDefinition[] = [];
    for (const [hotkey, key, extend] of NAVIGATION) {
      if (!handlers.editable && EDITING_KEYS.has(key)) continue;
      list.push({
        hotkey: hotkey as CreateHotkeyDefinition['hotkey'],
        callback: run(() => handlers.navigate(key, extend)),
        options: { target: bodyTarget.current, enabled, ignoreInputs: true, preventDefault: false, stopPropagation: false, meta: { name: `navigate:${key}` } },
      } as CreateHotkeyDefinition);
    }
    const { actions } = handlers;
    for (const action of Object.keys(bindings) as GridHotkeyAction[]) {
      const hotkey = bindings[action];
      const handler = actions[action];
      if (!hotkey || !handler) continue;
      for (const spelling of hotkeySpellings(hotkey)) {
        list.push({
          hotkey: spelling.hotkey as CreateHotkeyDefinition['hotkey'],
          callback: run(handler, spelling.accepts),
          options: {
            target: BODY_ONLY.has(action) ? bodyTarget.current : target.current,
            enabled,
            ignoreInputs: true,
            preventDefault: false,
            stopPropagation: false,
            conflictBehavior: 'allow',
            meta: { name: action },
          },
        } as CreateHotkeyDefinition);
      }
    }
    return list;
  });

  createHotkeys(definitions);
}
