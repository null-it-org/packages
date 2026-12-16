<template>
  <FormFieldWrapper :is="CheckboxInput" :name />
</template>

<script setup lang="ts">
import CheckboxInput, { type CheckboxInputProps } from '../Input/CheckboxInput.vue';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `CheckboxInput`, except for its value: that is the value of `name` in the form. */
export interface CheckboxFormFieldProps
  extends /* @vue-ignore */ Omit<CheckboxInputProps, 'name'>, FormFieldSharedProps {}

defineProps<CheckboxFormFieldProps>();
</script>
