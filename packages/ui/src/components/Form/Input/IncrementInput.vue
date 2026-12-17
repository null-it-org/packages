<template>
  <NumberField
    :id
    v-model="modelValue"
    :class="cn('w-xs gap-0', props.class)"
    :disable-wheel-change
    :disabled
    :format-options
    :invert-wheel-change
    :locale
    :max
    :min
    :name
    :readonly
    :required
    :step
    :step-snapping
    data-testid="increment-input"
  >
    <FormLabel :description :disabled :error :for="id" :label :required />

    <NumberFieldContent>
      <NumberFieldDecrement :aria-label="label ? `Decrease ${label}` : 'Decrease'" />
      <!-- Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root -->
      <NumberFieldInput
        v-bind="{ ...controlAttrs, ...$attrs }"
        :placeholder
        class="aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 h-9 px-10"
        data-testid="increment-input-input"
        @focus="onFocus"
      />
      <NumberFieldIncrement :aria-label="label ? `Increase ${label}` : 'Increase'" />
    </NumberFieldContent>

    <ValidationError :id="ids.error" :error />
  </NumberField>
</template>

<script setup lang="ts">
import { cn } from '../../../lib/utils';
import {
  NumberField,
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from '../../ui/number-field';
import FormLabel from '../FormLabel.vue';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';

export type IncrementInputProps = InputSharedProps & {
  min?: number;
  max?: number;
  step?: number;
  /** Rounds typed values to the nearest step, counted from `min` */
  stepSnapping?: boolean;
  /** How the value is displayed and parsed, for example as a currency */
  formatOptions?: Intl.NumberFormatOptions;
  /** Locale used to display and parse the value, for example `nl` */
  locale?: string;
  readonly?: boolean;
  disableWheelChange?: boolean;
  invertWheelChange?: boolean;
  /** By default the value is selected when the input is focused */
  disableAutoSelect?: boolean;
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<IncrementInputProps>(), {
  ...InputSharedDefaults,
  min: undefined,
  max: undefined,
  step: 1,
  stepSnapping: true,
  formatOptions: undefined,
  locale: undefined,
});

/** `undefined` (or `null`, when set by the caller) while the input is empty */
const modelValue = defineModel<number | null>();

const { id, ids, controlAttrs } = useFormFieldA11y(props);

function onFocus(event: FocusEvent) {
  if (!props.disableAutoSelect) {
    (event.target as HTMLInputElement).select();
  }
}
</script>
