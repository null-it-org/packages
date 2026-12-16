<template>
  <div :class="cn('w-xs', props.class)" data-testid="checkbox-input">
    <div class="flex h-9 items-center gap-2">
      <!-- Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root -->
      <Checkbox
        v-model="modelValue"
        v-bind="{ ...controlAttrs, ...$attrs }"
        :aria-labelledby="label ? ids.label : undefined"
        :disabled
        :name
        :required
        :value
        class="aria-invalid:border-destructive"
        data-testid="checkbox-input-input"
      />
      <FormLabel :description :disabled :error :for="id" :label :required class="mb-0!" />
    </div>

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts">
import { cn } from '../../../lib/utils';
import { Checkbox } from '../../ui/checkbox';
import FormLabel from '../FormLabel.vue';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';

export type CheckboxInputProps = Omit<InputSharedProps, 'placeholder'> & {
  /** The value submitted with a native form while the checkbox is checked */
  value?: string;
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxInputProps>(), {
  ...InputSharedDefaults,
  value: 'on',
});

const modelValue = defineModel<boolean | 'indeterminate'>({ default: false });

const { id, ids, controlAttrs } = useFormFieldA11y(props);
</script>
