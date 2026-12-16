import type { Meta, StoryObj } from '@storybook/vue3-vite';

import PriceDisplay from './PriceDisplay.vue';
import { Currency } from '@/lib/Currency';
import { expect } from 'storybook/test';
import { nextTick, ref } from 'vue';

const meta: Meta<typeof PriceDisplay> = {
  component: PriceDisplay,
  argTypes: {
    currency: {
      options: Object.values(Currency),
      control: { type: 'radio' },
    },
  },
  args: {
    price: 1234.56,
    currency: Currency.EUR,
  },
};

export default meta;
type Story = StoryObj<typeof PriceDisplay>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('€ 1.234,56')).toBeVisible();
  },
};

export const German: Story = {
  args: { locale: 'de-DE' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('1.234,56 €')).toBeVisible();
  },
};

export const Pounds: Story = {
  args: { currency: Currency.GBP, locale: 'en-GB' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('£1,234.56')).toBeVisible();
  },
};

// Regression: `w-full text-right` has no effect on an inline span
export const RightAligned: Story = {
  render: args => ({
    components: { PriceDisplay },
    setup: () => ({ args }),
    template: '<div class="w-64 border p-2" data-testid="container"><PriceDisplay v-bind="args" /></div>',
  }),
  play: async ({ canvas }) => {
    const price = canvas.getByText('€ 1.234,56');
    const container = canvas.getByTestId('container');
    await expect(getComputedStyle(price).display).toBe('block');
    await expect(getComputedStyle(price).textAlign).toBe('right');
    await expect(price.clientWidth).toBeGreaterThan(container.clientWidth - 24);
  },
};

export const CustomClass: Story = {
  render: args => ({
    components: { PriceDisplay },
    setup: () => ({ args }),
    template: '<PriceDisplay v-bind="args" class="text-left font-semibold" />',
  }),
  play: async ({ canvas }) => {
    const price = canvas.getByText('€ 1.234,56');
    await expect(price).toHaveClass('text-left', 'font-semibold');
    await expect(price).not.toHaveClass('text-right');
  },
};

export const Reactive: Story = {
  render: () => {
    const price = ref(10);
    return {
      components: { PriceDisplay },
      setup: () => ({ price, Currency }),
      template:
        '<div>' +
        ' <PriceDisplay :price="price" :currency="Currency.EUR" />' +
        ' <button type="button" class="cursor-pointer underline" @click="price = -2.5">Refund</button>' +
        '</div>',
    };
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('€ 10,00')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Refund' }));
    await nextTick();
    await expect(canvas.getByText('€ -2,50')).toBeVisible();
  },
};
