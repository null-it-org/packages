import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import DateRangeFormField from './DateRangeFormField.vue';
import { CalendarDate } from '@internationalized/date';
import { expect, screen, userEvent, waitFor } from 'storybook/test';

const field = { name: 'period', label: 'Period', defaultMonth: new CalendarDate(2026, 3, 1) };
const day = (date: number) => new Date(Date.UTC(2026, 2, date));

function cell(date: number) {
  return document.querySelector<HTMLElement>(`[data-value="2026-03-${date}"]:not([data-outside-view])`)!;
}

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/DateRangeFormField',
  render: renderField(DateRangeFormField),
  args: {
    field,
    initialData: { period: undefined },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('button', { name: /^Period/ });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(dialog).toBeVisible());

    await userEvent.click(cell(10));
    await expectData('period', { start: day(10), end: undefined });
    await userEvent.click(cell(16));
    await expectData('period', { start: day(10), end: day(16) });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(trigger).toHaveTextContent(/March 10\s*–\s*16, 2026/);

    form().reset();
    await waitFor(() => expect(trigger).toHaveTextContent('Pick a date range'));

    await expectErrorRouting(canvasElement, 'period');
  },
};

/** Regression: initial values that were strings were dropped */
export const InitialStrings: Story = {
  args: { initialData: { period: { start: '2026-03-12', end: '2026-03-18' } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /^Period/ })).toHaveTextContent(/March 12\s*–\s*18, 2026/);
    await expectData('period', { start: '2026-03-12', end: '2026-03-18' });
  },
};

export const Disabled: Story = {
  args: { field: { ...field, disabled: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /^Period/ })).toBeDisabled();
  },
};
