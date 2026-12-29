import { createContext, useContext, type JSX } from 'solid-js';
import type { ColorMode, Density } from '../types';
import type { ThemeInput } from '@gridwise/core';

export interface ThemeContextValue {
  theme?: ThemeInput;
  colorMode?: ColorMode;
  density?: Density;
}

const ThemeContext = createContext<ThemeContextValue>({});

/** Applies a theme to every `DataGrid` below it. A grid's own `theme` prop wins. */
export function DataGridThemeProvider(props: ThemeContextValue & { children: JSX.Element }): JSX.Element {
  // The props are live, so a grid below follows a change without the provider rendering again.
  return <ThemeContext.Provider value={props}>{props.children}</ThemeContext.Provider>;
}

export function useThemeContext(): ThemeContextValue {
  return useContext(ThemeContext);
}
