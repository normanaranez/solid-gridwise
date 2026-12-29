import { createMemo, For, Show } from 'solid-js';
import { dateFilterOps, dateFilterTexts, dateOpNeedsValue, datePresets, type DateFilterValue } from '@gridwise/core';
import { ControlledInput } from '../../../components/ControlledInput';
import { useGridUi } from '../../../components/GridContext';
import { useLocale } from '../../i18n/LocaleProvider';
import { Field, inputClass, OperatorSelect, type FilterEditorProps } from './shared';

/** `presets={false}` leaves out the preset buttons; the menu still has them. */
export function DateFilter(props: FilterEditorProps<DateFilterValue> & { presets?: boolean }) {
  const ui = useGridUi();
  const t = useLocale();
  const op = () => props.value?.op ?? 'on';
  const texts = createMemo(() => dateFilterTexts(t()));
  const offered = createMemo(() => datePresets(ui.props.dateFilterPresets));
  const set = (patch: Partial<DateFilterValue>) => props.onChange({ kind: 'date', op: op(), ...props.value, ...patch });
  return (
    <div class="flex flex-col gap-2">
      <Show when={(props.presets ?? true) && offered().length}>
        <div class="flex flex-wrap gap-1" role="group" aria-label={props.label}>
          <For each={offered()}>
            {(preset) => (
              <button
                type="button"
                aria-pressed={op() === preset}
                onClick={() => props.onChange({ kind: 'date', op: preset })}
                class={`rounded-dg border px-2 py-0.5 text-xs ${op() === preset ? 'border-dg-accent bg-dg-accent text-dg-accent-text' : 'border-dg-input-border'}`}
              >
                {texts()[preset]}
              </button>
            )}
          </For>
        </div>
      </Show>
      <OperatorSelect value={op()} ops={dateFilterOps(offered(), op())} texts={texts()} label={props.label} onChange={(next) => set({ op: next })} />
      <Show when={dateOpNeedsValue(op())}>
        <Field label={t().filterValue}>
          <ControlledInput
            type="date"
            class={inputClass}
            value={props.value?.value ?? ''}
            aria-label={`${props.label} ${t().filterValue}`}
            onInput={(text) => set({ value: text || undefined })}
          />
        </Field>
      </Show>
      <Show when={op() === 'between'}>
        <Field label={t().filterValueTo}>
          <ControlledInput
            type="date"
            class={inputClass}
            value={props.value?.valueTo ?? ''}
            aria-label={`${props.label} ${t().filterValueTo}`}
            onInput={(text) => set({ valueTo: text || undefined })}
          />
        </Field>
      </Show>
    </div>
  );
}
