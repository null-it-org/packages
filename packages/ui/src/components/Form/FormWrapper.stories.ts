import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { router } from '@inertiajs/vue3';
import { client, type Form } from 'laravel-precognition-vue-inertia';
import { expect, fn, spyOn, userEvent, waitFor } from 'storybook/test';
import { ref, useTemplateRef, watchEffect } from 'vue';
import {
  IncrementFormField,
  RemoteComboboxFormField,
  SwitchFormField,
  TextAreaFormField,
  TextFormField,
} from './Field';
import FormWrapper from './FormWrapper.vue';
import type { FormData } from './shared/FormContext';

type Args = {
  url: string;
  method: 'post' | 'put';
  initialData: FormData;
  visitOptions?: Record<string, unknown>;
  debug?: boolean;
  noSubmitButton?: boolean;
  submitLabel?: string;
  disablePrecognition?: boolean;
  validationTimeout?: number;
  onSubmit?: () => void;
  customSubmit?: () => void;
};

let form!: Form<FormData>;
const output = ref<FormData>();

/** The precognitive requests of the current story */
let requests: { url?: string; method?: string; data: FormData; only: string }[] = [];
/** The errors that the mocked backend responds with */
let backendErrors: Record<string, string[]> = {};

function mockPrecognition() {
  const axios = client.axios();
  const original = axios.defaults.adapter;

  axios.defaults.adapter = config => {
    const only = String(config.headers['Precognition-Validate-Only'] ?? '');
    requests.push({
      url: config.url,
      method: config.method,
      data: JSON.parse(String(config.data)) as FormData,
      only,
    });

    // Like Laravel, only the fields that were asked for are validated
    const errors = Object.fromEntries(Object.entries(backendErrors).filter(([key]) => only.split(',').includes(key)));
    const failed = Object.keys(errors).length > 0;
    const response = {
      config,
      status: failed ? 422 : 204,
      statusText: '',
      data: failed ? { message: 'Invalid', errors } : '',
      headers: { 'precognition': 'true', 'precognition-success': failed ? undefined : 'true' },
    };

    return failed
      ? Promise.reject(Object.assign(new Error('Invalid'), { isAxiosError: true, config, response }))
      : Promise.resolve(response);
  };

  return () => {
    axios.defaults.adapter = original;
  };
}

/** Replaces the Inertia visit, so a story decides when and how a submit ends */
function mockVisit() {
  return spyOn(router, 'visit').mockImplementation(() => undefined);
}

function visit(mock: ReturnType<typeof mockVisit>, index = 0) {
  const [url, options] = mock.mock.calls[index];
  return { url: url instanceof URL ? url.href : url, options: options! };
}

const meta: Meta<Args> = {
  title: 'Components/Form/FormWrapper',
  render: args => ({
    components: { FormWrapper, IncrementFormField, SwitchFormField, TextAreaFormField, TextFormField },
    setup() {
      const wrapper = useTemplateRef<{ form: Form<FormData> }>('wrapper');
      watchEffect(() => {
        if (wrapper.value) {
          form = wrapper.value.form;
        }
      });
      return { args, output };
    },
    template: `
      <FormWrapper ref="wrapper" v-bind="args" v-model="output">
        <TextFormField name="name" label="Name" placeholder="Beautiful name" required />
        <TextFormField name="sku" label="SKU" placeholder="e.g. canvas01" required />
        <SwitchFormField name="active" label="Active" />
        <TextAreaFormField name="description" label="Description" placeholder="Product description" />
        <IncrementFormField name="stock" label="Stock" :min="0" required />
      </FormWrapper>
    `,
  }),
  args: {
    url: '/products',
    method: 'post',
    validationTimeout: 0,
    initialData: { name: '', sku: '', active: true, description: '', stock: 5 },
  },
  beforeEach: () => {
    requests = [];
    backendErrors = {};
    output.value = undefined;
    return mockPrecognition();
  },
};

export default meta;
type Story = StoryObj<Args>;

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const Primary: Story = {
  play: async ({ canvas }) => {
    backendErrors = { sku: ['The sku has already been taken.'] };

    await userEvent.type(canvas.getByRole('textbox', { name: 'SKU' }), 'canvas01');
    await waitFor(() => expect(canvas.getByText('The sku has already been taken.')).toBeVisible());
  },
};

export const NoRequestsBeforeInteraction: Story = {
  args: { initialData: { name: 'Canvas', sku: 'c01', active: false, description: 'Text', stock: 0 } },
  play: async () => {
    await wait(300);
    await expect(requests).toEqual([]);
  },
};

