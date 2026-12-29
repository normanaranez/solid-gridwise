import { createSignal, onCleanup, onMount, Show, type ParentProps } from 'solid-js';

/**
 * Renders its children only once they come near the viewport, so the landing page's
 * many live grids don't all mount (and cost CPU) on first load.
 */
export function LazyMount(props: ParentProps<{ height: number; label: string }>) {
  let el!: HTMLDivElement;
  const [mounted, setMounted] = createSignal(false);
  onMount(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(el);
    onCleanup(() => io.disconnect());
  });
  return (
    <div ref={el} style={{ 'min-height': `${props.height}px` }}>
      <Show when={mounted()} fallback={<div class="ov-skeleton" style={{ height: `${props.height}px` }} role="status" aria-label={`Loading ${props.label}`} />}>
        {props.children}
      </Show>
    </div>
  );
}
