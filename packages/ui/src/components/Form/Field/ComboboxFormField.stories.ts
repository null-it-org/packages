import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { expectData, expectErrorRouting, form, renderField, type FieldArgs } from '../../../../.storybook/formHarness';
import ComboboxFormField from './ComboboxFormField.vue';
import { expect, screen, userEvent, waitFor } from 'storybook/test';

const field = {
  name: 'fruit',
  label: 'Fruit',
  options: [
    { value: 0, label: 'Apple' },
    { value: 1, label: 'Banana' },
    { value: 2, label: 'Cherry' },
  ],
};

const meta: Meta<FieldArgs> = {
  title: 'Components/Form/Field/ComboboxFormField',
  render: renderField(ComboboxFormField),
  args: {
    field,
    initialData: { fruit: null },
  },
};

export default meta;
type Story = StoryObj<FieldArgs>;

async function choose(trigger: HTMLElement, name: string) {
  await userEvent.click(trigger);
  const option = await screen.findByRole('option', { name });
  await waitFor(() => expect(option).toBeVisible());
  await userEvent.click(option);
}

export const Primary: Story = {
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');

    // The form holds the value of the option, the input shows its label
    await choose(trigger, 'Banana');
    await expectData('fruit', 1);
    await waitFor(() => expect(trigger).toHaveTextContent('Banana'));

    Object.assign(form(), { fruit: 2 });
    await waitFor(() => expect(trigger).toHaveTextContent('Cherry'));
    form().reset();
    await waitFor(() => expect(trigger).toHaveTextContent('Select an option'));

    await expectErrorRouting(canvasElement, 'fruit');
  },
};

export const InitialZero: Story = {
  args: { initialData: { fruit: 0 } },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByTestId('combobox-input-trigger')).toHaveTextContent('Apple'));
    await expectData('fruit', 0);
  },
};

export const InitialOption: Story = {
  args: { initialData: { fruit: { value: 999, label: 'Durian' } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('combobox-input-trigger')).toHaveTextContent('Durian');
    await expectData('fruit', 999);
  },
};

export const SimpleBoolean: Story = {
  args: {
    field: {
      name: 'fruit',
      label: 'In stock',
      options: [
        { value: true, label: 'Yes' },
        { value: false, label: 'No' },
      ],
    },
  },
  play: async ({ canvas }) => {
    await choose(canvas.getByTestId('combobox-input-trigger'), 'No');
    await expectData('fruit', false);
  },
};

export const Multiple: Story = {
  args: {
    field: {
      name: 'fruit',
      label: 'Fruit',
      multiple: true,
      valueKey: 'id',
      labelKey: 'name',
      options: [
        { id: 1, name: 'Apple' },
        { id: 2, name: 'Banana' },
      ],
    },
    initialData: { fruit: [1] },
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await waitFor(() => expect(trigger).toHaveTextContent('Apple'));
    await choose(trigger, 'Banana');
    await expectData('fruit', [1, 2]);
    await waitFor(() => expect(trigger).toHaveTextContent('Apple +1'));
  },
};

export const OptionSlot: Story = {
  render: args => ({
    components: { Inner: renderSlotField(args) },
    template: '<Inner />',
  }),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByTestId('combobox-input-trigger'));
    const options = await screen.findAllByTestId('custom-option');
    await expect(options.map(option => option.textContent)).toEqual(['* Apple', '* Banana', '* Cherry']);
  },
};

function renderSlotField(args: FieldArgs) {
  return renderField({
    components: { ComboboxFormField },
    inheritAttrs: false,
    template: `
      <ComboboxFormField v-bind="$attrs">
        <template #option="{ label }"><span data-testid="custom-option">* {{ label }}</span></template>
      </ComboboxFormField>
    `,
  })(args);
}

export const Disabled: Story = {
  args: { field: { ...field, disabled: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('combobox-input-trigger')).toBeDisabled();
  },
};
