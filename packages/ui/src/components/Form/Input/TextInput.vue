<template>
  <div :class="cn('grid w-xs', props.class)" data-testid="text-input">
    <FormLabel :description :disabled :error :for="id" :label :required />

    <div class="flex w-full items-center gap-2">
      <div class="relative w-full">
        <!-- An icon is only a button when it has a label. Otherwise it is decoration, and clicks go to the input. -->
        <BaseButton
          v-if="iconLeft && iconLeftLabel"
          :aria-label="iconLeftLabel"
          :class="cn(iconButtonClass, 'left-1')"
          :disabled
          :icon="iconLeft"
          data-testid="text-input-icon-left"
          size="icon-sm"
          variant="ghost"
          @click="emit('icon-left-clicked')"
        />
        <Icon
          v-else-if="iconLeft"
          :class="cn(iconClass, 'left-2', disabled && 'opacity-50')"
          :icon="iconLeft"
          aria-hidden="true"
          data-testid="text-input-icon-left"
        />

        <!-- Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root -->
        <Input
          v-model="modelValue"
          v-bind="{ ...controlAttrs, ...$attrs }"
          :class="
            cn(
              'aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 h-9',
              iconLeft && 'pl-9',
              iconRight && 'pr-9',
            )
          "
          :disabled
          :name
          :placeholder
          :required
          :type
          data-testid="text-input-input"
        />

        <!-- After the input in the DOM, so the tab order matches the visual order -->
        <BaseButton
          v-if="iconRight && iconRightLabel"
          :aria-label="iconRightLabel"
          :class="cn(iconButtonClass, 'right-1')"
          :disabled
          :icon="iconRight"
          data-testid="text-input-icon-right"
          size="icon-sm"
          variant="ghost"
          @click="emit('icon-right-clicked')"
        />
        <Icon
          v-else-if="iconRight"
          :class="cn(iconClass, 'right-2', disabled && 'opacity-50')"
          :icon="iconRight"
          aria-hidden="true"
          data-testid="text-input-icon-right"
        />
      </div>

      <BaseButton
        v-if="button"
        v-bind="buttonProps"
        :class="cn('disabled:pointer-events-auto disabled:cursor-not-allowed', button.class)"
        :disabled="disabled || button.disabled"
        data-testid="text-input-button"
        size="lg"
        @click="emit('button-clicked')"
      >
        <template v-if="button.label" #default>{{ button.label }}</template>
      </BaseButton>
    </div>

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed } from 'vue';
import { cn } from '../../../lib/utils';
import BaseButton, { type BaseButtonProps } from '../../Buttons/BaseButton.vue';
import { Input } from '../../ui/input';
import FormLabel from '../FormLabel.vue';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import ValidationError from '../ValidationError.vue';

/** An interface, because ESLint can't resolve types from .vue files and rejects intersecting with them */
export interface TextInputButtonProps extends BaseButtonProps {
  'label'?: string;
  'aria-label'?: string;
}

export type TextInputProps = InputSharedProps & {
  type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number';
  /** Icon inside the start of the input */
  iconLeft?: string;
  /** Accessible name of the left icon. Setting it makes the icon a button, which emits `icon-left-clicked`. */
  iconLeftLabel?: string;
  /** Icon inside the end of the input */
  iconRight?: string;
  /** Accessible name of the right icon. Setting it makes the icon a button, which emits `icon-right-clicked`. */
  iconRightLabel?: string;
  /**
   * Renders a `BaseButton` after the input, which emits `button-clicked`. `label` is its visible text, an icon-only
   * button needs an `aria-label`.
   */
  button?: TextInputButtonProps;
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TextInputProps>(), {
  ...InputSharedDefaults,
  type: 'text',
  iconLeft: undefined,
  iconLeftLabel: undefined,
  iconRight: undefined,
  iconRightLabel: undefined,
  button: undefined,
});

const emit = defineEmits<{
  'button-clicked': [];
  'icon-left-clicked': [];
  'icon-right-clicked': [];
}>();

const modelValue = defineModel<string | number>({ default: '' });

const { id, ids, controlAttrs } = useFormFieldA11y(props);

const iconClass = 'text-muted-foreground pointer-events-none absolute inset-y-0 z-10 my-auto size-5';
const iconButtonClass =
  'text-muted-foreground absolute inset-y-0 z-10 my-auto active:not-aria-[haspopup]:translate-y-0 disabled:pointer-events-auto disabled:cursor-not-allowed';

const buttonProps = computed(() => {
  const rest = { ...props.button };
  delete rest.label;
  return rest;
});
</script>
