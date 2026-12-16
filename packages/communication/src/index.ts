import type { CommunicationError } from './errors/CommunicationError';
import type { OnFetchErrorContext } from '@vueuse/core';
import type { App } from 'vue';

export { useDeleteRequest } from './composables/UseDeleteRequest';
export { useGetRequest } from './composables/UseGetRequest';
export { usePatchRequest } from './composables/UsePatchRequest';
export { usePostRequest } from './composables/UsePostRequest';
export { usePutRequest } from './composables/UsePutRequest';

export { CommunicationError } from './errors/CommunicationError';
export type { QueryBuilderResponse } from './types/QueryBuilderResponse';
export type { RequestData, UseRequestOptions } from './types/UseRequestOptions';

export type CommunicationPluginOptions = {
  onFetchError: (context: OnFetchErrorContext, error: CommunicationError) => OnFetchErrorContext;
  globalHeaders: Record<string, string | number>;
};

export default {
  install: (app: App, options?: Partial<CommunicationPluginOptions>) => {
    const config: CommunicationPluginOptions = {
      onFetchError: options?.onFetchError ?? (context => context),
      globalHeaders: options?.globalHeaders ?? {},
    };

    app.config.globalProperties.communicationConfig = config;
  },
};
