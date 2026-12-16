import type { Meta, StoryObj } from '@storybook/vue3-vite';

import BaseButton from './BaseButton.vue';
import { DeleteButton, SubmitButton, SyncButton } from '.';
import { sizes, variants } from '../ui/button';
import { expect, fn } from 'storybook/test';
import { nextTick, ref } from 'vue';

const meta: Meta<typeof BaseButton> = {
  component: BaseButton,
  argTypes: {
    variant: {
      options: Object.keys(variants),
      control: { type: 'radio' },
    },
    size: {
      options: Object.keys(sizes),
      control: { type: 'radio' },
    },
  },
};

export default meta;
type Story = StoryObj<typeof BaseButton>;

export const Primary: Story = {
  render: args => ({
    components: { BaseButton, DeleteButton },
    setup() {
      return { args };
    },
    template:
      '<div class="flex gap-1">' +
      ' <BaseButton v-bind="args">Text</BaseButton>' +
      ' <BaseButton v-bind="args" icon="mdi:check">Icon text</BaseButton>' +
      ' <BaseButton v-bind="args" icon="mdi:check" aria-label="Icon only"/>' +
      '</div>',
  }),
  args: {
    variant: 'default',
    size: 'default',
  },
};

export const WithLink: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    href: 'https://example.com',
    target: '_blank',
  },
  play: async ({ canvas, args }) => {
    const button = canvas.getAllByTestId('base-button')[0];
    await expect(button).toHaveAttribute('href', args.href);
  },
};

export const Delete: Story = {
  ...Primary,
  render: args => ({
    components: { Button: DeleteButton },
    setup() {
      return { args };
    },
    template:
      '<div class="flex gap-1">' +
      '  <Button v-bind="args">Icon text</Button>' +
      '  <Button v-bind="args"/>' +
      '</div>',
  }),
  args: {},
};

export const Sync: Story = {
  ...Delete,
  render: args => ({
    ...Delete.render(args),
    components: { Button: SyncButton },
  }),
};

export const Submit: Story = {
  ...Delete,
  render: args => ({
    ...Delete.render(args),
    components: { Button: SubmitButton },
  }),
};

const find = (root: HTMLElement, id: string): HTMLElement => root.querySelector<HTMLElement>(`#${id}`)!;

export const LinkAttributes: Story = {
  render: () => ({
    components: { BaseButton },
    template:
      '<div class="flex gap-1">' +
      '  <BaseButton id="plain" href="/somewhere" icon="mdi:check" method="get">Plain</BaseButton>' +
      '  <BaseButton id="download" href="/file" download="file.txt">Download</BaseButton>' +
      '</div>',
  }),
  play: async ({ canvasElement }) => {
    const plain = find(canvasElement, 'plain');
    for (const attribute of ['download', 'method', 'icon', 'variant', 'size', 'type']) {
      await expect(plain).not.toHaveAttribute(attribute);
    }
    await expect(find(canvasElement, 'download')).toHaveAttribute('download', 'file.txt');
  },
};

const onDisabledClick = fn();
export const DisabledLink: Story = {
  render: () => ({
    components: { BaseButton },
    setup: () => ({ onDisabledClick }),
    template: '<BaseButton id="disabled" href="/somewhere" disabled @click="onDisabledClick">Disabled</BaseButton>',
  }),
  play: async ({ canvasElement }) => {
    onDisabledClick.mockClear();
    const link = find(canvasElement, 'disabled');
    await expect(link).not.toHaveAttribute('href');
    await expect(link).toHaveAttribute('aria-disabled', 'true');
    link.click();
    await expect(onDisabledClick).not.toHaveBeenCalled();
  },
};

const onSubmit = fn();
export const FormSubmission: Story = {
  render: () => ({
    components: { BaseButton, DeleteButton, SubmitButton },
    setup: () => ({ onSubmit }),
    template:
      '<form class="flex gap-1" @submit.prevent="onSubmit">' +
      '<BaseButton id="base">Base</BaseButton>' +
      '<DeleteButton id="delete">Delete</DeleteButton>' +
      '<SubmitButton id="submit">Save</SubmitButton>' +
      '</form>',
  }),
  play: async ({ canvasElement }) => {
    onSubmit.mockClear();
    find(canvasElement, 'base').click();
    find(canvasElement, 'delete').click();
    await expect(onSubmit).not.toHaveBeenCalled();
    find(canvasElement, 'submit').click();
    await expect(onSubmit).toHaveBeenCalledOnce();
  },
};

const reactiveSize = ref<'default' | 'lg'>('default');
const reactiveIcon = ref<string | undefined>('mdi:check');
export const ReactiveProps: Story = {
  render: () => ({
    components: { BaseButton },
    setup: () => ({ reactiveSize, reactiveIcon }),
    template: '<BaseButton id="reactive" :size="reactiveSize" :icon="reactiveIcon">Text</BaseButton>',
  }),
  play: async ({ canvasElement }) => {
    reactiveSize.value = 'default';
    reactiveIcon.value = 'mdi:check';
    await nextTick();
    const button = find(canvasElement, 'reactive');
    await expect(button.querySelector('.icon')).not.toBeNull();

    reactiveSize.value = 'lg';
    reactiveIcon.value = undefined;
    await nextTick();
    await expect(button).toHaveAttribute('data-size', 'lg');
    await expect(button.querySelector('.icon')).toBeNull();
  },
};

export const IconSizes: Story = {
  render: () => ({
    components: { BaseButton },
    template:
      '<div class="flex items-center gap-1">' +
      '  <BaseButton id="large" icon="mdi:check" size="icon-lg" aria-label="Large" />' +
      '  <BaseButton id="small" icon="mdi:check" size="icon-sm" aria-label="Small" />' +
      '  <BaseButton id="derived" icon="mdi:check" size="xs" aria-label="Derived" />' +
      '</div>',
  }),
  play: async ({ canvasElement }) => {
    await expect(find(canvasElement, 'small')).toHaveAttribute('data-size', 'icon-sm');
    await expect(find(canvasElement, 'large')).toHaveAttribute('data-size', 'icon-lg');
    await expect(find(canvasElement, 'derived')).toHaveAttribute('data-size', 'icon-xs');
  },
};

export const PresetLabels: Story = {
  render: () => ({
    components: { DeleteButton },
    template: '<DeleteButton id="icon-only" /><DeleteButton id="with-text">Remove user</DeleteButton>',
  }),
  play: async ({ canvasElement }) => {
    await expect(find(canvasElement, 'icon-only')).toHaveAttribute('aria-label', 'Delete');
    await expect(find(canvasElement, 'with-text')).not.toHaveAttribute('aria-label');
  },
};
