import { Show, type JSX } from 'solid-js';
import { ById } from '../ById';
import { Popover } from './Popover';

export interface MenuEntry {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** Display string for the shortcut, e.g. `⌘⇧L`. */
  shortcut?: string;
  separatorBefore?: boolean;
  icon?: JSX.Element;
  checked?: boolean;
}

/** Moves focus between menu items with the arrow, Home and End keys. */
export function onMenuKeyDown(e: KeyboardEvent & { currentTarget: HTMLElement }) {
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])'));
  const i = items.indexOf(document.activeElement as HTMLElement);
  let next: HTMLElement | undefined;
  if (e.key === 'ArrowDown') next = items[(i + 1) % items.length];
  else if (e.key === 'ArrowUp') next = items[(i - 1 + items.length) % items.length];
  else if (e.key === 'Home') next = items[0];
  else if (e.key === 'End') next = items[items.length - 1];
  if (next) {
    e.preventDefault();
    next.focus();
  }
}

export function MenuList(props: { items: MenuEntry[]; onClose: () => void; label: string }) {
  return (
    <div role="none" onKeyDown={onMenuKeyDown} aria-label={props.label} class="flex flex-col">
      <ById each={props.items}>
        {(item) => (
          <div role="none">
            <Show when={item().separatorBefore}>
              <div role="separator" class="my-1 h-px bg-dg-border" />
            </Show>
            <button
              type="button"
              role={item().checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
              aria-checked={item().checked}
              aria-disabled={item().disabled || undefined}
              disabled={item().disabled}
              onClick={() => {
                item().onSelect();
                props.onClose();
              }}
              class="flex w-full items-center gap-2 rounded-dg px-2 py-1.5 text-start hover:bg-dg-hover focus-visible:bg-dg-hover disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span class="flex w-4 justify-center text-dg-muted">{item().icon}</span>
              <span class="flex-1 whitespace-nowrap">{item().label}</span>
              <Show when={item().shortcut}>
                <kbd class="ms-4 font-dg text-xs text-dg-muted">{item().shortcut}</kbd>
              </Show>
            </button>
          </div>
        )}
      </ById>
    </div>
  );
}

export function Menu(props: {
  open: boolean;
  anchor: HTMLElement | null;
  container: HTMLElement | null;
  onClose: () => void;
  items: MenuEntry[];
  label: string;
  placement?: 'bottom-start' | 'bottom-end';
}) {
  return (
    <Popover
      open={props.open}
      anchor={props.anchor}
      container={props.container}
      onClose={props.onClose}
      role="menu"
      label={props.label}
      placement={props.placement}
    >
      <MenuList items={props.items} onClose={props.onClose} label={props.label} />
    </Popover>
  );
}
