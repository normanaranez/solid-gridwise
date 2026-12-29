import { For, type JSX } from 'solid-js';
import { useLocale } from '../../i18n/LocaleProvider';

export const inputClass =
  'h-8 w-full rounded-dg border border-dg-input-border bg-dg-input px-2 text-dg-text outline-none focus-visible:border-dg-accent';

export function Field(props: { label: string; children: JSX.Element }) {
  return (
    <label class="flex flex-col gap-1 text-xs text-dg-muted">
      <span>{props.label}</span>
      {props.children}
    </label>
  );
}

export interface FilterEditorProps<TValue> {
  value: TValue | undefined;
  onChange: (value: TValue | undefined) => void;
  label: string;
}

/** The menu that picks a filter's condition. */
export function OperatorSelect<TOp extends string>(props: {
  value: TOp;
  ops: readonly TOp[];
  texts: Readonly<Record<TOp, string>>;
  label: string;
  onChange: (op: TOp) => void;
}) {
  const t = useLocale();
  return (
    <Field label={t().filterOperator}>
      <select class={inputClass} aria-label={`${props.label} ${t().filterOperator}`} onChange={(e) => props.onChange(e.currentTarget.value as TOp)}>
        <For each={props.ops}>
          {(op) => (
            <option value={op} selected={op === props.value}>
              {props.texts[op]}
            </option>
          )}
        </For>
      </select>
    </Field>
  );
}
