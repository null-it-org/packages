<template>
  <!-- Always rendered: screen readers only announce changes to a live region that already exists -->
  <span
    :class="cn('text-destructive-foreground block min-h-[1lh] text-sm', props.class)"
    aria-atomic="true"
    aria-live="polite"
    data-testid="validation-error"
  >
    {{ error }}
  </span>
</template>

<script setup lang="ts">
import { cn } from '../../lib/utils';
import type { InputSharedProps } from './shared/FormFieldSharedProps';

export type ValidationErrorProps = Pick<InputSharedProps, 'error' | 'class'>;

const props = withDefaults(defineProps<ValidationErrorProps>(), {
  error: undefined,
  class: undefined,
});
</script>
