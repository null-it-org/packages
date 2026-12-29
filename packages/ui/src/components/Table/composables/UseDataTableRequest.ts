import { type QueryBuilderResponse, useGetRequest } from '@null-it-org/communication';
import { computed, nextTick, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue';
import type { DataTableRow } from '../types';

type Request = {
  url: string;
  page: number;
  perPage: number;
  sorts: string[];
  includes: string[];
  filters: Record<string, string | number | boolean | (string | number)[]>;
};

/** Requests a page of rows, and requests it again whenever the result of `request` changes */
export function useDataTableRequest(request: () => Request, onError: (error: unknown) => void) {
  const result = shallowRef<QueryBuilderResponse<DataTableRow>>();
  const loading = ref(true);
  const loaded = ref(false);
  const failed = ref(false);

  const requestData = shallowRef<{ page: number; per_page: number }>({ page: 1, per_page: 15 });
  const requestFilters = shallowRef<Request['filters']>({});
  const requestSorts = shallowRef<string[]>([]);
  const requestIncludes = shallowRef<string[]>([]);

  const {
    data: response,
    error: responseError,
    execute,
    abort,
  } = useGetRequest<QueryBuilderResponse<DataTableRow>>(
    computed(() => new URL(request().url, window.location.href).href),
    {
      data: requestData,
      filters: requestFilters,
      sorts: requestSorts,
      includes: requestIncludes,
      // Requests are started by `load`, which needs to know which response belongs to which request
      immediate: false,
      refetch: false,
      throttleMs: 0,
      updateDataOnError: false,
    },
  );

  let requestId = 0;

  async function load() {
    const id = ++requestId;
    abort();
    loading.value = true;
    failed.value = false;

    const { page, perPage, sorts, includes, filters } = request();
    requestData.value = { page, per_page: perPage };
    requestFilters.value = filters;
    requestSorts.value = sorts;
    requestIncludes.value = includes;

    try {
      // The query parameters of the request are assembled in watchers
      await nextTick();
      if (id !== requestId) {
        return;
      }

      await execute(true);
      if (id !== requestId) {
        return;
      }

      if (!Array.isArray(response.value?.data)) {
        throw new TypeError('The response does not contain a list of rows');
      }

      result.value = response.value;
    } catch (error) {
      if (id !== requestId) {
        return;
      }

      result.value = undefined;
      failed.value = true;
      onError(responseError.value ?? error);
    }

    loading.value = false;
    loaded.value = true;
  }

  // Compared as JSON, because objects and arrays are recreated without their contents changing. After the render, so a
  // page that is reset through the parent's `v-model` is part of the same request as the change that reset it.
  watch(
    () => JSON.stringify(request()),
    () => void load(),
    { flush: 'post' },
  );

  onMounted(() => void load());

  onScopeDispose(() => {
    requestId++;
    abort();
  });

  return { result, loading, loaded, failed, load };
}
