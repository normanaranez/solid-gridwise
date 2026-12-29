import { createSignal, For, Show } from 'solid-js';
import { DataGrid, themes, type ThemeName } from '@gridwise/solid';
import { groupedPersonColumns, personColumns } from './columns';
import { fetchPeople, people, type Person } from './mockApi';
import { CodeBlock } from '../components/CodeBlock';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const smallData = people(1000);

interface Options {
  grouped: boolean;
  infinite: boolean;
  selection: 'none' | 'single' | 'multiple';
  checkboxSelection: boolean;
  cellSelection: boolean;
  floatingFilters: boolean;
  showToolbar: boolean;
  sidebar: boolean;
  theme: ThemeName;
  dir: 'ltr' | 'rtl';
}

type BooleanOption = { [K in keyof Options]: Options[K] extends boolean ? K : never }[keyof Options];

const initial: Options = {
  grouped: true,
  infinite: false,
  selection: 'multiple',
  checkboxSelection: true,
  cellSelection: true,
  floatingFilters: false,
  showToolbar: true,
  sidebar: true,
  theme: 'default',
  dir: 'ltr',
};

function toCode(o: Options): string {
  const props = [
    `columns={${o.grouped ? 'groupedColumns' : 'columns'}}`,
    o.infinite ? 'fetchPage={fetchPeople}' : 'data={rows()}',
    'getRowId={(row) => row.id}',
    o.selection !== 'none' && `selectionMode="${o.selection}"`,
    o.checkboxSelection && 'checkboxSelection',
    o.cellSelection && 'cellSelection',
    o.floatingFilters && 'floatingFilters',
    !o.showToolbar && 'showToolbar={false}',
    o.showToolbar && 'toolbarControls={{ undoRedo: true, density: true, export: true, shortcuts: true }}',
    o.sidebar ? 'sidebar={{ columns: true, filters: true, views: true }}' : 'sidebar={{ enabled: false }}',
    o.theme !== 'default' && `theme={themes.${o.theme}}`,
    o.dir === 'rtl' && 'dir="rtl"',
  ].filter(Boolean);
  return `<DataGrid\n${props.map((p) => `  ${String(p)}`).join('\n')}\n/>`;
}

const toggles: [BooleanOption, string][] = [
  ['grouped', 'Grouped columns'],
  ['infinite', 'Infinite (server)'],
  ['checkboxSelection', 'Checkboxes'],
  ['cellSelection', 'Cell ranges'],
  ['floatingFilters', 'Floating filters'],
  ['showToolbar', 'Toolbar'],
  ['sidebar', 'Sidebar'],
];

// Toggle props and copy the generated code.
export default function Playground() {
  const [o, setO] = createSignal<Options>(initial);
  const set = <K extends keyof Options>(key: K, value: Options[K]) => setO((prev) => ({ ...prev, [key]: value }));
  return (
    <div class="grid gap-4">
      <fieldset class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <legend class="sr-only">Options</legend>
        <For each={toggles}>
          {([key, label]) => (
            <label class="flex items-center gap-1.5">
              <input type="checkbox" checked={o()[key]} onChange={(e) => set(key, e.currentTarget.checked)} />
              {label}
            </label>
          )}
        </For>
        <label class="flex items-center gap-1.5">
          Selection
          <select class="rounded border px-1 dark:bg-zinc-900" onChange={(e) => set('selection', e.currentTarget.value as Options['selection'])}>
            <For each={['none', 'single', 'multiple']}>{(s) => <option selected={s === o().selection}>{s}</option>}</For>
          </select>
        </label>
        <label class="flex items-center gap-1.5">
          Theme
          <select class="rounded border px-1 dark:bg-zinc-900" onChange={(e) => set('theme', e.currentTarget.value as ThemeName)}>
            <For each={Object.keys(themes)}>{(t) => <option selected={t === o().theme}>{t}</option>}</For>
          </select>
        </label>
        <label class="flex items-center gap-1.5">
          <input type="checkbox" checked={o().dir === 'rtl'} onChange={(e) => set('dir', e.currentTarget.checked ? 'rtl' : 'ltr')} />
          RTL
        </label>
      </fieldset>
      {/* A new grid when the kind of data or columns changes; every other option changes the grid in place. */}
      <Show when={`${o().infinite}-${o().grouped}-${o().checkboxSelection}`} keyed>
        <DataGrid<Person>
          toolbarControls={allToolbarControls}
          columns={o().grouped ? groupedPersonColumns : personColumns}
          {...(o().infinite ? { fetchPage: fetchPeople } : { data: smallData })}
          getRowId={(r) => r.id}
          height={440}
          selectionMode={o().selection}
          checkboxSelection={o().checkboxSelection}
          cellSelection={o().cellSelection}
          floatingFilters={o().floatingFilters}
          showToolbar={o().showToolbar}
          sidebar={{ ...allSidebarTabs, enabled: o().sidebar }}
          theme={themes[o().theme]}
          dir={o().dir}
        />
      </Show>
      <CodeBlock code={toCode(o())} lang="tsx" />
    </div>
  );
}
