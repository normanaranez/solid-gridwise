import { For } from 'solid-js';
import { themes, type ThemeName } from '@gridwise/solid';
import { useDocsSettings, type DocsThemeName } from '../DocsSettings';

const label = (t: DocsThemeName) =>
  t === 'gridwise' ? 'GridWise' : t === 'antd' ? 'Ant Design' : t === 'shadcn' ? 'shadcn/ui' : t[0]!.toUpperCase() + t.slice(1);

const control =
  'h-9 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm text-heading transition-colors hover:bg-hover';

/** Grid theme preset and text direction for every example on the site. */
export function ExampleSettings(props: { showLabel?: boolean }) {
  const settings = useDocsSettings();
  return (
    <div class="flex items-center gap-2">
      <label class="flex items-center gap-2 text-sm">
        <span class={props.showLabel ? 'text-fg-muted' : 'sr-only'}>Grid theme</span>
        <select
          aria-label="Grid theme for examples"
          onChange={(e) => settings.setThemeName(e.currentTarget.value as DocsThemeName)}
          class={control}
        >
          <For each={['gridwise', ...(Object.keys(themes) as ThemeName[])] as DocsThemeName[]}>
            {(t) => (
              <option value={t} selected={t === settings.themeName}>
                {label(t)}
              </option>
            )}
          </For>
        </select>
      </label>
      <button
        type="button"
        aria-pressed={settings.dir === 'rtl'}
        aria-label="Right-to-left examples"
        title="Show examples right-to-left"
        onClick={() => settings.setDir(settings.dir === 'rtl' ? 'ltr' : 'rtl')}
        class={`${control} font-mono text-xs`}
      >
        {settings.dir.toUpperCase()}
      </button>
    </div>
  );
}
