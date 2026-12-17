<template>
  <div :class="cn('w-full', props.class)" data-testid="data-table">
    <DataTableSkeleton v-if="!loaded" :delay="skeletonDelay" :per-page="perPage" />

    <div v-else :aria-busy="loading" data-testid="data-table-render">
      <div class="bg-muted mb-2 flex flex-row items-center justify-between rounded-lg py-0.5 pr-1 pl-3">
        <DataTableActiveFilters :current-filters :filter-columns @remove="removeFilter" />

        <div class="flex items-center gap-1 py-0.5">
          <BaseButton
            v-if="Object.keys(currentFilters).length"
            aria-label="Clear all filters"
            class="text-destructive hover:text-destructive"
            data-testid="data-table-clear-filters"
            icon="mdi:filter-variant-remove"
            size="sm"
            title="Clear all filters"
            variant="ghost"
            @click="applyFilters({})"
          />

          <DataTableFilterSheet v-if="enableFilterSheet" :filter-columns :filter-map @apply="applyFilters" />
        </div>
      </div>

      <Table class="table-fixed">
        <TableHeader>
          <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <DataTableHead
              v-for="header in headerGroup.headers"
              :key="header.id"
              :filter="config.getColumn(header.column.id)?.filter"
              :filter-key="filterKey(header.column.id)"
              :filter-map
              :header
              :table
              @filter="applyFilters()"
              @update:filter-value="value => (filterMap[filterKey(header.column.id)!] = value)"
            />
          </TableRow>
        </TableHeader>

        <TableBody>
          <TableRow v-if="failed">
            <TableCell :colspan="visibleColumnCount" class="h-24 text-center">
              <div class="flex flex-col items-center gap-2" data-testid="data-table-error" role="alert">
                Could not load the data.
                <ReloadButton size="sm" @click="load">Try again</ReloadButton>
              </div>
            </TableCell>
          </TableRow>

          <template v-else-if="table.getRowModel().rows.length">
            <TableRow
              v-for="row in table.getRowModel().rows"
              :key="row.id"
              :data-row-id="row.id"
              :data-state="row.getIsSelected() ? 'selected' : undefined"
              class="h-14"
              data-testid="data-table-row"
            >
              <TableCell
                v-for="cell in row.getVisibleCells()"
                :key="cell.id"
                :class="
                  cn(
                    'overflow-hidden px-2 py-3 text-ellipsis',
                    cell.column.getIsPinned() && 'bg-background sticky z-1',
                    cell.column.getIsPinned() === 'left' ? 'left-0' : 'right-0',
                    !cell.column.getIsLastColumn() && 'border-r',
                    isNumeric(cell.getValue()) && 'text-right',
                  )
                "
                :data-column-id="cell.column.id"
                :data-pinned="cell.column.getIsPinned()"
                data-testid="data-table-cell"
              >
                <FlexRender :props="cell.getContext()" :render="cell.column.columnDef.cell" />
              </TableCell>
            </TableRow>
          </template>

          <TableRow v-else>
            <TableCell :colspan="visibleColumnCount" class="h-24 text-center" data-testid="data-table-empty">
              {{ loading ? 'Loading...' : 'No results' }}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <template v-if="result?.total">
        <Pagination
          v-slot="{ page }"
          v-model:page="currentPage"
          :items-per-page="perPage"
          :total="result.total"
          class="mt-2 flex-col sm:hidden"
          data-testid="data-table-pagination-mobile"
        >
          <PaginationContent class="w-full justify-between">
            <PaginationPrevious :class="paginationButtonClass" />
            <PaginationItem :value="page ?? 1" is-active>{{ page }}</PaginationItem>
            <PaginationNext :class="paginationButtonClass" />
          </PaginationContent>

          <div class="text-muted-foreground w-full text-right text-sm">{{ summary }}</div>
        </Pagination>

        <Pagination
          v-slot="{ page }"
          v-model:page="currentPage"
          :items-per-page="perPage"
          :total="result.total"
          class="mt-2 hidden items-center justify-between sm:flex"
          data-testid="data-table-pagination"
          show-edges
        >
          <!-- Balances the summary, so the pages are centered -->
          <span class="w-1/4" />

          <PaginationContent v-slot="{ items }">
            <PaginationPrevious :class="paginationButtonClass" />

            <template v-for="(item, index) in items" :key="index">
              <PaginationItem v-if="item.type === 'page'" :is-active="item.value === page" :value="item.value">
                {{ item.value }}
              </PaginationItem>
              <PaginationEllipsis v-else :index />
            </template>

            <PaginationNext :class="paginationButtonClass" />
          </PaginationContent>

          <div class="text-muted-foreground w-1/4 text-right text-sm" data-testid="data-table-summary">
            {{ summary }}
          </div>
        </Pagination>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  type ColumnDef,
  FlexRender,
  getCoreRowModel,
  type RowSelectionState,
  type SortingState,
  useVueTable,
} from '@tanstack/vue-table';
import { breakpointsTailwind, useBreakpoints } from '@vueuse/core';
import { computed, h, ref, watch, type HTMLAttributes } from 'vue';
import { cn } from '../../lib/utils';
import { BaseButton, ReloadButton } from '../Buttons';
import { Checkbox } from '../ui/checkbox';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '../ui/pagination';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '../ui/table';
import { useColumnVisibilityState } from './composables/UseColumnVisibilityState';
import { useDataTableFilters } from './composables/UseDataTableFilters';
import { useDataTableRequest } from './composables/UseDataTableRequest';
import type { DataTableConfig } from './DataTableConfig';
import { filterKeyOf } from './filterValues';
import DataTableActiveFilters from './Partials/DataTableActiveFilters.vue';
import DataTableFilterSheet from './Partials/DataTableFilterSheet.vue';
import DataTableHead from './Partials/DataTableHead.vue';
import DataTableSkeleton from './Partials/DataTableSkeleton.vue';
import type { DataTableRow } from './types';

