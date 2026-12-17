<template>
  <form :class="cn('flex flex-col gap-2', props.class)" data-testid="form-wrapper" novalidate @submit.prevent="submit">
    <slot :form="form" />
    <slot v-if="!noSubmitButton" :form="form" name="submit">
      <div class="flex justify-end">
        <SubmitButton :disabled="form.processing" data-testid="form-wrapper-submit">{{ submitLabel }}</SubmitButton>
      </div>
    </slot>
  </form>
</template>

<script setup lang="ts">
import type { VisitOptions } from '@inertiajs/core';
import { useForm, type Form } from 'laravel-precognition-vue-inertia';
import { provide, unref, watch, type HTMLAttributes, type MaybeRef } from 'vue';
import { cn } from '../../lib/utils';
import type { HttpMethod } from '../../types/HttpMethod';
import { SubmitButton } from '../Buttons';
import { formContextKey, type FormData } from './shared/FormContext';

export type FormWrapperProps = {
  /** Where the form is submitted to, and where it is validated with precognition */
  url: string;
  /** The data of the form. Every field needs a key in here. Read once, when the form is created. */
  initialData?: MaybeRef<FormData>;
  method?: Lowercase<HttpMethod>;
  /** Options of the Inertia visit that submits the form */
  visitOptions?: Omit<VisitOptions, 'method' | 'data'>;
  /** Outlines the fields, and shows their name, value and error on hover */
  debug?: boolean;
  noSubmitButton?: boolean;
  submitLabel?: string;
  /** Read-only: `v-model` exposes the current data of the form */
  modelValue?: FormData;
  disablePrecognition?: boolean;
  /** Milliseconds between precognitive validation requests */
  validationTimeout?: number;
  /** Called on every submit, before the form is sent */
  onSubmit?: () => void;
  /** Replaces the Inertia submit */
  customSubmit?: () => void;
  class?: HTMLAttributes['class'];
};

const props = withDefaults(defineProps<FormWrapperProps>(), {
  initialData: () => ({}),
  method: 'post',
  visitOptions: undefined,
  submitLabel: 'Submit',
  modelValue: undefined,
  validationTimeout: undefined,
  onSubmit: undefined,
  customSubmit: undefined,
  class: undefined,
});

const emit = defineEmits<{
  'update:modelValue': [value: FormData];
}>();

defineSlots<{
  /** The fields of the form */
  default?: (props: { form: Form<FormData> }) => unknown;
  /** Replaces the submit button */
  submit?: (props: { form: Form<FormData> }) => unknown;
}>();

const method = props.method.toLowerCase() as 'get' | 'post' | 'put' | 'patch' | 'delete';
const form = useForm(method, props.url, unref(props.initialData));

if (props.validationTimeout !== undefined) {
  form.setValidationTimeout(props.validationTimeout);
}

watch(
  () => form.data(),
  data => emit('update:modelValue', data),
  { immediate: true, deep: true },
);

provide(formContextKey, {
  form,
  debug: props.debug,
  precognitive: !props.disablePrecognition,
});

function submit() {
  // The button is disabled while processing, but Enter in a field still submits
  if (form.processing) {
    return;
  }

  props.onSubmit?.();

  if (props.customSubmit) {
    props.customSubmit();
    return;
  }

  form.submit(props.visitOptions ?? {});
}

defineExpose({ form });
</script>
