import { useUrlSearchParams } from '@vueuse/core';
import { computed, ref, shallowRef, watch } from 'vue';
import type { DataTableConfig } from '../DataTableConfig';
import { filterKeyOf, filterToParameter, parameterToFilter } from '../filterValues';
import type { DataTableColumn, DataTableFilter } from '../types';

export type DataTableFilterValues = Record<string, unknown>;

export function useDataTableFilters(config: DataTableConfig, onApply?: () => void) {
  /** The filterable columns, by the key their filter is sent as */
  const filterColumns = computed(() =>
    Object.fromEntries(
      config
        .getColumns()
        .filter((column): column is DataTableColumn & { filter: DataTableFilter } => !!column.filter)
        .map(column => [filterKeyOf(column), column]),
    ),
  );

  const enableFilterSheet = computed(() =>
    Object.values(filterColumns.value).some(column => column.filter.type !== 'search'),
  );

  /** Values of the filter inputs, which only take effect once they are applied */
  const filterMap = ref<DataTableFilterValues>({});
  const currentFilters = shallowRef<DataTableFilterValues>({});

  const filterParameters = computed(() => {
    const parameters: Record<string, string> = {};
    for (const [key, value] of Object.entries(currentFilters.value)) {
      const column = filterColumns.value[key];
      const parameter = column && filterToParameter(value, column.filter);
      if (parameter) {
        parameters[key] = parameter;
      }
    }
    return parameters;
  });

  function applyFilters(values: DataTableFilterValues = filterMap.value) {
    const applied = Object.fromEntries(
      Object.entries(values).filter(([key, value]) => {
        const column = filterColumns.value[key];
        return column && filterToParameter(value, column.filter) !== undefined;
      }),
    );

    filterMap.value = { ...applied };
    currentFilters.value = applied;
    onApply?.();
  }

  if (!config.disableQueryParameterSync) {
    const params = useUrlSearchParams();
    const prefix = `${config.queryParameterKey}[`;
    const paramKeys = () => Object.keys(params).filter(key => key.startsWith(prefix) && key.endsWith(']'));

    const initial: DataTableFilterValues = {};
    for (const paramKey of paramKeys()) {
      const key = paramKey.slice(prefix.length, -1);
      const column = filterColumns.value[key];
      const raw = [params[paramKey]].flat().join(',');
      const value = column ? parameterToFilter(raw, column.filter) : undefined;

      if (value === undefined) {
        // The key is not in the config (anymore), or its value can't be read
        delete params[paramKey];
      } else {
        initial[key] = value;
      }
    }

    filterMap.value = { ...initial };
    currentFilters.value = initial;

    watch(filterParameters, parameters => {
      for (const paramKey of paramKeys()) {
        delete params[paramKey];
      }
      for (const [key, value] of Object.entries(parameters)) {
        params[`${prefix}${key}]`] = value;
      }
    });
  }

  return { applyFilters, currentFilters, enableFilterSheet, filterColumns, filterMap, filterParameters };
}