export const PrecognitiveValidation: Story = {
  args: { method: 'put', url: '/products/1' },
  play: async ({ canvas }) => {
    backendErrors = { name: ['The name is too short.'], sku: ['Never touched, so never shown.'] };

    await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), 'a');
    await waitFor(() => expect(requests.length).toBeGreaterThan(0));
    await expect(requests[0]).toMatchObject({ url: '/products/1', method: 'put', only: 'name' });
    await expect(requests[0].data.name).toBe('a');

    // The error reaches the field it belongs to, and no other
    const nameInput = canvas.getByRole('textbox', { name: 'Name' });
    await waitFor(() => expect(nameInput).toHaveAttribute('aria-invalid', 'true'));
    await expect(nameInput).toHaveAccessibleDescription('The name is too short.');
    await expect(canvas.getByRole('textbox', { name: 'SKU' })).toHaveAttribute('aria-invalid', 'false');
    await expect(canvas.queryByText('Never touched, so never shown.')).toBeNull();

    // And it disappears once the backend accepts the value
    backendErrors = {};
    await userEvent.type(nameInput, 'bc');
    await waitFor(() => expect(nameInput).toHaveAttribute('aria-invalid', 'false'));
    await expect(canvas.queryByText('The name is too short.')).toBeNull();
  },
};

export const PrecognitiveValidationOfNestedName: Story = {
  args: { initialData: { user: { email: '' } } },
  render: args => ({
    components: { FormWrapper, TextFormField },
    setup: () => ({ args }),
    template: `
      <FormWrapper v-bind="args">
        <TextFormField name="user.email" label="Email" />
      </FormWrapper>
    `,
  }),
  play: async ({ canvas }) => {
    backendErrors = { 'user.email': ['That is not an email address.'] };

    const input = canvas.getByRole('textbox', { name: 'Email' });
    await userEvent.type(input, 'x');
    await waitFor(() => expect(input).toHaveAccessibleDescription('That is not an email address.'));
    await expect(requests[0].only).toBe('user.email');
    await expect(requests[0].data.user).toMatchObject({ email: expect.stringContaining('x') as string });
  },
};

export const PrecognitionDisabled: Story = {
  args: { disablePrecognition: true },
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), 'abc');
    await userEvent.click(canvas.getByRole('switch'));
    await wait(300);
    await expect(requests).toEqual([]);
  },
};

export const ModelValue: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(output.value).toEqual({ name: '', sku: '', active: true, description: '', stock: 5 }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), 'Canvas');
    await waitFor(() => expect(output.value?.name).toBe('Canvas'));
  },
};

export const FalsyValues: Story = {
  args: { initialData: { name: 'x', sku: 'x', active: true, description: 'x', stock: 5 } },
  play: async ({ canvas }) => {
    const visits = mockVisit();
    try {
      await userEvent.clear(canvas.getByRole('textbox', { name: 'Name' }));
      await userEvent.click(canvas.getByRole('switch', { name: 'Active' }));
      const stock = canvas.getByRole('spinbutton', { name: 'Stock' });
      await userEvent.clear(stock);
      await userEvent.type(stock, '0');
      await userEvent.tab();

      await waitFor(() => expect(form.data()).toMatchObject({ name: '', active: false, stock: 0 }));

      await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
      await expect(visits).toHaveBeenCalledOnce();
      await expect(visit(visits).options.data).toMatchObject({ name: '', active: false, stock: 0 });
    } finally {
      visits.mockRestore();
    }
  },
};

export const SubmitAndProcessing: Story = {
  args: { visitOptions: { preserveScroll: true } },
  play: async ({ canvas }) => {
    const visits = mockVisit();
    try {
      const button = canvas.getByRole('button', { name: 'Submit' });
      await expect(button).toHaveAttribute('type', 'submit');

      await userEvent.click(button);
      await expect(visits).toHaveBeenCalledOnce();
      const { url, options } = visit(visits);
      await expect(url).toBe('/products');
      await expect(options).toMatchObject({ method: 'post', preserveScroll: true });

      void options.onStart?.({} as never);
      await waitFor(() => expect(button).toBeDisabled());
      await expect(getComputedStyle(button).cursor).toBe('not-allowed');

      // Enter in a field doesn't submit a second time
      await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), '{Enter}');
      await expect(visits).toHaveBeenCalledOnce();

      void options.onFinish?.({} as never);
      await waitFor(() => expect(button).toBeEnabled());

      await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), '{Enter}');
      await expect(visits).toHaveBeenCalledTimes(2);
    } finally {
      visits.mockRestore();
    }
  },
};

export const SubmitErrors: Story = {
  args: { disablePrecognition: true },
  play: async ({ canvas }) => {
    const visits = mockVisit();
    try {
      await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
      void visit(visits).options.onError?.({ name: 'The name field is required.' });

      await waitFor(() =>
        expect(canvas.getByRole('textbox', { name: 'Name' })).toHaveAccessibleDescription(
          'The name field is required.',
        ),
      );
      await expect(canvas.getByRole('textbox', { name: 'SKU' })).toHaveAttribute('aria-invalid', 'false');
    } finally {
      visits.mockRestore();
    }
  },
};

