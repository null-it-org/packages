<template>
  <div
    class="text-muted-foreground flex w-full flex-row flex-wrap items-center gap-2 text-sm"
    data-testid="data-table-active-filters"
  >
    <span>Active filters:</span>

    <span v-if="!Object.keys(currentFilters).length">None</span>
    <Badge
      v-for="(value, key) in currentFilters"
      :key
      :data-testid="`data-table-active-filter-${key}`"
      class="gap-1.5 select-none"
      variant="outline"
    >
      {{ labelOf(key) }}: {{ describeFilter(value, filterColumns[key]?.filter) }}
      <button
        :aria-label="`Remove filter ${labelOf(key)}`"
        class="hover:text-destructive focus-visible:ring-ring/50 cursor-pointer rounded-full outline-none focus-visible:ring-2"
        data-testid="data-table-active-filter-remove-button"
        type="button"
        @click="emit('remove', key)"
      >
        <Icon aria-hidden="true" class="size-3.5" icon="mdi:close-circle-outline" />
      </button>
    </Badge>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { Badge } from '../../ui/badge';
import { describeFilter } from '../filterValues';
import type { DataTableColumn } from '../types';

const props = defineProps<{
  currentFilters: Record<string, unknown>;
  filterColumns: Record<string, DataTableColumn>;
}>();

const emit = defineEmits<{
  remove: [key: string];
}>();

function labelOf(key: string) {
  const header = props.filterColumns[key]?.tanstackDefinition.header;
  return typeof header === 'string' ? header : key;
}
</script>
