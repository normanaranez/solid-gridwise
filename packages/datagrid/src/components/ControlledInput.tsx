import { createEffect, splitProps, untrack, type JSX } from 'solid-js';

export interface ControlledInputProps extends Omit<JSX.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onInput' | 'ref'> {
  value: string | number;
  onInput: (text: string) => void;
  ref?: (element: HTMLInputElement) => void;
}

/**
 * A text, number or date input that shows `value`. As in React, the box is only written to when it says something else:
 * a half-typed number or date has no value yet, and writing would erase it (docs/DECISIONS.md S17).
 */
export function ControlledInput(props: ControlledInputProps) {
  const [own, rest] = splitProps(props, ['value', 'onInput', 'ref']);
  // For the server's HTML, and read once: the spread below sets every property again when one of them changes.
  const initial = untrack(() => own.value);
  let element!: HTMLInputElement;
  createEffect(() => {
    const value = own.value;
    const shown = element.value;
    // "1.0" while typing "1.05" is the number 1 already.
    const same = rest.type === 'number' && shown !== '' && value !== '' ? Number(shown) === Number(value) : shown === String(value);
    if (!same) element.value = String(value);
  });
  return (
    <input
      {...rest}
      ref={(el) => {
        element = el;
        own.ref?.(el);
      }}
      value={initial}
      onInput={(e) => own.onInput(e.currentTarget.value)}
    />
  );
}
