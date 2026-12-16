<template>
  <div :class="cn('grid w-xs', props.class)" data-testid="slider-input">
    <FormLabel :description :disabled :error :for="id" :label :required @click="onLabelClick" />

    <div class="flex h-9 w-full items-center gap-2" data-testid="slider-input-wrapper">
      <template v-if="!hideValue">
        <span
          v-for="(value, index) in values"
          :key="index"
          :class="cn('min-w-8 text-center text-sm tabular-nums', disabled && 'opacity-50')"
          data-testid="slider-input-value"
        >
          {{ value }}
        </span>
      </template>
      <Slider
        ref="slider"
        :disabled
        :max
        :min
        :min-steps-between-thumbs
        :model-value="values"
        :name
        :required
        :step
        :thumb-attrs
        data-testid="slider-input-input"
        @update:model-value="value => (modelValue = value)"
        @value-commit="(value: number[]) => emit('value-commit', value)"
      />
    </div>

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { cn } from '../../../lib/utils';
import { Slider } from '../../ui/slider';
import FormLabel from '../FormLabel.vue';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';

export type SliderInputProps = Omit<InputSharedProps, 'placeholder'> & {
  min?: number;
  max?: number;
  step?: number;
  /** Minimum distance between two thumbs, in steps */
  minStepsBetweenThumbs?: number;
  /** Hides the values that are shown in front of the slider */
  hideValue?: boolean;
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SliderInputProps>(), {
  ...InputSharedDefaults,
  min: 0,
  max: 100,
  step: 1,
  minStepsBetweenThumbs: 0,
});

const emit = defineEmits<{
  /** The value at the end of an interaction: a released drag or a key press */
  'value-commit': [value: number[]];
}>();

/** One number per thumb. A single thumb at `min` is shown while there is no value. */
const modelValue = defineModel<number[]>();
const values = computed(() => (modelValue.value?.length ? modelValue.value : [props.min]));

const attrs = useAttrs();
const { id, ids, controlAttrs } = useFormFieldA11y(props);

function thumbName(index: number) {
  const name = (attrs['aria-label'] as string | undefined) || props.label;
  const count = values.value.length;
  if (count === 1) {
    return name;
  }

  const position = count === 2 ? ['minimum', 'maximum'][index] : `value ${index + 1} of ${count}`;
  return name ? `${name}: ${position}` : position;
}

/** The thumbs are the controls, so the attributes and listeners of the caller belong on them */
function thumbAttrs(index: number) {
  const { id: controlId, ...aria } = controlAttrs.value;
  const single = values.value.length === 1;

  return {
    ...aria,
    // Not supported on the slider role
    'aria-required': undefined,
    'id': index === 0 ? controlId : undefined,
    'aria-disabled': props.disabled || undefined,
    'data-testid': 'slider-input-thumb',
    ...attrs,
    'aria-label': thumbName(index),
    'aria-labelledby': attrs['aria-labelledby'] ?? (single && props.label ? ids.value.label : undefined),
  };
}

const slider = useTemplateRef<ComponentPublicInstance>('slider');

// A thumb is not a labelable element, so the browser doesn't focus it when its label is clicked
function onLabelClick(event: MouseEvent) {
  if (!props.disabled && (event.target as Element).closest('label')) {
    (slider.value?.$el as HTMLElement).querySelector<HTMLElement>('[role="slider"]')?.focus();
  }
}
</script>
