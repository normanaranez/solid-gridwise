import { createSignal, For, onMount } from 'solid-js';
import { DataGrid, type DataGridRef, type Density, type GridColumnDef, type GridConfig, type SidebarTab } from '@gridwise/solid';
import { currency, people, type Person } from './mockApi';

const usd = currency();
const data = people(500);

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department', size: 150, meta: { filterType: 'set' } },
  { accessorKey: 'title', header: 'Title', size: 180 },
  { accessorKey: 'salary', header: 'Salary', size: 130, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
  { accessorKey: 'status', header: 'Status', size: 120, meta: { filterType: 'set' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

const panels: { tab: SidebarTab; label: string }[] = [
  { tab: 'columns', label: 'Columns' },
  { tab: 'filters', label: 'Filters' },
  { tab: 'views', label: 'Views' },
];
const densities: Density[] = ['compact', 'standard', 'comfortable'];

const field = 'h-8 rounded-md border border-line bg-transparent px-2.5 text-sm text-heading';
const button = 'h-8 rounded-md px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-gw-blue-600/10 hover:text-heading disabled:pointer-events-none disabled:opacity-40';
const group = 'flex items-center gap-0.5 rounded-md border border-line p-0.5';
const divider = 'hidden h-6 w-px bg-line sm:block';

// The grid's own toolbar and sidebar buttons are hidden: everything above the grid is the app's own design,
// and each control calls the grid's ref (setSearch, openSidebar, undo, setConfig, exportData, openShortcuts).
export default function TourCustom() {
  let grid!: DataGridRef<Person>;
  const [state, setState] = createSignal({
    canUndo: false,
    canRedo: false,
    sidebarOpen: false,
    density: 'standard' as Density,
  });
  // The panel last opened from here, so its button shows as pressed while the sidebar is open.
  const [panel, setPanel] = createSignal<SidebarTab>('columns');
  const [selected, setSelected] = createSignal(0);

  // Copies what the controls show from the grid whenever its layout changes.
  const sync = (config: GridConfig) =>
    setState({
      canUndo: grid.canUndo(),
      canRedo: grid.canRedo(),
      sidebarOpen: config.sidebarOpen,
      density: config.density,
    });
  onMount(() => sync(grid.getConfig()));

  const isOpen = (tab: SidebarTab) => state().sidebarOpen && panel() === tab;
  const togglePanel = (tab: SidebarTab) => {
    if (isOpen(tab)) grid.closeSidebar();
    else grid.openSidebar(tab);
    setPanel(tab);
  };

  return (
    <div>
      <div role="toolbar" aria-label="Employee controls" class="mb-3 flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface p-2">
        <input
          type="search"
          aria-label="Search employees"
          placeholder="Search employees…"
          class={`${field} w-full sm:w-56`}
          onInput={(e) => grid.setSearch(e.currentTarget.value)}
        />
        <span class={divider} />
        <div class={group}>
          <For each={panels}>
            {(p) => (
              <button
                type="button"
                aria-pressed={isOpen(p.tab)}
                class={isOpen(p.tab) ? `${button} bg-gw-blue-600 text-white hover:bg-gw-blue-600 hover:text-white` : button}
                onClick={() => togglePanel(p.tab)}
              >
                {p.label}
              </button>
            )}
          </For>
        </div>
        <div class={group}>
          <button type="button" class={button} disabled={!state().canUndo} onClick={() => grid.undo()}>
            Undo
          </button>
          <button type="button" class={button} disabled={!state().canRedo} onClick={() => grid.redo()}>
            Redo
          </button>
        </div>
        <select aria-label="Row density" class={field} onChange={(e) => grid.setConfig({ density: e.currentTarget.value as Density })}>
          <For each={densities}>
            {(d) => (
              <option value={d} selected={d === state().density}>
                {d[0]!.toUpperCase() + d.slice(1)}
              </option>
            )}
          </For>
        </select>
        <div class="ml-auto flex items-center gap-2">
          <span aria-live="polite" class="text-xs text-fg-muted">
            {selected() ? `${selected()} selected` : ''}
          </span>
          <button type="button" class={button} onClick={() => void grid.exportData({ format: 'csv', fileName: 'employees' })}>
            Export CSV
          </button>
          <button type="button" class={button} onClick={() => grid.openShortcuts()}>
            Shortcuts
          </button>
        </div>
      </div>
      <DataGrid
        ref={grid}
        aria-label="Employees"
        columns={columns}
        data={data}
        getRowId={(r) => r.id}
        height={520}
        showToolbar={false}
        sidebar={{ buttons: false, tabs: ['columns', 'filters', 'views'] }}
        selectionMode="multiple"
        checkboxSelection
        floatingFilters
        onConfigChange={sync}
        onSelectionChange={(_, rows) => setSelected(rows.length)}
      />
    </div>
  );
}
