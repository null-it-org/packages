<template>
  <div :class="cn('grid w-fit', props.class)" data-testid="calendar-range-input">
    <FormLabel :description :disabled :error :for="id" :label :required @click="onLabelClick" />

    <!-- Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root -->
    <RangeCalendar
      ref="calendar"
      v-bind="{ ...groupAttrs, ...$attrs }"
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
      class="aria-invalid:border-destructive w-fit rounded-md border"
      data-testid="calendar-range-input-input"
      @update:model-value="onUpdate"
    />

    <template v-if="name && modelValue?.start && modelValue.end">
      <input :disabled :name="`${name}[start]`" :value="modelValue.start.toString()" type="hidden" />
      <input :disabled :name="`${name}[end]`" :value="modelValue.end.toString()" type="hidden" />
    </template>

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { cn } from '../../../lib/utils';
import { RangeCalendar } from '../../ui/range-calendar';
import FormLabel from '../FormLabel.vue';
import { CalendarSharedDefaults, type CalendarSharedProps, type DateRangeValue } from '../shared/CalendarSharedProps';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';

export type CalendarRangeInputProps = Omit<InputSharedProps, 'placeholder'> & CalendarSharedProps;

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CalendarRangeInputProps>(), {
  ...InputSharedDefaults,
  ...CalendarSharedDefaults,
});

/** The selected range. `end` is `undefined` while the user has only picked the first day. */
const modelValue = defineModel<DateRangeValue>();

function onUpdate(value: DateRangeValue) {
  modelValue.value = value;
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
