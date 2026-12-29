// No React twin: React has no component tests for themes, and here a theme or language can change while the grid is open.
import { createSignal } from 'solid-js';
import { fireEvent, render, screen, within } from '@solidjs/testing-library';
import { resolveTheme, themeToCssVars } from '@gridwise/core';
import { describe, expect, it } from 'vitest';
import { DataGrid, DataGridThemeProvider, de, defaultTheme, fr, themes, type ColorMode, type DataGridProps, type DataGridRef, type Density, type GridLocale, type ThemeInput } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const data = makePeople(3);
const root = () => document.querySelector<HTMLElement>('.dg-root')!;
const row = () => document.querySelector<HTMLElement>('[data-row-id]')!;
const variable = (name: string) => root().style.getPropertyValue(name);
const expectTheme = (theme: ThemeInput, mode: ColorMode, density: Density) => {
  const wanted = themeToCssVars(resolveTheme(theme, defaultTheme), mode, density) as Record<string, string>;
  const names = Object.keys(wanted);
  expect(names.length).toBeGreaterThan(25);
  expect(Object.fromEntries(names.map((n) => [n, variable(n)]))).toEqual(Object.fromEntries(names.map((n) => [n, String(wanted[n])])));
};

function renderGrid(props: Partial<DataGridProps<Person>> = {}) {
  const ref: { current: DataGridRef<Person> | null } = { current: null };
  render(() => <DataGrid<Person> ref={(api) => (ref.current = api)} columns={flatColumns} data={data} getRowId={(r) => r.id} height={300} {...props} />);
  return ref;
}

describe('themes', () => {
  it('every preset sets every variable, in both modes, and can change while the grid is open', () => {
    const [theme, setTheme] = createSignal<ThemeInput>(defaultTheme);
    const [mode, setMode] = createSignal<ColorMode>('light');
    renderGrid({
      get theme() {
        return theme();
      },
      get colorMode() {
        return mode();
      },
    });
    const element = row();
    for (const preset of Object.values(themes)) {
      setTheme(preset);
      for (const next of ['light', 'dark'] as const) {
        setMode(next);
        expect(root().dataset).toMatchObject({ dgTheme: preset.name, dgMode: next });
        expectTheme(preset, next, 'standard');
      }
    }
    expect(row()).toBe(element);
  });

  it('overrides start from their base, and rowHeight wins over the density', () => {
    const brand: ThemeInput = { base: themes.material, name: 'brand', light: { accent: '#7c3aed' }, density: { standard: { rowHeight: 44 } } };
    const [height, setHeight] = createSignal<number | undefined>();
    renderGrid({
      theme: brand,
      get rowHeight() {
        return height();
      },
    });
    expect(root().dataset.dgTheme).toBe('brand');
    expect(variable('--dg-accent')).toBe('#7c3aed');
    expect(variable('--dg-header-bg')).toBe(themes.material.light.headerBg);
    expect(row().style.height).toBe('44px');
    setHeight(60);
    expect(row().style.height).toBe('60px');
  });
});

describe('the theme provider', () => {
  it('reaches every grid below it, follows its changes, and a grid\'s own props win', () => {
    const [theme, setTheme] = createSignal<ThemeInput>(themes.material);
    const [mode, setMode] = createSignal<ColorMode>('dark');
    render(() => (
      <DataGridThemeProvider theme={theme()} colorMode={mode()}>
        <DataGrid<Person> columns={flatColumns} data={data} getRowId={(r) => r.id} />
        <DataGrid<Person> columns={flatColumns} data={data} getRowId={(r) => r.id} theme={themes.shadcn} colorMode="light" />
      </DataGridThemeProvider>
    ));
    const shown = () => [...document.querySelectorAll<HTMLElement>('.dg-root')].map((r) => `${r.dataset.dgTheme} ${r.dataset.dgMode}`);
    expect(shown()).toEqual(['material dark', 'shadcn light']);
    setTheme(themes.chakra);
    setMode('light');
    expect(shown()).toEqual(['chakra light', 'shadcn light']);
    expectTheme(themes.chakra, 'light', 'standard');
  });

  // As in React 4.15: a layout always has a density, so the provider's is never used (DECISIONS S24).
  it('the density comes from the layout, not from the provider', () => {
    const ref: { current: DataGridRef<Person> | null } = { current: null };
    render(() => (
      <DataGridThemeProvider theme={themes.material} density="compact">
        <DataGrid<Person> ref={(api) => (ref.current = api)} columns={flatColumns} data={data} getRowId={(r) => r.id} />
      </DataGridThemeProvider>
    ));
    expectTheme(themes.material, 'light', 'standard');
    ref.current!.setConfig({ density: 'comfortable' });
    expectTheme(themes.material, 'light', 'comfortable');
  });
});

describe('languages', () => {
  it('some texts can be replaced, and the rest stay English', () => {
    renderGrid({ locale: { searchPlaceholder: 'Find a person' } });
    expect(screen.getByPlaceholderText('Find a person')).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: 'Data grid' })).toBeInTheDocument();
  });

  it('another language reaches an open menu, and nothing is made again', async () => {
    const [locale, setLocale] = createSignal<Partial<GridLocale>>(de);
    renderGrid({
      get locale() {
        return locale();
      },
    });
    const element = row();
    fireEvent.contextMenu(document.querySelector('[role="columnheader"][data-col-id="firstName"]')!);
    const menu = await screen.findByRole('menu');
    expect(within(menu).getByText(de.sortAscending)).toBeInTheDocument();
    setLocale(fr);
    expect(within(menu).getByText(fr.sortAscending)).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: fr.grid })).toBeInTheDocument();
    expect(row()).toBe(element);
  });

  it('dir can change while the grid is open, and the arrow keys follow', async () => {
    const [dir, setDir] = createSignal<'ltr' | 'rtl'>('ltr');
    renderGrid({
      get dir() {
        return dir();
      },
    });
    const focused = () => document.querySelector<HTMLElement>('[data-focused]')?.dataset.colId;
    const cell = document.querySelector('[data-row-id] [data-col-id="lastName"]')!;
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    const press = () => fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowLeft' });
    press();
    expect(focused()).toBe('firstName');
    setDir('rtl');
    expect(root().dir).toBe('rtl');
    press();
    expect(focused()).toBe('lastName');
  });
});
