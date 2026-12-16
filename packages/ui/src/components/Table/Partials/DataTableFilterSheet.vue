<template>
  <Sheet v-model:open="open">
    <SheetTrigger as-child>
      <BaseButton data-testid="data-table-filter-sheet-trigger" icon="mdi:filter-variant" size="sm" variant="ghost">
        Filters
      </BaseButton>
    </SheetTrigger>

    <!-- Composed from reka-ui, because the close button of the shadcn SheetContent has no accessible name -->
    <DialogPortal>
      <DialogOverlay
        class="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/80"
      />
      <DialogContent
        :class="cn(sheetVariants(), 'w-screen overflow-y-auto sm:w-md')"
        data-testid="data-table-filter-sheet"
      >
        <DialogClose as-child>
          <BaseButton
            aria-label="Close"
            class="absolute top-4 right-4"
            icon="mdi:close"
            size="icon-sm"
            variant="ghost"
          />
        </DialogClose>
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Narrow down the rows of the table.</SheetDescription>
        </SheetHeader>

        <form class="mt-4 grid gap-4" @submit.prevent="submit">
          <div
            v-for="(column, key) in filterColumns"
            :key
            :data-filterkey="key"
            :data-testid="`data-table-filter-sheet-${column.filter?.type}`"
          >
            <TextInput
              v-if="column.filter?.type === 'search'"
              :label="labelOf(column)"
              :model-value="(draft[key] as string | undefined) ?? ''"
              :placeholder="column.filter.placeholder ?? 'Search...'"
              class="w-full"
              @update:model-value="value => (draft[key] = value)"
            />

            <DateInput
              v-else-if="column.filter?.type === 'date'"
              :close-on-select="false"
              :label="labelOf(column)"
              :model-value="draft[key] as DateModel"
              :placeholder="column.filter.placeholder"
              class="w-full"
              @update:model-value="value => (draft[key] = value)"
            />

            <DateRangeInput
              v-else-if="column.filter?.type === 'daterange'"
              :close-on-select="false"
              :label="labelOf(column)"
              :model-value="draft[key] as RangeModel"
              :placeholder="column.filter.placeholder"
              class="w-full"
              @update:model-value="value => (draft[key] = value)"
            />

            <ComboboxInput
              v-else-if="column.filter?.type === 'boolean'"
              :allow-filtering="false"
              :label="labelOf(column)"
              :model-value="draft[key] as Option"
              :options="optionsOf(column.filter)"
              :placeholder="column.filter.placeholder"
              class="w-full"
              @update:model-value="value => (draft[key] = value)"
            />

            <ComboboxInput
              v-else-if="column.filter?.type === 'select'"
              :label="labelOf(column)"
              :label-key="column.filter.labelKey ?? 'label'"
              :model-value="draft[key] as Option"
              :multiple="column.filter.multiple"
              :options="column.filter.options"
              :placeholder="column.filter.placeholder"
              :value-key="column.filter.valueKey ?? 'value'"
              class="w-full"
              @update:model-value="value => (draft[key] = value)"
            />

            <RemoteComboboxInput
              v-else-if="column.filter?.type === 'remoteselect'"
              v-bind="remoteProps(column.filter)"
              :label="labelOf(column)"
              :model-value="draft[key] as Option"
              class="w-full"
              @update:model-value="(value: unknown) => (draft[key] = value)"
            />
          </div>

          <div class="flex justify-end">
            <BaseButton data-testid="data-table-filter-sheet-submit" icon="mdi:filter-variant-plus" type="submit">
              Apply filters
            </BaseButton>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </Sheet>
</template>

<script setup lang="ts">
import type { DateValue } from '@internationalized/date';
import { DialogClose, DialogContent, DialogOverlay, DialogPortal } from 'reka-ui';
import { ref, watch } from 'vue';
import { cn } from '../../../lib/utils';
import { BaseButton } from '../../Buttons';
import ComboboxInput, { type ComboboxInputValue } from '../../Form/Input/ComboboxInput.vue';
import DateInput from '../../Form/Input/DateInput.vue';
import DateRangeInput from '../../Form/Input/DateRangeInput.vue';
import RemoteComboboxInput from '../../Form/Input/RemoteComboboxInput.vue';
import TextInput from '../../Form/Input/TextInput.vue';
import type { DateRangeValue } from '../../Form/shared/CalendarSharedProps';
import { Sheet, SheetDescription, SheetHeader, SheetTitle, SheetTrigger, sheetVariants } from '../../ui/sheet';
import { booleanOptions } from '../filterValues';
import type { DataTableColumn, DataTableFilter } from '../types';

type Option = ComboboxInputValue;
type DateModel = DateValue | undefined;
type RangeModel = DateRangeValue | undefined;

const props = defineProps<{
  filterColumns: Record<string, DataTableColumn>;
  filterMap: Record<string, unknown>;
}>();

const emit = defineEmits<{
  apply: [values: Record<string, unknown>];
}>();

const open = ref(false);
// Edited separately, so closing the sheet without submitting discards the changes
const draft = ref<Record<string, unknown>>({});

watch(open, isOpen => {
  if (isOpen) {
    draft.value = { ...props.filterMap };
  }
});

function submit() {
  emit('apply', { ...draft.value });
  open.value = false;
}

function labelOf(column: DataTableColumn) {
  const { header, id } = column.tanstackDefinition;
  return typeof header === 'string' ? header : id;
}

// Cached, because a new array on every render makes the combobox resolve its value again, which renders again
const booleanOptionCache = new WeakMap<DataTableFilter, ReturnType<typeof booleanOptions>>();

function optionsOf(filter: DataTableFilter & { type: 'boolean' }) {
  const options = booleanOptionCache.get(filter) ?? booleanOptions(filter);
  booleanOptionCache.set(filter, options);
  return options;
}

function remoteProps(filter: DataTableFilter & { type: 'remoteselect' }) {
  const rest: Partial<typeof filter> = { ...filter };
  delete rest.type;
  delete rest.key;
  return rest as Omit<typeof filter, 'type' | 'key'>;
}
</script>
