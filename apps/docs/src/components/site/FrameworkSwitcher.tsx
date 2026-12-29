import { useLocation } from '@solidjs/router';
import { createEffect, createSignal, createUniqueId, For, onCleanup, Show } from 'solid-js';
import { CURRENT_FRAMEWORK, FRAMEWORKS } from '../../brand/frameworks';
import { FrameworkIcon } from './FrameworkIcon';
import { Link } from './Link';

const current = FRAMEWORKS.find((f) => f.id === CURRENT_FRAMEWORK)!;
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * One button showing this site's framework; it opens a list of every framework
 * (from `FRAMEWORKS`, so adding one needs no change here), each linking to the
 * page you're on in that framework's docs. The sites share their paths.
 */
export function FrameworkSwitcher(props: { class?: string; align?: 'start' | 'end' }) {
  const location = useLocation();
  // Solid Router's pathname has the site's base in front.
  const pathname = () => location.pathname.slice(base.length) || '/';
  // Open for one path only, so navigating (the list's own link included) closes it.
  const [openOn, setOpenOn] = createSignal<string | null>(null);
  const open = () => openOn() === pathname();
  const setOpen = (next: boolean) => setOpenOn(next ? pathname() : null);
  let root!: HTMLElement;
  let button!: HTMLButtonElement;
  const listId = createUniqueId();
  const path = () => pathname().replace(/^\//, '') + location.hash;

  createEffect(() => {
    if (!open()) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.contains(e.target as Node)) setOpenOn(null);
    };
    // On the document, because clicking the list's own text leaves focus on the body; in the capture
    // phase, so stopping it keeps a drawer around the switcher from closing too.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      setOpenOn(null);
      button.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey, true);
    onCleanup(() => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey, true);
    });
  });

  return (
    <nav
      ref={root}
      aria-label="Framework"
      class={`relative ${props.class ?? ''}`}
      onFocusOut={(e) => {
        // Only when focus moves to something else: clicking the list's own text blurs to nothing
        // (outside clicks are handled on pointerdown).
        const next = e.relatedTarget as Node | null;
        if (open() && next && !root.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open()}
        aria-controls={listId}
        title="Switch framework"
        onClick={() => setOpen(!open())}
        class="flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm font-semibold text-heading transition-colors hover:bg-hover"
      >
        <FrameworkIcon id={current.id} size={16} />
        {current.name}
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" class={`text-fg-muted transition-transform ${open() ? 'rotate-180' : ''}`}>
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <Show when={open()}>
        <div
          id={listId}
          class={`absolute top-full z-50 mt-2 w-64 rounded-xl border border-line bg-page p-1.5 shadow-lg ${props.align === 'end' ? 'end-0' : 'start-0'}`}
        >
          <p class="px-2.5 pt-1.5 pb-2 text-xs font-bold tracking-wider text-fg-muted uppercase">GridWise for</p>
          <ul class="flex flex-col gap-0.5">
            <For each={FRAMEWORKS}>
              {(f) => {
                const isCurrent = f.id === CURRENT_FRAMEWORK;
                const linkClass = `flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-hover ${isCurrent ? 'bg-hover' : ''}`;
                const body = (
                  <>
                    <FrameworkIcon id={f.id} size={20} />
                    <span class="flex min-w-0 flex-col">
                      <span class="text-sm font-semibold text-heading">{f.name}</span>
                      <span class="truncate font-mono text-[11px] text-fg-muted">{f.pkg}</span>
                    </span>
                    <Show when={isCurrent}>
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" class="ms-auto text-link">
                        <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                    </Show>
                  </>
                );
                return (
                  <li>
                    {isCurrent ? (
                      <Link to={pathname() + location.hash} aria-current="page" class={linkClass} onClick={() => setOpen(false)}>
                        {body}
                      </Link>
                    ) : (
                      <a href={f.docs + path()} class={linkClass}>
                        {body}
                      </a>
                    )}
                  </li>
                );
              }}
            </For>
          </ul>
        </div>
      </Show>
    </nav>
  );
}
