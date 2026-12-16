<template>
  <div :class="cn('grid w-xs', props.class)" data-testid="combobox-input">
    <FormLabel :description :disabled :error :for="id" :label :required />

    <Skeleton v-if="loading" class="h-9 w-full" data-testid="combobox-input-skeleton" />

    <Combobox
      v-else
      v-model:open="open"
      :by="isSameOption"
      :disabled
      :model-value="rootValue"
      :multiple
      ignore-filter
      @update:model-value="value => onSelect(value as ComboboxInputValue<T>)"
      @update:open="onOpenChange"
    >
      <ComboboxAnchor class="relative w-full">
        <ComboboxTrigger as-child>
          <!--
            Attributes and listeners of the caller belong on the control, `class` is a prop and stays on the root.
            The name of the button should also contain the selection, so it references both.
          -->
          <BaseButton
            ref="trigger"
            v-bind="{ ...triggerAttrs, ...$attrs }"
            :aria-label="label ? undefined : displayedText"
            :aria-labelledby="label ? `${ids.label} ${valueId}` : undefined"
            :class="
              cn(
                'aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/40 h-9 w-full justify-start pr-9 pl-3 text-left font-normal active:not-aria-[haspopup]:translate-y-0 disabled:pointer-events-auto disabled:cursor-not-allowed',
                clearable && 'pr-16',
                !hasValue && 'text-muted-foreground',
              )
            "
            :disabled
            :title="hasValue ? selectedLabels.join(', ') : undefined"
            data-testid="combobox-input-trigger"
            variant="outline"
            @keydown.down.up.prevent="openList"
          >
            <span :id="valueId" class="truncate">{{ displayedText }}</span>
            <Icon
              :class="cn('pointer-events-none absolute right-3 size-4 opacity-50')"
              aria-hidden="true"
              icon="mdi:unfold-more-horizontal"
            />
          </BaseButton>
        </ComboboxTrigger>

        <!-- Next to the trigger instead of inside it, because buttons can't be nested -->
        <BaseButton
          v-if="clearable"
          :aria-label="label ? `Clear ${label}` : 'Clear selection'"
          class="text-muted-foreground absolute inset-y-0 right-8 my-auto active:not-aria-[haspopup]:translate-y-0"
          data-testid="combobox-input-clear"
          icon="mdi:close"
          size="icon-sm"
          variant="ghost"
          @click="clear"
        />
      </ComboboxAnchor>

      <!-- Composed from reka-ui, because the shadcn ComboboxList doesn't pass attributes on to the listbox -->
      <ComboboxPortal>
        <ComboboxContent
          :aria-label="label || placeholder"
          :side-offset="4"
          align="start"
          class="bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 z-50 w-(--reka-combobox-trigger-width) min-w-32 rounded-md border shadow-md outline-none"
          data-testid="combobox-input-list"
          position="popper"
        >
          <ComboboxViewport>
            <!-- Stays in the DOM without filtering, because the input is what handles the keyboard navigation -->
            <ComboboxSearch
              v-model="search"
              :aria-label="label ? `Search ${label}` : 'Search'"
              :class="
                allowFiltering
                  ? 'h-10 rounded-none border-0 border-b shadow-none focus-visible:ring-0'
                  : 'sr-only h-px w-px border-0 p-0'
              "
              :display-value="emptySearch"
              :readonly="!allowFiltering"
              data-testid="combobox-input-search"
              placeholder="Search..."
            />

            <p
              v-if="!filteredOptions.length"
              class="py-6 text-center text-sm"
              data-testid="combobox-input-empty"
              role="status"
            >
              No results
            </p>

            <!-- The virtualizer uses its parent as the scroll container -->
            <div
              v-else
              class="max-h-72 overflow-x-hidden overflow-y-auto"
              data-testid="combobox-input-options"
              @scroll.passive="onScroll"
            >
              <ComboboxVirtualizer
                v-slot="{ option }"
                :estimate-size="32"
                :options="filteredOptions as AcceptableValue[]"
                :text-content="(option: unknown) => labelOf(option)"
              >
                <ComboboxInputOption :label="labelOf(option)" :option>
                  <slot :label="labelOf(option)" :option="option as T" name="option">{{ labelOf(option) }}</slot>
                </ComboboxInputOption>
              </ComboboxVirtualizer>
            </div>
          </ComboboxViewport>
        </ComboboxContent>
      </ComboboxPortal>
    </Combobox>

    <template v-if="name">
      <input
        v-for="(entry, index) in selected"
        :key="index"
        :disabled
        :name="multiple ? `${name}[]` : name"
        :value="String(getOptionValue(entry, valueKey, entry))"
        type="hidden"
      />
    </template>

    <ValidationError :id="ids.error" :error />
  </div>
</template>

