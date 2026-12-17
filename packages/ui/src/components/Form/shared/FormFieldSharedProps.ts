import { computed, useId, type HTMLAttributes } from 'vue';

/** Props shared by every form input. */
export type InputSharedProps = {
  /** Id of the form control. Generated when omitted, see `useFormFieldA11y`. */
  id?: string;
  class?: HTMLAttributes['class'];
  /** The label text to display above the field */
  label?: string;
  /** The description text to display in the tooltip of the `i` icon */
  description?: string;
  /** The error message to display underneath the field when it is invalid */
  error?: string;
  disabled?: boolean;
  placeholder?: string;
  required?: boolean;
  name?: string;
};

/** Spread into `withDefaults`. Keeps Vue from casting the absent booleans to `false`. */
export const InputSharedDefaults = {
  id: undefined,
  class: undefined,
  label: undefined,
  description: undefined,
  error: undefined,
  disabled: undefined,
  placeholder: undefined,
  required: undefined,
  name: undefined,
};

/** Props shared by every field, which is an input bound to a form by name. */
export type FormFieldSharedProps = {
  name: string;
};

/** Ids of the elements that `FormLabel` and `ValidationError` render for the control with the given id. */
export function formFieldIds(id: string) {
  return {
    label: `${id}-label`,
    description: `${id}-description`,
    error: `${id}-error`,
  };
}

/**
 * Links a form control to its `FormLabel` and `ValidationError`. Call it in the setup of an input component, pass `id`
 * to `<FormLabel :for>`, `ids.error` to `<ValidationError :id>` and bind `controlAttrs` to the control.
 */
export function useFormFieldA11y(props: Pick<InputSharedProps, 'id' | 'description' | 'error' | 'required'>) {
  const generatedId = `input-${useId()}`;
  const id = computed(() => props.id || generatedId);
  const ids = computed(() => formFieldIds(id.value));

  const controlAttrs = computed(() => ({
    'id': id.value,
    'aria-invalid': !!props.error,
    'aria-required': props.required || undefined,
    'aria-describedby':
      [props.description && ids.value.description, props.error && ids.value.error].filter(Boolean).join(' ') ||
      undefined,
  }));

  return { id, ids, controlAttrs };
}
