import { createEffect, createMemo, createSignal, on, onCleanup, untrack } from 'solid-js';
import { action } from '../../core/action';
import type { GridConfig, GridConfigInput, GridView, StorageAdapter, ViewsState } from '../../types';
import {
  addView,
  deleteView,
  duplicateView,
  isViewModified,
  parseViews,
  renameView,
  saveView,
  serializeViews,
  setDefaultView,
  VIEWS_KEY,
} from '@gridwise/core';

export interface ViewsApi {
  state: ViewsState;
  activeView: GridView | undefined;
  modified: boolean;
  apply: (id: string) => void;
  saveAsNew: (name: string) => void;
  saveActive: () => void;
  rename: (id: string, name: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  setDefault: (id: string | null) => void;
  clearActive: () => void;
}

/** `options` is read live, like a component's props. */
export function useViews(options: {
  builtIn?: GridView[];
  storage?: StorageAdapter;
  storageKey?: string;
  config: GridConfig;
  applyConfig: (config: GridConfigInput) => void;
  copySuffix: string;
  /** What applying a config does to it beyond merging (sanitizing against the current columns). */
  normalize?: (config: GridConfig) => GridConfig;
}): ViewsApi {
  const key = createMemo(() => (options.storageKey ? `${options.storageKey}:${VIEWS_KEY}` : VIEWS_KEY));
  const storage = createMemo(() => options.storage);
  const builtIn = createMemo(() => options.builtIn);
  const builtInViews = createMemo(() => (builtIn() ?? []).map((v) => ({ ...v, readOnly: true })));
  const [userState, setUserState] = createSignal<ViewsState>({ views: [], activeViewId: null, defaultViewId: null });
  let loaded = !untrack(storage);

  const state = createMemo<ViewsState>(() => ({
    ...userState(),
    views: [...builtInViews(), ...userState().views.filter((v) => !v.readOnly)],
  }));

  createEffect(
    on([storage, key], ([adapter, storedAt]) => {
      if (!adapter) return;
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
      });
      const load = (json: string | null) => {
        if (cancelled) return;
        const parsed = parseViews(json);
        setUserState((s) => ({ ...s, ...parsed, views: parsed.views ?? s.views }));
        loaded = true;
      };
      const result = adapter.get(storedAt);
      if (result instanceof Promise) result.then(load, () => load(null));
      else load(result);
    }),
  );

  const change = action((fn: (s: ViewsState) => ViewsState) => {
    const prev = userState();
    const next = fn({ ...prev, views: [...builtInViews(), ...prev.views] });
    const adapter = storage();
    if (adapter && loaded) void adapter.set(key(), serializeViews(next));
    setUserState({ ...next, views: next.views.filter((v) => !v.readOnly) });
  });

  const activeView = createMemo(() => state().views.find((v) => v.id === state().activeViewId));
  // Sanitizing and comparing configs isn't free: only when the views or the config change.
  const modified = createMemo(on([state, () => options.config], ([views, config]) => isViewModified(views, config, options.normalize)));

  return {
    get state() {
      return state();
    },
    get activeView() {
      return activeView();
    },
    get modified() {
      return modified();
    },
    apply: action((id: string) => {
      const view = state().views.find((v) => v.id === id);
      if (!view) return;
      options.applyConfig(view.config);
      change((s) => ({ ...s, activeViewId: id }));
    }),
    saveAsNew: (name) => change((s) => addView(s, name, options.config)),
    saveActive: action(() => {
      if (state().activeViewId) change((s) => saveView(s, s.activeViewId as string, options.config));
    }),
    rename: (id, name) => change((s) => renameView(s, id, name)),
    duplicate: (id) => change((s) => duplicateView(s, id, options.copySuffix)),
    remove: (id) => change((s) => deleteView(s, id)),
    setDefault: (id) => change((s) => setDefaultView(s, id)),
    clearActive: () => change((s) => ({ ...s, activeViewId: null })),
  };
}
