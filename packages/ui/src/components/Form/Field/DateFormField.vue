<template>
  <FormFieldWrapper :is="DateInput" :from-form-data :multiple :name :to-form-data="datesToFormValue" />
</template>

<script setup lang="ts">
import DateInput, { type DateInputProps } from '../Input/DateInput.vue';
import { datesToFormValue, formValueToDates } from '../shared/formDates';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `DateInput`, except for its value: that is the date (or dates) of `name` in the form. */
export interface DateFormFieldProps
  extends /* @vue-ignore */ Omit<DateInputProps, 'name' | 'multiple'>, FormFieldSharedProps {
  /** Allows selecting several days. The value in the form is then an array. */
  multiple?: boolean;
}

const props = withDefaults(defineProps<DateFormFieldProps>(), {
  multiple: false,
});

const fromFormData = (value: unknown) => formValueToDates(value, props.multiple);
</script>
