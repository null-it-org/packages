import type { Meta, StoryObj } from '@storybook/vue3-vite';

import TextInput from './TextInput.vue';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

const value = ref<string | number | undefined>('');
const onButtonClicked = fn();
const onIconLeftClicked = fn();
const onIconRightClicked = fn();
const onSubmit = fn();

const meta: Meta<typeof TextInput> = {
  component: TextInput,
  render: args => ({
    components: { TextInput },
    setup() {
      return { args, value, onButtonClicked, onIconLeftClicked, onIconRightClicked, onSubmit };
    },
    template:
      '<form @submit.prevent="onSubmit">' +
      ' <TextInput v-bind="args" v-model="value"' +
      '  @button-clicked="onButtonClicked" @icon-left-clicked="onIconLeftClicked" @icon-right-clicked="onIconRightClicked" />' +
      '</form>',
  }),
  args: {
    label: 'Label',
    placeholder: 'Placeholder',
    required: true,
  },
  beforeEach: () => {
    value.value = '';
    for (const mock of [onButtonClicked, onIconLeftClicked, onIconRightClicked, onSubmit]) {
      mock.mockClear();
    }
  },
};

export default meta;
type Story = StoryObj<typeof TextInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Label' });
    await expect(input.id).toMatch(/^input-.+/);
    await expect(input).toHaveAttribute('placeholder', 'Placeholder');
    await expect(input).toHaveAttribute('type', 'text');
    await expect(input).toBeRequired();
    await expect(input).toHaveAttribute('aria-required', 'true');
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await expect(input.getBoundingClientRect().height).toEqual(36);

    await userEvent.click(canvas.getByTestId('form-label-label'));
    await expect(input).toHaveFocus();

    await userEvent.type(input, 'Test input');
    await expect(value.value).toBe('Test input');
    await userEvent.clear(input);
    await expect(value.value).toBe('');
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
    await expect(canvas.getByRole('button', { name: 'More information about Label' })).toBeVisible();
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

/** Icons without a label are decoration: hidden from assistive technology and not focusable. */
export const Icon: Story = {
  args: { iconLeft: 'mdi:magnify', iconRight: 'mdi:email-outline' },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    for (const side of ['left', 'right']) {
      const icon = await waitFor(() => canvas.getByTestId(`text-input-icon-${side}`));
      await expect(icon).toHaveAttribute('aria-hidden', 'true');
      await expect(icon).toHaveClass('pointer-events-none');
    }
    await userEvent.tab();
    await expect(canvas.getByRole('textbox')).toHaveFocus();
  },
};

/** Icons with a label are buttons. */
export const InteractiveIcons: Story = {
  args: {
    iconLeft: 'mdi:magnify',
    iconLeftLabel: 'Search',
    iconRight: 'mdi:close',
    iconRightLabel: 'Clear',
    required: false,
  },
  play: async ({ canvas }) => {
    const left = canvas.getByRole('button', { name: 'Search' });
    const right = canvas.getByRole('button', { name: 'Clear' });
    await expect(left).toHaveAttribute('type', 'button');
    await expect(left).toHaveClass('cursor-pointer');

    await userEvent.tab();
    await expect(left).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(onIconLeftClicked).toHaveBeenCalledOnce();

    await userEvent.tab();
    await expect(canvas.getByRole('textbox')).toHaveFocus();
    await userEvent.tab();
    await expect(right).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(onIconRightClicked).toHaveBeenCalledOnce();

    await userEvent.click(right);
    await expect(onIconRightClicked).toHaveBeenCalledTimes(2);
    await expect(onIconLeftClicked).toHaveBeenCalledOnce();
    await expect(onSubmit).not.toHaveBeenCalled();
  },
};

export const WithButton: Story = {
  args: {
    button: { 'icon': 'mdi:trash-can-outline', 'variant': 'destructive', 'aria-label': 'Delete' },
  },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Delete' });
    await expect(button).toHaveAttribute('data-size', 'icon-lg');
    await userEvent.type(canvas.getByRole('textbox'), 'Test input');
    await userEvent.click(button);
    await expect(onButtonClicked).toHaveBeenCalledOnce();
    // The button doesn't submit the surrounding form
    await expect(onSubmit).not.toHaveBeenCalled();
  },
};

