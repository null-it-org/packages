import { useUrlSearchParams } from '@vueuse/core';
import { ref } from 'vue';
import type { DataTableConfig } from '../DataTableConfig';

export function useColumnVisibilityState(config: DataTableConfig) {
  const key = config.hiddenColumnsParameterKey;
  const params = config.disableHiddenColumnsParameterSync ? undefined : useUrlSearchParams();

  const hidden = [params?.[key] ?? []].flat().join(',').split(',').filter(Boolean);
  const columnVisibility = ref<Record<string, boolean>>(Object.fromEntries(hidden.map(id => [id, false])));

  function onColumnVisibilityChange(state: Record<string, boolean>) {
    columnVisibility.value = state;

    if (!params) {
      return;
    }

    const keysToHide = Object.keys(state).filter(id => !state[id]);
    if (keysToHide.length) {
      params[key] = keysToHide.join(',');
    } else {
      delete params[key];
    }
  }

  return { columnVisibility, onColumnVisibilityChange };
}
