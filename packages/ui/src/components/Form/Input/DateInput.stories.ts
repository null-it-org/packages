import type { Meta, StoryObj } from '@storybook/vue3-vite';

import DateInput from './DateInput.vue';
import { CalendarDate, type DateValue } from '@internationalized/date';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { shallowRef } from 'vue';

const value = shallowRef<DateValue | DateValue[]>();
const day = (date: number, month = 3) => new CalendarDate(2026, month, date);

/** The calendar is portalled out of the canvas */
function cell(date: DateValue) {
  return document.querySelector<HTMLElement>(
    `[data-reka-calendar-cell-trigger][data-value="${date.toString()}"]:not([data-outside-view])`,
  )!;
}

async function open(trigger: HTMLElement) {
  await userEvent.click(trigger);
  const dialog = await screen.findByRole('dialog');
  await waitFor(() => expect(dialog).toBeVisible());
}

const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

const meta: Meta<typeof DateInput> = {
  component: DateInput,
  render: args => ({
    components: { DateInput },
    setup() {
      return { args, value };
    },
    template: '<DateInput v-bind="args" v-model="value" />',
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
type Story = StoryObj<typeof DateInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: /^Select date.*Pick a date$/ });
    await expect(trigger.id).toMatch(/^input-.+/);
    await expect(trigger).toHaveAttribute('aria-invalid', 'false');
    await expect(trigger).not.toHaveAttribute('aria-required');
    await expect(trigger.getBoundingClientRect().height).toBe(36);
    await expect(getComputedStyle(trigger).cursor).toBe('pointer');

    await open(trigger);
    await userEvent.click(cell(day(10)));
    await waitFor(() => expect(String(value.value)).toBe('2026-03-10'));
    await expect(value.value).toBeInstanceOf(CalendarDate);
    await closed();
    await expect(trigger).toHaveTextContent('March 10, 2026');
    await expect(trigger).toHaveAccessibleName(/^Select date.*March 10, 2026$/);
  },
};

export const Deselect: Story = {
  beforeEach: () => {
    value.value = day(10);
  },
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button', { name: /March 10, 2026/ }));
    await userEvent.click(cell(day(10)));
    await waitFor(() => expect(value.value).toBeUndefined());
    // Deselecting is not a selection, so the calendar stays open
    await new Promise(resolve => setTimeout(resolve, 200));
    await expect(screen.getByRole('dialog')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await closed();
  },
};

export const FormattedValue: Story = {
  beforeEach: () => {
    value.value = day(1, 1);
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button');
    await expect(trigger).toHaveTextContent('January 1, 2026');
    value.value = new CalendarDate(2026, 12, 31);
    await waitFor(() => expect(trigger).toHaveTextContent('December 31, 2026'));
  },
};

export const Locale: Story = {
  args: { locale: 'nl-NL' },
  beforeEach: () => {
    value.value = day(15);
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveTextContent('15 maart 2026');
  },
};

export const Keyboard: Story = {
  beforeEach: () => {
    value.value = day(10);
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button');
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('dialog');
    await waitFor(() => expect(cell(day(10))).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(cell(day(11))).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(String(value.value)).toBe('2026-03-11'));
    await closed();
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const Escape: Story = {
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(value.value).toBeUndefined();
  },
};

export const KeepOpen: Story = {
  args: { closeOnSelect: false },
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    await userEvent.click(cell(day(10)));
    await waitFor(() => expect(String(value.value)).toBe('2026-03-10'));
    await new Promise(resolve => setTimeout(resolve, 250));
    await expect(screen.getByRole('dialog')).toBeVisible();
  },
};

export const Multiple: Story = {
  args: { multiple: true },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button');
    await open(trigger);
    for (const [index, date] of [10, 12, 14].entries()) {
      await userEvent.click(cell(day(date)));
      await waitFor(() => expect(value.value).toHaveLength(index + 1));
    }
    await waitFor(() => expect(trigger).toHaveTextContent('March 10, 2026 / March 12, 2026 / +1'));
    await expect(trigger).toHaveAttribute('title', 'March 10, 2026 / March 12, 2026 / March 14, 2026');

    for (const [index, date] of [10, 12, 14].entries()) {
      await userEvent.click(cell(day(date)));
      await waitFor(() => expect(value.value).toHaveLength(2 - index));
    }
    await waitFor(() => expect(trigger).toHaveTextContent('Pick a date'));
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
    await expect(value.value).toBeUndefined();
    await userEvent.click(cell(day(20)));
    await waitFor(() => expect(String(value.value)).toBe('2026-03-20'));
  },
};

export const Unavailable: Story = {
  args: { isDateUnavailable: (date: DateValue) => date.day === 13 },
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    await expect(cell(day(13))).toHaveAttribute('data-unavailable');
    cell(day(13)).click();
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value).toBeUndefined();
  },
};

export const Open: Story = {
  beforeEach: () => {
    value.value = day(16);
  },
  args: { closeOnSelect: false },
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    await expect(cell(day(16))).toHaveAttribute('data-selected');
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
  args: { placeholder: 'Date of birth' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button')).toHaveTextContent('Date of birth');
  },
};

export const LabelClick: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByTestId('form-label-label'));
    await expect(await screen.findByRole('dialog', { name: 'Select date' })).toBeInTheDocument();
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
    await expect(canvas.getByRole('button', { name: /Pick a date/ })).toHaveAccessibleDescription(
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
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /Pick a date/ })).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Pick a date' })).toBeVisible();
  },
};

export const Attributes: Story = {
  render: args => ({
    components: { DateInput },
    setup: () => ({ args }),
    template: '<DateInput v-bind="args" id="birthday" class="p-4" data-custom="yes" />',
  }),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: /Select date/ });
    await expect(trigger).toHaveAttribute('id', 'birthday');
    await expect(trigger).toHaveAttribute('data-custom', 'yes');
    await expect(trigger).not.toHaveClass('p-4');
    await expect(canvas.getByTestId('date-input')).toHaveClass('p-4');
  },
};

export const NativeForm: Story = {
  render: args => ({
    components: { DateInput },
    setup: () => ({ args, single: day(10), days: [day(10), day(12)] }),
    template: `
      <form>
        <DateInput v-bind="args" name="single" :model-value="single" />
        <DateInput v-bind="args" name="days" multiple :model-value="days" />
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
