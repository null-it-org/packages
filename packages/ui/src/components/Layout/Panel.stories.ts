import type { Meta, StoryObj } from '@storybook/vue3-vite';

import Panel from './Panel.vue';
import { BaseButton, DeleteButton } from '../Buttons';
import { expect, fn } from 'storybook/test';

type Args = {
  title?: string;
  content?: string;
  footer?: string;
  onApprove?: () => void;
};

const meta: Meta<Args> = {
  component: Panel,
  args: {
    title: 'Panel Title',
    content: 'This is the content of the panel.',
    footer: 'You can put a footer here',
  },
  render: args => ({
    components: { Panel },
    setup: () => ({ args }),
    template:
      '<Panel :title="args.title"><template #default>{{ args.content }}</template><template #footer>{{ args.footer }}</template></Panel>',
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Primary: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('heading', { name: 'Panel Title' })).toBeVisible();
    await expect(canvas.getByText(args.content!)).toBeVisible();
    await expect(canvas.getByText(args.footer!)).toBeVisible();
  },
};

export const WithActions: Story = {
  args: { onApprove: fn() },
  render: args => ({
    components: { Panel, BaseButton, DeleteButton },
    setup: () => ({ args }),
    template: `
      <Panel :title="args.title">
        <template #default>{{ args.content }}</template>
        <template #footer>
          <div class="flex justify-end gap-2 w-full">
            <BaseButton variant="positive" @click="args.onApprove">Approve</BaseButton>
            <DeleteButton>Delete</DeleteButton>
          </div>
        </template>
      </Panel>
    `,
  }),
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Approve' }));
    await expect(args.onApprove).toHaveBeenCalledOnce();
    await expect(canvas.getByRole('button', { name: 'Delete' })).toBeVisible();
  },
};

export const EqualHeightFooters: Story = {
  render: args => ({
    components: { Panel, BaseButton },
    setup: () => ({ args, heights: ['h-46', 'h-24', 'h-12'] }),
    template: `
      <div class="grid grid-cols-3 gap-2">
        <Panel v-for="height in heights" :key="height" :title="args.title">
          <template #default><div :class="height">{{ height }}</div></template>
          <template #footer>
            <div class="flex justify-end w-full"><BaseButton variant="positive">Approve</BaseButton></div>
          </template>
        </Panel>
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const tops = canvas.getAllByRole('button').map(button => button.getBoundingClientRect().top);
    await expect(tops).toHaveLength(3);
    await expect(new Set(tops).size).toBe(1);
  },
};

// Regression: without a default slot nothing grew, so the footer stuck to the title
export const FooterWithoutContent: Story = {
  render: () => ({
    components: { Panel },
    template: `
      <Panel title="No content" class="h-64" data-testid="panel">
        <template #footer><span data-testid="footer">Bottom</span></template>
      </Panel>
    `,
  }),
  play: async ({ canvas }) => {
    const panel = canvas.getByTestId('panel').getBoundingClientRect();
    const footer = canvas.getByTestId('footer').getBoundingClientRect();
    await expect(panel.bottom - footer.bottom).toBeLessThan(24);
  },
};

export const TitleSlot: Story = {
  render: () => ({
    components: { Panel },
    template: `
      <Panel title="Ignored">
        <template #title>Slotted <em>title</em></template>
        Body
      </Panel>
    `,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Slotted title' })).toBeVisible();
    await expect(canvas.queryByText('Ignored')).toBeNull();
  },
};

export const ContentOnly: Story = {
  render: () => ({
    components: { Panel },
    template: '<Panel data-testid="panel">Only content</Panel>',
  }),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('heading')).toBeNull();
    await expect(canvas.getByTestId('panel').children).toHaveLength(1);
  },
};

export const CustomClass: Story = {
  render: () => ({
    components: { Panel },
    template: '<Panel title="Custom" class="rounded-none py-8" data-testid="panel">Body</Panel>',
  }),
  play: async ({ canvas }) => {
    const panel = canvas.getByTestId('panel');
    await expect(panel).toHaveClass('rounded-none', 'py-8');
    await expect(panel).not.toHaveClass('rounded-md', 'py-4');
  },
};
