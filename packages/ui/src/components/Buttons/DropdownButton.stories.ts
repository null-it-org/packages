import type { Meta, StoryObj } from '@storybook/vue3-vite';

import DropdownButton from './DropdownButton.vue';
import type { UiConfig } from '../../types/UiConfig';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { defineComponent, h, provide } from 'vue';

const meta: Meta<typeof DropdownButton> = {
  component: DropdownButton,
  args: {
    options: [
      { label: 'Option 1', icon: 'mdi:pencil-outline', onClick: fn() },
      { label: 'Option 2', icon: 'mdi:trash-can-outline', onClick: fn() },
    ],
  },
  beforeEach: ({ args }) => {
    args.options.forEach(option => (option.onClick as ReturnType<typeof fn> | undefined)?.mockClear());
  },
};

export default meta;
type Story = StoryObj<typeof DropdownButton>;

// The menu is portalled to the body, so it's queried through `screen` instead of the canvas
const findMenu = () => screen.findByRole('menu');
const findItem = async (name: string) => within(await findMenu()).findByRole('menuitem', { name });
const expectClosed = () => waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
// Reka ignores pointer interaction with the page until the menu has fully opened
const open = async (trigger: HTMLElement) => {
  await userEvent.click(trigger);
  const menu = await findMenu();
  await waitFor(() => expect(menu).toBeVisible());
};

export const IconOnly: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' });
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
    await expect(trigger.querySelector('button')).toBeNull();
    await expect(trigger).toHaveAttribute('type', 'button');
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveAttribute('data-size', 'icon');
  },
};

export const WithText: Story = {
  args: { label: 'Actions' },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' });
    await expect(trigger).not.toHaveAttribute('aria-label');
    await expect(trigger).toHaveTextContent('Actions');
    await open(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(within(await findMenu()).getAllByRole('menuitem')).toHaveLength(2);
  },
};

/** Regression: the old component bound `@click="() => option.onClick"`, which never called the handler */
export const MouseSelection: Story = {
  args: { label: 'Actions' },
  play: async ({ canvas, args }) => {
    await open(canvas.getByRole('button'));
    await userEvent.click(await findItem('Option 2'));
    await expect(args.options[1].onClick).toHaveBeenCalledOnce();
    await expect(args.options[0].onClick).not.toHaveBeenCalled();
    await expectClosed();
  },
};

