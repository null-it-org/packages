import { useCommunicationConfig } from '../composables/UseCommunicationConfig';
import { RequestMethod } from '../types/RequestMethod';
import type { UseRequestOptions } from '../types/UseRequestOptions';
import { useFetch, type UseFetchReturn } from '@vueuse/core';
import { type MaybeRef } from 'vue';

export function usePatchRequest<Response = unknown>(
  baseUrl: MaybeRef<string>,
  options: UseRequestOptions = {},
): UseFetchReturn<Response> & PromiseLike<UseFetchReturn<Response>> {
  const { fetchOptions, url, requestData } = useCommunicationConfig(baseUrl, options, RequestMethod.PATCH);
  return useFetch(url, fetchOptions).patch(requestData).json();
}
