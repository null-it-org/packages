import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import TextFormField from './TextFormField.vue';
import { expect, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/TextFormField',
  render: renderField(TextFormField),
  args: {
    field: { name: 'sku', label: 'SKU', required: true, description: 'Stock keeping unit' },
    initialData: { sku: '' },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole('textbox', { name: 'SKU' });
    await expect(input).toHaveAttribute('aria-required', 'true');

    await userEvent.type(input, 'canva01');
    await expectData('sku', 'canva01');

    await userEvent.clear(input);
    await expectData('sku', '');

    await expectErrorRouting(canvasElement, 'sku');
  },
};

export const InitialValue: Story = {
  args: { initialData: { sku: 'existing' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toHaveValue('existing');
  },
};

export const Reset: Story = {
  args: { initialData: { sku: 'original' } },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    await userEvent.clear(input);
    await userEvent.type(input, 'edited');
    await expectData('sku', 'edited');

    form().reset();
    await waitFor(() => expect(input).toHaveValue('original'));
    await expectData('sku', 'original');
  },
};

export const ExternalValue: Story = {
  play: async ({ canvas }) => {
    Object.assign(form(), { sku: 'from outside' });
    await waitFor(() => expect(canvas.getByRole('textbox')).toHaveValue('from outside'));
  },
};

export const NestedName: Story = {
  args: {
    field: { name: 'product.codes.sku', label: 'SKU' },
    initialData: { product: { codes: { sku: 'nested', ean: '123' } } },
  },
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole('textbox');
    await expect(input).toHaveValue('nested');

    await userEvent.clear(input);
    await userEvent.type(input, 'deep');
    await expectData('product', { codes: { sku: 'deep', ean: '123' } });

    await expectErrorRouting(canvasElement, 'product.codes.sku');

    form().reset();
    await waitFor(() => expect(input).toHaveValue('nested'));
  },
};

export const ArrayName: Story = {
  args: {
    field: { name: 'lines.1.sku', label: 'SKU' },
    initialData: { lines: [{ sku: 'first' }, { sku: 'second' }] },
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    await expect(input).toHaveValue('second');
    await userEvent.type(input, '!');
    await expectData('lines', [{ sku: 'first' }, { sku: 'second!' }]);
  },
};

export const Disabled: Story = {
  args: { field: { name: 'sku', label: 'SKU', disabled: true } },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    await expect(input).toBeDisabled();
    await userEvent.type(input, 'nope');
    await expectData('sku', '');
  },
};

/** The `error` prop is shown until the form has an error of its own for the field */
export const Error: Story = {
  args: { field: { name: 'sku', label: 'SKU', error: 'This is an error message' } },
  play: async ({ canvas }) => {
    const error = canvas.getByTestId('validation-error');
    await expect(error).toHaveTextContent('This is an error message');
    await expect(canvas.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');

    form().setError('sku' as never, 'The sku has already been taken.');
    await waitFor(() => expect(error).toHaveTextContent('The sku has already been taken.'));
    form().clearErrors();
    await waitFor(() => expect(error).toHaveTextContent('This is an error message'));
  },
};

export const NotInitialized: Story = {
  args: { field: { name: 'unknown', label: 'Unknown' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('validation-error')).toHaveTextContent(
      'Field is not initialized in the form data.',
    );
  },
};

export const WithButton: Story = {
  args: {
    field: {
      name: 'sku',
      label: 'SKU',
      button: { 'icon': 'mdi:trash-can-outline', 'variant': 'destructive', 'aria-label': 'Clear SKU' },
      onButtonClicked: () => Object.assign(form(), { sku: '' }),
    },
    initialData: { sku: 'clear me' },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear SKU' }));
    await expectData('sku', '');
    await waitFor(() => expect(canvas.getByRole('textbox')).toHaveValue(''));
  },
};

const disabled = ref(false);

/** Regression: the props of a field were copied once, so later changes never reached the input */
export const PropsChangeAfterMount: Story = {
  render: args =>
    renderField({
      components: { TextFormField },
      setup: () => ({ args, disabled }),
      template: '<TextFormField v-bind="args.field" :disabled="disabled" />',
    })(args),
  beforeEach: () => {
    disabled.value = false;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    await expect(input).toBeEnabled();

    disabled.value = true;
    await waitFor(() => expect(input).toBeDisabled());
  },
};
