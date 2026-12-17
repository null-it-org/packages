import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import DateFormField from './DateFormField.vue';
import { CalendarDate } from '@internationalized/date';
import { expect, screen, userEvent, waitFor } from 'storybook/test';

const field = { name: 'date', label: 'Date', defaultMonth: new CalendarDate(2026, 3, 1) };
const day = (date: number) => new Date(Date.UTC(2026, 2, date));

function cell(date: number) {
  return document.querySelector<HTMLElement>(
    `[data-reka-calendar-cell-trigger][data-value="2026-03-${date}"]:not([data-outside-view])`,
  )!;
}

async function open(trigger: HTMLElement) {
  await userEvent.click(trigger);
  const dialog = await screen.findByRole('dialog');
  await waitFor(() => expect(dialog).toBeVisible());
}

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/DateFormField',
  render: renderField(DateFormField),
  args: {
    field,
    initialData: { date: undefined },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('button', { name: /^Date/ });
    await open(trigger);
    await userEvent.click(cell(10));
    await expectData('date', day(10));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(trigger).toHaveTextContent('March 10, 2026');

    form().reset();
    await waitFor(() => expect(trigger).toHaveTextContent('Pick a date'));

    await expectErrorRouting(canvasElement, 'date');
  },
};

export const InitialString: Story = {
  args: { initialData: { date: '2026-03-15' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /^Date/ })).toHaveTextContent('March 15, 2026');
    await expectData('date', '2026-03-15');
  },
};

export const Multiple: Story = {
  args: {
    field: { ...field, multiple: true },
    initialData: { date: [day(10)] },
  },
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button', { name: /^Date/ }));
    await waitFor(() => expect(cell(10)).toHaveAttribute('data-selected'));
    await userEvent.click(cell(12));
    await expectData('date', [day(10), day(12)]);
  },
};

export const Disabled: Story = {
  args: { field: { ...field, disabled: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /^Date/ })).toBeDisabled();
  },
};
