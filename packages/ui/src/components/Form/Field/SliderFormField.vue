<template>
  <FormFieldWrapper :is="SliderInput" :name />
</template>

<script setup lang="ts">
import SliderInput, { type SliderInputProps } from '../Input/SliderInput.vue';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `SliderInput`, except for its value: that is the value of `name` in the form. */
export interface SliderFormFieldProps extends /* @vue-ignore */ Omit<SliderInputProps, 'name'>, FormFieldSharedProps {}

defineProps<SliderFormFieldProps>();
</script>
