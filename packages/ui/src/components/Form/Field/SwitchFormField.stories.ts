import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import SwitchFormField from './SwitchFormField.vue';
import { expect, userEvent, waitFor } from 'storybook/test';

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/SwitchFormField',
  render: renderField(SwitchFormField),
  args: {
    field: { name: 'active', label: 'Active' },
    initialData: { active: false },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const input = canvas.getByRole('switch', { name: 'Active' });

    await userEvent.click(input);
    await expectData('active', true);
    await userEvent.click(input);
    await expectData('active', false);

    Object.assign(form(), { active: true });
    await waitFor(() => expect(input).toBeChecked());
    form().reset();
    await waitFor(() => expect(input).not.toBeChecked());

    await expectErrorRouting(canvasElement, 'active');
  },
};

export const InitialTrue: Story = {
  args: { initialData: { active: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch')).toBeChecked();
  },
};

/** A switch without a value is off, which is also what is submitted */
export const InitialUndefined: Story = {
  args: { initialData: { active: undefined } },
  play: async () => {
    await expectData('active', false);
  },
};

export const Disabled: Story = {
  args: { field: { name: 'active', label: 'Active', disabled: true } },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('switch');
    await expect(input).toBeDisabled();
    await userEvent.click(input, { pointerEventsCheck: 0 });
    await expectData('active', false);
  },
};

export const Multiple: Story = {
  args: {
    field: { name: 'roles', label: 'Editor', multiple: true, multipleValue: 'editor' },
    initialData: { roles: ['admin'] },
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('switch', { name: 'Editor' });
    await expect(input).not.toBeChecked();

    await userEvent.click(input);
    await expectData('roles', ['admin', 'editor']);
    await userEvent.click(input);
    await expectData('roles', ['admin']);

    Object.assign(form(), { roles: ['editor'] });
    await waitFor(() => expect(input).toBeChecked());
    form().reset();
    await waitFor(() => expect(input).not.toBeChecked());
    await expectData('roles', ['admin']);
  },
};

/** Regression: a `multipleValue` of 0 was treated as missing */
export const MultipleZero: Story = {
  args: {
    field: { name: 'days', label: 'Sunday', multiple: true, multipleValue: 0 },
    initialData: { days: [3] },
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('switch', { name: 'Sunday' });
    await userEvent.click(input);
    await expectData('days', [3, 0]);
    await userEvent.click(input);
    await expectData('days', [3]);
  },
};
