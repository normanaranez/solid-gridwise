import { createSignal, For, Show } from 'solid-js';
import { DataGrid, themes, type ColorMode, type Density, type ThemeName } from '@gridwise/solid';
import { personColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);
const select = 'rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900';

// Six presets, light and dark modes, and three densities. Every preset is a
// set of tokens (CSS variables), so you can start from one and override a few.
export default function Theming() {
  const [name, setName] = createSignal<ThemeName>('material');
  const [mode, setMode] = createSignal<ColorMode>('light');
  const [density, setDensity] = createSignal<Density>('standard');
  return (
    <div>
      <div class="mb-2 flex flex-wrap gap-2">
        <select aria-label="Theme" class={select} onChange={(e) => setName(e.currentTarget.value as ThemeName)}>
          <For each={Object.keys(themes)}>{(t) => <option selected={t === name()}>{t}</option>}</For>
        </select>
        <select aria-label="Mode" class={select} value={mode()} onChange={(e) => setMode(e.currentTarget.value as ColorMode)}>
          <option>light</option>
          <option>dark</option>
        </select>
        <select aria-label="Density" class={select} value={density()} onChange={(e) => setDensity(e.currentTarget.value as Density)}>
          <option>compact</option>
          <option>standard</option>
          <option>comfortable</option>
        </select>
      </div>
      {/* `initialConfig` is read once, so another density makes a new grid. */}
      <Show when={density()} keyed>
        {(chosen) => (
          <DataGrid
            toolbarControls={allToolbarControls}
            sidebar={allSidebarTabs}
            columns={personColumns}
            data={data}
            getRowId={(r) => r.id}
            height={400}
            theme={themes[name()]}
            colorMode={mode()}
            initialConfig={{ density: chosen }}
            checkboxSelection
            selectionMode="multiple"
          />
        )}
      </Show>
    </div>
  );
}
