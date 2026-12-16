<template>
  <div class="flex flex-row justify-start gap-1">
    <BaseButton
      v-for="(action, index) in buttonActions"
      :key="index"
      :aria-label="action.icon ? action.label : undefined"
      :class="variantClasses[action.variant ?? 'default']"
      :data-button-action="action.label"
      :icon="action.icon"
      :title="action.label"
      v-bind="linkProps(action)"
      data-testid="data-table-row-button"
      size="sm"
      variant="ghost"
      @click="action.click?.(record)"
    >
      <template v-if="!action.icon" #default>{{ action.label }}</template>
    </BaseButton>

    <DropdownButton
      v-if="dropdownOptions.length"
      :options="dropdownOptions"
      aria-label="More actions"
      data-testid="data-table-row-dropdown"
      icon="mdi:dots-horizontal"
      size="icon-sm"
      variant="ghost"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { BaseButton, DropdownButton, type DropdownButtonOption } from '../../Buttons';
import type { DataTableAction } from '../DataTableAction';
import type { DataTableRow } from '../types';

export type DataTableButtonCellProps = {
  record: DataTableRow;
  buttonActions: DataTableAction[];
  dropdownActions?: DataTableAction[];
};

const props = withDefaults(defineProps<DataTableButtonCellProps>(), {
  dropdownActions: () => [],
});

const variantClasses = {
  default: '',
  destructive: 'text-destructive hover:bg-destructive/10 hover:text-destructive',
  positive: 'text-green-800 hover:bg-green-500/20 hover:text-green-800 dark:text-green-300 dark:hover:text-green-300',
};

function linkProps(action: DataTableAction) {
  const link = action.href?.(props.record);
  if (!link) {
    return {};
  }

  return typeof link === 'string'
    ? { href: link, target: action.target }
    : { href: link.url, method: link.method, target: action.target };
}

const dropdownOptions = computed(() =>
  props.dropdownActions.map((action): DropdownButtonOption => ({
    label: action.label ?? 'Action',
    icon: action.icon,
    variant: action.variant,
    ...linkProps(action),
    onClick: () => action.click?.(props.record),
  })),
);
</script>
