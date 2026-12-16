import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import CheckboxFormField from './CheckboxFormField.vue';
import { expect, userEvent, waitFor } from 'storybook/test';

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/CheckboxFormField',
  render: renderField(CheckboxFormField),
  args: {
    field: { name: 'terms', label: 'Accept the terms' },
    initialData: { terms: false },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole('checkbox', { name: 'Accept the terms' });
    await expect(input).not.toBeChecked();

    await userEvent.click(input);
    await expectData('terms', true);
    await userEvent.click(input);
    await expectData('terms', false);

    await userEvent.click(input);
    form().reset();
    await waitFor(() => expect(input).not.toBeChecked());

    await expectErrorRouting(canvasElement, 'terms');
  },
};

export const InitiallyChecked: Story = {
  args: { initialData: { terms: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).toBeChecked();
  },
};

export const Disabled: Story = {
  args: { field: { name: 'terms', label: 'Accept the terms', disabled: true } },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('checkbox');
    await expect(input).toBeDisabled();
    await userEvent.click(input, { pointerEventsCheck: 0 });
    await expectData('terms', false);
  },
};
