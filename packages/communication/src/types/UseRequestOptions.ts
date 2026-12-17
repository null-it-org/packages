import type { UseFetchOptions } from '@vueuse/core';
import type { Ref } from 'vue';

export type RequestData = {
  page?: number;
  per_page?: number;
  // These are only for setting by internal components, not for external use
  // External use should refer to the top-level "filters", "includes", and "sorts" properties
  // @internal
  include?: string;
  // @internal
  sort?: string;
  // @internal
  filter?: Record<string, string | number | boolean>;
} & {
  [key: string]: unknown;
};

export type UseRequestOptions = UseFetchOptions & {
  data?: Ref<RequestData>;
  headers?: Record<string, string | number>;
  throttleMs?: number;
  filters?: Ref<Record<string, string | number | boolean | Array<string | number>>>;
  includes?: Ref<string[]>;
  sorts?: Ref<string[]>;
};
