import { Show } from 'solid-js';
import { IconArrowDown, IconArrowUp } from '../../components/Icons';

export function SortIndicator(props: { direction: false | 'asc' | 'desc'; index: number; multi: boolean }) {
  return (
    <Show when={props.direction}>
      <span class="inline-flex items-center gap-0.5 text-dg-accent" aria-hidden="true">
        <Show when={props.direction === 'asc'} fallback={<IconArrowDown />}>
          <IconArrowUp />
        </Show>
        <Show when={props.multi}>
          <span class="min-w-3.5 rounded-full bg-dg-accent px-1 text-center text-[10px] leading-3.5 text-dg-accent-text">
            {props.index + 1}
          </span>
        </Show>
      </span>
    </Show>
  );
}
