import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { defaultUiConfig } from '../../lib/uiConfig';
import type { BreadCrumbEntry } from '../../types/BreadCrumbEntry';
import type { UiConfig } from '../../types/UiConfig';
import BreadCrumbs from './BreadCrumbs.vue';
import { expect, fn, spyOn, userEvent } from 'storybook/test';
import { defineComponent, h, nextTick, provide, ref } from 'vue';

const meta: Meta<typeof BreadCrumbs> = {
  component: BreadCrumbs,
};

export default meta;
type Story = StoryObj<typeof BreadCrumbs>;

const trail = (length: number): BreadCrumbEntry[] =>
  Array.from({ length }, (_, index) => ({ title: `Level ${index + 1}`, url: `#level-${index + 1}` }));

const withConfig =
  (config: Partial<UiConfig>): NonNullable<Story['decorators']> =>
  story => ({
    components: {
      Wrapped: defineComponent({
        setup(_, { slots }) {
          provide('uiConfig', { ...defaultUiConfig, ...config });
          return () => slots.default?.();
        },
      }),
      story,
    },
    template: '<Wrapped><story /></Wrapped>',
  });

export const Primary: Story = {
  args: {
    breadCrumbs: [
      { title: 'Home', url: 'https://example.com' },
      { title: 'Products', url: 'https://example.com/products' },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible();
    await expect(canvas.getAllByTestId('bread-crumb-item')).toHaveLength(2);

    const home = canvas.getByRole('link', { name: 'Home' });
    await expect(home).toHaveAttribute('href', 'https://example.com');
    await expect(home).not.toHaveAttribute('aria-current');

    const current = canvas.getByTestId('bread-crumb-current');
    await expect(current).toHaveTextContent('Products');
    await expect(current).toHaveAttribute('aria-current', 'page');
  },
};

export const MaxBreadCrumbs: Story = {
  decorators: [withConfig({ maxBreadCrumbs: 2 })],
  args: {
    breadCrumbs: trail(3),
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByTestId('bread-crumb-item')).toHaveLength(2);
    await expect(canvas.getByTestId('bread-crumb-current')).toHaveTextContent('Level 3');
    await expect(canvasElement).not.toHaveTextContent('Level 1');
  },
};

export const DefaultMaximum: Story = {
  args: {
    breadCrumbs: trail(7),
  },
  play: async ({ canvas }) => {
    const items = canvas.getAllByRole('link');
    await expect(items.map(item => item.textContent?.trim())).toEqual([
      'Level 3',
      'Level 4',
      'Level 5',
      'Level 6',
      'Level 7',
    ]);
  },
};

export const ZeroMaximum: Story = {
  decorators: [withConfig({ maxBreadCrumbs: 0 })],
  args: {
    breadCrumbs: trail(3),
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByTestId('bread-crumb-item')).toHaveLength(0);
  },
};

export const Empty: Story = {
  args: {},
  play: async ({ canvas }) => {
    await expect(canvas.queryAllByTestId('bread-crumb-item')).toHaveLength(0);
  },
};

export const SingleItem: Story = {
  args: {
    breadCrumbs: trail(1),
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByTestId('bread-crumb-current')).toHaveTextContent('Level 1');
    await expect(canvasElement).not.toHaveTextContent('/');
  },
};

export const DuplicateUrls: Story = {
  args: {
    breadCrumbs: [
      { title: 'Overview', url: '#same' },
      { title: 'Products', url: '#products' },
      { title: 'Details', url: '#same' },
    ],
  },
  beforeEach: () => {
    const warn = spyOn(console, 'warn');
    return () => warn.mockRestore();
  },
  play: async ({ canvas }) => {
    await expect(console.warn).toHaveBeenCalledWith('[ui] Duplicate URLs found in breadCrumbs.');
    await expect(canvas.getAllByTestId('bread-crumb-item')).toHaveLength(3);

    // Only the last entry is current, even though the first shares its URL
    const current = canvas.getAllByTestId('bread-crumb-current');
    await expect(current).toHaveLength(1);
    await expect(current[0]).toHaveTextContent('Details');
    await expect(canvas.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
  },
};

const reactiveTrail = ref(trail(2));
export const ReactiveItems: Story = {
  render: () => ({
    components: { BreadCrumbs },
    setup: () => ({ reactiveTrail }),
    template: '<BreadCrumbs :bread-crumbs="reactiveTrail" />',
  }),
  beforeEach: () => {
    reactiveTrail.value = trail(2);
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('bread-crumb-current')).toHaveTextContent('Level 2');

    reactiveTrail.value.push({ title: 'Added', url: '#added' });
    await nextTick();
    await expect(canvas.getAllByTestId('bread-crumb-item')).toHaveLength(3);
    await expect(canvas.getByTestId('bread-crumb-current')).toHaveTextContent('Added');
  },
};

const onNavigate = fn();
export const CustomLinkResolver: Story = {
  decorators: [
    withConfig({
      resolveLink: ({ href }) => ({
        as: defineComponent({
          setup:
            (_, { slots }) =>
            () =>
              h('button', { type: 'button', onClick: () => onNavigate(href) }, slots.default?.()),
        }),
        attrs: {},
      }),
    }),
  ],
  args: {
    breadCrumbs: trail(2),
  },
  play: async ({ canvas }) => {
    onNavigate.mockClear();
    await userEvent.click(canvas.getByRole('button', { name: 'Level 1' }));
    await expect(onNavigate).toHaveBeenCalledWith('#level-1');
    await expect(canvas.getByRole('button', { name: 'Level 2' })).toHaveAttribute('aria-current', 'page');
  },
};

export const KeyboardNavigation: Story = {
  args: {
    breadCrumbs: trail(3),
  },
  play: async ({ canvas }) => {
    for (const name of ['Level 1', 'Level 2', 'Level 3']) {
      await userEvent.tab();
      await expect(canvas.getByRole('link', { name })).toHaveFocus();
    }
  },
};
