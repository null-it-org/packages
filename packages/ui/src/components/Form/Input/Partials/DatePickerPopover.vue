<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <!-- A button is labelable, but its name should also contain the selected date, so it references both -->
      <BaseButton
        v-bind="controlAttrs"
        :aria-labelledby="label ? `${labelId} ${valueId}` : undefined"
        :class="
          cn(
            'h-9 w-full justify-start px-3 text-left font-normal disabled:pointer-events-auto disabled:cursor-not-allowed',
            !value && 'text-muted-foreground',
          )
        "
        :disabled
        :title
        icon="mdi:calendar-blank-outline"
        variant="outline"
      >
        <span :id="valueId" class="truncate">{{ value || placeholder }}</span>
      </BaseButton>
    </PopoverTrigger>

    <PopoverContent :aria-label="label || placeholder" align="start" class="w-auto p-0">
      <slot />
    </PopoverContent>
  </Popover>
</template>

<script setup lang="ts">
import { useId, type HTMLAttributes } from 'vue';
import { cn } from '../../../../lib/utils';
import BaseButton from '../../../Buttons/BaseButton.vue';
import { Popover, PopoverContent, PopoverTrigger } from '../../../ui/popover';

defineProps<{
  /** Attributes of the trigger, which is the form control */
  controlAttrs: HTMLAttributes & { id?: string };
  label?: string;
  labelId: string;
  /** The formatted value. The placeholder is shown while it is empty. */
  value?: string;
  placeholder: string;
  title?: string;
  disabled?: boolean;
}>();

const open = defineModel<boolean>('open', { default: false });

const valueId = `date-value-${useId()}`;
</script>
