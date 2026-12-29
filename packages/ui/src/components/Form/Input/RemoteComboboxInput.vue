<template>
  <ComboboxInput
    v-model="modelValue"
    v-model:search="search"
    v-bind="{ ...inputProps, ...$attrs }"
    :error="errorMessage"
    :loading="loading || !loaded"
    :local-filter="false"
    :options
    @reached-bottom="loadNextPage"
  >
    <template v-if="$slots.option" #option="slotProps">
      <slot name="option" v-bind="slotProps as { option: T; label: string }" />
    </template>
  </ComboboxInput>
</template>

<script setup lang="ts" generic="T extends Record<string, unknown>">
import { type QueryBuilderResponse, useGetRequest } from '@null-it-org/communication';
import { useDebounceFn } from '@vueuse/core';
import { computed, nextTick, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue';
import { getOptionValue } from '../../../lib/options';
import { InputSharedDefaults } from '../shared/FormFieldSharedProps';
import ComboboxInput, { type ComboboxInputProps, type ComboboxInputValue } from './ComboboxInput.vue';

export type RemoteComboboxFilters = Record<string, string | number | boolean | (string | number)[]>;

export interface RemoteComboboxInputProps<T extends Record<string, unknown> = Record<string, unknown>> extends Omit<
  ComboboxInputProps<T>,
  'options' | 'localFilter'
> {
  /** The endpoint returning a paginated list of options (`QueryBuilderResponse`). Relative URLs are allowed. */
  url: string;
  /** The filter that the search term is sent as (`filter[searchKey]`). Defaults to `labelKey`. */
  searchKey?: string;
  /** Milliseconds without typing before the search term is sent */
  debounce?: number;
  /** Sent as `filter[key]` with every request */
  filters?: RemoteComboboxFilters;
  /** Sent as `sort` with every request */
  sorts?: string[];
  /** Sent as `include` with every request */
  includes?: string[];
  /** Sent as `per_page` with every request */
  perPage?: number;
  /** Headers of every request. Read once, when the component is created. */
  headers?: Record<string, string | number>;
}

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<RemoteComboboxInputProps<T>>(), {
  ...InputSharedDefaults,
  labelKey: () => 'id',
  valueKey: () => 'id',
  multiple: false,
  loading: false,
  allowFiltering: true,
  placeholderRender: undefined,
  searchKey: undefined,
  debounce: 300,
  filters: undefined,
  sorts: undefined,
  includes: undefined,
  perPage: undefined,
  headers: undefined,
});

const emit = defineEmits<{
  /** A request for options failed. Receives a `CommunicationError` when the server responded. */
  'request-error': [error: unknown];
}>();

defineSlots<{
  /** Content of an option in the list */
  option?: (props: { option: T; label: string }) => unknown;
}>();

const modelValue = defineModel<ComboboxInputValue<T>>({ default: null });

const inputProps = computed(() => ({
  id: props.id,
  class: props.class,
  label: props.label,
  description: props.description,
  disabled: props.disabled,
  placeholder: props.placeholder,
  required: props.required,
  name: props.name,
  labelKey: props.labelKey,
  valueKey: props.valueKey,
  multiple: props.multiple,
  allowFiltering: props.allowFiltering,
  placeholderRender: props.placeholderRender,
}));

const options = shallowRef<T[]>([]);
const loaded = ref(false);
const failed = ref(false);
const page = ref(0);
const lastPage = ref(0);

const search = ref('');
/** The search term that requests are made for, which follows `search` after the debounce */
const term = ref('');
const applySearch = useDebounceFn(
  () => {
    term.value = search.value.trim();
  },
  () => props.debounce,
);
watch(search, () => void applySearch());

const requestData = shallowRef<{ page: number; per_page?: number }>({ page: 1 });
const requestFilters = shallowRef<RemoteComboboxFilters>({});
const requestSorts = shallowRef<string[]>([]);
const requestIncludes = shallowRef<string[]>([]);

const {
  data: response,
  error: responseError,
  execute,
  abort,
} = useGetRequest<QueryBuilderResponse<T>>(
  computed(() => new URL(props.url, window.location.href).href),
  {
    data: requestData,
    filters: requestFilters,
    sorts: requestSorts,
    includes: requestIncludes,
    headers: props.headers,
    // Requests are started by `load`, which needs to know which response belongs to which request
    immediate: false,
    refetch: false,
    throttleMs: 0,
    updateDataOnError: false,
  },
);

let requestId = 0;
let fetching = false;

async function load(pageToLoad: number) {
  const id = ++requestId;
  abort();
  fetching = true;
  failed.value = false;

  requestData.value = { page: pageToLoad, per_page: props.perPage };
  requestFilters.value = {
    ...props.filters,
    ...(term.value ? { [props.searchKey ?? String(props.labelKey)]: term.value } : {}),
  };
  requestSorts.value = props.sorts ?? [];
  requestIncludes.value = props.includes ?? [];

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

    const result = response.value;
    if (!Array.isArray(result?.data)) {
      throw new TypeError('The response does not contain a list of options');
    }

    if (pageToLoad === 1) {
      options.value = result.data;
    } else {
      // Records that were created in the meantime shift the pages, which repeats options
      const known = new Set(options.value.map(option => getOptionValue(option, props.valueKey, option)));
      options.value = [
        ...options.value,
        ...result.data.filter(option => !known.has(getOptionValue(option, props.valueKey, option))),
      ];
    }
    page.value = pageToLoad;
    lastPage.value = result.last_page;
  } catch (error) {
    if (id !== requestId) {
      return;
    }

    failed.value = true;
    if (pageToLoad === 1) {
      // The options that are left belong to an earlier search
      options.value = [];
      page.value = 0;
      lastPage.value = 0;
    }
    emit('request-error', responseError.value ?? error);
  }

  fetching = false;
  loaded.value = true;
}

function loadNextPage() {
  if (!fetching && page.value < lastPage.value) {
    void load(page.value + 1);
  }
}

function reload() {
  return load(1);
}

// Compared as JSON, because inline objects and arrays in the caller's template are new on every render
watch(
  () =>
    JSON.stringify([props.url, term.value, props.searchKey, props.filters, props.sorts, props.includes, props.perPage]),
  () => void reload(),
);

onMounted(() => void reload());

onScopeDispose(() => {
  requestId++;
  abort();
});

const errorMessage = computed(() => props.error || (failed.value ? 'Could not load the options' : undefined));

defineExpose({
  /** Discards the loaded options and requests the first page again */
  reload,
});
</script>
