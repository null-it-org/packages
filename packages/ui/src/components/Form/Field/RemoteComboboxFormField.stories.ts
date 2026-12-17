import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import RemoteComboboxFormField from './RemoteComboboxFormField.vue';
import { expect, screen, userEvent, waitFor } from 'storybook/test';

const url = 'https://api.example.test/form-products';
const products = [
  { id: 1, name: 'Canvas' },
  { id: 2, name: 'Poster' },
];
const field = { name: 'product_id', label: 'Product', url, labelKey: 'name' };

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/RemoteComboboxFormField',
  render: renderField(RemoteComboboxFormField),
  args: {
    field,
    initialData: { product_id: null },
  },
  beforeEach: () => {
    const original = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const href = input instanceof Request ? input.url : String(input);
      if (!href.startsWith(url)) {
        return original(input, init);
      }

      return Promise.resolve(
        new Response(JSON.stringify({ data: products, current_page: 1, last_page: 1 }), {
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    };

    return () => {
      window.fetch = original;
    };
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const trigger = await canvas.findByTestId('combobox-input-trigger');

    await userEvent.click(trigger);
    const option = await screen.findByRole('option', { name: 'Poster' });
    await waitFor(() => expect(option).toBeVisible());
    await userEvent.click(option);
    await expectData('product_id', 2);
    await waitFor(() => expect(trigger).toHaveTextContent('Poster'));

    form().reset();
    await waitFor(() => expect(trigger).toHaveTextContent('Select an option'));

    await expectErrorRouting(canvasElement, 'product_id');
  },
};

export const PreselectedValue: Story = {
  args: { initialData: { product_id: 1 } },
  play: async ({ canvas }) => {
    const trigger = await canvas.findByTestId('combobox-input-trigger');
    await waitFor(() => expect(trigger).toHaveTextContent('Canvas'));
    await expectData('product_id', 1);
  },
};

export const PreselectedValueNotInOptions: Story = {
  args: { initialData: { product_id: { id: 999, name: 'Mug' } } },
  play: async ({ canvas }) => {
    const trigger = await canvas.findByTestId('combobox-input-trigger');
    await waitFor(() => expect(trigger).toHaveTextContent('Mug'));
    await expectData('product_id', 999);
  },
};

export const PartialPreselectedValue: Story = {
  args: {
    field: { ...field, multiple: true },
    initialData: { product_id: [1, 999] },
  },
  play: async ({ canvas }) => {
    const trigger = await canvas.findByTestId('combobox-input-trigger');
    await waitFor(() => expect(trigger).toHaveTextContent('Canvas +1'));
    await expectData('product_id', [1, 999]);
  },
};

export const Disabled: Story = {
  args: { field: { ...field, disabled: true } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('combobox-input-trigger')).toBeDisabled();
  },
};
