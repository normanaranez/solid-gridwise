import { createContext, createEffect, createSignal, onCleanup, onMount, useContext, type ParentProps } from 'solid-js';
import { DataGridThemeProvider, themes, type ThemeName, type ColorMode } from '@gridwise/solid';
import { gridThemeFor, type DocsThemeName } from '../brand/gridTheme';

export type { DocsThemeName };
export type ColorPreference = 'system' | 'light' | 'dark';

/** The values are live: read them where they are used, don't destructure. */
export interface DocsSettings {
  readonly themeName: DocsThemeName;
  /** What the reader chose; `system` follows the OS. */
  readonly colorPreference: ColorPreference;
  /** The mode in effect right now. */
  readonly colorMode: ColorMode;
  readonly dir: 'ltr' | 'rtl';
  setThemeName: (t: DocsThemeName) => void;
  setColorPreference: (p: ColorPreference) => void;
  /** Shortcut for an explicit light or dark choice. */
  setColorMode: (m: ColorMode) => void;
  setDir: (d: 'ltr' | 'rtl') => void;
}

const Ctx = createContext<DocsSettings>();

function stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const v = window.localStorage.getItem(`docs:${key}`) as T | null;
  return v && allowed.includes(v) ? v : fallback;
}

const THEME_NAMES = ['gridwise', ...(Object.keys(themes) as ThemeName[])] as const;

/** Docs-wide settings: grid theme preset, light/dark and text direction. */
export function DocsSettingsProvider(props: ParentProps) {
  const [themeName, setThemeName] = createSignal<DocsThemeName>(stored('theme', THEME_NAMES, 'gridwise'));
  // Same storage key and rule as the inline script in index.html, so the app agrees with the first paint.
  const [colorPreference, setColorPreference] = createSignal<ColorPreference>(stored('mode', ['system', 'light', 'dark'] as const, 'system'));
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const [isSystemDark, setSystemDark] = createSignal(system.matches);
  const [dir, setDir] = createSignal<'ltr' | 'rtl'>('ltr');

  onMount(() => {
    const onChange = () => setSystemDark(system.matches);
    system.addEventListener('change', onChange);
    onCleanup(() => system.removeEventListener('change', onChange));
  });

  const colorMode = (): ColorMode => {
    const preference = colorPreference();
    return preference === 'system' ? (isSystemDark() ? 'dark' : 'light') : preference;
  };

  createEffect(() => localStorage.setItem('docs:theme', themeName()));
  createEffect(() => localStorage.setItem('docs:mode', colorPreference()));
  createEffect(() => document.documentElement.classList.toggle('dark', colorMode() === 'dark'));

  const value: DocsSettings = {
    get themeName() {
      return themeName();
    },
    get colorPreference() {
      return colorPreference();
    },
    get colorMode() {
      return colorMode();
    },
    get dir() {
      return dir();
    },
    setThemeName,
    setColorPreference,
    setColorMode: setColorPreference,
    setDir,
  };
  return <Ctx.Provider value={value}>{props.children}</Ctx.Provider>;
}

export function useDocsSettings(): DocsSettings {
  const v = useContext(Ctx);
  if (!v) throw new Error('DocsSettingsProvider missing');
  return v;
}

/** Applies the docs theme switcher to every grid inside. */
export function ExampleFrame(props: ParentProps) {
  const settings = useDocsSettings();
  return (
    <DataGridThemeProvider theme={gridThemeFor(settings.themeName)} colorMode={settings.colorMode}>
      <div dir={settings.dir}>{props.children}</div>
    </DataGridThemeProvider>
  );
}
