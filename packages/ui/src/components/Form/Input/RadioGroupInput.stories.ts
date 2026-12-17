import type { Meta, StoryObj } from '@storybook/vue3-vite';

import RadioGroupInput from './RadioGroupInput.vue';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

type Option = { id: string | number; label: string };

const threeOptions: Option[] = [
  { id: 'option1', label: 'Option 1' },
  { id: 'option2', label: 'Option 2' },
  { id: 'option3', label: 'Option 3' },
];

const value = ref<unknown>();
const options = ref<Option[]>(threeOptions);

const meta: Meta = {
  component: RadioGroupInput,
  render: args => ({
    components: { RadioGroupInput },
    setup() {
      return { args, value, options };
    },
    template: '<RadioGroupInput v-bind="args" :options="options" v-model="value" />',
  }),
  args: {
    labelKey: 'label',
    label: 'Label',
    required: true,
  },
  beforeEach: () => {
    value.value = undefined;
    options.value = threeOptions;
  },
};

export default meta;
type Story = StoryObj;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const group = canvas.getByRole('radiogroup', { name: 'Label' });
    await expect(group).toHaveAttribute('aria-required', 'true');
    await expect(group).toHaveAttribute('aria-invalid', 'false');

    // The first option is selected by default
    await waitFor(() => expect(value.value).toBe('option1'));
    await expect(canvas.getByRole('radio', { name: 'Option 1' })).toBeChecked();

    const second = canvas.getByRole('radio', { name: 'Option 2' });
    await expect(second).toHaveClass('cursor-pointer');
    await userEvent.click(second);
    await expect(value.value).toBe('option2');
    await expect(second).toBeChecked();
    await expect(canvas.getByRole('radio', { name: 'Option 1' })).not.toBeChecked();
  },
};

export const LabelClick: Story = {
  play: async ({ canvas }) => {
    const labels = canvas.getAllByTestId('radio-group-input-item-label');
    for (const index of [2, 0, 1]) {
      await expect(labels[index]).toHaveClass('cursor-pointer');
      await userEvent.click(labels[index]);
      await expect(value.value).toBe(threeOptions[index].id);
    }
  },
};

export const ArrowNavigation: Story = {
  play: async ({ canvas }) => {
    const radios = canvas.getAllByRole('radio');
    await waitFor(() => expect(radios[0]).toBeChecked());

    await userEvent.tab();
    await expect(radios[0]).toHaveFocus();

    for (const [key, index] of [
      ['ArrowDown', 1],
      ['ArrowDown', 2],
      ['ArrowDown', 0],
      ['ArrowUp', 2],
    ] as const) {
      // Reka selects on focus while an arrow key is held down, so release it only after the focus moved
      await userEvent.keyboard(`{${key}>}`);
      await waitFor(() => expect(radios[index]).toHaveFocus());
      await waitFor(() => expect(value.value).toBe(threeOptions[index].id));
      await userEvent.keyboard(`{/${key}}`);
    }
  },
};

export const ExternalValue: Story = {
  play: async ({ canvas }) => {
    value.value = 'option3';
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Option 3' })).toBeChecked());
    value.value = null;
    await waitFor(() => expect(canvas.queryByRole('radio', { checked: true })).not.toBeInTheDocument());
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const group = canvas.getByRole('radiogroup');
    await expect(group).toHaveAttribute('aria-invalid', 'true');
    await expect(group).toHaveAccessibleDescription('This is an error message');
    for (const radio of canvas.getAllByRole('radio')) {
      await expect(radio).toHaveClass('border-destructive');
    }
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radiogroup')).toHaveAccessibleDescription('This is a description message');
    await expect(canvas.getByRole('button', { name: 'More information about Label' })).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await waitFor(() => expect(value.value).toBe('option1'));
    for (const radio of canvas.getAllByRole('radio')) {
      await expect(radio).toBeDisabled();
      await expect(getComputedStyle(radio).cursor).toBe('not-allowed');
    }
    for (const label of canvas.getAllByTestId('radio-group-input-item-label')) {
      await expect(label).toHaveClass('cursor-not-allowed');
      label.click();
    }
    await expect(canvas.getByTestId('form-label-label')).toHaveClass('cursor-not-allowed');
    await expect(value.value).toBe('option1');
  },
};

