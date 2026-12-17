<template>
  <FormFieldWrapper :is="SwitchInput" :from-form-data :name :to-form-data normalize />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import SwitchInput, { type SwitchInputProps } from '../Input/SwitchInput.vue';
import type { FormValue } from '../shared/FormContext';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/**
 * Takes the props of `SwitchInput`, except for its value: that is the boolean of `name` in the form, or with `multiple`
 * whether the array of `name` contains `multipleValue`.
 */
export interface SwitchFormFieldProps extends /* @vue-ignore */ Omit<SwitchInputProps, 'name'>, FormFieldSharedProps {
  /** Binds the switch to one entry of an array, which several switches can share */
  multiple?: boolean;
  /** The entry that is in the array while the switch is on */
  multipleValue?: string | number | boolean;
}

const props = withDefaults(defineProps<SwitchFormFieldProps>(), {
  multiple: false,
  multipleValue: undefined,
});

onMounted(() => {
  if (props.multiple && props.multipleValue === undefined) {
    console.error('[ui] SwitchFormField needs a `multipleValue` when `multiple` is set.');
  }
});

function fromFormData(value: unknown): boolean {
  if (props.multiple && props.multipleValue !== undefined) {
    return Array.isArray(value) && value.includes(props.multipleValue);
  }

  return Boolean(value);
}

function toFormData(checked: boolean, current: unknown): FormValue {
  const entry = props.multipleValue;
  if (!props.multiple || entry === undefined) {
    return checked;
  }

  const others = (Array.isArray(current) ? (current as FormValue[]) : []).filter(value => value !== entry);
  if (!checked) {
    return others;
  }

  // Keeps the array as it is when the entry is already in it
  return Array.isArray(current) && current.includes(entry) ? (current as FormValue[]) : [...others, entry];
}
</script>
