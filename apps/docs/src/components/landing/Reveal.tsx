import { createSignal, onCleanup, onMount, splitProps, type JSX, type ParentProps, type ValidComponent } from 'solid-js';
import { Dynamic } from 'solid-js/web';

interface RevealProps extends JSX.HTMLAttributes<HTMLElement> {
  as?: ValidComponent;
  delay?: number;
}

/** Fades and lifts its content in the first time it scrolls into view. `delay` staggers siblings. */
export function Reveal(props: ParentProps<RevealProps>) {
  const [own, rest] = splitProps(props, ['as', 'delay', 'class', 'children']);
  let el!: HTMLElement;
  const [shown, setShown] = createSignal(false);
  onMount(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    onCleanup(() => io.disconnect());
  });
  return (
    <Dynamic
      component={own.as ?? 'div'}
      ref={(node: HTMLElement) => (el = node)}
      class={`gw-reveal ${shown() ? 'is-visible' : ''} ${own.class ?? ''}`}
      style={{ '--d': own.delay ?? 0 }}
      {...rest}
    >
      {own.children}
    </Dynamic>
  );
}
