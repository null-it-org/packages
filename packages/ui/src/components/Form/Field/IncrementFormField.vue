<template>
  <FormFieldWrapper :is="IncrementInput" :name />
</template>

<script setup lang="ts">
import IncrementInput, { type IncrementInputProps } from '../Input/IncrementInput.vue';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `IncrementInput`, except for its value: that is the value of `name` in the form. */
export interface IncrementFormFieldProps
  extends /* @vue-ignore */ Omit<IncrementInputProps, 'name'>, FormFieldSharedProps {}

defineProps<IncrementFormFieldProps>();
</script>