export const OnSubmit: Story = {
  args: { onSubmit: fn() },
  play: async ({ args, canvas }) => {
    const visits = mockVisit();
    try {
      await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
      await expect(args.onSubmit).toHaveBeenCalledOnce();
      await expect(visits).toHaveBeenCalledOnce();
    } finally {
      visits.mockRestore();
    }
  },
};

export const CustomSubmit: Story = {
  args: { customSubmit: fn(), onSubmit: fn() },
  play: async ({ args, canvas }) => {
    const visits = mockVisit();
    try {
      await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
      await expect(args.onSubmit).toHaveBeenCalledOnce();
      await expect(args.customSubmit).toHaveBeenCalledOnce();
      await expect(visits).not.toHaveBeenCalled();
    } finally {
      visits.mockRestore();
    }
  },
};

export const Reset: Story = {
  args: { disablePrecognition: true },
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Name' });
    await userEvent.type(name, 'Canvas');
    await userEvent.click(canvas.getByRole('switch', { name: 'Active' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Increase Stock' }));
    await waitFor(() => expect(form.data()).toMatchObject({ name: 'Canvas', active: false, stock: 6 }));

    // One field
    form.reset('name' as never);
    await waitFor(() => expect(name).toHaveValue(''));
    await expect(canvas.getByRole('switch', { name: 'Active' })).not.toBeChecked();

    // Everything
    form.reset();
    await waitFor(() => expect(canvas.getByRole('switch', { name: 'Active' })).toBeChecked());
    await expect(canvas.getByRole('spinbutton', { name: 'Stock' })).toHaveValue('5');
  },
};

export const SubmitLabel: Story = {
  args: { submitLabel: 'Create product' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Create product' })).toBeVisible();
  },
};

export const NoSubmit: Story = {
  args: { noSubmitButton: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Submit' })).toBeNull();
  },
};

export const CustomSubmitSlot: Story = {
  render: args => ({
    components: { FormWrapper },
    setup: () => ({ args }),
    template: `
      <FormWrapper v-bind="args">
        <template #submit="{ form }">
          <button type="button">Publish {{ form.processing ? 'busy' : 'idle' }}</button>
        </template>
      </FormWrapper>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Publish idle' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Submit' })).toBeNull();
  },
};

export const Debug: Story = {
  args: { debug: true },
  play: async ({ canvas }) => {
    const overlays = canvas.getAllByTestId('form-field-debug');
    await expect(overlays).toHaveLength(5);
    await expect(overlays[4]).toHaveTextContent('stock');
  },
};

/** Used by the form documentation */
export const Docs: Story = {
  render: args => ({
    components: { FormWrapper, IncrementFormField, SwitchFormField, TextAreaFormField, TextFormField },
    setup: () => ({ args, output }),
    template: `
      <div class="flex flex-row gap-4">
        <FormWrapper v-bind="args" v-model="output" :custom-submit="() => {}">
          <TextFormField name="name" label="Name" placeholder="Beautiful name" required />
          <TextFormField name="sku" label="SKU" placeholder="e.g. canvas01" required />
          <SwitchFormField name="active" label="Active" />
          <TextAreaFormField name="description" label="Description" placeholder="Product description" />
          <IncrementFormField name="stock" label="Stock" :min="0" required />
        </FormWrapper>

        <div class="min-w-48">
          Output:
          <pre class="bg-muted rounded-lg p-4 font-mono text-sm">{{ JSON.stringify(output, null, 2) }}</pre>
        </div>
      </div>
    `,
  }),
  beforeEach: () => {
    backendErrors = { sku: ['The sku has already been taken.'] };
  },
};

export const RemoteCombobox: Story = {
  args: { initialData: { product_id: null }, disablePrecognition: true },
  render: args => ({
    components: { FormWrapper, RemoteComboboxFormField },
    setup: () => ({ args }),
    template: `
      <FormWrapper v-bind="args" :custom-submit="() => {}">
        <RemoteComboboxFormField name="product_id" label="Product" label-key="name" url="/api/products" />
      </FormWrapper>
    `,
  }),
  beforeEach: () => {
    const original = window.fetch.bind(window);
    window.fetch = (input, init) =>
      String(input instanceof Request ? input.url : input).includes('/api/products')
        ? Promise.resolve(
            new Response(JSON.stringify({ data: [{ id: 1, name: 'Canvas' }], current_page: 1, last_page: 1 }), {
              headers: { 'Content-Type': 'application/json' },
            }),
          )
        : original(input, init);

    return () => {
      window.fetch = original;
    };
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('combobox-input-trigger')).toHaveTextContent('Select an option');
  },
};
