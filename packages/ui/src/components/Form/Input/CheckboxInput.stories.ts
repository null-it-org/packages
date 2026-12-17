import type { Meta, StoryObj } from '@storybook/vue3-vite';

import CheckboxInput from './CheckboxInput.vue';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

const value = ref<boolean | 'indeterminate'>(false);

const meta: Meta<typeof CheckboxInput> = {
  component: CheckboxInput,
  render: args => ({
    components: { CheckboxInput },
    setup() {
      return { args, value };
    },
    template: '<CheckboxInput v-bind="args" v-model="value" />',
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
type Story = StoryObj<typeof CheckboxInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('checkbox', { name: 'Label' });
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
    const input = canvas.getByRole('checkbox');
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(value.value).toBe(true);
    await userEvent.keyboard(' ');
    await expect(value.value).toBe(false);
    // Following WAI-ARIA, Enter doesn't toggle a checkbox
    await userEvent.keyboard('{Enter}');
    await expect(value.value).toBe(false);
  },
};

export const ExternalValue: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('checkbox');
    value.value = true;
    await waitFor(() => expect(input).toBeChecked());
    value.value = false;
    await waitFor(() => expect(input).not.toBeChecked());
  },
};

export const Indeterminate: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('checkbox');
    value.value = 'indeterminate';
    await waitFor(() => expect(input).toHaveAttribute('aria-checked', 'mixed'));
    await userEvent.click(input);
    await expect(value.value).toBe(true);
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('checkbox');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('This is an error message');
    await expect(canvas.getByTestId('validation-error')).toHaveAttribute('id', `${input.id}-error`);
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox')).toHaveAccessibleDescription('This is a description message');
    await expect(canvas.getByRole('button', { name: 'More information about Label' })).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('checkbox');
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
    await expect(canvas.getByRole('checkbox')).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  render: () => ({
    components: { CheckboxInput },
    template: '<CheckboxInput aria-label="Select row" />',
  }),
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    const input = canvas.getByRole('checkbox', { name: 'Select row' });
    await expect(input).not.toHaveAttribute('aria-labelledby');
  },
};

const onBlur = fn();
/** Regression test: attributes and listeners of the caller end up on the control, `class` on the root. */
export const Attributes: Story = {
  render: () => ({
    components: { CheckboxInput },
    setup: () => ({ onBlur }),
    template: '<CheckboxInput id="terms" class="px-4" label="Terms" data-custom="yes" @blur="onBlur" />',
  }),
  play: async ({ canvas }) => {
    onBlur.mockClear();
    const input = canvas.getByRole('checkbox', { name: 'Terms' });
    await expect(input).toHaveAttribute('id', 'terms');
    await expect(input).toHaveAttribute('data-custom', 'yes');
    await expect(input).not.toHaveClass('px-4');

    const root = canvas.getByTestId('checkbox-input');
    await expect(root).toHaveClass('px-4');
    await expect(root).not.toHaveAttribute('data-custom');

    input.focus();
    input.blur();
    await expect(onBlur).toHaveBeenCalledOnce();
  },
};

export const NativeForm: Story = {
  render: () => ({
    components: { CheckboxInput },
    template: '<form><CheckboxInput label="Newsletter" name="newsletter" value="yes" /></form>',
  }),
  play: async ({ canvas, canvasElement }) => {
    const form = canvasElement.querySelector('form')!;
    await expect(new FormData(form).get('newsletter')).toBeNull();
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Newsletter' }));
    await waitFor(() => expect(new FormData(form).get('newsletter')).toBe('yes'));
  },
};
