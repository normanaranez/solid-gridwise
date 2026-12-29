import { createEffect, createSignal, onCleanup, onMount, Show, type JSX } from 'solid-js';
import { Portal } from 'solid-js/web';
import { useGridUi } from '../GridContext';
import { px } from '../px';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface PopoverProps {
  open: boolean;
  anchor: HTMLElement | null;
  onClose: () => void;
  /** Element to render into; must be inside the grid root so theme variables apply. */
  container: HTMLElement | null;
  children: JSX.Element;
  class?: string;
  role?: 'dialog' | 'menu';
  label: string;
  placement?: 'bottom-start' | 'bottom-end';
  /** Focus the first focusable child on open (default true). */
  autoFocus?: boolean;
}

/**
 * A positioned popover that traps Tab focus, closes on Escape or outside
 * click, and returns focus to its anchor when it closes.
 */
export function Popover(props: PopoverProps) {
  return (
    <Show when={props.open && props.container}>
      {(container) => (
        <Portal mount={container()}>
          <PopoverPanel {...props} />
        </Portal>
      )}
    </Show>
  );
}

const stop = (e: Event) => e.stopPropagation();

function PopoverPanel(props: PopoverProps) {
  const ui = useGridUi();
  let panel!: HTMLDivElement;
  const role = () => props.role ?? 'dialog';
  const [pos, setPos] = createSignal<{ top: number; left: number } | null>(null);

  createEffect(() => {
    const { anchor, placement } = props;
    if (!anchor) return;
    let above = false;
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const w = panel.offsetWidth;
      const h = panel.offsetHeight;
      const rtl = getComputedStyle(anchor).direction === 'rtl';
      const alignEnd = placement === 'bottom-end' ? !rtl : rtl;
      let left = alignEnd ? r.right - w : r.left;
      let top = r.bottom + 4;
      left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
      // Keep the side while the popover fits there, so it doesn't jump when its content changes.
      if (above ? r.top - h - 4 < 8 : top + h > window.innerHeight - 8) above = top + h > window.innerHeight - 8;
      if (above) top = Math.max(8, r.top - h - 4);
      setPos({ top, left });
    };
    place();
    const frame = requestAnimationFrame(() => {
      // Its real size is known now: choose the side again.
      above = false;
      place();
    });
    // The content can grow while it is open (a second filter condition).
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
    resize?.observe(panel);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    onCleanup(() => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    });
  });

  // Focus in on open, back to the anchor on close.
  onMount(() => {
    const previous = document.activeElement as HTMLElement | null;
    onCleanup(() => (props.anchor ?? previous)?.focus());
    if (props.autoFocus === false) return;
    const focusIn = () => (panel.querySelector<HTMLElement>(FOCUSABLE) ?? panel).focus();
    // Focus now, so a key pressed straight after opening (Escape) reaches the
    // popover, and again next frame to win over the grid's own rAF cell focus.
    focusIn();
    const frame = requestAnimationFrame(focusIn);
    onCleanup(() => cancelAnimationFrame(frame));
  });

  onMount(() => {
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panel.contains(target) || props.anchor?.contains(target)) return;
      props.onClose();
    };
    document.addEventListener('pointerdown', onDown, true);
    onCleanup(() => document.removeEventListener('pointerdown', onDown, true));
  });

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      props.onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) return;
    const first = items[0] as HTMLElement;
    const last = items[items.length - 1] as HTMLElement;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      ref={panel}
      role={role()}
      aria-label={props.label}
      aria-modal={role() === 'dialog' ? 'false' : undefined}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      // Solid's delegated events bubble through portals: without this, a click in a header's
      // menu or filter would also sort the column.
      onClick={stop}
      onPointerDown={stop}
      onMouseDown={stop}
      onDblClick={stop}
      class={`fixed z-50 min-w-48 rounded-dg bg-dg-menu p-1 text-dg-text shadow-dg-menu outline-none ${ui.classNames.menu ?? ''} ${props.class ?? ''}`}
      style={{ top: px(pos()?.top ?? -9999), left: px(pos()?.left ?? -9999) }}
    >
      {props.children}
    </div>
  );
}
