import { createSignal, createUniqueId, For, Match, Show, Switch } from 'solid-js';
import { createDebouncer } from '@tanstack/solid-pacer';
import type { SidebarOptions, SidebarTab } from '../../types';
import { ControlledInput } from '../ControlledInput';
import { useGridUi } from '../GridContext';
import { RowGroupsSection } from './RowGroupsSection';
import { SidebarTree } from './SidebarTree';
import { FiltersPanel } from './FiltersPanel';
import { ViewsPanel } from './ViewsPanel';
import { inputClass } from '../../features/filter/filters/shared';
import { IconClose, IconColumns, IconFilter, IconViews } from '../Icons';

const icons = { columns: IconColumns, filters: IconFilter, views: IconViews } satisfies Record<SidebarTab, unknown>;

/**
 * AG Grid-style sidebar: a vertical strip with a button per tool panel (Columns, Filters, Views), always
 * shown, and the open panel beside it. A button opens its panel; the open panel's button closes it.
 * Which panel is open is session state; the config only stores whether the sidebar is open.
 */
export function ColumnsSidebar(props: {
  options: SidebarOptions | undefined;
  tabs: SidebarTab[];
  open: boolean;
  /** The panel to show (the grid keeps it, so `ref.openSidebar(tab)` can choose it). */
  tab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  /** Where focus goes when the panel closes and there is no button strip to return to. */
  returnFocus: () => HTMLElement | null;
}) {
  const ui = useGridUi();
  const { grid } = ui;
  const t = () => grid.locale;
  const uid = createUniqueId();
  const buttons = () => props.options?.buttons !== false;
  const [searchInput, setSearchInput] = createSignal('');
  const [search, setSearch] = createSignal('');
  const debounced = createDebouncer((v: string) => void setSearch(v), { wait: 200 });
  const label = (id: SidebarTab) => ({ columns: t().columns, filters: t().filters, views: t().views })[id];
  const start = () => props.options?.position === 'left';
  const tabId = (id: SidebarTab) => `${uid}-tab-${id}`;
  const panelId = `${uid}-panel`;

  const choose = (id: SidebarTab) => {
    if (props.open && props.tab === id) {
      grid.actions.toggleSidebar(false);
      return;
    }
    props.onTabChange(id);
    if (!props.open) grid.actions.toggleSidebar(true);
  };
  const onTabKey = (e: KeyboardEvent & { currentTarget: HTMLButtonElement }) => {
    const { tabs } = props;
    const i = tabs.indexOf(props.tab);
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : step ? (i + step + tabs.length) % tabs.length : -1;
    if (to < 0) return;
    e.preventDefault();
    const next = tabs[to] as SidebarTab;
    // Moving selects the panel to show; a closed sidebar stays closed until Enter, Space or a click.
    props.onTabChange(next);
    document.getElementById(tabId(next))?.focus();
  };

  const Strip = () => (
    <div
      role="tablist"
      aria-label={t().columns}
      aria-orientation="vertical"
      data-dg-sidebar-strip=""
      class={`flex w-9 shrink-0 flex-col gap-1 bg-dg-header py-2 ${start() ? 'border-e' : 'border-s'} border-dg-border`}
    >
      <For each={props.tabs}>
        {(id) => {
          const Icon = icons[id];
          const active = () => props.open && props.tab === id;
          return (
            <button
              type="button"
              role="tab"
              id={tabId(id)}
              aria-selected={active()}
              aria-controls={active() ? panelId : undefined}
              tabIndex={props.tab === id ? 0 : -1}
              onClick={() => choose(id)}
              onKeyDown={onTabKey}
              title={label(id)}
              class={`flex flex-col items-center gap-2 py-3 text-xs ${start() ? 'border-e-2' : 'border-s-2'} ${
                active() ? 'border-dg-accent bg-dg-bg font-semibold text-dg-accent' : 'border-transparent text-dg-header-text hover:bg-dg-bg hover:text-dg-text'
              }`}
            >
              <Icon aria-hidden="true" />
              <span class="[writing-mode:vertical-rl]">{label(id)}</span>
            </button>
          );
        }}
      </For>
    </div>
  );

  const Panel = () => (
    <div
      // Without the strip there is no tab to belong to: the panel is named by its title instead.
      role={buttons() ? 'tabpanel' : undefined}
      id={panelId}
      aria-labelledby={buttons() ? tabId(props.tab) : `${uid}-title`}
      class={`relative z-10 flex w-80 min-w-0 flex-col border-dg-border bg-dg-bg shadow-dg-menu ${start() ? 'border-e' : 'border-s'}`}
    >
      <div class="flex items-center justify-between gap-2 border-b border-dg-border bg-dg-header px-3 py-2">
        <span id={`${uid}-title`} data-dg-sidebar-title="" class="truncate text-sm font-semibold text-dg-header-text">
          {label(props.tab)}
        </span>
        <button
          type="button"
          aria-label={t().close}
          title={t().close}
          onClick={() => {
            // The close button goes away with the panel; hand focus to the panel's button (or, without the strip, the
            // control that opened it) rather than <body>.
            (buttons() ? document.getElementById(tabId(props.tab)) : props.returnFocus())?.focus();
            grid.actions.toggleSidebar(false);
          }}
          class="inline-flex size-7 shrink-0 items-center justify-center rounded-dg text-dg-header-text hover:bg-dg-bg hover:text-dg-text"
        >
          <IconClose aria-hidden="true" />
        </button>
      </div>
      <div class="min-h-0 flex-1 overflow-auto">
        <Switch>
          <Match when={props.tab === 'columns'}>
            <div class="flex flex-col gap-2 p-2">
              <Show when={grid.groupingEnabled && ui.props.showGroupPanel}>
                <RowGroupsSection />
              </Show>
              <div class="flex gap-1">
                <ControlledInput
                  type="search"
                  class={inputClass}
                  placeholder={t().searchColumns}
                  aria-label={t().searchColumns}
                  value={searchInput()}
                  onInput={(value) => {
                    setSearchInput(value);
                    debounced.maybeExecute(value);
                  }}
                />
                <button type="button" class="shrink-0 rounded-dg px-2 text-xs text-dg-accent hover:bg-dg-hover" onClick={() => grid.actions.resetColumns()}>
                  {t().resetColumns}
                </button>
              </div>
              <SidebarTree search={search()} />
            </div>
          </Match>
          <Match when={props.tab === 'filters'}>
            <FiltersPanel />
          </Match>
          <Match when={props.tab === 'views'}>
            <ViewsPanel />
          </Match>
        </Switch>
      </div>
    </div>
  );

  return (
    // A landmark only while a panel is open: many grids on one page would otherwise each add a "Columns" landmark.
    <div
      role={props.open ? 'complementary' : undefined}
      aria-label={props.open ? t().columns : undefined}
      data-dg-sidebar=""
      class={`relative flex shrink-0 bg-dg-bg ${ui.classNames.sidebar ?? ''}`}
    >
      <Show when={buttons() && start()}>
        <Strip />
      </Show>
      <Show when={props.open}>
        <Panel />
      </Show>
      <Show when={buttons() && !start()}>
        <Strip />
      </Show>
    </div>
  );
}