export type DataTableProps = {
  /** The endpoint returning a paginated list of rows (`QueryBuilderResponse`). Relative URLs are allowed. */
  url: string;
  /** Columns, filters and row actions. Read once, when the table is created. */
  config: DataTableConfig;
  perPage?: number;
  /** Key of the row property that `v-model:selected` holds */
  selectionAttribute?: string;
  /** Milliseconds before the loading skeleton becomes visible */
  skeletonDelay?: number;
  class?: HTMLAttributes['class'];
};

const props = withDefaults(defineProps<DataTableProps>(), {
  perPage: 15,
  selectionAttribute: 'id',
  skeletonDelay: 50,
  class: undefined,
});

const emit = defineEmits<{
  /** A request for rows failed. Receives a `CommunicationError` when the server responded. */
  'request-error': [error: unknown];
}>();

const currentPage = defineModel<number>('currentPage', { default: 1 });
/** Values of `selectionAttribute` of the selected rows. Rows can be selected when this is bound. */
const selected = defineModel<(string | number)[]>('selected');

function resetPage() {
  if (currentPage.value !== 1) {
    currentPage.value = 1;
  }
}

const { applyFilters, currentFilters, enableFilterSheet, filterColumns, filterMap, filterParameters } =
  useDataTableFilters(props.config, resetPage);

function removeFilter(key: string) {
  const rest = { ...currentFilters.value };
  delete rest[key];
  applyFilters(rest);
}

function filterKey(columnId: string) {
  const column = props.config.getColumn(columnId);
  return column?.filter ? filterKeyOf(column) : undefined;
}

const sorting = ref<SortingState>([]);
const sorts = computed(() => sorting.value.map(({ id, desc }) => `${desc ? '-' : ''}${id}`));

const { result, loading, loaded, failed, load } = useDataTableRequest(
  () => ({
    url: props.url,
    page: currentPage.value,
    perPage: props.perPage,
    sorts: sorts.value,
    includes: props.config.getIncludes(),
    // The filters of the config win from the filters of the user
    filters: { ...filterParameters.value, ...props.config.getFilters() },
  }),
  error => emit('request-error', error),
);

