import type { Meta, StoryContext, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { toast, Toaster, type ToasterProps } from '.';
import { BaseButton } from '../Buttons';

// Documentation: https://www.shadcn-vue.com/docs/components/sonner and https://vue-sonner.vercel.app/
const meta = {
  component: Toaster,
  argTypes: {
    duration: {
      description: 'How long toasts stay visible in ms',
    },
    richColors: {
      description: 'Whether to use colour-coded toasts for success / error / warning etc.',
    },
  },
  args: {
    duration: 60_000,
    richColors: true,
  },
  // Toast state is global to vue-sonner, so it would otherwise leak between stories
  beforeEach: () => {
    const dismissAll = () => toast.getToasts().forEach(({ id }) => toast.dismiss(id));
    dismissAll();
    return dismissAll;
  },
} satisfies Meta<ToasterProps>;

export default meta;
type Story = StoryObj<ToasterProps>;

function withTrigger(fire: () => unknown): Story['render'] {
  return args => ({
    components: { Toaster, BaseButton },
    setup: () => ({ args, fire }),
    template:
      '<div class="min-h-48"><Toaster v-bind="args" />' +
      '<BaseButton icon="mdi:bell-outline" @click="fire">Notify me</BaseButton></div>',
  });
}

async function trigger({ canvas }: Pick<StoryContext, 'canvas'>, text: string): Promise<HTMLElement> {
  await userEvent.click(canvas.getByRole('button', { name: 'Notify me' }));
  const title = await canvas.findByText(text);
  const item = title.closest<HTMLElement>('li[data-sonner-toast]');
  await waitFor(() => expect(item).toBeVisible());
  return item!;
}

export const Primary: Story = {
  args: { duration: 5000 },
  render: withTrigger(() =>
    toast('You clicked a button!', {
      description: 'You managed to click the button!',
      action: { label: 'Woohooo!', onClick: () => toast.success('Wooo') },
    }),
  ),
  play: async context => {
    const item = await trigger(context, 'You clicked a button!');
    await expect(within(item).getByText('You managed to click the button!')).toBeVisible();

    await userEvent.click(within(item).getByRole('button', { name: 'Woohooo!' }));
    await waitFor(() => expect(context.canvas.getByText('Wooo')).toBeVisible());
  },
};

function typeStory(type: 'success' | 'info' | 'warning' | 'error' | 'loading', icon: string): Story {
  const message = `This is a ${type} toast`;
  return {
    render: withTrigger(() => toast[type](message)),
    play: async context => {
      const item = await trigger(context, message);
      await expect(item).toHaveAttribute('data-type', type);
      await expect(item).toHaveAttribute('data-rich-colors', 'true');
      await expect(item.querySelector(`svg[data-icon="mdi:${icon}"]`)).toBeInTheDocument();
    },
  };
}

export const Success = typeStory('success', 'check-circle-outline');
export const Info = typeStory('info', 'information-outline');
export const Warning = typeStory('warning', 'alert-outline');
export const Error = typeStory('error', 'alert-octagon-outline');
export const Loading = typeStory('loading', 'loading');

export const AllTypes: Story = {
  args: { expand: true, visibleToasts: 5 },
  render: args => ({
    components: { Toaster, BaseButton },
    setup: () => ({
      args,
      fire: () => {
        toast.success('Saved');
        toast.info('For your information');
        toast.warning('Be careful');
        toast.error('Something went wrong');
        toast('A plain message');
      },
    }),
    template:
      '<div class="min-h-96 min-w-96"><Toaster v-bind="args" />' +
      '<BaseButton icon="mdi:bell-outline" @click="fire">Notify me</BaseButton></div>',
  }),
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notify me' }));
    await waitFor(() => expect(canvasElement.querySelectorAll('li[data-sonner-toast]')).toHaveLength(5));
  },
};

export const WithoutRichColors: Story = {
  args: { richColors: false },
  render: withTrigger(() => toast.error('Plain error')),
  play: async context => {
    const item = await trigger(context, 'Plain error');
    await expect(item).toHaveAttribute('data-rich-colors', 'false');
  },
};

export const ThemeTokens: Story = {
  args: {
    richColors: false,
    style: { '--popover': 'rgb(1, 2, 3)', '--popover-foreground': 'rgb(250, 251, 252)' },
  },
  render: withTrigger(() => toast('Themed')),
  play: async ({ canvasElement, canvas }) => {
    await trigger({ canvas }, 'Themed');
    const toaster = canvasElement.querySelector<HTMLElement>('[data-sonner-toaster]')!;
    await expect(toaster.style.getPropertyValue('--normal-bg')).toBe('var(--popover)');
    await expect(toaster.style.getPropertyValue('--normal-text')).toBe('var(--popover-foreground)');
    await expect(toaster.style.getPropertyValue('--normal-border')).toBe('var(--border)');
    await expect(toaster.style.getPropertyValue('--border-radius')).toBe('var(--radius)');
  },
};

export const CallerClassAndToastOptions: Story = {
  args: { class: 'my-toaster', toastOptions: { class: 'my-toast' } },
  render: withTrigger(() => toast('Configured')),
  play: async context => {
    const item = await trigger(context, 'Configured');
    await expect(item).toHaveClass('my-toast');
    const toaster = item.closest('[data-sonner-toaster]');
    await expect(toaster).toHaveClass('toaster', 'group', 'my-toaster');
  },
};

