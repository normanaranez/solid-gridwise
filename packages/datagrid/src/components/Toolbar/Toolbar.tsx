import { createSignal, Show } from 'solid-js';
import type { Density, ToolbarControls } from '../../types';
import { useGridUi } from '../GridContext';
import { GlobalSearch } from '../../features/filter/GlobalSearch';
import { ExportMenu } from '../../features/export/ExportMenu';
import { Popover } from '../Menu/Popover';
import { ViewsPanel } from '../Sidebar/ViewsPanel';
import { IconDownload, IconKeyboard, IconRedo, IconUndo, IconViews } from '../Icons';

const iconBtn =
  'inline-flex h-8 items-center gap-1.5 rounded-dg px-2 text-dg-text hover:bg-dg-hover disabled:opacity-40 aria-pressed:bg-dg-hover aria-expanded:bg-dg-hover';

/** Search, views, undo/redo, density, export and shortcuts. */
export function Toolbar(props: { controls?: ToolbarControls; viewsEnabled: boolean }) {
  const ui = useGridUi();
  const { grid } = ui;
  const t = () => grid.locale;
  // As in React, `search: undefined` hides the box; only leaving the key out keeps the default.
  const search = () => (props.controls && 'search' in props.controls ? props.controls.search : true);
  let toolbar!: HTMLDivElement;
  let exportButton: HTMLButtonElement | undefined;
  let viewsButton!: HTMLButtonElement;
  const [viewsOpen, setViewsOpen] = createSignal(false);
  const title = (label: string, action: string) => {
    const k = ui.formatHotkey(action);
    return k ? `${label} (${k})` : label;
  };

  return (
    <div ref={toolbar} role="toolbar" aria-label={t().grid} class={`flex flex-wrap items-center gap-1 border-b border-dg-border p-2 ${ui.classNames.toolbar ?? ''}`}>
      <Show when={search()}>
        <GlobalSearch />
      </Show>
      <div class="flex-1" />
      <Show when={props.viewsEnabled}>
        <button ref={viewsButton} type="button" class={iconBtn} aria-haspopup="dialog" aria-expanded={viewsOpen()} onClick={() => setViewsOpen((o) => !o)}>
          <IconViews />
          <span class="max-w-40 truncate">{grid.views.activeView?.name ?? t().views}</span>
          <Show when={grid.views.activeView && grid.views.modified}>
            <span class="size-2 rounded-full bg-dg-accent" aria-label={t().viewModified} />
          </Show>
        </button>
        <Popover open={viewsOpen()} anchor={viewsButton} container={ui.portal} onClose={() => setViewsOpen(false)} label={t().views} placement="bottom-end">
          <div class="w-80">
            <ViewsPanel onApplied={() => setViewsOpen(false)} />
          </div>
        </Popover>
      </Show>
      <Show when={props.controls?.undoRedo}>
        {/* Undo and redo cover edits and layout changes on one timeline. */}
        <button type="button" class={iconBtn} aria-label={t().undo} title={title(t().undo, 'undo')} disabled={!grid.history.canUndo} onClick={() => grid.history.undo()}>
          <IconUndo />
        </button>
        <button type="button" class={iconBtn} aria-label={t().redo} title={title(t().redo, 'redo')} disabled={!grid.history.canRedo} onClick={() => grid.history.redo()}>
          <IconRedo />
        </button>
      </Show>
      <Show when={props.controls?.density}>
        <select
          aria-label={t().density}
          class="h-8 rounded-dg border border-dg-input-border bg-dg-input px-2"
          value={grid.config.density ?? 'standard'}
          onChange={(e) => {
            grid.actions.setDensity(e.currentTarget.value as Density);
            e.currentTarget.value = grid.config.density ?? 'standard';
          }}
        >
          <option value="compact">{t().densityCompact}</option>
          <option value="standard">{t().densityStandard}</option>
          <option value="comfortable">{t().densityComfortable}</option>
        </select>
      </Show>
      <Show when={props.controls?.export}>
        <button
          ref={exportButton}
          type="button"
          class={iconBtn}
          aria-haspopup="dialog"
          aria-expanded={ui.exportMenuOpen}
          title={title(t().export, 'export')}
          onClick={() => ui.setExportMenuOpen(!ui.exportMenuOpen)}
        >
          <IconDownload />
          <span>{t().export}</span>
        </button>
      </Show>
      {/* The export shortcut opens the menu even when its button is hidden; it then hangs off the toolbar. */}
      <ExportMenu
        anchor={props.controls?.export && exportButton ? exportButton : toolbar}
        open={ui.exportMenuOpen}
        onClose={() => ui.setExportMenuOpen(false)}
      />
      <Show when={props.controls?.shortcuts}>
        <button type="button" class={iconBtn} aria-label={t().shortcuts} title={title(t().shortcuts, 'help')} onClick={() => ui.openShortcuts()}>
          <IconKeyboard />
        </button>
      </Show>
    </div>
  );
}