watch(filterParameters, parameters => {
  const overlapping = Object.keys(parameters).filter(key => key in props.config.getFilters());
  if (overlapping.length) {
    console.warn(`[ui] DataTable: filters of the config replace the user's filters for: ${overlapping.join(', ')}`);
  }
});

const rows = computed(() => result.value?.data ?? []);
const summary = computed(() => `Showing ${rows.value.length} of ${result.value?.total ?? 0}`);

const rowSelection = computed<RowSelectionState>(() =>
  Object.fromEntries((selected.value ?? []).map(value => [String(value), true])),
);

function setRowSelection(state: RowSelectionState) {
  // tanstack only knows string ids, the model keeps the type that the rows have
  const known = new Map<string, string | number>([
    ...(selected.value ?? []).map(value => [String(value), value] as const),
    ...rows.value.map(row => {
      const value = row[props.selectionAttribute] as string | number;
      return [String(value), value] as const;
    }),
  ]);

  selected.value = Object.keys(state)
    .filter(id => state[id])
    .map(id => known.get(id) ?? id);
}

const checkboxColumn: ColumnDef<DataTableRow> = {
  id: 'select',
  size: 36,
  enableResizing: false,
  enableSorting: false,
  enableHiding: false,
  header: ({ table }) =>
    h(Checkbox, {
      'aria-label': 'Select all rows',
      'modelValue': table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate'),
      'onUpdate:modelValue': (value: boolean | 'indeterminate') => table.toggleAllPageRowsSelected(!!value),
    }),
  cell: ({ row }) =>
    h(Checkbox, {
      'aria-label': 'Select row',
      'modelValue': row.getIsSelected(),
      'onUpdate:modelValue': (value: boolean | 'indeterminate') => row.toggleSelected(!!value),
    }),
};

const configColumns = props.config.getTanstackColumns() as ColumnDef<DataTableRow>[];
const columns = computed(() => (selected.value === undefined ? configColumns : [checkboxColumn, ...configColumns]));

const { columnVisibility, onColumnVisibilityChange } = useColumnVisibilityState(props.config);
const isMobile = useBreakpoints(breakpointsTailwind).smallerOrEqual('sm');

const table = useVueTable<DataTableRow>({
  get data() {
    return rows.value;
  },
  get columns() {
    return columns.value;
  },
  getCoreRowModel: getCoreRowModel(),
  manualPagination: true,
  manualSorting: true,
  manualFiltering: true,
  autoResetPageIndex: false,
  getRowId: row => String(row[props.selectionAttribute]),
  columnResizeMode: 'onChange',
  sortDescFirst: false,
  state: {
    get columnVisibility() {
      return { ...columnVisibility.value, actions: !isMobile.value, actions_mobile: isMobile.value };
    },
    get columnPinning() {
      return { left: ['select'], right: ['actions', 'actions_mobile'] };
    },
    get rowSelection() {
      return rowSelection.value;
    },
    get sorting() {
      return sorting.value;
    },
  },
  onRowSelectionChange: updater => {
    setRowSelection(typeof updater === 'function' ? updater(rowSelection.value) : updater);
  },
  onSortingChange: updater => {
    sorting.value = typeof updater === 'function' ? updater(sorting.value) : updater;
    resetPage();
  },
  onColumnVisibilityChange: updater => {
    const state = typeof updater === 'function' ? updater({ ...columnVisibility.value }) : updater;
    // The action columns follow the breakpoint, and are no choice of the user
    const rest = { ...state };
    delete rest.actions;
    delete rest.actions_mobile;
    onColumnVisibilityChange(rest);
  },
});

const visibleColumnCount = computed(() => table.getVisibleLeafColumns().length);

function isNumeric(value: unknown) {
  return (typeof value === 'number' || (typeof value === 'string' && value !== '')) && !Number.isNaN(Number(value));
}

const paginationButtonClass = 'disabled:pointer-events-auto disabled:cursor-not-allowed';

defineExpose({
  /** Requests the current page again */
  refetch: load,
});
</script>
