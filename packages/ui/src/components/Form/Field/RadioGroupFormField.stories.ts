import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import RadioGroupFormField from './RadioGroupFormField.vue';
import { expect, userEvent, waitFor } from 'storybook/test';

const options = [
  { id: 0, name: 'None' },
  { id: 1, name: 'Small' },
  { id: 2, name: 'Large' },
];
const field = { name: 'size', label: 'Size', labelKey: 'name', options };

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/RadioGroupFormField',
  render: renderField(RadioGroupFormField),
  args: {
    field,
    initialData: { size: 1 },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('radio', { name: 'Small' })).toBeChecked();

    await userEvent.click(canvas.getByRole('radio', { name: 'Large' }));
    await expectData('size', 2);
    await userEvent.click(canvas.getByRole('radio', { name: 'None' }));
    await expectData('size', 0);

    form().reset();
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Small' })).toBeChecked());

    await expectErrorRouting(canvasElement, 'size');
  },
};

export const InitialZero: Story = {
  args: { initialData: { size: 0 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'None' })).toBeChecked();
    await expectData('size', 0);
  },
};

/** The default of the input ends up in the form */
export const DefaultsToFirstOption: Story = {
  args: { initialData: { size: undefined } },
  play: async () => {
    await expectData('size', 0);
  },
};

export const DisabledWhen: Story = {
  args: { field: { ...field, disabledWhen: (option: { id: number }) => option.id === 2 } },
  play: async ({ canvas }) => {
    const large = canvas.getByRole('radio', { name: 'Large' });
    await expect(large).toBeDisabled();
    await userEvent.click(large, { pointerEventsCheck: 0 });
    await expectData('size', 1);
  },
};

export const Disabled: Story = {
  args: { field: { ...field, disabled: true } },
  play: async ({ canvas }) => {
    for (const radio of canvas.getAllByRole('radio')) {
      await expect(radio).toBeDisabled();
    }
  },
};
