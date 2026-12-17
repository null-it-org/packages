import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { BaseButton } from '../Buttons';
import type { BreadCrumbEntry } from '../../types/BreadCrumbEntry';
import PageHeader from './PageHeader.vue';
import { App, usePage } from '@inertiajs/vue3';
import { expect, fn, userEvent } from 'storybook/test';
import { defineComponent, h, nextTick } from 'vue';

const meta: Meta<typeof PageHeader> = {
  component: PageHeader,
  argTypes: {
    title: { control: 'text' },
    breadCrumbs: { control: 'object' },
  },
};

export default meta;
type Story = StoryObj<typeof PageHeader>;

const breadCrumbs: BreadCrumbEntry[] = [
  { title: 'Home', url: '#home' },
  { title: 'Products', url: '#products' },
  { title: 'Aluminium prints', url: '#products/aluminium' },
  { title: 'Cart', url: '#cart' },
  { title: 'Checkout', url: '#checkout' },
];

export const Primary: Story = {
  args: {
    title: 'Page title',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Page title');
    await expect(canvas.queryByTestId('page-header-subtitle')).toBeNull();
    await expect(canvas.queryByTestId('bread-crumbs')).toBeNull();
  },
};

export const WithBreadCrumbs: Story = {
  args: {
    title: 'Page title',
    breadCrumbs,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('page-header-title')).toHaveTextContent('Page title');
    await expect(canvas.getByTestId('bread-crumbs')).toBeVisible();
    await expect(canvas.getByTestId('bread-crumb-current')).toHaveTextContent('Checkout');
  },
};

export const WithSubtitle: Story = {
  args: {
    title: 'Page title',
    subtitle: 'This is a subtitle.',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('page-header-title')).toHaveTextContent('Page title');
    await expect(canvas.getByTestId('page-header-subtitle')).toHaveTextContent('This is a subtitle.');
  },
};

export const WithSubTitleWithBreadCrumbs: Story = {
  args: {
    title: 'Page title',
    subtitle: 'This is a subtitle.',
    breadCrumbs,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('page-header-title')).toHaveTextContent('Page title');
    await expect(canvas.getByTestId('page-header-subtitle')).toHaveTextContent('This is a subtitle.');
    await expect(canvas.getByTestId('bread-crumbs')).toBeVisible();
  },
};

const onAction = fn();
export const WithButtons: Story = {
  render: args => ({
    components: { PageHeader, BaseButton },
    setup: () => ({ args, onAction }),
    template:
      '<PageHeader v-bind="args" class="w-2xl">' +
      '  <template #buttons>' +
      '    <BaseButton variant="outline">Cancel</BaseButton>' +
      '    <BaseButton icon="mdi:plus" @click="onAction">Add product</BaseButton>' +
      '  </template>' +
      '</PageHeader>',
  }),
  args: {
    title: 'Products',
    subtitle: 'Everything that is for sale.',
    breadCrumbs: breadCrumbs.slice(0, 2),
  },
  play: async ({ canvas }) => {
    onAction.mockClear();
    await userEvent.click(canvas.getByRole('button', { name: 'Add product' }));
    await expect(onAction).toHaveBeenCalledOnce();
  },
};

export const ClassOverride: Story = {
  render: () => ({
    components: { PageHeader },
    template: '<PageHeader id="header" title="Page title" class="pb-8" />',
  }),
  play: async ({ canvasElement }) => {
    const header = canvasElement.querySelector('#header');
    await expect(header).toHaveClass('pb-8');
    await expect(header).not.toHaveClass('pb-2');
  },
};

const InertiaPage = defineComponent(() => () => h(PageHeader, { title: 'From Inertia' }));

export const InertiaBreadCrumbs: Story = {
  render: () => ({
    render: () =>
      h(App, {
        initialPage: {
          component: 'Page',
          props: { errors: {}, breadcrumbs: breadCrumbs.slice(0, 2) },
          // The current URL, so Inertia's history handling leaves the Storybook iframe where it is
          url: window.location.pathname + window.location.search,
          version: null,
          clearHistory: false,
          encryptHistory: false,
          rememberedState: {},
          flash: {},
        },
        initialComponent: InertiaPage,
        resolveComponent: () => InertiaPage,
      }),
  }),
  // Inertia keeps the page in module state, so it would otherwise leak into other stories
  beforeEach: () => () => {
    const { props } = usePage();
    if (props) {
      delete props.breadcrumbs;
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('bread-crumb-current')).toHaveTextContent('Products');

    // Follows later changes of the page props
    usePage().props.breadcrumbs = breadCrumbs.slice(0, 3);
    await nextTick();
    await expect(canvas.getByTestId('bread-crumb-current')).toHaveTextContent('Aluminium prints');
  },
};
