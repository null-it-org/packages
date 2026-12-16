import { useCommunicationConfig } from '../composables/UseCommunicationConfig';
import { RequestMethod } from '../types/RequestMethod';
import type { RequestData, UseRequestOptions } from '../types/UseRequestOptions';
import { useFetch, type UseFetchReturn } from '@vueuse/core';
import { type MaybeRef, type Ref, ref, watch } from 'vue';

export function useGetRequest<Response = unknown>(
  baseUrl: MaybeRef<string>,
  options: UseRequestOptions = {},
): UseFetchReturn<Response> & PromiseLike<UseFetchReturn<Response>> {
  if (!options.data?.value) {
    options.data = ref({});
  }

  const internalData: Ref<Partial<RequestData>> = ref({});

  watch(
    () => options,
    value => {
      internalData.value = {};

      if (value.includes?.value?.length) {
        internalData.value.include = value.includes?.value.join(',') ?? '';
      }

      if (value.sorts?.value?.length) {
        internalData.value.sort = value.sorts?.value.join(',') ?? '';
      }

      Object.entries(value.filters?.value ?? {}).forEach(([key, value]) => {
        internalData.value[`filter[${key}]`] = Array.isArray(value) ? value.join(',') : value;
      });
    },
    { deep: true, immediate: true },
  );

  const { fetchOptions, urlWithQueryParams: url } = useCommunicationConfig(
    baseUrl,
    options,
    RequestMethod.GET,
    internalData,
  );

  return useFetch(url, fetchOptions).get().json();
}
