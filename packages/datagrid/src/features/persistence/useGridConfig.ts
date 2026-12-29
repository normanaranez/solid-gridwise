import { createEffect, createMemo, createSignal, on, onCleanup, untrack } from 'solid-js';
import { createDebouncer } from '@tanstack/solid-pacer';
import { action } from '../../core/action';
import type { ConfigChangeMeta, GridConfig, GridConfigInput, StorageAdapter } from '../../types';
import {
  createDefaultConfig,
  migrateConfig,
  parseConfig,
  mergeConfig,
  sanitizeConfig,
  stableStringify,
  upgradeSchema,
  type ConfigDefaults,
  type MigrateFn,
} from '@gridwise/core';

export interface UseGridConfigOptions {
  defaults: ConfigDefaults;
  initialConfig?: Partial<GridConfig>;
  /** Controlled config. When set, the grid never stores config itself. */
  config?: GridConfigInput;
  onConfigChange?: (config: GridConfig, change: ConfigChangeMeta) => void;
  storage?: StorageAdapter;
  storageKey?: string;
  migrate?: MigrateFn;
  historyLimit?: number;
  persistWait?: number;
  /** Shared counter that orders layout and edit history on one timeline. */
  nextSeq?: () => number;
  /** Called when a new layout step is recorded (edit redo is cleared then too). */
  onPush?: () => void;
}

export interface UpdateOptions {
  /** Skip the undo history (e.g. transient state). */
  history?: boolean;
  /** Consecutive updates with the same key within 1s form one undo step (e.g. a resize drag). */
  coalesceKey?: string;
}

/** The grid's layout state (`grid.configApi`). Undo and redo live in `grid.history`, which also covers edits. */
export interface GridConfigApi {
  /** The current layout: column order, sizes, visibility, pinning, sorting, filters and more. */
  config: GridConfig;
  /** The layout `reset` returns to. */
  defaultConfig: GridConfig;
  /** Changes the layout and records an undo step (unless `options.history` is false). */
  update: (updater: (config: GridConfig) => GridConfig, change: ConfigChangeMeta, options?: UpdateOptions) => void;
  /** Replaces part of the layout; the result is checked against the current columns. */
  setConfig: (config: Partial<GridConfig>, source?: 'api' | 'view' | 'import' | 'storage') => void;
  /** Returns to `defaultConfig` (keeps the sidebar open or closed). */
  reset: () => void;
  /** False until the stored config has been read (async adapters). */
  hydrated: boolean;
}

/** @internal The config API plus its own layout timeline, which the grid merges with edits into `history`. */
export interface GridConfigInternal extends GridConfigApi {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** @internal Timeline position of the next undo step, if any. */
  peekUndoSeq: () => number | undefined;
  /** @internal Timeline position of the next redo step, if any. */
  peekRedoSeq: () => number | undefined;
  /** @internal Drops the redo steps (a newer edit happened). */
  clearRedo: () => void;
}

const CONFIG_KEY = 'config';
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Layout steps to undo and redo, each with its position on the timeline it shares with edits. */
interface Timeline {
  past: { config: GridConfig; seq: number }[];
  future: { config: GridConfig; seq: number }[];
}

