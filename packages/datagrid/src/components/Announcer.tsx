import { createSignal, onCleanup } from 'solid-js';

export interface AnnouncerHandle {
  announce: (text: string) => void;
}

/**
 * A visually hidden live region. Each message is cleared first and set on the next frame,
 * so the same message twice in a row is read again.
 */
export function Announcer(props: { ref: (handle: AnnouncerHandle) => void }) {
  const [text, setText] = createSignal('');
  let frame = 0;
  onCleanup(() => {
    if (frame) cancelAnimationFrame(frame);
  });
  props.ref({
    announce: (next) => {
      setText('');
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setText(next));
    },
  });
  return (
    <div class="dg-sr" role="status" aria-live="polite" aria-atomic="true">
      {text()}
    </div>
  );
}