export const CloseButton: Story = {
  args: { closeButton: true },
  render: withTrigger(() => toast('Close me')),
  play: async context => {
    const item = await trigger(context, 'Close me');
    const close = within(item).getByRole('button', { name: /close/i });
    await expect(getComputedStyle(close).cursor).toBe('pointer');
    await expect(close.querySelector('svg[data-icon="mdi:close"]')).toBeInTheDocument();

    await userEvent.click(close);
    await waitFor(() => expect(context.canvas.queryByText('Close me')).not.toBeInTheDocument());
  },
};

export const KeyboardDismissal: Story = {
  args: { closeButton: true },
  render: withTrigger(() => toast('Close me with the keyboard')),
  play: async context => {
    const item = await trigger(context, 'Close me with the keyboard');
    within(item).getByRole('button', { name: /close/i }).focus();

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(context.canvas.queryByText('Close me with the keyboard')).not.toBeInTheDocument());
  },
};

export const NotDismissible: Story = {
  args: { closeButton: true },
  render: withTrigger(() => toast('Stay here', { dismissible: false })),
  play: async context => {
    const item = await trigger(context, 'Stay here');
    await expect(item).toHaveAttribute('data-dismissible', 'false');

    // vue-sonner still renders the close button, but it must not remove the toast
    await userEvent.click(within(item).getByRole('button', { name: /close/i }));
    await new Promise(resolve => setTimeout(resolve, 500));
    await expect(item).toBeInTheDocument();
    await expect(item).toHaveAttribute('data-removed', 'false');
  },
};

export const AutoClose: Story = {
  args: { duration: 300 },
  render: withTrigger(() => toast('Gone soon')),
  play: async context => {
    await trigger(context, 'Gone soon');
    await waitFor(() => expect(context.canvas.queryByText('Gone soon')).not.toBeInTheDocument(), { timeout: 3000 });
  },
};

export const ProgrammaticDismissal: Story = {
  render: withTrigger(() => toast('Dismissed by code', { id: 'programmatic' })),
  play: async context => {
    await trigger(context, 'Dismissed by code');
    toast.dismiss('programmatic');
    await waitFor(() => expect(context.canvas.queryByText('Dismissed by code')).not.toBeInTheDocument());
  },
};

const onAction = fn();

export const ActionButton: Story = {
  render: withTrigger(() => toast('File deleted', { action: { label: 'Undo', onClick: onAction } })),
  play: async context => {
    onAction.mockClear();
    const item = await trigger(context, 'File deleted');
    const button = within(item).getByRole('button', { name: 'Undo' });
    await expect(getComputedStyle(button).cursor).toBe('pointer');

    await userEvent.click(button);
    await expect(onAction).toHaveBeenCalledOnce();
    await waitFor(() => expect(context.canvas.queryByText('File deleted')).not.toBeInTheDocument());
  },
};

const onPreventedAction = fn((event: MouseEvent) => event.preventDefault());

export const ActionKeepsToastOpen: Story = {
  render: withTrigger(() => toast('Upload failed', { action: { label: 'Retry', onClick: onPreventedAction } })),
  play: async context => {
    onPreventedAction.mockClear();
    const item = await trigger(context, 'Upload failed');

    await userEvent.click(within(item).getByRole('button', { name: 'Retry' }));
    await expect(onPreventedAction).toHaveBeenCalledOnce();
    await new Promise(resolve => setTimeout(resolve, 500));
    await expect(item).toBeInTheDocument();
    await expect(item).toHaveAttribute('data-removed', 'false');
  },
};

const onCancel = fn();

export const CancelButton: Story = {
  render: withTrigger(() => toast('Publish changes?', { cancel: { label: 'Not now', onClick: onCancel } })),
  play: async context => {
    onCancel.mockClear();
    const item = await trigger(context, 'Publish changes?');
    const button = within(item).getByRole('button', { name: 'Not now' });
    await expect(getComputedStyle(button).cursor).toBe('pointer');

    await userEvent.click(button);
    await expect(onCancel).toHaveBeenCalledOnce();
    await waitFor(() => expect(context.canvas.queryByText('Publish changes?')).not.toBeInTheDocument());
  },
};

let settle: { resolve: () => void; reject: () => void };

function promiseToast(): void {
  toast.promise(
    new Promise<void>((resolve, reject) => {
      settle = { resolve, reject };
    }),
    { loading: 'Saving...', success: 'All saved', error: 'Could not save' },
  );
}

export const PromiseResolves: Story = {
  render: withTrigger(promiseToast),
  play: async context => {
    const item = await trigger(context, 'Saving...');
    await expect(item).toHaveAttribute('data-type', 'loading');
    settle.resolve();
    await waitFor(() => expect(within(item).getByText('All saved')).toBeVisible());
    await expect(item).toHaveAttribute('data-type', 'success');
  },
};

export const PromiseRejects: Story = {
  render: withTrigger(promiseToast),
  play: async context => {
    const item = await trigger(context, 'Saving...');
    settle.reject();
    await waitFor(() => expect(within(item).getByText('Could not save')).toBeVisible());
    await expect(item).toHaveAttribute('data-type', 'error');
  },
};