<script setup lang="ts" generic="T extends Record<string, unknown>">
import { Icon } from '@iconify/vue';
import { ComboboxContent, ComboboxPortal, ComboboxViewport, ComboboxVirtualizer, type AcceptableValue } from 'reka-ui';
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue';
import { getOptionLabel, getOptionValue } from '../../../lib/options';
import { cn } from '../../../lib/utils';
import BaseButton from '../../Buttons/BaseButton.vue';
import { Combobox, ComboboxAnchor, ComboboxInput as ComboboxSearch, ComboboxTrigger } from '../../ui/combobox';
import { Skeleton } from '../../ui/skeleton';
import FormLabel from '../FormLabel.vue';
import { InputSharedDefaults, type InputSharedProps, useFormFieldA11y } from '../shared/FormFieldSharedProps';
import { useValueFromList } from '../shared/UseValueFromList';
import ValidationError from '../ValidationError.vue';
import ComboboxInputOption from './Partials/ComboboxInputOption.vue';

export type ComboboxInputProps<T extends Record<string, unknown> = Record<string, unknown>> = InputSharedProps & {
  options: T[];
  /** Key of the option property that is shown as its label */
  labelKey?: keyof T;
  /** Key of the option property that identifies the option, and that is submitted with a form */
  valueKey?: keyof T;
  /** Allows selecting several options. The model is then an array. */
  multiple?: boolean;
  /** Shows a skeleton instead of the combobox */
  loading?: boolean;
  /** Shows the search field */
  allowFiltering?: boolean;
  /** Filters `options` by the search term. Disable it when the caller filters, using `v-model:search`. */
  localFilter?: boolean;
  /** Renders the text of the trigger while there is a selection */
  placeholderRender?: (value: ComboboxInputValue<T>) => string;
};

/** The selected option, or an array of them with `multiple`. May be the raw value of an option until it is resolved. */
export type ComboboxInputValue<T extends Record<string, unknown> = Record<string, unknown>> =
  T | T[keyof T] | (T | T[keyof T])[] | null;

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ComboboxInputProps<T>>(), {
  ...InputSharedDefaults,
  placeholder: 'Select an option',
  labelKey: () => 'label',
  valueKey: () => 'value',
  multiple: false,
  loading: false,
  allowFiltering: true,
  localFilter: true,
  placeholderRender: undefined,
});

const emit = defineEmits<{
  /** The option list is scrolled (nearly) to its end */
  'reached-bottom': [];
}>();

defineSlots<{
  /** Content of an option in the list */
  option?: (props: { option: T; label: string }) => unknown;
}>();

const modelValue = defineModel<ComboboxInputValue<T>>({ default: null });
const search = defineModel<string>('search', { default: '' });
const open = ref(false);

useValueFromList(
  modelValue,
  () => props.options,
  () => props.valueKey,
);

const selected = computed<unknown[]>(() => {
  const value: unknown = modelValue.value;
  if (value === null || value === undefined || value === '') {
    return [];
  }

  return Array.isArray(value) ? value : [value];
});
const hasValue = computed(() => selected.value.length > 0);
const clearable = computed(() => hasValue.value && !props.disabled);

/** reka-ui expects an array with `multiple`, whatever the caller initialised the model with */
const rootValue = computed(
  () => (props.multiple ? selected.value : (modelValue.value ?? null)) as AcceptableValue | AcceptableValue[],
);

function labelOf(option: unknown) {
  return String(getOptionLabel(option, props.labelKey, option));
}

function isSameOption(a: unknown, b: unknown) {
  return getOptionValue(a, props.valueKey, a) === getOptionValue(b, props.valueKey, b);
}

const selectedLabels = computed(() => selected.value.map(labelOf));
const displayedText = computed(() => {
  if (!hasValue.value) {
    return props.placeholder;
  }

  if (props.placeholderRender) {
    return props.placeholderRender(modelValue.value);
  }

  const [first, ...rest] = selectedLabels.value;
  return rest.length ? `${first} +${rest.length}` : first;
});

const filteredOptions = computed(() => {
  const term = search.value.trim().toLocaleLowerCase();
  if (!props.localFilter || !props.allowFiltering || !term) {
    return props.options;
  }

  return props.options.filter(option => labelOf(option).toLocaleLowerCase().includes(term));
});

function onSelect(value: ComboboxInputValue<T>) {
  modelValue.value = value;
}

function onOpenChange(value: boolean) {
  if (!value) {
    search.value = '';
  }
}

/** reka-ui resets the search field to the selected value when that is not an object, which would search for it */
function emptySearch() {
  return '';
}

const trigger = useTemplateRef('trigger');

function openList() {
  // A click opens through reka-ui, which also highlights an option. Setting `open` would skip that.
  if (!open.value) {
    (trigger.value?.$el as HTMLElement | undefined)?.click();
  }
}

async function clear() {
  modelValue.value = (props.multiple ? [] : null) as ComboboxInputValue<T>;
  // The clear button is removed, which would otherwise move the focus to the body
  await nextTick();
  (trigger.value?.$el as HTMLElement | undefined)?.focus();
}

/** Distance from the end of the list at which `reached-bottom` is emitted, so a next page can load in time */
const bottomThreshold = 384;

function onScroll(event: Event) {
  const el = event.currentTarget as HTMLElement;
  if (el.scrollHeight - el.scrollTop - el.clientHeight <= bottomThreshold) {
    emit('reached-bottom');
  }
}

const valueId = `combobox-value-${useId()}`;

const { id, ids, controlAttrs } = useFormFieldA11y(props);

const triggerAttrs = computed(() => ({
  ...controlAttrs.value,
  // Not supported on the button role
  'aria-required': undefined,
}));
</script>
