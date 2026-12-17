import type { FormData } from '@/components/Form/shared/FormContext';
import FormWrapper from '@/components/Form/FormWrapper.vue';
import type { InertiaPrecognitiveForm } from '@inertiajs/vue3';
import { expect, waitFor } from 'storybook/test';
import { useTemplateRef, watchEffect, type Component } from 'vue';

/** Args of the stories of a single form field */
export type FieldArgs = {
  /** Props of the field */
  field: Record<string, unknown> & { name: string };
  /** Initial data of the form around it */
  initialData: FormData;
};

let current: InertiaPrecognitiveForm<FormData> | undefined;

/** The form of the story that is currently rendered */
export function form(): InertiaPrecognitiveForm<FormData> {
  if (!current) {
    throw new Error('No form is rendered');
  }
  return current;
}

/** Renders the field inside of a `FormWrapper`, and exposes its form through `form()` */
export function renderField(Field: Component) {
  return (args: FieldArgs) => ({
    components: { FormWrapper, Field },
    setup() {
      const wrapper = useTemplateRef<{ form: InertiaPrecognitiveForm<FormData> }>('wrapper');
      watchEffect(() => {
        current = wrapper.value?.form;
      });
      return { args };
    },
    template: `
      <FormWrapper ref="wrapper" :initial-data="args.initialData" disable-precognition no-submit-button url="/form">
        <Field v-bind="args.field" />
      </FormWrapper>
    `,
  });
}

/** Waits until the value of `key` in the data of the form, as it would be submitted, equals `expected` */
export function expectData(key: string, expected: unknown) {
  return waitFor(() => expect(form().data()[key]).toEqual(expected));
}

/** An error of the form reaches the field, and leaves it again */
export async function expectErrorRouting(root: HTMLElement, name: string) {
  const error = root.querySelector('[data-testid="validation-error"]')!;
  await expect(error).toHaveTextContent('');

  form().setError(name as never, 'This is a server error');
  await waitFor(() => expect(error).toHaveTextContent('This is a server error'));

  form().clearErrors();
  await waitFor(() => expect(error).toHaveTextContent(''));
}
