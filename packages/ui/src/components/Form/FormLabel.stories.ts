import type { Meta, StoryObj } from '@storybook/vue3-vite';

import FormLabel from './FormLabel.vue';
import ValidationError from './ValidationError.vue';
import { useFormFieldA11y } from './shared/FormFieldSharedProps';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { defineComponent, ref } from 'vue';

const meta: Meta<typeof FormLabel> = {
  component: FormLabel,
  render: args => ({
    components: { FormLabel },
    setup() {
      return { args };
    },
    template:
      '<div class="w-64">' +
      ' <FormLabel v-bind="args" />' +
      ' <input id="form-input" class="h-9 w-full rounded-md border px-2 text-sm" :disabled="args.disabled" />' +
      '</div>',
  }),
  args: {
    label: 'Label',
    for: 'form-input',
    description: 'Description',
    required: true,
  },
};

export default meta;
type Story = StoryObj<typeof FormLabel>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox');
    // The asterisk is not part of the accessible name
    await expect(input).toHaveAccessibleName('Label');
    await expect(canvas.getByText('*')).toHaveAttribute('aria-hidden', 'true');

    const label = canvas.getByTestId('form-label-label');
    await expect(label).toHaveAttribute('for', 'form-input');
    await expect(label).toHaveAttribute('id', 'form-input-label');
    await expect(label).toHaveClass('cursor-pointer');

    await userEvent.click(label);
    await expect(input).toHaveFocus();
  },
};

export const NotRequired: Story = {
  args: { required: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('*')).not.toBeInTheDocument();
    await expect(canvas.getByTestId('form-label-label')).toHaveTextContent(/^Label$/);
  },
};

export const Description: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'More information about Label' });
    // A button inside of a label would activate the label's control
    await expect(trigger.closest('label')).toBeNull();
    await expect(trigger).toHaveAttribute('type', 'button');
    await expect(trigger).toHaveClass('cursor-pointer');
    await expect(document.getElementById('form-input-description')).toHaveTextContent('Description');

    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await waitFor(() => expect(screen.getByTestId('default-tooltip-content')).toBeVisible());
    await expect(screen.getByTestId('default-tooltip-content')).toHaveTextContent('Description');
  },
};

export const NoDescription: Story = {
  args: { description: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    await expect(document.getElementById('form-input-description')).toBeNull();
  },
};

/** The label takes up the same space with and without a description, so neighbouring fields line up. */
export const EqualHeight: Story = {
  render: () => ({
    components: { FormLabel },
    template:
      '<div class="flex gap-8">' +
      ' <FormLabel label="With description" description="Description" required />' +
      ' <FormLabel label="Without description" />' +
      '</div>',
  }),
  play: async ({ canvas }) => {
    const [withDescription, without] = canvas.getAllByTestId('form-label');
    await expect(without!.getBoundingClientRect().height).toBeGreaterThan(0);
    await expect(without!.getBoundingClientRect().height).toEqual(withDescription!.getBoundingClientRect().height);
  },
};

export const EmptyLabel: Story = {
  args: { label: undefined, description: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    await expect(canvas.getByTestId('form-label').getBoundingClientRect().height).toEqual(0);
  },
};

export const DescriptionWithoutLabel: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'More information' })).toBeVisible();
  },
};

export const WithoutFor: Story = {
  args: { for: undefined },
  play: async ({ canvas }) => {
    const label = canvas.getByTestId('form-label-label');
    await expect(label).not.toHaveAttribute('for');
    await expect(label).not.toHaveAttribute('id');
    await expect(label).not.toHaveClass('cursor-pointer');
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const label = canvas.getByTestId('form-label-label');
    await expect(label).toHaveClass('cursor-not-allowed', 'opacity-50');
    await expect(label).not.toHaveClass('cursor-pointer');
    // The description stays available
    await expect(canvas.getByRole('button')).toBeEnabled();
  },
};

export const WithError: Story = {
  args: { error: 'This field is required' },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('form-label-label')).toHaveClass('text-destructive-foreground');
  },
};

/** Caller classes and attributes end up on the root, once. */
export const ClassAndAttributes: Story = {
  render: () => ({
    components: { FormLabel },
    template: '<FormLabel label="Label" class="px-4" data-custom="yes" />',
  }),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByTestId('form-label')).toHaveClass('px-4');
    await expect(canvas.getByTestId('form-label')).toHaveAttribute('data-custom', 'yes');
    await expect(canvasElement.querySelectorAll('.px-4')).toHaveLength(1);
  },
};

const ExampleInput = defineComponent({
  components: { FormLabel, ValidationError },
  props: {
    id: { type: String, default: undefined },
    label: { type: String, required: true },
    description: { type: String, default: undefined },
    required: Boolean,
  },
  setup(props) {
    const value = ref('');
    const error = ref<string>();
    const field = useFormFieldA11y({
      get id() {
        return props.id;
      },
      get description() {
        return props.description;
      },
      get required() {
        return props.required;
      },
      get error() {
        return error.value;
      },
    });

    function validate() {
      error.value = value.value ? undefined : `${props.label} is required`;
    }

    return { value, error, validate, ...field };
  },
  template:
    '<div class="w-64">' +
    ' <FormLabel :for="id" :label :description :required :error />' +
    ' <input v-model="value" v-bind="controlAttrs" class="h-9 w-full rounded-md border px-2 text-sm aria-invalid:border-destructive" @blur="validate" />' +
    ' <ValidationError :id="ids.error" :error />' +
    '</div>',
});

/** How an input combines `useFormFieldA11y`, `FormLabel` and `ValidationError`. */
export const WithInput: Story = {
  render: () => ({
    components: { ExampleInput },
    template:
      '<div class="flex flex-col gap-2">' +
      ' <ExampleInput label="Name" description="As on your passport" required />' +
      ' <ExampleInput label="City" id="city" />' +
      '</div>',
  }),
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Name' });
    const city = canvas.getByRole('textbox', { name: 'City' });
    await expect(name.id).toMatch(/^input-.+/);
    await expect(city).toHaveAttribute('id', 'city');
    await expect(name).toHaveAttribute('aria-required', 'true');
    await expect(city).not.toHaveAttribute('aria-required');
    await expect(name).toHaveAttribute('aria-invalid', 'false');
    await expect(name).toHaveAccessibleDescription('As on your passport');
    await expect(city).not.toHaveAttribute('aria-describedby');

    await userEvent.click(name);
    await userEvent.tab();
    await waitFor(() => expect(name).toHaveAttribute('aria-invalid', 'true'));
    await expect(name).toHaveAttribute('aria-describedby', `${name.id}-description ${name.id}-error`);
    await expect(name).toHaveAccessibleDescription('As on your passport Name is required');

    await userEvent.type(name, 'Ada');
    await userEvent.tab();
    await waitFor(() => expect(name).toHaveAttribute('aria-invalid', 'false'));
    await expect(name).toHaveAccessibleDescription('As on your passport');

    // Leave the story in its most informative state for visual review
    await userEvent.clear(name);
    await userEvent.click(name);
    await userEvent.tab();
    await waitFor(() => expect(canvas.getByText('Name is required')).toBeVisible());
  },
};

export const GeneratedIdsAreUnique: Story = {
  render: () => ({
    components: { ExampleInput },
    template: '<div><ExampleInput label="First" /><ExampleInput label="Second" /></div>',
  }),
  play: async ({ canvas }) => {
    const [first, second] = canvas.getAllByRole('textbox');
    await expect(first!.id).not.toEqual(second!.id);
    await expect(first).toHaveAccessibleName('First');
    await expect(second).toHaveAccessibleName('Second');
  },
};
