import type { Meta, StoryObj } from '@storybook/vue3-vite';

import TimeInput from './TimeInput.vue';
import { CalendarDateTime, Time } from '@internationalized/date';
import type { TimeValue } from 'reka-ui';
import { expect, userEvent, waitFor } from 'storybook/test';
import { shallowRef } from 'vue';

const value = shallowRef<TimeValue>();

const meta: Meta<typeof TimeInput> = {
  component: TimeInput,
  render: args => ({
    components: { TimeInput },
    setup() {
      return { args, value };
    },
    template: '<TimeInput v-bind="args" v-model="value" />',
  }),
  args: {
    label: 'Label',
    required: true,
  },
  beforeEach: () => {
    value.value = new Time(12, 30, 15);
  },
};

export default meta;
type Story = StoryObj<typeof TimeInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole('group', { name: 'Label' });
    await expect(field).toHaveAttribute('aria-invalid', 'false');
    await expect(field.getBoundingClientRect().height).toBe(36);
    await expect(canvas.getAllByTestId('time-input-segment').map(s => s.textContent.trim())).toEqual([
      '12',
      '30',
      '15',
    ]);
    await expect(canvas.getByRole('spinbutton', { name: 'Label: hour' })).toHaveAttribute('aria-invalid', 'false');
  },
};

export const Typing: Story = {
  play: async ({ canvas }) => {
    canvas.getByRole('spinbutton', { name: 'Label: hour' }).focus();
    await userEvent.keyboard('09');
    await waitFor(() => expect(String(value.value)).toBe('09:30:15'));
    await waitFor(() => expect(canvas.getByRole('spinbutton', { name: 'Label: minute' })).toHaveFocus());
    await userEvent.keyboard('45');
    await waitFor(() => expect(String(value.value)).toBe('09:45:15'));
    await waitFor(() => expect(canvas.getByRole('spinbutton', { name: 'Label: second' })).toHaveFocus());
    await userEvent.keyboard('08');
    await waitFor(() => expect(String(value.value)).toBe('09:45:08'));
    await expect(value.value).toBeInstanceOf(Time);
  },
};

export const Keyboard: Story = {
  play: async ({ canvas }) => {
    const hour = canvas.getByRole('spinbutton', { name: 'Label: hour' });
    const minute = canvas.getByRole('spinbutton', { name: 'Label: minute' });
    hour.focus();
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(String(value.value)).toBe('13:30:15'));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(minute).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(String(value.value)).toBe('13:29:15'));
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(hour).toHaveFocus());
  },
};

export const Empty: Story = {
  beforeEach: () => {
    value.value = undefined;
  },
  play: async ({ canvas }) => {
    canvas.getByRole('spinbutton', { name: 'Label: hour' }).focus();
    await userEvent.keyboard('07');
    await expect(value.value).toBeUndefined();
    await userEvent.keyboard('05');
    await userEvent.keyboard('03');
    await waitFor(() => expect(String(value.value)).toBe('07:05:03'));
    await expect(value.value).toBeInstanceOf(Time);
  },
};

export const ExternalValue: Story = {
  play: async ({ canvas }) => {
    value.value = new Time(6, 7, 8);
    await waitFor(() =>
      expect(canvas.getAllByTestId('time-input-segment').map(s => s.textContent.trim())).toEqual(['06', '07', '08']),
    );
  },
};

/** A value with a date keeps its date while the time is edited */
export const DateTimeValue: Story = {
  beforeEach: () => {
    value.value = new CalendarDateTime(2026, 3, 15, 10, 0, 0);
  },
  play: async ({ canvas }) => {
    canvas.getByRole('spinbutton', { name: 'Label: hour' }).focus();
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(String(value.value)).toBe('2026-03-15T11:00:00'));
  },
};

export const Minutes: Story = {
  args: { granularity: 'minute' },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('spinbutton')).toHaveLength(2);
  },
};

export const TwelveHours: Story = {
  args: { hourCycle: 12, granularity: 'minute' },
  beforeEach: () => {
    value.value = new Time(15, 20);
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton', { name: 'Label: hour' })).toHaveTextContent(/^0?3$/);
    await expect(canvas.getByLabelText('Label: AM/PM')).toHaveTextContent('PM');
  },
};

export const OutOfRange: Story = {
  args: { minValue: new Time(9), maxValue: new Time(17) },
  play: async ({ canvas }) => {
    const hour = canvas.getByRole('spinbutton', { name: 'Label: hour' });
    await expect(hour).toHaveAttribute('aria-invalid', 'false');
    value.value = new Time(8, 59);
    await waitFor(() => expect(hour).toHaveAttribute('aria-invalid', 'true'));
    await expect(canvas.getByTestId('time-input-input')).toHaveAttribute('data-invalid');
    value.value = new Time(17, 0, 1);
    await waitFor(() => expect(hour).toHaveAttribute('aria-invalid', 'true'));
    value.value = new Time(17);
    await waitFor(() => expect(hour).toHaveAttribute('aria-invalid', 'false'));
  },
};

export const LabelClick: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByTestId('form-label-label'));
    await waitFor(() => expect(canvas.getByRole('spinbutton', { name: 'Label: hour' })).toHaveFocus());
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Label' })).toHaveAttribute('aria-invalid', 'true');
    const hour = canvas.getByRole('spinbutton', { name: 'Label: hour' });
    await expect(hour).toHaveAttribute('aria-invalid', 'true');
    await expect(hour).toHaveAccessibleDescription('This is an error message');
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Label' })).toHaveAccessibleDescription(
      'This is a description message',
    );
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('group', { name: 'Label' });
    await expect(field).toHaveAttribute('aria-disabled', 'true');
    await expect(getComputedStyle(field).cursor).toBe('not-allowed');
    const hour = canvas.getByLabelText('Label: hour');
    await expect(hour).toHaveAttribute('contenteditable', 'false');
    await expect(getComputedStyle(hour).cursor).toBe('not-allowed');
    hour.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(String(value.value)).toBe('12:30:15');
  },
};

export const Full: Story = {
  args: { description: 'This is a description message', error: 'This is an error message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Label' })).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    await expect(canvas.getByRole('spinbutton', { name: 'hour' })).toBeVisible();
  },
};

export const Attributes: Story = {
  render: () => ({
    components: { TimeInput },
    template: '<TimeInput id="alarm" class="p-4" label="Alarm" data-custom="yes" />',
  }),
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole('group', { name: 'Alarm' });
    await expect(field).toHaveAttribute('data-custom', 'yes');
    await expect(field).not.toHaveClass('p-4');
    await expect(canvas.getByTestId('time-input')).toHaveClass('p-4');
    await expect(canvasElement.querySelector('input#alarm')).not.toBeNull();
  },
};

export const NativeForm: Story = {
  render: () => ({
    components: { TimeInput },
    setup: () => ({ time: new Time(8, 15, 30) }),
    template: '<form><TimeInput label="Alarm" name="alarm" :model-value="time" /></form>',
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect([...new FormData(canvasElement.querySelector('form'))]).toEqual([['alarm', '08:15:30']]),
    );
  },
};
