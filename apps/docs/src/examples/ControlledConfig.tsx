import { createSignal } from 'solid-js';
import { DataGrid, type GridConfig } from '@gridwise/solid';
import { personColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Fully controlled: the config lives in your signal, and every change comes
// through `onConfigChange` with a description of what changed.
export default function ControlledConfig() {
  const [config, setConfig] = createSignal<GridConfig>();
  const [last, setLast] = createSignal('');
  return (
    <div class="grid gap-3 lg:grid-cols-[1fr_280px]">
      <DataGrid
        toolbarControls={allToolbarControls}
        sidebar={allSidebarTabs}
        columns={personColumns}
        data={data}
        getRowId={(r) => r.id}
        height={420}
        config={config()}
        onConfigChange={(next, change) => {
          setConfig(next);
          setLast(change.type);
        }}
      />
      <div class="text-xs">
        <p class="mb-1 font-semibold">Last change: {last() || '—'}</p>
        <pre class="h-[390px] overflow-auto rounded bg-zinc-100 p-2 dark:bg-zinc-900">{JSON.stringify(config(), null, 2)}</pre>
      </div>
    </div>
  );
}
