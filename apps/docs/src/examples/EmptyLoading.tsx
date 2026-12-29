import { createSignal, For, Show } from 'solid-js';
import { DataGrid } from '@gridwise/solid';
import { personColumns } from './columns';
import { createFetchPeople, people, type Person } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const slowFetch = createFetchPeople({ latency: 2500 });
const data = people(50);

type Mode = 'rows' | 'empty' | 'slow';

// Custom empty and loading states. "Slow" shows skeleton rows while the first page loads.
export default function EmptyLoading() {
  const [mode, setMode] = createSignal<Mode>('empty');
  const source = (): { data: Person[] } | { fetchPage: typeof slowFetch } =>
    mode() === 'slow' ? { fetchPage: slowFetch } : { data: mode() === 'rows' ? data : [] };
  return (
    <div>
      <div class="mb-2 flex gap-2 text-sm" role="radiogroup" aria-label="Data">
        <For each={['rows', 'empty', 'slow'] as const}>
          {(m) => (
            <label class="flex items-center gap-1">
              <input type="radio" name="empty-mode" checked={mode() === m} onChange={() => setMode(m)} /> {m}
            </label>
          )}
        </For>
      </div>
      {/* `keyed` makes a new grid for each kind of data. */}
      <Show when={mode()} keyed>
        <DataGrid<Person>
          toolbarControls={allToolbarControls}
          sidebar={allSidebarTabs}
          columns={personColumns}
          {...source()}
          getRowId={(r) => r.id}
          height={360}
          emptyState={<p>No people here yet. Invite your team to get started.</p>}
        />
      </Show>
    </div>
  );
}
