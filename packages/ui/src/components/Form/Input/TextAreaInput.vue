<template>
  <div :class="cn('grid w-xs', props.class)" data-testid="text-area-input">
    <FormLabel :description :disabled :error :for="id" :label :required />

    <!-- Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root -->
    <Textarea
      v-model="modelValue"
      v-bind="{ ...controlAttrs, ...$attrs }"
      :disabled
      :name
      :placeholder
      :required
      class="aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40"
      data-testid="text-area-input-input"
    />

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts">
import { cn } from '../../../lib/utils';
import { Textarea } from '../../ui/textarea';
import FormLabel from '../FormLabel.vue';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';

export type TextAreaInputProps = InputSharedProps;

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TextAreaInputProps>(), {
  ...InputSharedDefaults,
});

const modelValue = defineModel<string | number>({ default: '' });

const { id, ids, controlAttrs } = useFormFieldA11y(props);
</script>
