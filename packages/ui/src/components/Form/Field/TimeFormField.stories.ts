import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import TimeFormField from './TimeFormField.vue';
import { expect, userEvent, waitFor } from 'storybook/test';

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/TimeFormField',
  render: renderField(TimeFormField),
  args: {
    field: { name: 'opens_at', label: 'Opens at' },
    initialData: { opens_at: '12:30:15' },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

const segments = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-testid="time-input-segment"]')].map(segment => segment.textContent.trim());

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(segments(canvasElement)).toEqual(['12', '30', '15']);

    canvas.getByRole('spinbutton', { name: 'Opens at: hour' }).focus();
    await userEvent.keyboard('{ArrowUp}');
    await expectData('opens_at', '13:30:15');

    Object.assign(form(), { opens_at: '06:07:08' });
    await waitFor(() => expect(segments(canvasElement)).toEqual(['06', '07', '08']));
    form().reset();
    await waitFor(() => expect(segments(canvasElement)).toEqual(['12', '30', '15']));

    await expectErrorRouting(canvasElement, 'opens_at');
  },
};

export const Midnight: Story = {
  args: { initialData: { opens_at: '00:00:00' } },
  play: async ({ canvasElement }) => {
    await expect(segments(canvasElement)).toEqual(['00', '00', '00']);
  },
};

/** Regression: a value that isn't a time threw while rendering */
export const InvalidValue: Story = {
  args: { initialData: { opens_at: 'closed' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton', { name: 'Opens at: hour' })).toBeVisible();
    await expectData('opens_at', 'closed');
  },
};

export const Disabled: Story = {
  args: { field: { name: 'opens_at', label: 'Opens at', disabled: true } },
  play: async ({ canvas }) => {
    canvas.getByRole('spinbutton', { name: 'Opens at: hour' }).focus();
    await userEvent.keyboard('{ArrowUp}');
    await expectData('opens_at', '12:30:15');
  },
};
