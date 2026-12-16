<template>
  <FormFieldWrapper :is="TextInput" :name />
</template>

<script setup lang="ts">
import TextInput, { type TextInputProps } from '../Input/TextInput.vue';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `TextInput`, except for its value: that is the value of `name` in the form. */
export interface TextFormFieldProps extends /* @vue-ignore */ Omit<TextInputProps, 'name'>, FormFieldSharedProps {}

defineProps<TextFormFieldProps>();
</script>
