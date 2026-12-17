import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import CalendarRangeFormField from './CalendarRangeFormField.vue';
import { CalendarDate } from '@internationalized/date';
import { expect, userEvent, waitFor } from 'storybook/test';

const field = { name: 'period', label: 'Period', defaultMonth: new CalendarDate(2026, 3, 1) };
const day = (date: number) => new Date(Date.UTC(2026, 2, date));

function cell(date: number) {
  return document.querySelector<HTMLElement>(`[data-value="2026-03-${date}"]:not([data-outside-view])`)!;
}

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/CalendarRangeFormField',
  render: renderField(CalendarRangeFormField),
  args: {
    field,
    initialData: { period: undefined },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(cell(10));
    await expectData('period', { start: day(10), end: undefined });
    await userEvent.click(cell(16));
    await expectData('period', { start: day(10), end: day(16) });

    form().reset();
    await waitFor(() => expect(form().data().period).toBeUndefined());

    await expectErrorRouting(canvasElement, 'period');
  },
};

/** Regression: initial values that were strings were dropped */
export const InitialStrings: Story = {
  args: { initialData: { period: { start: '2026-03-12', end: '2026-03-18' } } },
  play: async () => {
    await waitFor(() => expect(cell(15)).toHaveAttribute('data-selected'));
    await expectData('period', { start: '2026-03-12', end: '2026-03-18' });
  },
};

export const Disabled: Story = {
  args: { field: { ...field, disabled: true } },
  play: async () => {
    await userEvent.click(cell(10), { pointerEventsCheck: 0 });
    await expectData('period', undefined);
  },
};
