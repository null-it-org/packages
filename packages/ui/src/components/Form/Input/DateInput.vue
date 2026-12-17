<template>
  <div :class="cn('grid w-xs', props.class)" data-testid="date-input">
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
      <Calendar
        :calendar-label="label || 'Calendar'"
        :default-placeholder="dates.length ? undefined : defaultMonth"
        :disabled
        :is-date-unavailable="isDateUnavailable"
        :locale
        :max-value="maxValue"
        :min-value="minValue"
        :model-value="modelValue"
        :multiple
        :number-of-months="numberOfMonths"
        :week-starts-on="weekStartsOn"
        data-testid="date-input-calendar"
        initial-focus
        @update:model-value="onUpdate"
      />
    </DatePickerPopover>

    <template v-if="name">
      <input
        v-for="date in dates"
        :key="date.toString()"
        :disabled
        :name="multiple ? `${name}[]` : name"
        :value="date.toString()"
        type="hidden"
      />
    </template>

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts">
import type { DateValue } from '@internationalized/date';
import { computed, onBeforeUnmount, ref } from 'vue';
import { formatDate } from '../../../lib/dateTime';
import { cn } from '../../../lib/utils';
import { Calendar } from '../../ui/calendar';
import FormLabel from '../FormLabel.vue';
import { CalendarSharedDefaults, type CalendarSharedProps } from '../shared/CalendarSharedProps';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';
import DatePickerPopover from './Partials/DatePickerPopover.vue';

export type DateInputProps = InputSharedProps &
  CalendarSharedProps & {
    /** Allows selecting several days. The model is then an array. */
    multiple?: boolean;
    /** Closes the calendar after a day is selected. Never applies with `multiple`. */
    closeOnSelect?: boolean;
  };

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DateInputProps>(), {
  ...InputSharedDefaults,
  ...CalendarSharedDefaults,
  placeholder: 'Pick a date',
  multiple: false,
  closeOnSelect: true,
});

/** The selected day, or an array of days with `multiple` */
const modelValue = defineModel<DateValue | DateValue[]>();

const dates = computed(() => [modelValue.value ?? []].flat());
const formatted = computed(() => dates.value.map(date => formatDate(date, props.locale)));

const shownDates = 2;
const text = computed(() => {
  const shown = formatted.value.slice(0, shownDates);
  const hidden = formatted.value.length - shown.length;
  return [...shown, ...(hidden ? [`+${hidden}`] : [])].join(' / ');
});
const title = computed(() => formatted.value.join(' / ') || undefined);

const open = ref(false);
let closeTimeout: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(closeTimeout));

function onUpdate(value: DateValue | DateValue[] | undefined) {
  // reka-ui emits `undefined` when the last day is deselected
  modelValue.value = props.multiple ? (value ?? []) : value;

  clearTimeout(closeTimeout);
  if (value && !props.multiple && props.closeOnSelect) {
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
