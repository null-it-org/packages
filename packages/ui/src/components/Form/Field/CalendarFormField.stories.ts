import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import CalendarFormField from './CalendarFormField.vue';
import { CalendarDate } from '@internationalized/date';
import { expect, userEvent, waitFor } from 'storybook/test';

const field = { name: 'date', label: 'Date', defaultMonth: new CalendarDate(2026, 3, 1) };
const day = (date: number) => new Date(Date.UTC(2026, 2, date));

function cell(date: number) {
  return document.querySelector<HTMLElement>(
    `[data-reka-calendar-cell-trigger][data-value="2026-03-${date}"]:not([data-outside-view])`,
  )!;
}

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/CalendarFormField',
  render: renderField(CalendarFormField),
  args: {
    field,
    initialData: { date: undefined },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

export const Primary: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(cell(10));
    await expectData('date', day(10));

    form().reset();
    await waitFor(() => expect(form().data().date).toBeUndefined());
    await waitFor(() => expect(cell(10)).not.toHaveAttribute('data-selected'));

    await expectErrorRouting(canvasElement, 'date');
  },
};

export const InitialString: Story = {
  args: { initialData: { date: '2026-03-15' } },
  play: async () => {
    await waitFor(() => expect(cell(15)).toHaveAttribute('data-selected'));
    await expectData('date', '2026-03-15');
  },
};

export const Multiple: Story = {
  args: {
    field: { ...field, multiple: true },
    initialData: { date: [day(10)] },
  },
  play: async () => {
    await waitFor(() => expect(cell(10)).toHaveAttribute('data-selected'));
    await userEvent.click(cell(12));
    await expectData('date', [day(10), day(12)]);
  },
};

export const Disabled: Story = {
  args: { field: { ...field, disabled: true } },
  play: async () => {
    await userEvent.click(cell(10), { pointerEventsCheck: 0 });
    await expectData('date', undefined);
  },
};
