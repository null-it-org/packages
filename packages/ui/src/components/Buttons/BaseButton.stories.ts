import type { Meta, StoryObj } from '@storybook/vue3-vite';

import BaseButton from './BaseButton.vue';
import {
  AddButton,
  CancelButton,
  CloneButton,
  ConnectButton,
  DeleteButton,
  EditButton,
  ReloadButton,
  SaveButton,
  SettingsButton,
  SubmitButton,
  SyncButton,
} from '.';
import { sizes, variants } from '../ui/button';
import { expect, fn } from 'storybook/test';
import { nextTick, ref, type Component } from 'vue';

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

const preset = (
  component: Component,
  label: string,
  variant: keyof typeof variants,
  type: 'button' | 'submit' = 'button',
): Story => ({
  render: () => ({
    components: { Button: component },
    template:
      '<div class="flex gap-1">' +
      `  <Button id="with-text">${label}</Button>` +
      '  <Button id="icon-only" />' +
      `  <Button id="disabled" disabled>${label}</Button>` +
      '</div>',
  }),
  play: async ({ canvasElement }) => {
    const withText = find(canvasElement, 'with-text');
    await expect(withText).toHaveTextContent(label);
    await expect(withText).not.toHaveAttribute('aria-label');
    await expect(withText).toHaveAttribute('data-variant', variant);
    await expect(withText).toHaveAttribute('type', type);

    const iconOnly = find(canvasElement, 'icon-only');
    await expect(iconOnly).toHaveAccessibleName(label);
    await expect(iconOnly).toHaveAttribute('data-size', 'icon');

    await expect(find(canvasElement, 'disabled')).toBeDisabled();
  },
});

export const Add: Story = preset(AddButton, 'Add', 'default');
export const Cancel: Story = preset(CancelButton, 'Cancel', 'outline');
export const Clone: Story = preset(CloneButton, 'Clone', 'secondary');
export const Connect: Story = preset(ConnectButton, 'Connect', 'secondary');
export const Edit: Story = preset(EditButton, 'Edit', 'default');
export const Reload: Story = preset(ReloadButton, 'Reload', 'outline');
export const Save: Story = preset(SaveButton, 'Save', 'positive');
export const Settings: Story = preset(SettingsButton, 'Settings', 'secondary');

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
    await expect(getComputedStyle(link).cursor).toBe('not-allowed');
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

const onPresetClick = fn();
export const PresetOverrides: Story = {
  render: () => ({
    components: { DeleteButton, SubmitButton },
    setup: () => ({ onPresetClick, onSubmit, unset: undefined }),
    template:
      '<form class="flex gap-1" @submit.prevent="onSubmit">' +
      '  <SubmitButton id="not-submit" type="button" variant="outline" icon="mdi:check" @click="onPresetClick">Apply</SubmitButton>' +
      '  <DeleteButton id="unset" :variant="unset" :icon="unset">Delete</DeleteButton>' +
      '</form>',
  }),
  play: async ({ canvasElement, userEvent }) => {
    onSubmit.mockClear();
    onPresetClick.mockClear();
    const button = find(canvasElement, 'not-submit');
    await expect(button).toHaveAttribute('type', 'button');
    await expect(button).toHaveAttribute('data-variant', 'outline');
    await userEvent.click(button);
    await expect(onPresetClick).toHaveBeenCalledOnce();
    await expect(onSubmit).not.toHaveBeenCalled();

    // An undefined binding keeps the preset's defaults
    const unsetButton = find(canvasElement, 'unset');
    await expect(unsetButton).toHaveAttribute('data-variant', 'destructive');
    await expect(unsetButton.querySelector('.icon')).not.toBeNull();
  },
};

export const PresetIconOverride: Story = {
  render: () => ({
    components: { EditButton },
    template: `<EditButton id="custom" :icon="{ icon: 'mdi:check', 'data-custom': 'yes' }">Custom icon</EditButton>`,
  }),
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('base-button-icon')).toHaveAttribute('data-custom', 'yes');
  },
};

export const PresetExternalNames: Story = {
  render: () => ({
    components: { EditButton },
    template:
      '<div class="flex gap-1">' +
      '  <span id="external-name">Edit invoice</span>' +
      '  <EditButton id="titled" title="Edit user" />' +
      '  <EditButton id="labelledby" aria-labelledby="external-name" />' +
      '  <EditButton id="labelled" aria-label="Edit team" />' +
      '</div>',
  }),
  play: async ({ canvasElement }) => {
    const titled = find(canvasElement, 'titled');
    await expect(titled).not.toHaveAttribute('aria-label');
    await expect(titled).toHaveAccessibleName('Edit user');
    await expect(find(canvasElement, 'labelledby')).not.toHaveAttribute('aria-label');
    await expect(find(canvasElement, 'labelledby')).toHaveAccessibleName('Edit invoice');
    await expect(find(canvasElement, 'labelled')).toHaveAccessibleName('Edit team');
  },
};

export const PresetLink: Story = {
  render: () => ({
    components: { AddButton },
    template: '<AddButton id="link" href="/users/create">New user</AddButton>',
  }),
  play: async ({ canvasElement }) => {
    await expect(find(canvasElement, 'link')).toHaveAttribute('href', '/users/create');
  },
};

const onKeyboardClick = fn();
export const PresetKeyboard: Story = {
  render: () => ({
    components: { ReloadButton },
    setup: () => ({ onKeyboardClick }),
    template: '<ReloadButton id="reload" @click="onKeyboardClick" />',
  }),
  play: async ({ canvasElement, userEvent }) => {
    onKeyboardClick.mockClear();
    find(canvasElement, 'reload').focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(onKeyboardClick).toHaveBeenCalledTimes(2);
  },
};

export const Cursors: Story = {
  render: () => ({
    components: { SaveButton },
    template:
      '<div class="flex gap-1"><SaveButton id="enabled">Save</SaveButton><SaveButton id="disabled" disabled>Save</SaveButton></div>',
  }),
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(find(canvasElement, 'enabled')).cursor).toBe('pointer');
    const disabled = getComputedStyle(find(canvasElement, 'disabled'));
    await expect(disabled.cursor).toBe('not-allowed');
    await expect(disabled.pointerEvents).not.toBe('none');
  },
};
