import { Route, Router } from '@solidjs/router';
import { createSignal, For, lazy, Suspense, type Component, type ParentProps } from 'solid-js';
import { render } from 'solid-js/web';
import { DataGridThemeProvider } from '@gridwise/solid';
import '@gridwise/solid/styles.css';
import './index.css';
import { gridwiseTheme } from './brand/gridTheme';
import { allPages } from './nav';

const pages = import.meta.glob<{ default: Component }>('./pages/**/*.mdx');
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

const NotFound = () => <p>Page not found.</p>;

function pageFor(slug: string): Component {
  const load = pages[`./pages/${slug || 'index'}.mdx`];
  return load ? lazy(load) : NotFound;
}

// Phase 5 replaces this shell with React's layout and its theme settings. The brand theme is here already: the
// accessibility tests of the examples measure its colours.
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const [isDark, setDark] = createSignal(systemDark.matches);
systemDark.addEventListener('change', () => setDark(systemDark.matches));

const Layout = (props: ParentProps) => (
  <DataGridThemeProvider theme={gridwiseTheme} colorMode={isDark() ? 'dark' : 'light'}>
    <nav aria-label="Documentation" class="p-4">
      <For each={allPages}>{(page) => <a href={`${base}/${page.slug}`}>{page.title}</a>}</For>
    </nav>
    <main class="p-4">
      <Suspense fallback={<p>Loading…</p>}>{props.children}</Suspense>
    </main>
  </DataGridThemeProvider>
);

render(
  () => (
    <Router base={base} root={Layout}>
      <For each={allPages}>{(page) => <Route path={`/${page.slug}`} component={pageFor(page.slug)} />}</For>
      <Route path="*" component={NotFound} />
    </Router>
  ),
  document.getElementById('root')!,
);
