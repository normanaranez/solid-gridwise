import { Route, Router } from '@solidjs/router';
import { QueryClient, QueryClientProvider } from '@tanstack/solid-query';
import { For, lazy, Suspense, type Component } from 'solid-js';
import { render } from 'solid-js/web';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '@gridwise/solid/styles.css';
import './index.css';
import { DocLayout } from './components/DocLayout';
import { DocsSettingsProvider } from './components/DocsSettings';
import { allPages } from './nav';

// Each route is also a static file (`features/sorting.html`); a link to that name opens the route.
// Runs before the router is created, because the router reads the URL then.
if (window.location.pathname.endsWith('.html')) {
  const clean = window.location.pathname.replace(/(?:\/index)?\.html$/, '') || '/';
  window.history.replaceState(null, '', clean + window.location.search + window.location.hash);
}

type PageModule = { default: Component };
const pages = import.meta.glob<PageModule>('./pages/**/*.mdx');
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Page modules already loaded, rendered without a Suspense fallback. */
const loaded: Record<string, PageModule> = {};

const NotFound = () => <p>Page not found.</p>;

function pageFor(slug: string): Component {
  const file = `./pages/${slug || 'index'}.mdx`;
  const load = pages[file];
  if (!load) return NotFound;
  const Page = lazy(load);
  return () => {
    const ready = loaded[file];
    if (ready) return <ready.default />;
    return (
      <Suspense fallback={<p class="text-zinc-500">Loading…</p>}>
        <Page />
      </Suspense>
    );
  };
}

const queryClient = new QueryClient();

function mount() {
  const root = document.getElementById('root')!;
  // Solid adds to what is there; the prerendered copy of the page goes in the same moment.
  root.textContent = '';
  render(
    () => (
      <QueryClientProvider client={queryClient}>
        <DocsSettingsProvider>
          <Router base={base} root={DocLayout}>
            <For each={allPages}>{(page) => <Route path={`/${page.slug}`} component={pageFor(page.slug)} />}</For>
            <Route path="*" component={NotFound} />
          </Router>
        </DocsSettingsProvider>
      </QueryClientProvider>
    ),
    root,
  );
}

// Load the first page before rendering: the prerendered HTML in #root stays on
// screen until the same page replaces it, never "Loading…".
const firstFile = `./pages/${window.location.pathname.slice(import.meta.env.BASE_URL.length).replace(/\/$/, '') || 'index'}.mdx`;
const firstPage = pages[firstFile]?.();
if (firstPage) {
  firstPage.then((mod) => {
    loaded[firstFile] = mod;
    mount();
  }, mount);
} else {
  mount();
}
