<template>
  <div :class="cn('grid w-xs', props.class)" data-testid="time-input">
    <FormLabel :description :disabled :error :for="id" :label :required />

    <!-- Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root -->
    <TimeFieldRoot
      :id
      v-slot="{ segments, isInvalid }"
      v-bind="{ ...groupAttrs, ...$attrs }"
      :disabled
      :granularity
      :hour-cycle="hourCycle"
      :locale
      :max-value="maxValue"
      :min-value="minValue"
      :model-value="modelValue"
      :name
      :required
      class="border-input focus-within:border-ring focus-within:ring-ring/50 aria-invalid:border-destructive data-[invalid]:border-destructive flex h-9 w-full cursor-text items-center rounded-lg border bg-transparent px-2 text-sm tabular-nums transition-colors focus-within:ring-3 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
      data-testid="time-input-input"
      @update:model-value="value => (modelValue = value ?? undefined)"
    >
      <template v-for="(segment, index) in segments" :key="`${segment.part}-${index}`">
        <TimeFieldInput v-if="segment.part === 'literal'" :part="segment.part" class="whitespace-pre">
          {{ segment.value }}
        </TimeFieldInput>
        <TimeFieldInput
          v-else
          v-bind="segmentAttrs(segment.part, isInvalid)"
          :part="segment.part"
          class="focus:bg-accent focus:text-accent-foreground data-[placeholder]:text-muted-foreground rounded px-0.5 caret-transparent outline-none data-[disabled]:cursor-not-allowed"
          data-testid="time-input-segment"
        >
          {{ segment.value }}
        </TimeFieldInput>
      </template>
    </TimeFieldRoot>

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts">
import { TimeFieldInput, TimeFieldRoot, type TimeFieldRootProps, type TimeValue } from 'reka-ui';
import { computed } from 'vue';
import { cn } from '../../../lib/utils';
import FormLabel from '../FormLabel.vue';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';

export type TimeInputProps = Omit<InputSharedProps, 'placeholder'> & {
  /** Earlier times are marked as invalid */
  minValue?: TimeValue;
  /** Later times are marked as invalid */
  maxValue?: TimeValue;
  /** The smallest unit that can be edited */
  granularity?: 'hour' | 'minute' | 'second';
  hourCycle?: TimeFieldRootProps['hourCycle'];
  locale?: string;
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TimeInputProps>(), {
  ...InputSharedDefaults,
  minValue: undefined,
  maxValue: undefined,
  granularity: 'second',
  hourCycle: 24,
  locale: 'en-US',
});

/** A `Time`, unless a value with a date is given: the date is then kept. `undefined` while incomplete. */
const modelValue = defineModel<TimeValue>();

const { id, ids, controlAttrs } = useFormFieldA11y(props);

// The id belongs to the focusable input that reka-ui renders for forms, so clicking the label focuses the field
const groupAttrs = computed(() => ({
  'aria-invalid': controlAttrs.value['aria-invalid'],
  'aria-describedby': controlAttrs.value['aria-describedby'],
  'aria-labelledby': props.label ? ids.value.label : undefined,
}));

function segmentAttrs(part: string, outOfRange: boolean) {
  const name = part === 'dayPeriod' ? 'AM/PM' : part;

  return {
    'aria-label': props.label ? `${props.label}: ${name}` : name,
    'aria-invalid': !!props.error || outOfRange,
    'aria-describedby': controlAttrs.value['aria-describedby'],
  };
}
</script>
