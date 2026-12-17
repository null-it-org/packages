import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import IncrementFormField from './IncrementFormField.vue';
import { expect, userEvent, waitFor } from 'storybook/test';

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/IncrementFormField',
  render: renderField(IncrementFormField),
  args: {
    field: { name: 'stock', label: 'Stock', min: 0, locale: 'en-US' },
    initialData: { stock: 1 },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole('spinbutton', { name: 'Stock' });
    await expect(input).toHaveValue('1');

    await userEvent.click(canvas.getByRole('button', { name: 'Increase Stock' }));
    await expectData('stock', 2);

    // 0 is a value like any other
    await userEvent.clear(input);
    await userEvent.type(input, '0');
    await userEvent.tab();
    await expectData('stock', 0);
    await expect(input).toHaveValue('0');

    Object.assign(form(), { stock: 7 });
    await waitFor(() => expect(input).toHaveValue('7'));
    form().reset();
    await waitFor(() => expect(input).toHaveValue('1'));

    await expectErrorRouting(canvasElement, 'stock');
  },
};

export const InitialZero: Story = {
  args: { initialData: { stock: 0 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton')).toHaveValue('0');
    await expectData('stock', 0);
  },
};

export const Currency: Story = {
  args: {
    field: {
      name: 'price',
      label: 'Price',
      locale: 'en-US',
      step: 0.25,
      formatOptions: { style: 'currency', currency: 'EUR' },
    },
    initialData: { price: 2.5 },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton')).toHaveValue('€2.50');
    await userEvent.click(canvas.getByRole('button', { name: 'Increase Price' }));
    await expectData('price', 2.75);
  },
};

export const Disabled: Story = {
  args: { field: { name: 'stock', label: 'Stock', disabled: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton')).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Increase Stock' })).toBeDisabled();
  },
};
