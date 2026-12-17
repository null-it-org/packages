import type { Meta, StoryObj } from '@storybook/vue3-vite';

import SwitchInput from './SwitchInput.vue';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

const value = ref(false);

const meta: Meta<typeof SwitchInput> = {
  component: SwitchInput,
  render: args => ({
    components: { SwitchInput },
    setup() {
      return { args, value };
    },
    template: '<SwitchInput v-bind="args" v-model="value" />',
  }),
  args: {
    label: 'Label',
    required: true,
  },
  beforeEach: () => {
    value.value = false;
  },
};

export default meta;
type Story = StoryObj<typeof SwitchInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('switch', { name: 'Label' });
    await expect(input.id).toMatch(/^input-.+/);
    await expect(input).toHaveAttribute('aria-required', 'true');
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await expect(input).toHaveClass('cursor-pointer');
    await expect(input.parentElement!.getBoundingClientRect().height).toEqual(36);
    await expect(input).not.toBeChecked();

    await userEvent.click(input);
    await expect(input).toBeChecked();
    await expect(value.value).toBe(true);
    await userEvent.click(input);
    await expect(input).not.toBeChecked();
    await expect(value.value).toBe(false);
  },
};

export const LabelClick: Story = {
  play: async ({ canvas }) => {
    const label = canvas.getByTestId('form-label-label');
    await expect(label).toHaveClass('cursor-pointer');
    await userEvent.click(label);
    await expect(value.value).toBe(true);
    await userEvent.click(label);
    await expect(value.value).toBe(false);
  },
};

export const Keyboard: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('switch');
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(value.value).toBe(true);
    await userEvent.keyboard(' ');
    await expect(value.value).toBe(false);
    await userEvent.keyboard('{Enter}');
    await expect(value.value).toBe(true);
  },
};

export const ExternalValue: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('switch');
    value.value = true;
    await waitFor(() => expect(input).toBeChecked());
    value.value = false;
    await waitFor(() => expect(input).not.toBeChecked());
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('switch');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('This is an error message');
    await expect(canvas.getByTestId('validation-error')).toHaveAttribute('id', `${input.id}-error`);
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch')).toHaveAccessibleDescription('This is a description message');
    await expect(canvas.getByRole('button', { name: 'More information about Label' })).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('switch');
    await expect(input).toBeDisabled();
    await expect(getComputedStyle(input).cursor).toBe('not-allowed');
    const label = canvas.getByTestId('form-label-label');
    await expect(label).toHaveClass('cursor-not-allowed');
    input.click();
    label.click();
    await userEvent.tab();
    await expect(input).not.toHaveFocus();
    await expect(value.value).toBe(false);
  },
};

export const Full: Story = {
  args: { description: 'This is a description message', error: 'This is an error message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch')).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  render: () => ({
    components: { SwitchInput },
    template: '<SwitchInput aria-label="Dark mode" />',
  }),
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    const input = canvas.getByRole('switch', { name: 'Dark mode' });
    await expect(input).not.toHaveAttribute('aria-labelledby');
  },
};

const onBlur = fn();
/** Regression test: attributes and listeners of the caller end up on the control, `class` on the root. */
export const Attributes: Story = {
  render: () => ({
    components: { SwitchInput },
    setup: () => ({ onBlur }),
    template: '<SwitchInput id="terms" class="px-4" label="Terms" data-custom="yes" @blur="onBlur" />',
  }),
  play: async ({ canvas }) => {
    onBlur.mockClear();
    const input = canvas.getByRole('switch', { name: 'Terms' });
    await expect(input).toHaveAttribute('id', 'terms');
    await expect(input).toHaveAttribute('data-custom', 'yes');
    await expect(input).not.toHaveClass('px-4');

    const root = canvas.getByTestId('switch-input');
    await expect(root).toHaveClass('px-4');
    await expect(root).not.toHaveAttribute('data-custom');

    input.focus();
    input.blur();
    await expect(onBlur).toHaveBeenCalledOnce();
  },
};

export const NativeForm: Story = {
  render: () => ({
    components: { SwitchInput },
    template: '<form><SwitchInput label="Newsletter" name="newsletter" value="yes" /></form>',
  }),
  play: async ({ canvas, canvasElement }) => {
    const form = canvasElement.querySelector('form')!;
    await expect(new FormData(form).get('newsletter')).toBeNull();
    await userEvent.click(canvas.getByRole('switch', { name: 'Newsletter' }));
    await waitFor(() => expect(new FormData(form).get('newsletter')).toBe('yes'));
  },
};
