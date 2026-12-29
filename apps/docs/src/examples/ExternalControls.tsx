import { createSignal, For, onMount } from 'solid-js';
import { DataGrid, type DataGridRef, type GridView, type SidebarTab } from '@gridwise/solid';
import { personColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(300);
const btn = 'rounded-md border border-zinc-300 px-2.5 py-1 text-sm hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800';
const panels: { tab: SidebarTab; label: string }[] = [
  { tab: 'columns', label: 'Columns' },
  { tab: 'filters', label: 'Filters' },
  { tab: 'views', label: 'Views' },
];

// The grid shows no toolbar and no sidebar buttons: every control here is the app's own, calling the grid's ref.
export default function ExternalControls() {
  let grid!: DataGridRef<Person>;
  // What the controls show, copied from the grid whenever the layout or the views change.
  const [state, setState] = createSignal({ canUndo: false, canRedo: false, views: [] as GridView[], activeViewId: '' });
  const sync = () =>
    setState({ canUndo: grid.canUndo(), canRedo: grid.canRedo(), views: grid.views.state.views, activeViewId: grid.views.activeView?.id ?? '' });
  onMount(sync);

  return (
    <div>
      <div class="mb-2 flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Search people"
          placeholder="Search people…"
          class="w-48 rounded-md border border-zinc-300 bg-transparent px-2.5 py-1 text-sm dark:border-zinc-700"
          onInput={(e) => grid.setSearch(e.currentTarget.value)}
        />
        <For each={panels}>
          {(p) => (
            <button type="button" class={btn} onClick={() => grid.openSidebar(p.tab)}>
              {p.label}
            </button>
          )}
        </For>
        <button type="button" class={btn} disabled={!state().canUndo} onClick={() => grid.undo()}>
          Undo
        </button>
        <button type="button" class={btn} disabled={!state().canRedo} onClick={() => grid.redo()}>
          Redo
        </button>
        <select
          aria-label="Saved view"
          class="rounded-md border border-zinc-300 bg-transparent px-2 py-1 text-sm dark:border-zinc-700"
          onChange={(e) => {
            if (e.currentTarget.value) grid.views.apply(e.currentTarget.value);
            sync();
          }}
        >
          <option value="">No view</option>
          <For each={state().views}>
            {(v) => (
              <option value={v.id} selected={v.id === state().activeViewId}>
                {v.name}
              </option>
            )}
          </For>
        </select>
        <button
          type="button"
          class={btn}
          onClick={() => {
            grid.views.saveAsNew(`View ${state().views.length + 1}`);
            sync();
          }}
        >
          Save view
        </button>
        <button type="button" class={btn} onClick={() => void grid.exportData({ format: 'csv' })}>
          Export CSV
        </button>
        <button type="button" class={btn} onClick={() => grid.openShortcuts()}>
          Shortcuts
        </button>
      </div>
      <DataGrid
        ref={grid}
        columns={personColumns}
        data={data}
        getRowId={(r) => r.id}
        height={400}
        showToolbar={false}
        sidebar={{ buttons: false, tabs: ['columns', 'filters', 'views'] }}
        onConfigChange={sync}
      />
    </div>
  );
}
