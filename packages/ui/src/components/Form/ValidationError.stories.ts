import type { Meta, StoryObj } from '@storybook/vue3-vite';

import ValidationError from './ValidationError.vue';
import { expect, userEvent } from 'storybook/test';
import { ref } from 'vue';

const meta: Meta<typeof ValidationError> = {
  component: ValidationError,
  args: {
    error: 'This is an error!',
  },
};

export default meta;
type Story = StoryObj<typeof ValidationError>;

export const Primary: Story = {
  play: async ({ canvas, args }) => {
    const element = canvas.getByTestId('validation-error');
    await expect(element).toHaveTextContent(args.error);
    await expect(element).toHaveAttribute('aria-live', 'polite');
    await expect(element).toHaveAttribute('aria-atomic', 'true');
    await expect(element.getBoundingClientRect().height).toBeGreaterThan(0);
  },
};

/** The component keeps its height without an error, so the layout doesn't jump when one appears. */
export const Invisible: Story = {
  args: { error: undefined },
  render: args => ({
    components: { ValidationError },
    setup() {
      return { args };
    },
    template: '<ValidationError class="w-48 outline outline-lime-400" v-bind="args" />',
  }),
  play: async ({ canvas }) => {
    const element = canvas.getByTestId('validation-error');
    await expect(element).toHaveTextContent(/^$/);
    await expect(element.getBoundingClientRect().height).toEqual(20);
  },
};

/** Regression test: an empty string used to collapse the component. */
export const EmptyString: Story = {
  ...Invisible,
  args: { error: '' },
};

/** The live region stays the same element when an error appears, otherwise it isn't announced. */
export const Announced: Story = {
  render: () => ({
    components: { ValidationError },
    setup() {
      const error = ref<string>();
      return { error };
    },
    template:
      '<div class="flex w-48 flex-col items-start gap-2">' +
      ' <button type="button" class="cursor-pointer rounded-md border px-3 py-1 text-sm" @click="error = error ? undefined : \'The SKU has already been taken.\'">Toggle error</button>' +
      ' <ValidationError :error />' +
      '</div>',
  }),
  play: async ({ canvas }) => {
    const region = canvas.getByTestId('validation-error');
    const button = canvas.getByRole('button', { name: 'Toggle error' });
    const height = region.getBoundingClientRect().height;

    await userEvent.click(button);
    await expect(canvas.getByTestId('validation-error')).toBe(region);
    await expect(region).toHaveTextContent('The SKU has already been taken.');

    await userEvent.click(button);
    await expect(canvas.getByTestId('validation-error')).toBe(region);
    await expect(region).toHaveTextContent(/^$/);
    await expect(region.getBoundingClientRect().height).toEqual(height);
  },
};

export const IdAndClass: Story = {
  render: args => ({
    components: { ValidationError },
    setup() {
      return { args };
    },
    template: '<ValidationError id="sku-error" class="text-xs" v-bind="args" />',
  }),
  play: async ({ canvas }) => {
    const element = canvas.getByTestId('validation-error');
    await expect(element).toHaveAttribute('id', 'sku-error');
    await expect(element).toHaveClass('text-xs');
    await expect(element).not.toHaveClass('text-sm');
  },
};
