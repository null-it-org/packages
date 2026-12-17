import type { Meta, StoryObj } from '@storybook/vue3-vite';

import type { DateRangeValue } from '../shared/CalendarSharedProps';
import CalendarRangeInput from './CalendarRangeInput.vue';
import { CalendarDate, type DateValue } from '@internationalized/date';
import { expect, userEvent, waitFor } from 'storybook/test';
import { shallowRef } from 'vue';

const value = shallowRef<DateRangeValue>();
const day = (date: number, month = 3) => new CalendarDate(2026, month, date);
const range = () => [value.value?.start?.toString(), value.value?.end?.toString()];

function cell(root: HTMLElement, date: DateValue) {
  return root.querySelector<HTMLElement>(`[data-value="${date.toString()}"]:not([data-outside-view])`)!;
}

const meta: Meta<typeof CalendarRangeInput> = {
  component: CalendarRangeInput,
  render: args => ({
    components: { CalendarRangeInput },
    setup() {
      return { args, value };
    },
    template: '<CalendarRangeInput v-bind="args" v-model="value" />',
  }),
  args: {
    label: 'Select date range',
    required: true,
    defaultMonth: day(1),
  },
  beforeEach: () => {
    value.value = undefined;
  },
};

export default meta;
type Story = StoryObj<typeof CalendarRangeInput>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const group = canvas.getByRole('group', { name: 'Select date range' });
    await expect(group).toHaveAttribute('aria-invalid', 'false');
    await expect(getComputedStyle(cell(canvasElement, day(10))).cursor).toBe('pointer');

    await userEvent.click(cell(canvasElement, day(10)));
    await waitFor(() => expect(range()).toEqual(['2026-03-10', undefined]));
    await userEvent.click(cell(canvasElement, day(16)));
    await waitFor(() => expect(range()).toEqual(['2026-03-10', '2026-03-16']));
    await expect(value.value?.start).toBeInstanceOf(CalendarDate);
    await expect(value.value?.end).toBeInstanceOf(CalendarDate);
  },
};

export const Backwards: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(cell(canvasElement, day(16)));
    await waitFor(() => expect(range()).toEqual(['2026-03-16', undefined]));
    await userEvent.click(cell(canvasElement, day(10)));
    await waitFor(() => expect(range()).toEqual(['2026-03-10', '2026-03-16']));
  },
};

export const NewRange: Story = {
  beforeEach: () => {
    value.value = { start: day(10), end: day(16) };
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(cell(canvasElement, day(20)));
    await waitFor(() => expect(range()).toEqual(['2026-03-20', undefined]));
    await userEvent.click(cell(canvasElement, day(24)));
    await waitFor(() => expect(range()).toEqual(['2026-03-20', '2026-03-24']));
  },
};

export const AcrossMonths: Story = {
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(cell(canvasElement, day(28)));
    await userEvent.click(canvas.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(cell(canvasElement, day(8, 4))).not.toBeNull());
    await userEvent.click(cell(canvasElement, day(8, 4)));
    await waitFor(() => expect(range()).toEqual(['2026-03-28', '2026-04-08']));
  },
};

export const Value: Story = {
  beforeEach: () => {
    value.value = { start: day(10, 7), end: day(14, 7) };
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByTestId('calendar-range-input-input')).toHaveTextContent('July 2026');
    await expect(cell(canvasElement, day(10, 7))).toHaveAttribute('data-selection-start');
    await expect(cell(canvasElement, day(12, 7))).toHaveAttribute('data-selected');
    await expect(cell(canvasElement, day(14, 7))).toHaveAttribute('data-selection-end');
    await expect(cell(canvasElement, day(15, 7))).not.toHaveAttribute('data-selected');
  },
};

