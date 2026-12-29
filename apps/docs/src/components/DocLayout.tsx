import { A, useLocation } from '@solidjs/router';
import { createEffect, createMemo, createSignal, For, on, onCleanup, Show, type ParentProps } from 'solid-js';
import { allPages, nav, pageTitle } from '../nav';
import { RepoLinks } from './RepoLinks';
import { ExampleSettings } from './site/ExampleSettings';
import { FrameworkSwitcher } from './site/FrameworkSwitcher';
import { CloseIcon } from './site/Icons';
import { SiteFooter } from './site/SiteFooter';
import { SiteHeader } from './site/SiteHeader';
import { SponsorButton } from './site/SponsorButton';

function Toc(props: { article: HTMLElement | undefined }) {
  const [headings, setHeadings] = createSignal<{ id: string; text: string; level: number }[]>([]);
  // A page loads after its route, so watch the article instead of reading it once.
  createEffect(() => {
    const { article } = props;
    if (!article) return;
    const read = () => {
      const next = [...article.querySelectorAll<HTMLElement>('h2[id], h3[id]')].map((el) => ({ id: el.id, text: el.textContent ?? '', level: el.tagName === 'H2' ? 2 : 3 }));
      if (JSON.stringify(next) !== JSON.stringify(headings())) setHeadings(next);
    };
    let frame = requestAnimationFrame(read);
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    });
    observer.observe(article, { childList: true, subtree: true });
    onCleanup(() => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    });
  });
  return (
    <Show when={headings().length >= 2}>
      <nav aria-label="On this page" class="sticky top-24 hidden max-h-[calc(100vh-7rem)] w-56 shrink-0 overflow-auto text-sm xl:block">
        <p class="mb-3 text-xs font-bold tracking-wider text-heading uppercase">On this page</p>
        <ul class="space-y-2 border-s border-line">
          <For each={headings()}>
            {(h) => (
              <li class={h.level === 3 ? 'ps-6' : 'ps-3'}>
                <a href={`#${h.id}`} class="-ms-px block text-fg-muted transition-colors hover:text-heading">
                  {h.text}
                </a>
              </li>
            )}
          </For>
        </ul>
      </nav>
    </Show>
  );
}

function SideNav(props: { onNavigate?: () => void }) {
  const [query, setQuery] = createSignal('');
  const q = createMemo(() => query().trim().toLowerCase());
  const shown = (page: (typeof allPages)[number]) => !q() || `${page.title} ${page.keywords ?? ''}`.toLowerCase().includes(q());
  const sections = createMemo(() => nav.filter((s) => s.pages.some(shown)));
  return (
    <nav aria-label="Documentation" class="flex flex-col gap-6 text-sm">
      <input
        type="search"
        aria-label="Search documentation"
        placeholder="Filter pages…"
        value={query()}
        onInput={(e) => setQuery(e.currentTarget.value)}
        class="h-9 w-full rounded-[var(--radius-control)] border border-line bg-page px-3 text-heading placeholder:text-fg-muted"
      />
      <Show when={sections().length === 0}>
        <p class="text-fg-muted">No pages match “{query()}”.</p>
      </Show>
      <For each={sections()}>
        {(section) => (
          <div>
            <p class="mb-2 text-xs font-bold tracking-wider text-heading uppercase">{section.title}</p>
            <ul class="space-y-0.5 border-s border-line">
              <For each={section.pages.filter(shown)}>
                {(p) => (
                  <li>
                    <A
                      href={`/${p.slug}`}
                      end
                      onClick={() => props.onNavigate?.()}
                      class="-ms-px flex items-center gap-2 border-s-2 py-1.5 ps-3 transition-colors"
                      activeClass="border-gw-blue-500 font-semibold text-link"
                      inactiveClass="border-transparent text-fg-muted hover:border-line-strong hover:text-heading"
                    >
                      {p.title}
                      <Show when={p.advanced}>
                        <span class="rounded-full border border-line px-1.5 text-[10px] font-semibold tracking-wide text-fg-muted uppercase">Advanced</span>
                      </Show>
                    </A>
                  </li>
                )}
              </For>
            </ul>
          </div>
        )}
      </For>
    </nav>
  );
}

/** Slide-out navigation for small screens. */
function Drawer(props: { onClose: () => void }) {
  let panel!: HTMLDivElement;
  createEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panel.querySelector<HTMLElement>('button, a, input')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    onCleanup(() => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      opener?.focus();
    });
  });
  return (
    <div class="fixed inset-0 z-50 lg:hidden">
      <div class="gw-fade-in absolute inset-0 bg-gw-navy-950/60 backdrop-blur-sm" onClick={() => props.onClose()} aria-hidden="true" />
      <div
        id="site-drawer"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        class="gw-slide-in absolute inset-y-0 start-0 flex w-[min(20rem,88vw)] flex-col gap-5 overflow-auto border-e border-line bg-page p-4"
      >
        <div class="flex items-center justify-between">
          <span class="font-display font-bold text-heading">Menu</span>
          <button type="button" aria-label="Close navigation" onClick={() => props.onClose()} class="flex size-9 items-center justify-center rounded-[var(--radius-control)] text-heading hover:bg-hover">
            <CloseIcon />
          </button>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <RepoLinks />
          <SponsorButton />
        </div>
        <FrameworkSwitcher class="self-start" />
        <ExampleSettings showLabel />
        <SideNav onNavigate={() => props.onClose()} />
      </div>
    </div>
  );
}

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function DocLayout(props: ParentProps) {
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [article, setArticle] = createSignal<HTMLElement>();
  const location = useLocation();
  const slug = createMemo(() => location.pathname.slice(base.length).replace(/^\/|\/$/g, ''));
  const page = createMemo(() => allPages.find((p) => p.slug === slug()));

  // A prerendered page is already on screen when the app mounts: skip the fade-ins until the first navigation.
  createEffect(on(slug, () => document.documentElement.classList.remove('gw-prerendered'), { defer: true }));

  // The built HTML of each route carries its own head; keep it right after client-side navigation too.
  createEffect(() => {
    document.title = pageTitle(page());
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = __SITE_URL__ + slug();
  });

  return (
    <div class="flex min-h-screen flex-col">
      <a
        href="#content"
        class="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-[var(--radius-control)] focus:bg-page focus:px-4 focus:py-2 focus:font-semibold focus:text-heading focus:shadow-lg"
      >
        Skip to content
      </a>
      <SiteHeader menuOpen={menuOpen()} onOpenMenu={() => setMenuOpen(true)} />
      <Show when={menuOpen()}>
        <Drawer onClose={() => setMenuOpen(false)} />
      </Show>
      <Show
        when={page()?.layout === 'full'}
        fallback={
          <div class="mx-auto flex w-full max-w-[90rem] flex-1 gap-10 px-4 sm:px-6">
            <aside class="hidden w-60 shrink-0 lg:sticky lg:top-16 lg:block lg:h-[calc(100vh-4rem)] lg:overflow-auto lg:py-8 lg:pe-2">
              <SideNav />
            </aside>
            <main id="content" class="min-w-0 flex-1 py-10">
              {/* A new element for each page, so its fade-in runs again. */}
              <Show when={`/${slug()}`} keyed>
                <article ref={setArticle} class="gw-page-in prose-docs max-w-none">
                  {props.children}
                </article>
              </Show>
            </main>
            <div class="py-10">
              <Toc article={article()} />
            </div>
          </div>
        }
      >
        <Show when={`/${slug()}`} keyed>
          <main id="content" class="gw-page-in flex-1">
            {props.children}
          </main>
        </Show>
      </Show>
      <SiteFooter />
    </div>
  );
}
