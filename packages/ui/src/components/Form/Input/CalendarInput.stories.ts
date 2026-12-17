import type { Meta, StoryObj } from '@storybook/vue3-vite';

import CalendarInput from './CalendarInput.vue';
import { CalendarDate, CalendarDateTime, type DateValue } from '@internationalized/date';
import { expect, userEvent, waitFor } from 'storybook/test';
import { shallowRef } from 'vue';

const value = shallowRef<DateValue | DateValue[]>();
const day = (date: number, month = 3) => new CalendarDate(2026, month, date);

function cell(root: HTMLElement, date: DateValue) {
  return root.querySelector<HTMLElement>(
    `[data-reka-calendar-cell-trigger][data-value="${date.toString()}"]:not([data-outside-view])`,
  )!;
}

const meta: Meta<typeof CalendarInput> = {
  component: CalendarInput,
  render: args => ({
    components: { CalendarInput },
    setup() {
      return { args, value };
    },
    template: '<CalendarInput v-bind="args" v-model="value" />',
  }),
  args: {
    label: 'Select date',
    required: true,
    defaultMonth: day(1),
  },
  beforeEach: () => {
    value.value = undefined;
  },
};

export default meta;
type Story = StoryObj<typeof CalendarInput>;

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const group = canvas.getByRole('group', { name: 'Select date' });
    await expect(group.id).toMatch(/^input-.+/);
    await expect(group).toHaveAttribute('aria-invalid', 'false');
    await expect(getComputedStyle(cell(canvasElement, day(10))).cursor).toBe('pointer');

    await userEvent.click(cell(canvasElement, day(10)));
    await waitFor(() => expect(value.value).toBeInstanceOf(CalendarDate));
    await expect(String(value.value)).toBe('2026-03-10');
    await waitFor(() => expect(cell(canvasElement, day(10))).toHaveAttribute('data-selected'));

    await userEvent.click(cell(canvasElement, day(10)));
    await waitFor(() => expect(value.value).toBeUndefined());
  },
};

export const Value: Story = {
  beforeEach: () => {
    value.value = new CalendarDate(2027, 7, 4);
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByTestId('calendar-input-input')).toHaveTextContent('July 2027');
    await expect(cell(canvasElement, new CalendarDate(2027, 7, 4))).toHaveAttribute('data-selected');
  },
};

export const ExternalValue: Story = {
  play: async ({ canvasElement }) => {
    value.value = day(20, 9);
    await waitFor(() => expect(cell(canvasElement, day(20, 9))).toHaveAttribute('data-selected'));
    value.value = undefined;
    await waitFor(() => expect(canvasElement.querySelector('[data-selected]')).toBeNull());
  },
};

/** A value with a time still selects its own day, whatever the time zone */
export const DateTimeValue: Story = {
  beforeEach: () => {
    value.value = new CalendarDateTime(2026, 3, 31, 23, 59);
  },
  play: async ({ canvasElement }) => {
    const selected = canvasElement.querySelectorAll('[data-selected]:not([data-outside-view])');
    await expect([...selected].map(element => element.getAttribute('data-value')?.slice(0, 10))).toEqual([
      '2026-03-31',
    ]);
  },
};

export const Multiple: Story = {
  args: { multiple: true },
  play: async ({ canvasElement }) => {
    await userEvent.click(cell(canvasElement, day(10)));
    await waitFor(() => expect(value.value).toHaveLength(1));
    await userEvent.click(cell(canvasElement, day(12)));
    await waitFor(() => expect((value.value as DateValue[]).map(String)).toEqual(['2026-03-10', '2026-03-12']));
    await userEvent.click(cell(canvasElement, day(10)));
    await waitFor(() => expect((value.value as DateValue[]).map(String)).toEqual(['2026-03-12']));
    // The model stays an array when the last day is deselected
    await userEvent.click(cell(canvasElement, day(12)));
    await waitFor(() => expect(value.value).toEqual([]));
  },
};

export const MinMax: Story = {
  args: { minValue: day(10), maxValue: day(20) },
  play: async ({ canvas, canvasElement }) => {
    for (const date of [9, 21]) {
      const outside = cell(canvasElement, day(date));
      await expect(outside).toHaveAttribute('aria-disabled', 'true');
      await expect(getComputedStyle(outside).cursor).toBe('not-allowed');
      outside.click();
    }
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value).toBeUndefined();

    const next = canvas.getByRole('button', { name: /next/i });
    await expect(next).toBeDisabled();
    await expect(getComputedStyle(next).cursor).toBe('not-allowed');
    await expect(canvas.getByRole('button', { name: /prev/i })).toBeDisabled();

    // Both bounds are inclusive
    await userEvent.click(cell(canvasElement, day(10)));
    await waitFor(() => expect(String(value.value)).toBe('2026-03-10'));
    await userEvent.click(cell(canvasElement, day(20)));
    await waitFor(() => expect(String(value.value)).toBe('2026-03-20'));
  },
};