export const WithTextButton: Story = {
  args: { button: { label: 'Apply', variant: 'outline' } },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Apply' });
    await expect(button).not.toHaveAttribute('label');
    await userEvent.tab();
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(onButtonClicked).toHaveBeenCalledOnce();
  },
};

/** Disabling the input disables the buttons that belong to it. */
export const DisabledWithButtons: Story = {
  args: {
    disabled: true,
    iconRight: 'mdi:close',
    iconRightLabel: 'Clear',
    button: { label: 'Apply' },
  },
  play: async ({ canvas }) => {
    for (const name of ['Clear', 'Apply']) {
      const button = canvas.getByRole('button', { name });
      await expect(button).toBeDisabled();
      await expect(button).toHaveClass('disabled:cursor-not-allowed', 'disabled:pointer-events-auto');
      await expect(getComputedStyle(button).cursor).toBe('not-allowed');
      await expect(getComputedStyle(button).pointerEvents).toBe('auto');
      button.click();
    }
    await expect(onIconRightClicked).not.toHaveBeenCalled();
    await expect(onButtonClicked).not.toHaveBeenCalled();
  },
};

export const Number: Story = {
  args: { type: 'number', placeholder: undefined },
  play: async ({ canvas }) => {
    const input = canvas.getByRole('spinbutton', { name: 'Label' });
    await userEvent.type(input, '42');
    await expect(value.value).toBe(42);
  },
};

/** Regression test: a value changed or reset by the parent is shown in the input. */
export const ExternalValue: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    value.value = 'From the parent';
    await waitFor(() => expect(input).toHaveValue('From the parent'));
    value.value = undefined;
    await waitFor(() => expect(input).toHaveValue(''));
  },
};

const onBlur = fn();
/**
 * Regression test: all props used to be bound to the input, and attributes of the caller ended up on the wrapper.
 * Now only input attributes and the caller's attributes and listeners reach the input.
 */
export const Attributes: Story = {
  render: () => ({
    components: { TextInput },
    setup: () => ({ onBlur }),
    template:
      '<TextInput id="email" name="email" type="email" class="px-4" label="Email" description="Work address" error="Invalid"' +
      ' icon-left="mdi:at" icon-left-label="Pick" icon-right="mdi:close" :button="{ label: \'Go\' }"' +
      ' autocomplete="email" maxlength="20" data-custom="yes" @blur="onBlur" />',
  }),
  play: async ({ canvas }) => {
    onBlur.mockClear();
    const input = canvas.getByRole('textbox', { name: 'Email' });
    await expect(input.getAttributeNames().sort()).toEqual(
      [
        'aria-describedby',
        'aria-invalid',
        'autocomplete',
        'class',
        'data-custom',
        'data-testid',
        'id',
        'maxlength',
        'name',
        'type',
      ].sort(),
    );
    await expect(input).not.toHaveClass('px-4');

    const root = canvas.getByTestId('text-input');
    await expect(root).toHaveClass('px-4');
    await expect(root).not.toHaveAttribute('data-custom');

    input.focus();
    input.blur();
    await expect(onBlur).toHaveBeenCalledOnce();
  },
};

/** Regression test: ids are generated per instance and match between label, input and error. */
export const UniqueIds: Story = {
  render: () => ({
    components: { TextInput },
    template: '<div><TextInput label="First" error="First error" /><TextInput label="Second" /></div>',
  }),
  play: async ({ canvas }) => {
    const first = canvas.getByRole('textbox', { name: 'First' });
    const second = canvas.getByRole('textbox', { name: 'Second' });
    await expect(first.id).not.toEqual(second.id);
    await expect(first).toHaveAccessibleDescription('First error');
    await expect(second).not.toHaveAttribute('aria-describedby');
  },
};
