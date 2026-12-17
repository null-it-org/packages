import type { Meta, StoryObj } from '@storybook/vue3-vite';

import TextAreaInput from './TextAreaInput.vue';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

const value = ref<string | number | undefined>('');

const meta: Meta<typeof TextAreaInput> = {
  component: TextAreaInput,
  render: args => ({
    components: { TextAreaInput },
    setup() {
      return { args, value };
    },
    template: '<TextAreaInput v-bind="args" v-model="value" />',
  }),
  args: {
    label: 'Label',
    placeholder: 'Placeholder',
    required: true,
  },
  beforeEach: () => {
    value.value = '';
  },
};

export default meta;
type Story = StoryObj<typeof TextAreaInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Label' });
    await expect(input.tagName).toBe('TEXTAREA');
    await expect(input.id).toMatch(/^input-.+/);
    await expect(input).toHaveAttribute('placeholder', 'Placeholder');
    await expect(input).toBeRequired();
    await expect(input).toHaveAttribute('aria-invalid', 'false');

    await userEvent.click(canvas.getByTestId('form-label-label'));
    await expect(input).toHaveFocus();

    await userEvent.type(input, 'Test input{Enter}Test input line 2');
    await expect(value.value).toBe('Test input\nTest input line 2');
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('This is an error message');
    await expect(canvas.getByTestId('validation-error')).toHaveAttribute('id', `${input.id}-error`);
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toHaveAccessibleDescription('This is a description message');
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    await expect(input).toBeDisabled();
    await expect(input).toHaveClass('disabled:cursor-not-allowed');
    await expect(canvas.getByTestId('form-label-label')).toHaveClass('cursor-not-allowed');
    await userEvent.type(input, 'Test input');
    await expect(value.value).toBe('');
  },
};

export const Full: Story = {
  args: { description: 'This is a description message', error: 'This is an error message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toHaveAccessibleDescription(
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

export const NoPlaceholder: Story = {
  args: { placeholder: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).not.toHaveAttribute('placeholder');
  },
};

export const ExternalValue: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    value.value = 'From the\nparent';
    await waitFor(() => expect(input).toHaveValue('From the\nparent'));
    value.value = undefined;
    await waitFor(() => expect(input).toHaveValue(''));
  },
};

const onBlur = fn();
/** Regression test: all props used to be bound to the textarea, and attributes of the caller ended up on the wrapper. */
export const Attributes: Story = {
  render: () => ({
    components: { TextAreaInput },
    setup: () => ({ onBlur }),
    template:
      '<TextAreaInput id="notes" name="notes" class="px-4" label="Notes" description="Internal" error="Invalid"' +
      ' rows="6" maxlength="200" data-custom="yes" @blur="onBlur" />',
  }),
  play: async ({ canvas }) => {
    onBlur.mockClear();
    const input = canvas.getByRole('textbox', { name: 'Notes' });
    await expect(input.getAttributeNames().sort()).toEqual(
      [
        'aria-describedby',
        'aria-invalid',
        'class',
        'data-custom',
        'data-testid',
        'id',
        'maxlength',
        'name',
        'rows',
      ].sort(),
    );

    const root = canvas.getByTestId('text-area-input');
    await expect(root).toHaveClass('px-4');
    await expect(root).not.toHaveAttribute('data-custom');

    input.focus();
    input.blur();
    await expect(onBlur).toHaveBeenCalledOnce();
  },
};