export const DisabledWhen: Story = {
  args: { disabledWhen: (option: Option) => option.id === 'option2' },
  play: async ({ canvas }) => {
    const second = canvas.getByRole('radio', { name: 'Option 2' });
    const secondLabel = canvas.getAllByTestId('radio-group-input-item-label')[1];
    await expect(second).toBeDisabled();
    await expect(secondLabel).toHaveClass('cursor-not-allowed');

    second.click();
    secondLabel.click();
    await expect(value.value).toBe('option1');

    await userEvent.click(canvas.getByRole('radio', { name: 'Option 3' }));
    await expect(value.value).toBe('option3');
    secondLabel.click();
    await expect(value.value).toBe('option3');
  },
};

export const Full: Story = {
  args: { description: 'This is a description message', error: 'This is an error message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radiogroup')).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    await expect(canvas.getByRole('radiogroup')).not.toHaveAttribute('aria-labelledby');
  },
};

export const DefaultValue: Story = {
  args: { defaultValue: 'option2' },
  play: async ({ canvas }) => {
    await waitFor(() => expect(value.value).toBe('option2'));
    await expect(canvas.getByRole('radio', { name: 'Option 2' })).toBeChecked();
  },
};

export const DontDefaultFirst: Story = {
  args: { dontDefaultFirst: true },
  play: async ({ canvas }) => {
    for (const radio of canvas.getAllByRole('radio')) {
      await expect(radio).not.toBeChecked();
    }
    await expect(value.value).toBeUndefined();
  },
};

/** Regression test: `null` is a value, so the default doesn't replace it. */
export const NullValue: Story = {
  beforeEach: () => {
    value.value = null;
  },
  play: async () => {
    await expect(value.value).toBeNull();
  },
};

/** Regression test: the default used to be emitted as a string, and a default of `0` used to be ignored. */
export const NumericValues: Story = {
  beforeEach: () => {
    options.value = [
      { id: 1, label: 'One' },
      { id: 0, label: 'Zero' },
    ];
  },
  args: { defaultValue: 0 },
  play: async ({ canvas }) => {
    await waitFor(() => expect(value.value).toBe(0));
    await expect(canvas.getByRole('radio', { name: 'Zero' })).toBeChecked();
    await userEvent.click(canvas.getByRole('radio', { name: 'One' }));
    await expect(value.value).toBe(1);
  },
};

/** Regression test: options that arrive after mounting get the default too. */
export const AsyncOptions: Story = {
  beforeEach: () => {
    options.value = [];
  },
  play: async ({ canvas }) => {
    await expect(value.value).toBeUndefined();
    options.value = threeOptions;
    await waitFor(() => expect(value.value).toBe('option1'));
    await expect(canvas.getByRole('radio', { name: 'Option 1' })).toBeChecked();
  },
};

export const CustomValueKey: Story = {
  render: () => ({
    components: { RadioGroupInput },
    setup: () => ({ value }),
    template:
      '<RadioGroupInput v-model="value" label="Size" label-key="title" value-key="code"' +
      " :options=\"[{ code: 's', title: 'Small' }, { code: 'l', title: 'Large' }]\" />",
  }),
  play: async ({ canvas }) => {
    await waitFor(() => expect(value.value).toBe('s'));
    await userEvent.click(canvas.getByRole('radio', { name: 'Large' }));
    await expect(value.value).toBe('l');
  },
};

const onFocusin = fn();
/** Regression test: attributes and listeners of the caller end up on the radio group, `class` on the root. */
export const Attributes: Story = {
  render: () => ({
    components: { RadioGroupInput },
    setup: () => ({ onFocusin, options: threeOptions }),
    template:
      '<RadioGroupInput id="plan" class="px-4" label="Plan" label-key="label" :options="options" data-custom="yes" @focusin="onFocusin" />',
  }),
  play: async ({ canvas }) => {
    onFocusin.mockClear();
    const group = canvas.getByRole('radiogroup', { name: 'Plan' });
    await expect(group).toHaveAttribute('id', 'plan');
    await expect(group).toHaveAttribute('data-custom', 'yes');

    const root = canvas.getByTestId('radio-group-input');
    await expect(root).toHaveClass('px-4');
    await expect(root).not.toHaveAttribute('data-custom');

    canvas.getByRole('radio', { name: 'Option 1' }).focus();
    await expect(onFocusin).toHaveBeenCalled();
  },
};

export const NativeForm: Story = {
  render: () => ({
    components: { RadioGroupInput },
    setup: () => ({ options: threeOptions }),
    template: '<form><RadioGroupInput label="Plan" name="plan" label-key="label" :options="options" /></form>',
  }),
  play: async ({ canvas, canvasElement }) => {
    const form = canvasElement.querySelector('form')!;
    await userEvent.click(canvas.getByRole('radio', { name: 'Option 3' }));
    await waitFor(() => expect(new FormData(form).get('plan')).toBe('option3'));
  },
};