export const KeyboardSelection: Story = {
  args: { label: 'Actions' },
  play: async ({ canvas, args }) => {
    const trigger = canvas.getByRole('button');
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    const first = await findItem('Option 1');
    await waitFor(() => expect(first).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    const second = await findItem('Option 2');
    await waitFor(() => expect(second).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await expect(args.options[1].onClick).toHaveBeenCalledOnce();
    await expect(args.options[0].onClick).not.toHaveBeenCalled();
    await expectClosed();

    await waitFor(() => expect(trigger).toHaveFocus());
    await userEvent.keyboard(' ');
    const reopened = await findItem('Option 1');
    await waitFor(() => expect(reopened).toHaveFocus());
    await userEvent.keyboard(' ');
    await expect(args.options[0].onClick).toHaveBeenCalledOnce();
    await expectClosed();
  },
};

export const EscapeCloses: Story = {
  args: { label: 'Actions' },
  play: async ({ canvas, args }) => {
    const trigger = canvas.getByRole('button');
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    await findMenu();
    await userEvent.keyboard('{Escape}');
    await expectClosed();
    await waitFor(() => expect(trigger).toHaveFocus());
    for (const option of args.options) {
      await expect(option.onClick).not.toHaveBeenCalled();
    }
  },
};

export const Variants: Story = {
  args: {
    label: 'Actions',
    variant: 'secondary',
    options: [
      { label: 'Edit', icon: 'mdi:pencil-outline' },
      { label: 'Approve', icon: 'mdi:check', variant: 'positive' },
      { label: 'Delete', icon: 'mdi:trash-can-outline', variant: 'destructive' },
    ],
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button');
    await expect(trigger).toHaveAttribute('data-variant', 'secondary');
    await open(trigger);
    await expect(await findItem('Edit')).not.toHaveClass('text-destructive');
    await expect(await findItem('Approve')).toHaveClass('text-green-800');
    await expect(await findItem('Delete')).toHaveClass('text-destructive');
    await expect(await findItem('Delete')).toHaveClass('cursor-pointer');
  },
};

const onLinkClick = fn((event?: Event) => event);
export const Links: Story = {
  args: {
    label: 'Links',
    options: [
      { label: 'Profile', icon: 'mdi:account', href: '#profile', onClick: onLinkClick as () => void },
      { label: 'Docs', icon: 'mdi:book-open-outline', href: '#docs', target: '_blank' },
      { label: 'Export', icon: 'mdi:download', href: '#export', download: 'export.csv' },
      { label: 'Locked', icon: 'mdi:lock-outline', href: '#locked', disabled: true },
    ],
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button');
    await open(trigger);
    const profile = await findItem('Profile');
    await expect(profile.tagName).toBe('A');
    await expect(profile).toHaveAttribute('href', '#profile');
    await expect(profile.querySelector('a, button')).toBeNull();
    await expect(await findItem('Docs')).toHaveAttribute('target', '_blank');
    await expect(await findItem('Export')).toHaveAttribute('download', 'export.csv');
    const locked = await findItem('Locked');
    await expect(locked).not.toHaveAttribute('href');
    await expect(locked).toHaveAttribute('aria-disabled', 'true');
  },
};

const onNavigate = fn();
export const LinkKeyboardSelection: Story = {
  args: {
    label: 'Links',
    options: [{ label: 'Profile', icon: 'mdi:account', href: '#profile', onClick: fn() }],
  },
  play: async ({ canvas, args }) => {
    onNavigate.mockClear();
    // Stop the test page from actually navigating, while recording that the anchor was activated
    const listener = (event: MouseEvent) => {
      const anchor = (event.target as Element).closest('a');
      if (anchor) {
        event.preventDefault();
        onNavigate(anchor.getAttribute('href'));
      }
    };
    document.addEventListener('click', listener, true);
    try {
      canvas.getByRole('button').focus();
      await userEvent.keyboard('{Enter}');
      const item = await findItem('Profile');
      await waitFor(() => expect(item).toHaveFocus());
      await userEvent.keyboard('{Enter}');
      await expect(onNavigate).toHaveBeenCalledExactlyOnceWith('#profile');
      await expect(args.options[0].onClick).toHaveBeenCalledOnce();
      await expectClosed();
    } finally {
      document.removeEventListener('click', listener, true);
    }
  },
};

const RouterLink = defineComponent({
  props: { to: { type: String, required: true }, method: { type: String, default: 'get' } },
  setup:
    (props, { slots }) =>
    () =>
      h('a', { 'href': props.to, 'data-router-link': props.method }, slots.default?.()),
});
const resolveLink = fn<UiConfig['resolveLink']>(({ href, method }) => ({
  as: RouterLink,
  attrs: { to: href, method },
}));

export const CustomLinkResolver: Story = {
  args: {
    label: 'Router',
    options: [{ label: 'Log out', icon: 'mdi:logout', href: '#logout', method: 'post' }],
  },
  decorators: [
    story => ({
      components: { story },
      setup() {
        provide<UiConfig>('uiConfig', { resolveLink });
      },
      template: '<story />',
    }),
  ],
  play: async ({ canvas }) => {
    await open(canvas.getByRole('button'));
    const item = await findItem('Log out');
    await expect(item).toHaveAttribute('data-router-link', 'post');
    await expect(item).toHaveAttribute('href', '#logout');
    await expect(resolveLink).toHaveBeenCalledWith(expect.objectContaining({ href: '#logout', method: 'post' }));
  },
};

export const DisabledOption: Story = {
  args: {
    label: 'Actions',
    options: [
      { label: 'Enabled', onClick: fn() },
      { label: 'Disabled', disabled: true, onClick: fn() },
    ],
  },
  play: async ({ canvas, args }) => {
    await open(canvas.getByRole('button'));
    const item = await findItem('Disabled');
    await expect(item).toHaveAttribute('aria-disabled', 'true');
    await expect(getComputedStyle(item).cursor).toBe('not-allowed');
    await userEvent.click(item);
    await expect(args.options[1].onClick).not.toHaveBeenCalled();
    await expect(screen.getByRole('menu')).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { label: 'Actions', disabled: true },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button');
    await expect(trigger).toBeDisabled();
    await expect(getComputedStyle(trigger).cursor).toBe('not-allowed');
    await userEvent.click(trigger);
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await expect(screen.queryByRole('menu')).toBeNull();
  },
};

export const AttributesAndClass: Story = {
  render: args => ({
    components: { DropdownButton },
    setup: () => ({ args }),
    template: '<DropdownButton v-bind="args" id="custom" aria-label="User actions" class="rounded-full" />',
  }),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'User actions' });
    await expect(trigger).toHaveAttribute('id', 'custom');
    await expect(trigger).toHaveClass('rounded-full');
    await expect(trigger).not.toHaveClass('rounded-lg');
  },
};
