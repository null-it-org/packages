<template>
  <FormFieldWrapper :is="CalendarInput" :from-form-data :multiple :name :to-form-data="datesToFormValue" />
</template>

<script setup lang="ts">
import CalendarInput, { type CalendarInputProps } from '../Input/CalendarInput.vue';
import { datesToFormValue, formValueToDates } from '../shared/formDates';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `CalendarInput`, except for its value: that is the date (or dates) of `name` in the form. */
export interface CalendarFormFieldProps
  extends /* @vue-ignore */ Omit<CalendarInputProps, 'name' | 'multiple'>, FormFieldSharedProps {
  /** Allows selecting several days. The value in the form is then an array. */
  multiple?: boolean;
}

const props = withDefaults(defineProps<CalendarFormFieldProps>(), {
  multiple: false,
});

const fromFormData = (value: unknown) => formValueToDates(value, props.multiple);
</script>
