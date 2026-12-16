<template>
  <ContextMenu>
    <ContextMenuTrigger as-child>
      <TableHead
        :aria-sort="ariaSort"
        :class="
          cn(
            'border-border h-11 overflow-hidden border-b-2 text-ellipsis',
            column.getIsPinned() ? 'bg-background sticky z-1' : 'relative',
            column.getIsPinned() === 'left' ? 'left-0' : 'right-0',
            !column.getIsLastColumn() && 'border-r',
          )
        "
        :data-column-id="column.id"
        :data-pinned="column.getIsPinned()"
        :style="{ width: `${header.getSize()}px` }"
        data-testid="data-table-head"
      >
        <!-- A column with a text search shows the search field as its header -->
        <form
          v-if="filter?.type === 'search' && column.getCanFilter()"
          :class="cn('absolute inset-y-0 left-1 flex items-center', column.getCanSort() ? 'right-11' : 'right-1')"
          data-testid="data-table-head-filter"
          @submit.prevent="emit('filter')"
        >
          <TextInput
            v-model="filterValue"
            :aria-label="`Filter by ${label}`"
            :placeholder="filter.placeholder ?? label"
            class="w-full"
          />
        </form>

        <FlexRender v-else-if="!header.isPlaceholder" :props="header.getContext()" :render="column.columnDef.header" />

        <BaseButton
          v-if="column.getCanSort()"
          :aria-label="sortingTitle"
          :icon="sortingIcon"
          :title="sortingTitle"
          :variant="column.getIsSorted() ? 'outline' : 'ghost'"
          class="absolute inset-y-0 right-1 my-auto select-none active:not-aria-[haspopup]:translate-y-0"
          data-testid="data-table-sort-button"
          size="icon"
          @click="column.toggleSorting()"
        />

        <span
          v-if="!column.getIsLastColumn() && column.getCanResize()"
          aria-hidden="true"
          class="to-border absolute inset-y-0 right-0 z-1 h-full w-1.5 cursor-col-resize from-transparent select-none hover:bg-linear-to-r"
          @mousedown="header.getResizeHandler()?.($event)"
          @touchstart.passive="header.getResizeHandler()?.($event)"
        />
      </TableHead>
    </ContextMenuTrigger>

    <ContextMenuContent>
      <ContextMenuItem :disabled="!column.getCanHide()" @select="column.toggleVisibility(false)">
        Hide column
      </ContextMenuItem>

      <ContextMenuSub>
        <ContextMenuSubTrigger>Columns</ContextMenuSubTrigger>

        <ContextMenuSubContent>
          <ContextMenuCheckboxItem
            v-for="entry in table.getAllLeafColumns().filter(entry => entry.getCanHide())"
            :key="entry.id"
            :model-value="entry.getIsVisible()"
            @select.prevent
            @update:model-value="(value: unknown) => entry.toggleVisibility(!!value)"
          >
            {{ labelOf(entry) }}
          </ContextMenuCheckboxItem>
        </ContextMenuSubContent>
      </ContextMenuSub>
    </ContextMenuContent>
  </ContextMenu>
</template>

<script setup lang="ts">
import { FlexRender, type Column, type Header, type Table } from '@tanstack/vue-table';
import { computed } from 'vue';
import { cn } from '../../../lib/utils';
import { BaseButton } from '../../Buttons';
import TextInput from '../../Form/Input/TextInput.vue';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '../../ui/context-menu';
import { TableHead } from '../../ui/table';
import type { DataTableFilter, DataTableRow } from '../types';

const props = defineProps<{
  header: Header<DataTableRow, unknown>;
  table: Table<DataTableRow>;
  filter?: DataTableFilter;
  filterKey?: string;
  filterMap: Record<string, unknown>;
}>();

const emit = defineEmits<{
  'filter': [];
  'update:filterValue': [value: string | number];
}>();

const column = computed(() => props.header.column);

function labelOf(entry: Column<DataTableRow>): string {
  const header = entry.columnDef.header;
  return typeof header === 'string' && header ? header : entry.id;
}

const label = computed(() => labelOf(column.value));

const icons = { asc: 'mdi:sort-alphabetical-ascending', desc: 'mdi:sort-alphabetical-descending' };

// The icon shows the current order, or the order of the first click
const sortingIcon = computed(() => icons[column.value.getIsSorted() || column.value.getFirstSortDir()]);

// The title describes what a click does
const sortingTitle = computed(() => {
  switch (column.value.getNextSortingOrder()) {
    case 'asc':
      return `Sort ${label.value} ascending`;
    case 'desc':
      return `Sort ${label.value} descending`;
    default:
      return `Stop sorting by ${label.value}`;
  }
});

const ariaSort = computed(() => {
  const sorted = column.value.getIsSorted();
  return sorted ? (`${sorted}ending` as 'ascending' | 'descending') : undefined;
});

const filterValue = computed({
  get: () => (props.filterMap[props.filterKey!] as string | number | undefined) ?? '',
  set: value => emit('update:filterValue', value),
});
</script>