/** `options` is read live, like a component's props. */
export function useGridConfig(options: UseGridConfigOptions): GridConfigInternal {
  const key = createMemo(() => (options.storageKey ? `${options.storageKey}:${CONFIG_KEY}` : CONFIG_KEY));
  const historyLimit = () => options.historyLimit ?? 50;
  const storage = createMemo(() => options.storage);
  const controlled = createMemo(() => options.config);

  // Re-derive defaults only when the column structure itself changes.
  const treeSignature = createMemo(() => stableStringify(options.defaults.tree));
  const defaultConfig = createMemo(on(treeSignature, () => createDefaultConfig(options.defaults, options.initialConfig)));

  const [internal, setInternal] = createSignal<GridConfig>(untrack(defaultConfig));
  const [hydrated, setHydrated] = createSignal(!untrack(storage));
  const current = createMemo(
    on([controlled, internal, treeSignature], ([fromApp, own]) => sanitizeConfig(fromApp ?? own, options.defaults)),
  );

  // A controlled grid's change that the app hasn't passed back yet. Another change in the same tick builds on it; after
  // that the app's config counts again, as it does when React has re-rendered.
  let pending: { base: GridConfigInput | undefined; config: GridConfig } | undefined;
  const latest = () => (pending && pending.base === controlled() ? pending.config : current());

  const [timeline, setTimeline] = createSignal<Timeline>({ past: [], future: [] });
  let localSeq = 0;
  const seq = () => options.nextSeq?.() ?? ++localSeq;
  let lastCoalesce: { key: string; at: number } | null = null;

  const persist = createDebouncer(
    (next: GridConfig) => {
      void untrack(storage)?.set(untrack(key), JSON.stringify(next));
    },
    () => ({
      wait: options.persistWait ?? 300,
      // A change made just before the grid goes away is saved then, not dropped with the timer.
      onUnmount: (debouncer) => debouncer.flush(),
    }),
  );

  const apply = (next: GridConfig, change: ConfigChangeMeta) => {
    if (controlled() === undefined) setInternal(next);
    else {
      const mine = (pending = { base: controlled(), config: next });
      queueMicrotask(() => {
        if (pending === mine) pending = undefined;
      });
    }
    options.onConfigChange?.(next, change);
  };

  const commit = (next: GridConfig, change: ConfigChangeMeta) => {
    persist.maybeExecute(next);
    apply(next, change);
  };

  const pushHistory = (prev: GridConfig, updateOptions?: UpdateOptions) => {
    if (updateOptions?.history === false) return;
    const now = Date.now();
    const last = lastCoalesce;
    if (updateOptions?.coalesceKey && last && last.key === updateOptions.coalesceKey && now - last.at < 1000) {
      lastCoalesce = { key: updateOptions.coalesceKey, at: now };
      return;
    }
    lastCoalesce = updateOptions?.coalesceKey ? { key: updateOptions.coalesceKey, at: now } : null;
    setTimeline((t) => ({ past: [...t.past, { config: prev, seq: seq() }].slice(-historyLimit()), future: [] }));
    options.onPush?.();
  };

  const update = action<Parameters<GridConfigApi['update']>, void>((updater, change, updateOptions) => {
    const prev = latest();
    const next = updater(prev);
    if (next === prev) return;
    pushHistory(prev, updateOptions);
    commit(next, change);
  });

  const setConfig = action<Parameters<GridConfigApi['setConfig']>, void>((partial, source = 'api') => {
    const prev = latest();
    const next = mergeConfig(prev, partial, options.defaults);
    if (source !== 'storage') pushHistory(prev);
    commit(next, { type: 'set', source });
  });

  const reset = action(() => {
    const prev = latest();
    pushHistory(prev);
    commit({ ...defaultConfig(), sidebarOpen: prev.sidebarOpen }, { type: 'reset' });
  });

  const undo = action(() => {
    const step = timeline().past.at(-1);
    if (!step) return;
    const from = latest();
    setTimeline((t) => ({ past: t.past.slice(0, -1), future: [{ config: from, seq: seq() }, ...t.future] }));
    lastCoalesce = null;
    commit(step.config, { type: 'set', source: 'undo' });
  });

  const redo = action(() => {
    const step = timeline().future[0];
    if (!step) return;
    const from = latest();
    setTimeline((t) => ({ past: [...t.past, { config: from, seq: seq() }].slice(-historyLimit()), future: t.future.slice(1) }));
    lastCoalesce = null;
    commit(step.config, { type: 'set', source: 'redo' });
  });

  // Load the stored config once (sync or async adapter).
  createEffect(
    on([storage, key], ([adapter, storedAt]) => {
      if (!adapter) return;
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
      });
      const load = action((json: string | null) => {
        if (cancelled) return;
        if (json) {
          // The grid's format first, so the app's `migrate` only ever sees the current format.
          const parsed = parseConfig(json);
          const raw = migrateConfig(isRecord(parsed) ? upgradeSchema(parsed) : parsed, options.defaults.version, options.migrate);
          if (raw) apply(sanitizeConfig(raw, options.defaults), { type: 'set', source: 'storage' });
        }
        setHydrated(true);
      });
      const result = adapter.get(storedAt);
      if (result instanceof Promise) result.then(load, () => load(null));
      else load(result);
    }),
  );

  const canUndo = createMemo(() => timeline().past.length > 0);
  const canRedo = createMemo(() => timeline().future.length > 0);

  return {
    get config() {
      return current();
    },
    get defaultConfig() {
      return defaultConfig();
    },
    update,
    setConfig,
    reset,
    undo,
    redo,
    get canUndo() {
      return canUndo();
    },
    get canRedo() {
      return canRedo();
    },
    get hydrated() {
      return hydrated();
    },
    peekUndoSeq: () => timeline().past.at(-1)?.seq,
    peekRedoSeq: () => timeline().future[0]?.seq,
    // Called when an edit lands on the shared timeline. It also ends a coalescing run: a resize after the edit merged
    // into one before it would keep the older position, and undo would skip past the edit.
    clearRedo: action(() => {
      if (timeline().future.length) setTimeline((t) => ({ ...t, future: [] }));
      lastCoalesce = null;
    }),
  };
}
