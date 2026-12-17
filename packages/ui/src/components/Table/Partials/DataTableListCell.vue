<template>
  <DefaultTooltip :content="items.join('\n')" content-class="whitespace-pre-wrap" placement="auto">
    {{ items.join(', ') }}
  </DefaultTooltip>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import DefaultTooltip from '../../Tooltips/DefaultTooltip.vue';
import type { DataTableRow } from '../types';

export type DataTableListCellProps = {
  record: DataTableRow;
  /** Laravel pluck-style nested key (e.g. `children.*.name`) */
  accessorKey: string;
};

const props = defineProps<DataTableListCellProps>();

function pluck(value: unknown, path: string[]): unknown[] {
  if (value === null || value === undefined) {
    return [];
  }

  if (!path.length) {
    return [value].flat();
  }

  const [key, ...rest] = path;
  if (key === '*') {
    return Object.values(value).flatMap(entry => pluck(entry, rest));
  }

  return pluck((value as DataTableRow)[key], rest);
}

const items = computed(() => pluck(props.record, props.accessorKey.split('.')));
</script>
