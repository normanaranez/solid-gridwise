import { lazy, Suspense, type Component } from 'solid-js';

const modules = import.meta.glob<{ default: Component }>('../examples/*.tsx');

/**
 * `<Example name="Pinning" />` renders examples/Pinning.tsx under a heading, which is what the e2e specs look for.
 * Phase 5 adds React's frame around it: the source, the settings and the theme.
 */
export function Example(props: { name: string; title?: string }) {
  const load = modules[`../examples/${props.name}.tsx`];
  if (!load) throw new Error(`Unknown example "${props.name}".`);
  const Live = lazy(load);
  return (
    <section>
      <h2>{props.title ?? props.name}</h2>
      <Suspense fallback={<p role="status">Loading example…</p>}>
        <Live />
      </Suspense>
    </section>
  );
}
