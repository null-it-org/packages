<template>
  <div :class="{ 'mb-1 flex h-4.5 items-center gap-2': label || description }" data-testid="form-label">
    <Label
      v-if="label"
      :id="ids?.label"
      :class="
        cn(
          $props.for && (disabled ? 'cursor-not-allowed' : 'cursor-pointer'),
          disabled && 'opacity-50',
          error && 'text-destructive-foreground',
        )
      "
      :for="$props.for"
      data-testid="form-label-label"
    >
      <!-- The asterisk is visual only: the control itself announces that it is required, through `aria-required` -->
      <span>
        {{ label }}<span v-if="required" aria-hidden="true" class="text-destructive-foreground ml-0.5">*</span>
      </span>
    </Label>

    <template v-if="description">
      <!-- Always rendered, so the control can reference it with `aria-describedby` while the tooltip is closed -->
      <span v-if="ids" :id="ids.description" hidden>{{ description }}</span>

      <DefaultTooltip
        :aria-label="label ? `More information about ${label}` : 'More information'"
        :content="description"
        :placement
        :underline="false"
        class="rounded-full"
        data-testid="form-label-description-icon"
      >
        <Icon aria-hidden="true" class="text-muted-foreground size-4.5" icon="mdi:information-outline" />
      </DefaultTooltip>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed } from 'vue';
import { cn } from '../../lib/utils';
import { DefaultTooltip, type Placement } from '../Tooltips';
import { Label } from '../ui/label';
import { formFieldIds, type InputSharedProps } from './shared/FormFieldSharedProps';

export type FormLabelProps = Pick<InputSharedProps, 'label' | 'required' | 'error' | 'description' | 'disabled'> & {
  /** Id of the form control this label belongs to */
  for?: string;
  /** Placement of the description tooltip */
  placement?: Placement;
};

const props = withDefaults(defineProps<FormLabelProps>(), {
  label: undefined,
  description: undefined,
  error: undefined,
  for: undefined,
  placement: undefined,
});

const ids = computed(() => (props.for ? formFieldIds(props.for) : undefined));
</script>
