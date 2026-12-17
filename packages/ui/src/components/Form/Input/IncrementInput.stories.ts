import type { Meta, StoryObj } from '@storybook/vue3-vite';

import IncrementInput from './IncrementInput.vue';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

const value = ref<number | null>();

/** Reka rewrites the input one frame after a change event, which would overwrite text typed before that */
const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

const meta: Meta<typeof IncrementInput> = {
  component: IncrementInput,
  render: args => ({
    components: { IncrementInput },
    setup() {
      return { args, value };
    },
    template: '<IncrementInput v-bind="args" v-model="value" />',
  }),
  args: {
    label: 'Label',
    required: true,
    placeholder: 'Placeholder',
    min: 0,
    max: 100,
  },
  beforeEach: () => {
    value.value = undefined;
  },
};

export default meta;
type Story = StoryObj<typeof IncrementInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton', { name: 'Label' });
    await expect(input.id).toMatch(/^input-.+/);
    await expect(input).toHaveAttribute('aria-required', 'true');
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await expect(input).toHaveAttribute('placeholder', 'Placeholder');
    await expect(input.getBoundingClientRect().height).toEqual(36);
    await expect(input).toHaveValue('');

    // Typed values are committed on blur, as a number
    await userEvent.type(input, '20');
    input.blur();
    await waitFor(() => expect(value.value).toBe(20));

    await userEvent.click(canvas.getByRole('button', { name: 'Increase Label' }));
    await waitFor(() => expect(value.value).toBe(21));
    await waitFor(() => expect(input).toHaveValue('21'));
    await userEvent.click(canvas.getByRole('button', { name: 'Decrease Label' }));
    await waitFor(() => expect(value.value).toBe(20));
  },
};

export const Clear: Story = {
  beforeEach: () => {
    value.value = 12;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await expect(input).toHaveValue('12');
    await userEvent.clear(input);
    input.blur();
    await waitFor(() => expect(value.value).toBeUndefined());
    await expect(input).toHaveValue('');
  },
};

export const Zero: Story = {
  beforeEach: () => {
    value.value = 0;
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton')).toHaveValue('0');
    await expect(value.value).toBe(0);
  },
};

/** Regression test: the old input displayed a default of 0 while the model was still empty. */
export const Empty: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await expect(input).toHaveValue('');
    await expect(input).not.toHaveAttribute('aria-valuenow');
    await expect(value.value).toBeUndefined();
  },
};

export const ExternalValue: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    value.value = 42;
    await waitFor(() => expect(input).toHaveValue('42'));
    value.value = null;
    await waitFor(() => expect(input).toHaveValue(''));
  },
};

export const Bounds: Story = {
  args: { min: 5, max: 10 },
  beforeEach: () => {
    value.value = 6;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    const increase = canvas.getByRole('button', { name: 'Increase Label' });
    const decrease = canvas.getByRole('button', { name: 'Decrease Label' });
    await expect(input).toHaveAttribute('aria-valuemin', '5');
    await expect(input).toHaveAttribute('aria-valuemax', '10');
    await expect(increase).toHaveClass('cursor-pointer');

    await userEvent.click(decrease);
    await waitFor(() => expect(value.value).toBe(5));
    await waitFor(() => expect(decrease).toBeDisabled());
    await expect(getComputedStyle(decrease).cursor).toBe('not-allowed');

    value.value = 10;
    await waitFor(() => expect(increase).toBeDisabled());
    await expect(decrease).toBeEnabled();

    value.value = 7;
    await waitFor(() => expect(input).toHaveValue('7'));
    await userEvent.clear(input);
    await userEvent.type(input, '99');
    input.blur();
    await waitFor(() => expect(value.value).toBe(10));
    await waitFor(() => expect(input).toHaveValue('10'));
    await nextFrame();

    await userEvent.clear(input);
    await userEvent.type(input, '2');
    input.blur();
    await waitFor(() => expect(value.value).toBe(5));
  },
};

export const StepSnapping: Story = {
  args: { step: 5 },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await userEvent.type(input, '13');
    input.blur();
    await waitFor(() => expect(value.value).toBe(15));
    await userEvent.click(canvas.getByRole('button', { name: 'Increase Label' }));
    await waitFor(() => expect(value.value).toBe(20));
  },
};

export const NoStepSnapping: Story = {
  args: { step: 5, stepSnapping: false },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await userEvent.type(input, '13');
    input.blur();
    await waitFor(() => expect(value.value).toBe(13));
  },
};

export const Keyboard: Story = {
  args: { max: 50 },
  beforeEach: () => {
    value.value = 20;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    // The buttons are not in the tab order, the input handles the keys
    await userEvent.tab();
    await expect(input).toHaveFocus();
    for (const [key, expected] of [
      ['{ArrowUp}', 21],
      ['{ArrowDown}', 20],
      ['{PageUp}', 30],
      ['{PageDown}', 20],
      ['{End}', 50],
      ['{ArrowUp}', 50],
      ['{Home}', 0],
      ['{ArrowDown}', 0],
    ] as const) {
      await userEvent.keyboard(key);
      await waitFor(() => expect(value.value).toBe(expected));
      await waitFor(() => expect(input).toHaveValue(String(expected)));
    }

    await userEvent.clear(input);
    await userEvent.type(input, '33{Enter}');
    await waitFor(() => expect(value.value).toBe(33));
  },
};

