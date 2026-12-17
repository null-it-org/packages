import type { Meta, StoryObj } from '@storybook/vue3-vite';

import type { DateRangeValue } from '../shared/CalendarSharedProps';
import DateRangeInput from './DateRangeInput.vue';
import { CalendarDate, type DateValue } from '@internationalized/date';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { shallowRef } from 'vue';

const value = shallowRef<DateRangeValue>();
const day = (date: number, month = 3) => new CalendarDate(2026, month, date);
const range = () => [value.value?.start?.toString(), value.value?.end?.toString()];

/** The calendar is portalled out of the canvas */
function cell(date: DateValue) {
  return document.querySelector<HTMLElement>(`[data-value="${date.toString()}"]:not([data-outside-view])`)!;
}

async function open(trigger: HTMLElement) {
  await userEvent.click(trigger);
  const dialog = await screen.findByRole('dialog');
  await waitFor(() => expect(dialog).toBeVisible());
}

const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

const meta: Meta<typeof DateRangeInput> = {
  component: DateRangeInput,
  render: args => ({
    components: { DateRangeInput },
    setup() {
      return { args, value };
    },
    template: '<DateRangeInput v-bind="args" v-model="value" />',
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
type Story = StoryObj<typeof DateRangeInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: /^Select date range.*Pick a date range$/ });
    await expect(trigger).toHaveAttribute('aria-invalid', 'false');
    await expect(trigger.getBoundingClientRect().height).toBe(36);
    await expect(getComputedStyle(trigger).cursor).toBe('pointer');

    await open(trigger);
    await userEvent.click(cell(day(10)));
    await waitFor(() => expect(range()).toEqual(['2026-03-10', undefined]));
    // Only one end is selected, so the calendar stays open
    await new Promise(resolve => setTimeout(resolve, 200));
    await expect(screen.getByRole('dialog')).toBeVisible();

    await userEvent.click(cell(day(16)));
    await waitFor(() => expect(range()).toEqual(['2026-03-10', '2026-03-16']));
    await closed();
    await expect(trigger).toHaveTextContent(/March 10\s*–\s*16, 2026/);
  },
};

export const FormattedValue: Story = {
  beforeEach: () => {
    value.value = { start: day(1, 1), end: new CalendarDate(2026, 12, 31) };
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveTextContent(/January 1\s*–\s*December 31, 2026/);
  },
};

export const IncompleteValue: Story = {
  beforeEach: () => {
    value.value = { start: day(10), end: undefined };
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveTextContent('Pick a date range');
  },
};

export const Keyboard: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('dialog');
    await waitFor(() => expect(cell(day(1))).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(range()).toEqual(['2026-03-01', undefined]));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(cell(day(8))).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(range()).toEqual(['2026-03-01', '2026-03-08']));
    await closed();
    await waitFor(() => expect(canvas.getByRole('button')).toHaveFocus());
  },
};

export const AcrossMonths: Story = {
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    await userEvent.click(cell(day(28)));
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(cell(day(8, 4))).not.toBeNull());
    await userEvent.click(cell(day(8, 4)));
    await waitFor(() => expect(range()).toEqual(['2026-03-28', '2026-04-08']));
    await closed();
  },
};

export const KeepOpen: Story = {
  args: { closeOnSelect: false },
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    await userEvent.click(cell(day(10)));
    await userEvent.click(cell(day(16)));
    await waitFor(() => expect(range()).toEqual(['2026-03-10', '2026-03-16']));
    await new Promise(resolve => setTimeout(resolve, 250));
    await expect(screen.getByRole('dialog')).toBeVisible();
  },
};

export const MinMax: Story = {
  args: { minValue: day(10), maxValue: day(20), closeOnSelect: false },
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    for (const date of [9, 21]) {
      await expect(cell(day(date))).toHaveAttribute('aria-disabled', 'true');
      cell(day(date)).click();
    }
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value?.start).toBeUndefined();
    await userEvent.click(cell(day(10)));
    await userEvent.click(cell(day(20)));
    await waitFor(() => expect(range()).toEqual(['2026-03-10', '2026-03-20']));
  },
};

export const Open: Story = {
  beforeEach: () => {
    value.value = { start: day(10), end: day(16) };
  },
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    await expect(cell(day(10))).toHaveAttribute('data-selection-start');
    await expect(cell(day(16))).toHaveAttribute('data-selection-end');
  },
};

export const TwoMonths: Story = {
  args: { numberOfMonths: 2 },
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    await expect(document.querySelectorAll('[role=dialog] table')).toHaveLength(2);
  },
};

export const Placeholder: Story = {
  args: { placeholder: 'Test placeholder' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveTextContent('Test placeholder');
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button');
    await expect(trigger).toHaveAttribute('aria-invalid', 'true');
    await expect(trigger).toHaveAccessibleDescription('This is an error message');
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /Pick a date range/ })).toHaveAccessibleDescription(
      'This is a description message',
    );
  },
};

/** Regression test: the trigger used to stay enabled and open the calendar */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button');
    await expect(trigger).toBeDisabled();
    await expect(getComputedStyle(trigger).cursor).toBe('not-allowed');
    trigger.click();
    await new Promise(resolve => setTimeout(resolve, 100));
    await expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  },
};

export const Full: Story = {
  args: { description: 'This is a description message', error: 'This is an error message' },
  beforeEach: () => {
    value.value = { start: day(10), end: day(16) };
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /March 10/ })).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Pick a date range' })).toBeVisible();
  },
};

export const Attributes: Story = {
  render: args => ({
    components: { DateRangeInput },
    setup: () => ({ args }),
    template: '<DateRangeInput v-bind="args" id="stay" class="p-4" data-custom="yes" />',
  }),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: /Select date range/ });
    await expect(trigger).toHaveAttribute('id', 'stay');
    await expect(trigger).toHaveAttribute('data-custom', 'yes');
    await expect(trigger).not.toHaveClass('p-4');
    await expect(canvas.getByTestId('date-range-input')).toHaveClass('p-4');
  },
};

export const NativeForm: Story = {
  render: args => ({
    components: { DateRangeInput },
    setup: () => ({ args, full: { start: day(10), end: day(16) }, partial: { start: day(10), end: undefined } }),
    template: `
      <form>
        <DateRangeInput v-bind="args" name="stay" :model-value="full" />
        <DateRangeInput v-bind="args" name="incomplete" :model-value="partial" />
      </form>`,
  }),
  play: async ({ canvasElement }) => {
    await expect([...new FormData(canvasElement.querySelector('form'))]).toEqual([
      ['stay[start]', '2026-03-10'],
      ['stay[end]', '2026-03-16'],
    ]);
  },
};
