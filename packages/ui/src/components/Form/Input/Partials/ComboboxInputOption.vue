<template>
  <ComboboxItem
    :text-value="label"
    :value="option as AcceptableValue"
    class="h-8 w-full"
    data-testid="combobox-input-option"
  >
    <span class="truncate">
      <slot>{{ label }}</slot>
    </span>

    <ComboboxItemIndicator>
      <Icon aria-hidden="true" class="size-4" data-testid="combobox-input-option-indicator" icon="mdi:check" />
    </ComboboxItemIndicator>
  </ComboboxItem>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import type { AcceptableValue } from 'reka-ui';
import { ComboboxItem, ComboboxItemIndicator } from '../../../ui/combobox';

defineProps<{
  option: unknown;
  label: string;
}>();
</script>
