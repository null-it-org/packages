<template>
  <FormFieldWrapper :is="DateRangeInput" :from-form-data="formValueToRange" :name :to-form-data="rangeToFormValue" />
</template>

<script setup lang="ts">
import DateRangeInput, { type DateRangeInputProps } from '../Input/DateRangeInput.vue';
import { formValueToRange, rangeToFormValue } from '../shared/formDates';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `DateRangeInput`, except for its value: that is the `{ start, end }` of `name` in the form. */
export interface DateRangeFormFieldProps
  extends /* @vue-ignore */ Omit<DateRangeInputProps, 'name'>, FormFieldSharedProps {}

defineProps<DateRangeFormFieldProps>();
</script>
