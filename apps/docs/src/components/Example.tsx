import { lazy, Suspense, type Component } from 'solid-js';
import { LiveExample } from './LiveExample';

const modules = import.meta.glob<{ default: Component }>('../examples/*.tsx');
const sources = import.meta.glob<string>('../examples/*.tsx', { query: '?raw', import: 'default', eager: true });

/** `<Example name="Pinning" title="…" />` renders examples/Pinning.tsx with its source. The name never changes. */
export function Example(props: { name: string; title?: string }) {
  const path = `../examples/${props.name}.tsx`;
  const load = modules[path];
  if (!load) return <p class="text-rose-600">Unknown example “{props.name}”.</p>;
  const Live = lazy(load);
  const Preview = () => (
    <Suspense fallback={<div class="h-40 animate-pulse rounded-xl bg-surface" role="status" aria-label="Loading example" />}>
      <Live />
    </Suspense>
  );
  return <LiveExample title={props.title ?? props.name} file={`${props.name}.tsx`} component={Preview} source={sources[path] ?? ''} />;
}
