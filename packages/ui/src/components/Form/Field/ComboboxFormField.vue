<template>
  <FormFieldWrapper :is="ComboboxInput" :multiple :name :to-form-data :value-key normalize>
    <template v-if="$slots.option" #option="slotProps">
      <slot name="option" v-bind="slotProps as { option: Record<string, unknown>; label: string }" />
    </template>
  </FormFieldWrapper>
</template>

<script setup lang="ts">
import ComboboxInput, { type ComboboxInputProps } from '../Input/ComboboxInput.vue';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import { optionsToFormValue } from '../shared/optionValues';
import FormFieldWrapper from './FormFieldWrapper.vue';

/**
 * Takes the props of `ComboboxInput`, except for its value: the form holds the `valueKey` of the selected option (or an
 * array of them with `multiple`) under `name`.
 */
export interface ComboboxFormFieldProps
  extends /* @vue-ignore */ Omit<ComboboxInputProps, 'name' | 'valueKey' | 'multiple'>, FormFieldSharedProps {
  /** Key of the option property that is kept in the form */
  valueKey?: string;
  multiple?: boolean;
}

const props = withDefaults(defineProps<ComboboxFormFieldProps>(), {
  valueKey: 'value',
  multiple: false,
});

defineSlots<{
  /** Content of an option in the list */
  option?: (props: { option: Record<string, unknown>; label: string }) => unknown;
}>();

const toFormData = (value: unknown) => optionsToFormValue(value, props.valueKey);
</script>
