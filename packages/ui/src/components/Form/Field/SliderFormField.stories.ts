import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import SliderFormField from './SliderFormField.vue';
import { expect, userEvent, waitFor } from 'storybook/test';

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/SliderFormField',
  render: renderField(SliderFormField),
  args: {
    field: { name: 'volume', label: 'Volume' },
    initialData: { volume: [40] },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const thumb = canvas.getByRole('slider', { name: 'Volume' });
    await expect(thumb).toHaveAttribute('aria-valuenow', '40');

    thumb.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expectData('volume', [41]);
    await userEvent.keyboard('{Home}');
    await expectData('volume', [0]);

    form().reset();
    await waitFor(() => expect(thumb).toHaveAttribute('aria-valuenow', '40'));

    await expectErrorRouting(canvasElement, 'volume');
  },
};

export const HideValue: Story = {
  args: { field: { name: 'volume', label: 'Volume', hideValue: true } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('slider-input-value')).toBeNull();
  },
};

export const Disabled: Story = {
  args: { field: { name: 'volume', label: 'Volume', disabled: true } },
  play: async ({ canvas }) => {
    const thumb = canvas.getByRole('slider');
    thumb.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expectData('volume', [40]);
  },
};
