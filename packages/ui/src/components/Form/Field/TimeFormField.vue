<template>
  <FormFieldWrapper :is="TimeInput" :from-form-data="formValueToTime" :name :to-form-data="timeToFormValue" />
</template>

<script setup lang="ts">
import TimeInput, { type TimeInputProps } from '../Input/TimeInput.vue';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';
import { formValueToTime, timeToFormValue } from '../shared/formTime';
import FormFieldWrapper from './FormFieldWrapper.vue';

/** Takes the props of `TimeInput`, except for its value: that is the `HH:MM:SS` of `name` in the form. */
export interface TimeFormFieldProps extends /* @vue-ignore */ Omit<TimeInputProps, 'name'>, FormFieldSharedProps {}

defineProps<TimeFormFieldProps>();
</script>
