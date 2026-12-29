import { createContext, createMemo, useContext, type Accessor, type JSX } from 'solid-js';
import { en, mergeLocale, type GridLocale } from '@gridwise/core';

const LocaleContext = createContext<Accessor<GridLocale>>(() => en);

export function LocaleProvider(props: { locale?: Partial<GridLocale> | undefined; children: JSX.Element }): JSX.Element {
  const value = createMemo(() => mergeLocale(props.locale));
  return <LocaleContext.Provider value={value}>{props.children}</LocaleContext.Provider>;
}

export function useLocale(): Accessor<GridLocale> {
  return useContext(LocaleContext);
}