export const InvalidCharacters: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await userEvent.type(input, 'abc');
    input.blur();
    await expect(input).toHaveValue('');
    await expect(value.value).toBeUndefined();
  },
};

export const AutoSelect: Story = {
  beforeEach: () => {
    value.value = 12;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole<HTMLInputElement>('spinbutton');
    input.focus();
    await expect(input.selectionStart).toBe(0);
    await expect(input.selectionEnd).toBe(2);
  },
};

export const DisableAutoSelect: Story = {
  args: { disableAutoSelect: true },
  beforeEach: () => {
    value.value = 12;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole<HTMLInputElement>('spinbutton');
    input.setSelectionRange(1, 1);
    input.focus();
    await expect(input.selectionStart).toBe(input.selectionEnd);
  },
};

export const Wheel: Story = {
  beforeEach: () => {
    value.value = 10;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    input.focus();
    input.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true }));
    await waitFor(() => expect(value.value).toBe(11));
  },
};

export const DisableWheelChange: Story = {
  args: { disableWheelChange: true },
  beforeEach: () => {
    value.value = 10;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    input.focus();
    input.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true }));
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value).toBe(10);
  },
};

export const Currency: Story = {
  args: {
    step: 0.25,
    locale: 'en',
    formatOptions: { style: 'currency', currency: 'EUR' },
  },
  beforeEach: () => {
    value.value = 15.5;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await expect(input).toHaveValue('€15.50');
    await userEvent.click(canvas.getByRole('button', { name: 'Increase Label' }));
    await waitFor(() => expect(value.value).toBe(15.75));
    await waitFor(() => expect(input).toHaveValue('€15.75'));
  },
};

export const Locale: Story = {
  args: { locale: 'nl', step: 0.5 },
  beforeEach: () => {
    value.value = 1.5;
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton')).toHaveValue('1,5');
  },
};

export const Readonly: Story = {
  args: { readonly: true },
  beforeEach: () => {
    value.value = 10;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await expect(input).toHaveAttribute('readonly');
    await expect(canvas.getByRole('button', { name: 'Increase Label' })).toBeDisabled();
    input.focus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(value.value).toBe(10);
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('This is an error message');
    await expect(canvas.getByTestId('validation-error')).toHaveAttribute('id', `${input.id}-error`);
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton')).toHaveAccessibleDescription('This is a description message');
    await expect(canvas.getByRole('button', { name: 'More information about Label' })).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  beforeEach: () => {
    value.value = 10;
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton');
    await expect(input).toBeDisabled();
    await expect(getComputedStyle(input).cursor).toBe('not-allowed');
    await expect(canvas.getByTestId('form-label-label')).toHaveClass('cursor-not-allowed');
    for (const name of ['Increase Label', 'Decrease Label']) {
      const button = canvas.getByRole('button', { name });
      await expect(button).toBeDisabled();
      await expect(getComputedStyle(button).cursor).toBe('not-allowed');
      button.click();
    }
    await userEvent.tab();
    await expect(input).not.toHaveFocus();
    await expect(value.value).toBe(10);
  },
};

export const Full: Story = {
  args: { description: 'This is a description message', error: 'This is an error message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton')).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  render: () => ({
    components: { IncrementInput },
    template: '<IncrementInput aria-label="Quantity" />',
  }),
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    await expect(canvas.getByRole('spinbutton', { name: 'Quantity' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Increase' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Decrease' })).toBeVisible();
  },
};

export const NoPlaceholder: Story = {
  args: { placeholder: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton')).not.toHaveAttribute('placeholder');
  },
};

const onBlur = fn();
/** Regression test: attributes and listeners of the caller end up on the control, `class` on the root. */
export const Attributes: Story = {
  render: () => ({
    components: { IncrementInput },
    setup: () => ({ onBlur }),
    template: '<IncrementInput id="amount" class="px-4" label="Amount" data-custom="yes" @blur="onBlur" />',
  }),
  play: async ({ canvas }) => {
    onBlur.mockClear();
    const input = canvas.getByRole('spinbutton', { name: 'Amount' });
    await expect(input).toHaveAttribute('id', 'amount');
    await expect(input).toHaveAttribute('data-custom', 'yes');
    await expect(input).not.toHaveClass('px-4');

    const root = canvas.getByTestId('increment-input');
    await expect(root).toHaveClass('px-4');
    await expect(root).not.toHaveAttribute('data-custom');

    input.focus();
    input.blur();
    await expect(onBlur).toHaveBeenCalledOnce();
  },
};

export const NativeForm: Story = {
  render: () => ({
    components: { IncrementInput },
    template: '<form><IncrementInput label="Amount" name="amount" /></form>',
  }),
  play: async ({ canvas, canvasElement }) => {
    const form = canvasElement.querySelector('form')!;
    const input = canvas.getByRole('spinbutton');
    await userEvent.type(input, '7');
    input.blur();
    await waitFor(() => expect(new FormData(form).get('amount')).toBe('7'));
  },
};
