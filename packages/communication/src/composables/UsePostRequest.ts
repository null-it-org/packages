import { useCommunicationConfig } from '../composables/UseCommunicationConfig';
import { RequestMethod } from '../types/RequestMethod';
import type { UseRequestOptions } from '../types/UseRequestOptions';
import { useFetch, type UseFetchReturn } from '@vueuse/core';
import { type MaybeRef } from 'vue';

export function usePostRequest<Response = unknown>(
  baseUrl: MaybeRef<string>,
  options: UseRequestOptions = {},
): UseFetchReturn<Response> & PromiseLike<UseFetchReturn<Response>> {
  const { fetchOptions, url, requestData } = useCommunicationConfig(baseUrl, options, RequestMethod.POST);
  return useFetch(url, fetchOptions).post(requestData).json();
}
