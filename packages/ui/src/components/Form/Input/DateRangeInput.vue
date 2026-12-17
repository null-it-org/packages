<template>
  <div :class="cn('grid w-xs', props.class)" data-testid="date-range-input">
    <FormLabel :description :disabled :error :for="id" :label :required />

    <!-- Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root -->
    <DatePickerPopover
      v-model:open="open"
      :control-attrs="{ ...triggerAttrs, ...$attrs }"
      :disabled
      :label
      :label-id="ids.label"
      :placeholder
      :title
      :value="text"
    >
      <RangeCalendar
        :calendar-label="label || 'Calendar'"
        :default-placeholder="modelValue?.start ? undefined : defaultMonth"
        :disabled
        :is-date-unavailable="isDateUnavailable"
        :locale
        :max-value="maxValue"
        :min-value="minValue"
        :model-value="modelValue"
        :number-of-months="numberOfMonths"
        :week-starts-on="weekStartsOn"
        data-testid="date-range-input-calendar"
        initial-focus
        @update:model-value="onUpdate"
      />
    </DatePickerPopover>

    <template v-if="name && modelValue?.start && modelValue.end">
      <input :disabled :name="`${name}[start]`" :value="modelValue.start.toString()" type="hidden" />
      <input :disabled :name="`${name}[end]`" :value="modelValue.end.toString()" type="hidden" />
    </template>

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { formatDateRange } from '../../../lib/dateTime';
import { cn } from '../../../lib/utils';
import { RangeCalendar } from '../../ui/range-calendar';
import FormLabel from '../FormLabel.vue';
import { CalendarSharedDefaults, type CalendarSharedProps, type DateRangeValue } from '../shared/CalendarSharedProps';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';
import DatePickerPopover from './Partials/DatePickerPopover.vue';

export type DateRangeInputProps = InputSharedProps &
  CalendarSharedProps & {
    /** Closes the calendar after both ends of the range are selected */
    closeOnSelect?: boolean;
  };

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DateRangeInputProps>(), {
  ...InputSharedDefaults,
  ...CalendarSharedDefaults,
  placeholder: 'Pick a date range',
  closeOnSelect: true,
});

/** The selected range. `end` is `undefined` while the user has only picked the first day. */
const modelValue = defineModel<DateRangeValue>();

const text = computed(() => {
  const { start, end } = modelValue.value ?? {};
  return start && end ? formatDateRange(start, end, props.locale) : undefined;
});
const title = computed(() => text.value);

const open = ref(false);
let closeTimeout: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(closeTimeout));

function onUpdate(value: DateRangeValue) {
  modelValue.value = value;

  clearTimeout(closeTimeout);
  if (value.start && value.end && props.closeOnSelect) {
    // Delayed, so the user sees their selection before the calendar closes
    closeTimeout = setTimeout(() => (open.value = false), 100);
  }
}

const { id, ids, controlAttrs } = useFormFieldA11y(props);

const triggerAttrs = computed(() => ({
  ...controlAttrs.value,
  // Not supported on the button role
  'aria-required': undefined,
}));
</script>
