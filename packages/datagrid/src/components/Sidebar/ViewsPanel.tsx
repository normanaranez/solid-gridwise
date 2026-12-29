import { createMemo, createSignal, onMount, Show } from 'solid-js';
import { ById } from '../ById';
import { ControlledInput } from '../ControlledInput';
import { useGridUi } from '../GridContext';
import { inputClass } from '../../features/filter/filters/shared';
import { IconCheck, IconCopy, IconPencil, IconStar, IconTrash } from '../Icons';

// The same small, muted icon buttons as the header cells' filter and menu buttons.
const iconBtn = 'rounded p-1 text-dg-muted hover:bg-dg-bg hover:text-dg-text';
// The same text buttons as the Columns panel's "Reset columns".
const textBtn = 'shrink-0 rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover';

/** Saved views: switch, save, save as new, rename, duplicate, delete and set default. */
export function ViewsPanel(props: { onApplied?: () => void }) {
  const { grid } = useGridUi();
  const { views } = grid;
  const t = () => grid.locale;
  const [newName, setNewName] = createSignal('');
  const [renaming, setRenaming] = createSignal<string | null>(null);
  const [renameText, setRenameText] = createSignal('');
  // Delete takes a second click: the first one arms the button.
  const [armed, setArmed] = createSignal<string | null>(null);

  const RenameForm = (own: { id: string; name: string }) => {
    let input!: HTMLInputElement;
    onMount(() => input.focus());
    return (
      <form
        class="min-w-0 flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          const name = renameText().trim();
          if (name) views.rename(own.id, name);
          setRenaming(null);
        }}
      >
        <ControlledInput
          ref={(el) => (input = el)}
          class={inputClass}
          aria-label={`${t().renameView} ${own.name}`}
          value={renameText()}
          onInput={setRenameText}
          onKeyDown={(e) => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            e.stopPropagation();
            setRenaming(null);
          }}
          // The box also loses focus when it is taken away, after Escape or Enter: there is nothing left to save then.
          onFocusOut={(e) => renaming() === own.id && e.currentTarget.form?.requestSubmit()}
        />
      </form>
    );
  };

  return (
    <div class="flex flex-col gap-2 p-2">
      <ul class="flex flex-col" aria-label={t().views}>
        <Show when={views.state.views.length === 0}>
          <li class="px-2 py-3 text-center text-xs text-dg-muted">{t().noView}</li>
        </Show>
        <ById each={views.state.views}>
          {(view, id) => {
            const isActive = createMemo(() => id === views.state.activeViewId);
            const isDefault = createMemo(() => id === views.state.defaultViewId);
            const isRenaming = createMemo(() => renaming() === id);
            const isArmed = createMemo(() => armed() === id);
            return (
              <li class="group/view flex items-center gap-1.5 rounded-dg px-1.5 py-1 hover:bg-dg-hover focus-within:bg-dg-hover">
                <span aria-hidden="true" class="flex w-4 shrink-0 justify-center text-dg-accent">
                  <Show when={isActive()}>
                    <IconCheck />
                  </Show>
                </span>
                <Show when={!isRenaming()} fallback={<RenameForm id={id} name={view().name} />}>
                  <button
                    type="button"
                    aria-current={isActive() || undefined}
                    class={`flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-start ${isActive() ? 'font-semibold' : ''}`}
                    onClick={() => {
                      views.apply(id);
                      props.onApplied?.();
                    }}
                  >
                    <span class="truncate">{view().name}</span>
                    <Show when={isActive() && views.modified}>
                      <span class="size-2 shrink-0 rounded-full bg-dg-accent" role="img" aria-label={t().viewModified} title={t().viewModified} />
                    </Show>
                    <Show when={isDefault()}>
                      <span class="flex shrink-0 items-center gap-0.5 text-xs font-normal text-dg-muted">
                        <IconStar width={10} height={10} fill="currentColor" />
                        {t().defaultView}
                      </span>
                    </Show>
                    <Show when={view().readOnly}>
                      <span class="shrink-0 text-xs font-normal text-dg-muted">{t().builtIn}</span>
                    </Show>
                  </button>
                  <span
                    class={`flex shrink-0 items-center opacity-0 group-hover/view:opacity-100 group-focus-within/view:opacity-100 [@media(hover:none)]:opacity-100 ${isArmed() ? 'opacity-100' : ''}`}
                  >
                    <Show when={!view().readOnly}>
                      <button
                        type="button"
                        class={iconBtn}
                        aria-label={`${t().renameView} ${view().name}`}
                        title={t().renameView}
                        onClick={() => {
                          setRenameText(view().name);
                          setRenaming(id);
                        }}
                      >
                        <IconPencil />
                      </button>
                    </Show>
                    <button type="button" class={iconBtn} aria-label={`${t().duplicateView} ${view().name}`} title={t().duplicateView} onClick={() => views.duplicate(id)}>
                      <IconCopy />
                    </button>
                    <button
                      type="button"
                      class={iconBtn}
                      aria-label={`${t().setDefaultView} ${view().name}`}
                      aria-pressed={isDefault()}
                      title={t().setDefaultView}
                      onClick={() => views.setDefault(isDefault() ? null : id)}
                    >
                      <IconStar fill={isDefault() ? 'currentColor' : 'none'} />
                    </button>
                    <Show when={!view().readOnly}>
                      <button
                        type="button"
                        class={isArmed() ? 'rounded px-1.5 py-0.5 text-xs font-medium text-dg-danger hover:bg-dg-bg' : `${iconBtn} hover:text-dg-danger`}
                        aria-label={`${t().deleteView} ${view().name}`}
                        title={t().deleteView}
                        onFocusOut={() => setArmed(null)}
                        onClick={() => {
                          if (isArmed()) {
                            views.remove(id);
                            setArmed(null);
                          } else setArmed(id);
                        }}
                      >
                        <Show when={isArmed()} fallback={<IconTrash />}>
                          {t().deleteView}
                        </Show>
                      </button>
                    </Show>
                  </span>
                </Show>
              </li>
            );
          }}
        </ById>
      </ul>
      <Show when={views.modified && !views.activeView?.readOnly && views.activeView}>
        {(active) => (
          <div class="flex items-center gap-2 border-t border-dg-border ps-2 pt-2">
            <span class="min-w-0 flex-1 truncate text-xs text-dg-muted">{t().viewModified}</span>
            <button type="button" class={textBtn} onClick={() => views.saveActive()}>
              {t().saveView} “{active().name}”
            </button>
          </div>
        )}
      </Show>
      <form
        class="flex gap-1 border-t border-dg-border pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          views.saveAsNew(newName().trim() || t().newViewName);
          setNewName('');
        }}
      >
        <ControlledInput class={inputClass} aria-label={t().viewName} placeholder={t().newViewName} value={newName()} onInput={setNewName} />
        <button type="submit" class={textBtn}>
          {t().saveAsNewView}
        </button>
      </form>
    </div>
  );
}
