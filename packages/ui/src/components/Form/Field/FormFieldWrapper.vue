<template>
  <div
    :class="
      cn(
        'group relative',
        context.debug &&
          'border-2 border-dashed border-lime-400 **:data-[testid=validation-error]:bg-red-100 [&_label]:bg-orange-100',
      )
    "
  >
    <!-- Attributes, listeners and slots of the caller belong to the input -->
    <component :is v-bind="$attrs" :error="fieldError" :model-value="value" :name @update:model-value="onUpdate">
      <template v-for="(_, slot) in $slots" #[slot]="slotProps">
        <slot :name="slot" v-bind="(slotProps ?? {}) as object" />
      </template>
    </component>

    <div
      v-if="context.debug"
      class="pointer-events-none absolute inset-0 hidden justify-end bg-lime-100/50 text-sm group-hover:flex"
      data-testid="form-field-debug"
    >
      <dl class="grid grid-cols-[auto_auto] content-start gap-x-2">
        <dt>Name:</dt>
        <dd>{{ name }}</dd>
        <dt>Error:</dt>
        <dd>{{ fieldError }}</dd>
        <dt>Value:</dt>
        <dd>{{ JSON.stringify(getPath(form, name)) }}</dd>
      </dl>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, shallowRef, watch, type Component } from 'vue';
import { cn } from '../../../lib/utils';
import { formContextKey, type FormValue } from '../shared/FormContext';
import { getPath, setPath } from '../shared/formPath';
import type { FormFieldSharedProps } from '../shared/FormFieldSharedProps';

export type FormFieldWrapperProps = FormFieldSharedProps & {
  /** The input component to bind to the form */
  is: Component;
  /** Shown while the form has no error for this field */
  error?: string;
  /** Converts the value of the input to the value in the form. Receives the current value in the form as well. */
  // Every input has its own type of value
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  toFormData?: (value: any, current: unknown) => FormValue;
  /** Converts the value in the form to the value of the input */
  fromFormData?: (value: unknown) => unknown;
  /** Also converts the initial value in the form, for inputs that accept more shapes than should be submitted */
  normalize?: boolean;
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FormFieldWrapperProps>(), {
  error: undefined,
  toFormData: (value: unknown) => value as FormValue,
  fromFormData: (value: unknown) => value,
  normalize: false,
});

const injected = inject(formContextKey, undefined);
if (!injected) {
  throw new Error('FormField components must be used within a FormWrapper.');
}
if (!props.name) {
  throw new Error('FormFieldWrapper: Missing required prop "name".');
}

const context = injected;
const { form } = context;

/** Inertia only submits the keys that the initial data has */
const initialized = computed(() => Object.hasOwn(form.data(), props.name.split('.')[0]));
if (!initialized.value) {
  console.warn(
    `[ui] The form field "${props.name}" has no initial data. Add it to the \`initial-data\` of the FormWrapper.`,
  );
}

const fieldError = computed(() => {
  if (!initialized.value) {
    return 'Field is not initialized in the form data.';
  }

  return (form.errors as Record<string, string | undefined>)[props.name] ?? props.error;
});

// Compared as JSON, because dates, arrays and objects are recreated by the conversions
const snapshot = (value: unknown) => JSON.stringify(value);
const read = () => getPath(form, props.name);

/**
 * The value of the input. Kept next to the value in the form, because they can differ: a combobox has the selected
 * option while the form has its id.
 */
const value = shallowRef(props.fromFormData(read()));
let known = snapshot(read());

// Follows changes that don't come from this input, like `form.reset()` or another field with the same name
watch(
  () => snapshot(read()),
  current => {
    if (current !== known) {
      known = current;
      value.value = props.fromFormData(read());
    }
  },
);

function write(next: FormValue): boolean {
  if (snapshot(next) === snapshot(read())) {
    return false;
  }

  known = snapshot(next);
  setPath(form, props.name, next);
  return true;
}

if (props.normalize) {
  write(props.toFormData(value.value, read()));
}

// Inputs may fill in a default while they mount, which is not something to validate yet
let mounted = false;
onMounted(() => {
  mounted = true;
});

function onUpdate(input: unknown) {
  value.value = input;

  if (write(props.toFormData(input, read())) && mounted && context.precognitive) {
    form.validate(props.name as never);
  }
}
</script>
