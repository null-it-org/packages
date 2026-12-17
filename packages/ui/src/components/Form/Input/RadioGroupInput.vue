<template>
  <div :class="cn('w-xs', props.class)" data-testid="radio-group-input">
    <FormLabel :description :disabled :error :for="id" :label :required />

    <!-- Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root -->
    <RadioGroup
      v-bind="{ ...controlAttrs, ...$attrs }"
      :aria-labelledby="label ? ids.label : undefined"
      :disabled
      :model-value="modelValue as AcceptableValue"
      :name
      :required
      data-testid="radio-group-input-input"
      @update:model-value="value => (modelValue = value as T[keyof T])"
    >
      <div v-for="(option, index) in options" :key="index" class="flex items-center gap-2">
        <RadioGroupItem
          :id="`${id}-option-${index}`"
          :class="cn(error && 'border-destructive')"
          :disabled="isDisabled(option, index)"
          :value="option[valueKey] as AcceptableValue"
          data-testid="radio-group-input-item"
        />
        <Label
          :class="isDisabled(option, index) ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'"
          :for="`${id}-option-${index}`"
          data-testid="radio-group-input-item-label"
        >
          {{ option[labelKey] }}
        </Label>
      </div>
    </RadioGroup>

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts" generic="T extends Record<string, unknown>">
import type { AcceptableValue } from 'reka-ui';
import { onMounted, watch } from 'vue';
import { cn } from '../../../lib/utils';
import { Label } from '../../ui/label';
import { RadioGroup, RadioGroupItem } from '../../ui/radio-group';
import FormLabel from '../FormLabel.vue';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';

export type RadioGroupInputProps<T extends Record<string, unknown>> = Omit<InputSharedProps, 'placeholder'> & {
  options: T[];
  /** Key of the option property that is shown as its label */
  labelKey: keyof T;
  /** Key of the option property that is used as the value */
  valueKey?: keyof T;
  /** Selected while there is no value. Falls back to the first option, unless `dontDefaultFirst` is set. */
  defaultValue?: T[keyof T];
  dontDefaultFirst?: boolean;
  disabledWhen?: (option: T, index: number) => boolean;
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<RadioGroupInputProps<T>>(), {
  ...InputSharedDefaults,
  valueKey: () => 'id',
  defaultValue: undefined,
  disabledWhen: undefined,
});

/** `null` means that explicitly nothing is selected, so no default is applied */
const modelValue = defineModel<T[keyof T]>();

const { id, ids, controlAttrs } = useFormFieldA11y(props);

function isDisabled(option: T, index: number) {
  return props.disabled || props.disabledWhen?.(option, index) || false;
}

function applyDefault() {
  if (modelValue.value !== undefined) {
    return;
  }

  const value = props.defaultValue ?? (props.dontDefaultFirst ? undefined : props.options[0]?.[props.valueKey]);
  if (value !== undefined) {
    modelValue.value = value;
  }
}

onMounted(applyDefault);
// Options may only arrive after mounting, for example from a request
watch(() => props.options, applyDefault, { deep: true });
</script>