export const Unavailable: Story = {
  args: { isDateUnavailable: (date: DateValue) => date.day === 13 },
  play: async ({ canvasElement }) => {
    const unavailable = cell(canvasElement, day(13));
    await expect(unavailable).toHaveAttribute('data-unavailable');
    await expect(getComputedStyle(unavailable).cursor).toBe('not-allowed');
    unavailable.click();
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value).toBeUndefined();
  },
};

export const Keyboard: Story = {
  beforeEach: () => {
    value.value = day(10);
  },
  play: async ({ canvasElement }) => {
    cell(canvasElement, day(10)).focus();
    for (const [key, date] of [
      ['{ArrowRight}', day(11)],
      ['{ArrowDown}', day(18)],
      ['{ArrowLeft}', day(17)],
      ['{ArrowUp}', day(10)],
      ['{ArrowUp}', day(3)],
      ['{ArrowUp}', day(24, 2)],
    ] as const) {
      await userEvent.keyboard(key);
      await waitFor(() => expect(cell(canvasElement, date)).toHaveFocus());
    }

    await expect(String(value.value)).toBe('2026-03-10');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(String(value.value)).toBe('2026-02-24'));
  },
};

export const Navigation: Story = {
  play: async ({ canvas }) => {
    const calendar = canvas.getByTestId('calendar-input-input');
    await expect(calendar).toHaveTextContent('March 2026');
    await userEvent.click(canvas.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(calendar).toHaveTextContent('April 2026'));
    await userEvent.click(canvas.getByRole('button', { name: /prev/i }));
    await userEvent.click(canvas.getByRole('button', { name: /prev/i }));
    await waitFor(() => expect(calendar).toHaveTextContent('February 2026'));
    await expect(value.value).toBeUndefined();
  },
};

export const TwoMonths: Story = {
  args: { numberOfMonths: 2 },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('table')).toHaveLength(2);
  },
};

export const WeekStartsOn: Story = {
  args: { weekStartsOn: 1, locale: 'nl-NL' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByTestId('calendar-input-input')).toHaveTextContent(/maart 2026/);
    await expect(canvasElement.querySelector('th')).toHaveTextContent('M');
  },
};

export const LabelClick: Story = {
  beforeEach: () => {
    value.value = day(10);
  },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByTestId('form-label-label'));
    await expect(cell(canvasElement, day(10))).toHaveFocus();
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const group = canvas.getByRole('group', { name: 'Select date' });
    await expect(group).toHaveAttribute('aria-invalid', 'true');
    await expect(group).toHaveAccessibleDescription('This is an error message');
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Select date' })).toHaveAccessibleDescription(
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
      await expect(canvas.getByRole('button', { name })).toBeDisabled();
    }
    target.click();
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value).toBeUndefined();
  },
};

export const Full: Story = {
  args: { description: 'This is a description message', error: 'This is an error message' },
  beforeEach: () => {
    value.value = day(16);
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Select date' })).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    await expect(canvas.getByTestId('calendar-input-input')).not.toHaveAttribute('aria-labelledby');
  },
};

export const Attributes: Story = {
  render: args => ({
    components: { CalendarInput },
    setup: () => ({ args }),
    template: '<CalendarInput v-bind="args" id="birthday" class="p-4" data-custom="yes" />',
  }),
  play: async ({ canvas }) => {
    const calendar = canvas.getByTestId('calendar-input-input');
    await expect(calendar).toHaveAttribute('id', 'birthday');
    await expect(calendar).toHaveAttribute('data-custom', 'yes');
    await expect(canvas.getByTestId('calendar-input')).toHaveClass('p-4');
    await expect(calendar).not.toHaveClass('p-4');
  },
};

export const NativeForm: Story = {
  render: args => ({
    components: { CalendarInput },
    setup: () => ({ args, single: day(10), days: [day(10), day(12)] }),
    template: `
      <form>
        <CalendarInput v-bind="args" name="single" :model-value="single" />
        <CalendarInput v-bind="args" name="days" multiple :model-value="days" />
      </form>`,
  }),
  play: async ({ canvasElement }) => {
    await expect([...new FormData(canvasElement.querySelector('form'))]).toEqual([
      ['single', '2026-03-10'],
      ['days[]', '2026-03-10'],
      ['days[]', '2026-03-12'],
    ]);
  },
};
