<template>
  <FormFieldWrapper :is="RadioGroupInput" :name />
</template>

<script setup lang="ts">
import RadioGroupInput, { type RadioGroupInputProps } from '../Input/RadioGroupInput.vue';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `RadioGroupInput`, except for its value: that is the value of `name` in the form. */
export interface RadioGroupFormFieldProps
  extends /* @vue-ignore */ Omit<RadioGroupInputProps<Record<string, unknown>>, 'name'>, FormFieldSharedProps {}

defineProps<RadioGroupFormFieldProps>();
</script>
