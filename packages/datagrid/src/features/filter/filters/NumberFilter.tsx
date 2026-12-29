import { Show } from 'solid-js';
import type { NumberFilterOp, NumberFilterValue } from '@gridwise/core';
import { ControlledInput } from '../../../components/ControlledInput';
import { useLocale } from '../../i18n/LocaleProvider';
import { Field, inputClass, OperatorSelect, type FilterEditorProps } from './shared';

const OPS: NumberFilterOp[] = [
  'equals',
  'notEquals',
  'lessThan',
  'lessThanOrEqual',
  'greaterThan',
  'greaterThanOrEqual',
  'between',
  'blank',
  'notBlank',
];

const toNum = (s: string): number | undefined => (s.trim() === '' ? undefined : Number(s));

export function NumberFilter(props: FilterEditorProps<NumberFilterValue>) {
  const t = useLocale();
  const op = (): NumberFilterOp => props.value?.op ?? 'equals';
  const texts = (): Record<NumberFilterOp, string> => ({
    equals: t().filterEquals,
    notEquals: t().filterNotEquals,
    lessThan: t().filterLessThan,
    lessThanOrEqual: t().filterLessThanOrEqual,
    greaterThan: t().filterGreaterThan,
    greaterThanOrEqual: t().filterGreaterThanOrEqual,
    between: t().filterBetween,
    blank: t().filterBlank,
    notBlank: t().filterNotBlank,
  });
  const set = (patch: Partial<NumberFilterValue>) => props.onChange({ kind: 'number', ...props.value, op: op(), ...patch });
  return (
    <div class="flex flex-col gap-2">
      <OperatorSelect value={op()} ops={OPS} texts={texts()} label={props.label} onChange={(next) => set({ op: next })} />
      <Show when={op() !== 'blank' && op() !== 'notBlank'}>
        <Field label={t().filterValue}>
          <ControlledInput
            type="number"
            class={inputClass}
            value={props.value?.value ?? ''}
            aria-label={`${props.label} ${t().filterValue}`}
            onInput={(text) => set({ value: toNum(text) })}
          />
        </Field>
      </Show>
      <Show when={op() === 'between'}>
        <Field label={t().filterValueTo}>
          <ControlledInput
            type="number"
            class={inputClass}
            value={props.value?.valueTo ?? ''}
            aria-label={`${props.label} ${t().filterValueTo}`}
            onInput={(text) => set({ valueTo: toNum(text) })}
          />
        </Field>
      </Show>
    </div>
  );
}
