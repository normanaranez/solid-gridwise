import { Show } from 'solid-js';
import type { TextFilterOp, TextFilterValue } from '@gridwise/core';
import { ControlledInput } from '../../../components/ControlledInput';
import { useLocale } from '../../i18n/LocaleProvider';
import { Field, inputClass, OperatorSelect, type FilterEditorProps } from './shared';

const OPS: TextFilterOp[] = ['contains', 'notContains', 'equals', 'startsWith', 'endsWith', 'blank', 'notBlank'];

export function TextFilter(props: FilterEditorProps<TextFilterValue>) {
  const t = useLocale();
  const op = () => props.value?.op ?? 'contains';
  const texts = (): Record<TextFilterOp, string> => ({
    contains: t().filterContains,
    notContains: t().filterNotContains,
    equals: t().filterEquals,
    startsWith: t().filterStartsWith,
    endsWith: t().filterEndsWith,
    blank: t().filterBlank,
    notBlank: t().filterNotBlank,
  });
  return (
    <div class="flex flex-col gap-2">
      <OperatorSelect
        value={op()}
        ops={OPS}
        texts={texts()}
        label={props.label}
        onChange={(next) => props.onChange({ kind: 'text', op: next, value: props.value?.value ?? '' })}
      />
      <Show when={op() !== 'blank' && op() !== 'notBlank'}>
        <Field label={t().filterValue}>
          <ControlledInput
            class={inputClass}
            value={props.value?.value ?? ''}
            aria-label={`${props.label} ${t().filterValue}`}
            onInput={(value) => props.onChange({ kind: 'text', op: op(), value })}
          />
        </Field>
      </Show>
    </div>
  );
}
