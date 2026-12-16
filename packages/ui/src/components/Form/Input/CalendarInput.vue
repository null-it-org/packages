<template>
  <div :class="cn('grid w-fit', props.class)" data-testid="calendar-input">
    <FormLabel :description :disabled :error :for="id" :label :required @click="onLabelClick" />

    <!-- Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root -->
    <Calendar
      ref="calendar"
      v-bind="{ ...groupAttrs, ...$attrs }"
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
      class="aria-invalid:border-destructive w-fit rounded-md border"
      data-testid="calendar-input-input"
      @update:model-value="onUpdate"
    />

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
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { cn } from '../../../lib/utils';
import { Calendar } from '../../ui/calendar';
import FormLabel from '../FormLabel.vue';
import { CalendarSharedDefaults, type CalendarSharedProps } from '../shared/CalendarSharedProps';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';

export type CalendarInputProps = Omit<InputSharedProps, 'placeholder'> &
  CalendarSharedProps & {
    /** Allows selecting several days. The model is then an array. */
    multiple?: boolean;
  };

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CalendarInputProps>(), {
  ...InputSharedDefaults,
  ...CalendarSharedDefaults,
  multiple: false,
});

/** The selected day, or an array of days with `multiple` */
const modelValue = defineModel<DateValue | DateValue[]>();

const dates = computed(() => [modelValue.value ?? []].flat());

function onUpdate(value: DateValue | DateValue[] | undefined) {
  // reka-ui emits `undefined` when the last day is deselected
  modelValue.value = props.multiple ? (value ?? []) : value;
}

const { id, ids, controlAttrs } = useFormFieldA11y(props);

const groupAttrs = computed(() => ({
  ...controlAttrs.value,
  // Not supported on the group role
  'aria-required': undefined,
  'role': 'group',
  'aria-labelledby': props.label ? ids.value.label : undefined,
}));

const calendar = useTemplateRef<ComponentPublicInstance>('calendar');

// The calendar is not a labelable element, so the browser doesn't focus it when its label is clicked
function onLabelClick(event: MouseEvent) {
  if (!props.disabled && (event.target as Element).closest('label')) {
    (calendar.value?.$el as HTMLElement)
      .querySelector<HTMLElement>('[data-reka-calendar-cell-trigger][tabindex="0"]')
      ?.focus();
  }
}
</script>
