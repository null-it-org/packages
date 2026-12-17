<template>
  <FormFieldWrapper
    :is="CalendarRangeInput"
    :from-form-data="formValueToRange"
    :name
    :to-form-data="rangeToFormValue"
  />
</template>

<script setup lang="ts">
import CalendarRangeInput, { type CalendarRangeInputProps } from '../Input/CalendarRangeInput.vue';
import { formValueToRange, rangeToFormValue } from '../shared/formDates';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `CalendarRangeInput`, except for its value: that is the `{ start, end }` of `name` in the form. */
export interface CalendarRangeFormFieldProps
  extends /* @vue-ignore */ Omit<CalendarRangeInputProps, 'name'>, FormFieldSharedProps {}

defineProps<CalendarRangeFormFieldProps>();
</script>