export const MinMax: Story = {
  args: { minValue: day(10), maxValue: day(20) },
  play: async ({ canvasElement }) => {
    for (const date of [9, 21]) {
      const outside = cell(canvasElement, day(date));
      await expect(outside).toHaveAttribute('aria-disabled', 'true');
      await expect(getComputedStyle(outside).cursor).toBe('not-allowed');
      outside.click();
    }
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value?.start).toBeUndefined();

    await userEvent.click(cell(canvasElement, day(10)));
    await userEvent.click(cell(canvasElement, day(20)));
    await waitFor(() => expect(range()).toEqual(['2026-03-10', '2026-03-20']));
  },
};

export const Unavailable: Story = {
  args: { isDateUnavailable: (date: DateValue) => date.day === 13 },
  play: async ({ canvasElement }) => {
    const unavailable = cell(canvasElement, day(13));
    await expect(unavailable).toHaveAttribute('data-unavailable');
    unavailable.click();
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value?.start).toBeUndefined();
  },
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    cell(canvasElement, day(10)).focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(range()).toEqual(['2026-03-10', undefined]));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(cell(canvasElement, day(17))).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(cell(canvasElement, day(18))).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(range()).toEqual(['2026-03-10', '2026-03-18']));
  },
};

export const TwoMonths: Story = {
  args: { numberOfMonths: 2 },
  beforeEach: () => {
    value.value = { start: day(25), end: day(7, 4) };
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('table')).toHaveLength(2);
  },
};

export const LabelClick: Story = {
  beforeEach: () => {
    value.value = { start: day(10), end: day(16) };
  },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByTestId('form-label-label'));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-reka-calendar-cell-trigger][tabindex="0"]')).toHaveFocus(),
    );
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const group = canvas.getByRole('group', { name: 'Select date range' });
    await expect(group).toHaveAttribute('aria-invalid', 'true');
    await expect(group).toHaveAccessibleDescription('This is an error message');
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Select date range' })).toHaveAccessibleDescription(
      'This is a description message',
    );
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas, canvasElement }) => {
    const target = cell(canvasElement, day(10));
    await expect(target).toHaveAttribute('aria-disabled', 'true');
    await expect(getComputedStyle(target).cursor).toBe('not-allowed');
    for (const name of [/next/i, /prev/i]) {
      const button = canvas.getByRole('button', { name });
      await expect(button).toBeDisabled();
      await expect(getComputedStyle(button).cursor).toBe('not-allowed');
    }
    target.click();
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value?.start).toBeUndefined();
  },
};

export const Full: Story = {
  args: { description: 'This is a description message', error: 'This is an error message' },
  beforeEach: () => {
    value.value = { start: day(10), end: day(16) };
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Select date range' })).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
  },
};

export const Attributes: Story = {
  render: args => ({
    components: { CalendarRangeInput },
    setup: () => ({ args }),
    template: '<CalendarRangeInput v-bind="args" id="stay" class="p-4" data-custom="yes" />',
  }),
  play: async ({ canvas }) => {
    const calendar = canvas.getByTestId('calendar-range-input-input');
    await expect(calendar).toHaveAttribute('id', 'stay');
    await expect(calendar).toHaveAttribute('data-custom', 'yes');
    await expect(canvas.getByTestId('calendar-range-input')).toHaveClass('p-4');
    await expect(calendar).not.toHaveClass('p-4');
  },
};

export const NativeForm: Story = {
  render: args => ({
    components: { CalendarRangeInput },
    setup: () => ({ args, full: { start: day(10), end: day(16) }, partial: { start: day(10), end: undefined } }),
    template: `
      <form>
        <CalendarRangeInput v-bind="args" name="stay" :model-value="full" />
        <CalendarRangeInput v-bind="args" name="incomplete" :model-value="partial" />
      </form>`,
  }),
  play: async ({ canvasElement }) => {
    await expect([...new FormData(canvasElement.querySelector('form'))]).toEqual([
      ['stay[start]', '2026-03-10'],
      ['stay[end]', '2026-03-16'],
    ]);
  },
};
