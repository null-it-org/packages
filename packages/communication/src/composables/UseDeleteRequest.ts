import { useCommunicationConfig } from '../composables/UseCommunicationConfig';
import { RequestMethod } from '../types/RequestMethod';
import type { UseRequestOptions } from '../types/UseRequestOptions';
import { useFetch, type UseFetchReturn } from '@vueuse/core';
import { type MaybeRef } from 'vue';

export function useDeleteRequest<Response = unknown>(
  baseUrl: MaybeRef<string>,
  options: UseRequestOptions = {},
): UseFetchReturn<Response> & PromiseLike<UseFetchReturn<Response>> {
  const { fetchOptions, urlWithQueryParams: url } = useCommunicationConfig(baseUrl, options, RequestMethod.DELETE);
  return useFetch(url, fetchOptions).delete().json();
}
