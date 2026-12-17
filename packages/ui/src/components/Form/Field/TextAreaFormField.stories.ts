import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import TextAreaFormField from './TextAreaFormField.vue';
import { expect, userEvent, waitFor } from 'storybook/test';

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/TextAreaFormField',
  render: renderField(TextAreaFormField),
  args: {
    field: { name: 'description', label: 'Description', placeholder: 'Product description' },
    initialData: { description: '' },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole('textbox', { name: 'Description' });
    await expect(input).toHaveAttribute('placeholder', 'Product description');

    await userEvent.type(input, 'First line{Enter}second line');
    await expectData('description', 'First line\nsecond line');
    await userEvent.clear(input);
    await expectData('description', '');

    Object.assign(form(), { description: 'From outside' });
    await waitFor(() => expect(input).toHaveValue('From outside'));
    form().reset();
    await waitFor(() => expect(input).toHaveValue(''));

    await expectErrorRouting(canvasElement, 'description');
  },
};

export const Disabled: Story = {
  args: { field: { name: 'description', label: 'Description', disabled: true } },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    await expect(input).toBeDisabled();
    await userEvent.type(input, 'nope');
    await expectData('description', '');
  },
};
