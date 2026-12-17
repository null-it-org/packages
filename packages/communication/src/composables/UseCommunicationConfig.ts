import { CommunicationError } from '../errors/CommunicationError';
import type { CommunicationPluginOptions } from '../index';
import type { RequestMethod } from '../types/RequestMethod';
import type { RequestData, UseRequestOptions } from '../types/UseRequestOptions';
import type { OnFetchErrorContext } from '@vueuse/core';
import { refThrottled } from '@vueuse/core';
import { computed, type ComputedRef, getCurrentInstance, type MaybeRef, type Ref, ref } from 'vue';

export function useCommunicationConfig(
  baseUrl: MaybeRef<string>,
  options: UseRequestOptions,
  method: RequestMethod,
  internalData?: Ref<Partial<RequestData>>,
) {
  const config = getCurrentInstance()?.appContext?.config.globalProperties.communicationConfig as
    CommunicationPluginOptions | undefined;

  const fetchOptions: UseRequestOptions = {
    throttleMs: 100,
    immediate: true,
    refetch: false,
    updateDataOnError: true,
    ...options,
    data: computed(() => ({ ...options.data?.value, ...internalData?.value })),
    beforeFetch({ options }) {
      options.headers = {
        Accept: 'Application/Json',
        ...options.headers,
        ...config?.globalHeaders,
        ...fetchOptions.headers,
      };

      return { options };
    },
    onFetchError(context: OnFetchErrorContext) {
      if (context.context.options.signal?.aborted) {
        console.debug('Request aborted', url.value);
        return context;
      }

      if (!context.response) {
        return context;
      }

      const error = new CommunicationError(method, url.value, context.response.status, context.data);
      context = config?.onFetchError(context, error) ?? context;
      context.error = error;
      return context;
    },
  };

  const url: Readonly<Ref<string>> = refThrottled(ref(baseUrl) as Ref<string>, fetchOptions.throttleMs);
  const requestData: Readonly<Ref<RequestData | undefined>> = refThrottled(
    ref(fetchOptions.data) as Ref<RequestData | undefined>,
    fetchOptions.throttleMs,
  );

  const urlWithQueryParams: ComputedRef<string> = computed(() => {
    const queryUrl = new URL(url.value);
    if (requestData.value) {
      Object.keys(requestData.value).forEach(key => {
        const value = requestData.value?.[key] as string | number | boolean | null | undefined;
        if (value === null || value === undefined) {
          return;
        }
        queryUrl.searchParams.set(key, String(value));
      });
    }

    // Replace trailing slash before query params
    return queryUrl.href.replace(/\/\?/g, '?');
  });

  return {
    config,
    fetchOptions,
    requestData,
    url,
    urlWithQueryParams,
  };
}
