<template>
  <FormFieldWrapper :is="TextAreaInput" :name />
</template>

<script setup lang="ts">
import TextAreaInput, { type TextAreaInputProps } from '../Input/TextAreaInput.vue';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `TextAreaInput`, except for its value: that is the value of `name` in the form. */
export interface TextAreaFormFieldProps
  extends /* @vue-ignore */ Omit<TextAreaInputProps, 'name'>, FormFieldSharedProps {}

defineProps<TextAreaFormFieldProps>();
</script>
