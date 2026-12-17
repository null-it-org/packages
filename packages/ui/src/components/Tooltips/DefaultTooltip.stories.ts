import type { Meta, StoryObj } from '@storybook/vue3-vite';

import DefaultTooltip from './DefaultTooltip.vue';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { ref } from 'vue';

const meta: Meta<typeof DefaultTooltip> = {
  component: DefaultTooltip,
  render: args => ({
    components: { DefaultTooltip },
    setup() {
      return { args };
    },
    template:
      '<div class="flex flex-col items-center gap-16 px-40 py-16">' +
      ' <DefaultTooltip v-bind="args">Hover me</DefaultTooltip>' +
      ' <button type="button" class="text-sm text-slate-500">Outside</button>' +
      '</div>',
  }),
  args: {
    content: 'Additional information',
  },
};

export default meta;
type Story = StoryObj<typeof DefaultTooltip>;

// The content is portalled to the body, so it's not inside the canvas
const content = () => screen.queryByTestId('default-tooltip-content');
const expectOpen = () => waitFor(() => expect(content()).toBeVisible());
const expectClosed = () => waitFor(() => expect(content()).not.toBeInTheDocument());
// reka-ui closes a hovered tooltip on the first pointer move outside the grace area between trigger and content
const moveAway = () =>
  document.body.dispatchEvent(new PointerEvent('pointermove', { clientX: 5000, clientY: 5000, bubbles: true }));
const settle = () => new Promise(resolve => setTimeout(resolve, 150));

export const Primary: Story = {
  play: async ({ canvas, args }) => {
    const trigger = canvas.getByRole('button', { name: 'Hover me' });
    await expect(trigger).toHaveAttribute('type', 'button');
    await expect(trigger).toHaveClass('cursor-pointer', 'underline');
    await expect(content()).not.toBeInTheDocument();

    await userEvent.hover(trigger);
    await expectOpen();
    await expect(content()).toHaveTextContent(args.content);

    const tooltip = screen.getByRole('tooltip', { hidden: true });
    await expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    await expect(trigger).toHaveAccessibleDescription(args.content);
  },
};

export const ClosesOnPointerLeave: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByText('Hover me');
    await userEvent.hover(trigger);
    await expectOpen();

    await userEvent.unhover(trigger);
    await waitFor(async () => {
      moveAway();
      await expect(content()).not.toBeInTheDocument();
    });
  },
};

export const KeyboardFocus: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByText('Hover me')).toHaveFocus();
    await expectOpen();

    await userEvent.tab();
    await expect(canvas.getByText('Outside')).toHaveFocus();
    await expectClosed();
  },
};

export const EscapeDismisses: Story = {
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expectOpen();

    await userEvent.keyboard('{Escape}');
    await expectClosed();
    await expect(canvas.getByText('Hover me')).toHaveFocus();
  },
};

/** Touch screens have no hover, so a click opens a hover tooltip too and doesn't close it again. */
export const ClickOpensHoverTooltip: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByText('Hover me');
    trigger.click();
    await expectOpen();

    trigger.click();
    await settle();
    await expect(content()).toBeVisible();

    await userEvent.click(canvas.getByText('Outside'));
    await expectClosed();
  },
};

export const ContentSlot: Story = {
  args: { content: undefined },
  render: args => ({
    components: { DefaultTooltip },
    setup() {
      return { args };
    },
    template:
      '<div class="p-24">' +
      ' <DefaultTooltip v-bind="args" content-class="text-left">' +
      '  Ingredients' +
      '  <template #content><ul class="list-disc pl-4"><li>Flour</li><li>Water</li></ul></template>' +
      ' </DefaultTooltip>' +
      '</div>',
  }),
  play: async ({ canvas }) => {
    await userEvent.hover(canvas.getByText('Ingredients'));
    await expectOpen();
    await expect(within(content()!).getAllByRole('listitem')).toHaveLength(2);
    await expect(content()).toHaveClass('text-left');
  },
};

export const NoUnderline: Story = {
  args: { underline: false },
  play: async ({ canvas }) => {
    const trigger = canvas.getByText('Hover me');
    await expect(trigger).not.toHaveClass('underline');
    await expect(trigger).toHaveClass('cursor-pointer');
    await userEvent.hover(trigger);
    await expectOpen();
  },
};

export const DifferentPlacement: Story = {
  args: { placement: 'right' },
  play: async ({ canvas }) => {
    await userEvent.hover(canvas.getByText('Hover me'));
    await expectOpen();
    await expect(content()).toHaveAttribute('data-side', 'right');
  },
};

export const AlignedPlacement: Story = {
  args: { placement: 'bottom-start' },
  play: async ({ canvas }) => {
    await userEvent.hover(canvas.getByText('Hover me'));
    await expectOpen();
    await waitFor(() => expect(content()).toHaveAttribute('data-side', 'bottom'));
    await expect(content()).toHaveAttribute('data-align', 'start');
  },
};

export const AutoPlacement: Story = {
  args: { placement: 'auto-end' },
  play: async ({ canvas }) => {
    await userEvent.hover(canvas.getByText('Hover me'));
    await expectOpen();
    await expect(content()).toHaveAttribute('data-align', 'end');
  },
};

export const ClickToToggle: Story = {
  args: { showOnHover: false },
  play: async ({ canvas }) => {
    const trigger = canvas.getByText('Hover me');
    await userEvent.hover(trigger);
    await settle();
    await expect(content()).not.toBeInTheDocument();

    await userEvent.click(trigger);
    await expectOpen();
    await userEvent.unhover(trigger);
    moveAway();
    await settle();
    await expect(content()).toBeVisible();

    await userEvent.click(trigger);
    await expectClosed();

    await userEvent.click(trigger);
    await expectOpen();
    // The outside listener is registered in a timeout after opening
    await settle();
    await userEvent.click(canvas.getByText('Outside'));
    await expectClosed();
  },
};

export const ClickToToggleWithKeyboard: Story = {
  args: { showOnHover: false },
  play: async () => {
    await userEvent.tab();
    await settle();
    await expect(content()).not.toBeInTheDocument();

    await userEvent.keyboard('{Enter}');
    await expectOpen();

    await settle();
    await userEvent.keyboard('{Escape}');
    await expectClosed();

    await userEvent.keyboard(' ');
    await expectOpen();
  },
};

export const DisableClickAway: Story = {
  args: { showOnHover: false, disableClickAway: true },
  play: async ({ canvas }) => {
    const trigger = canvas.getByText('Hover me');
    await userEvent.click(trigger);
    await expectOpen();

    await settle();
    await userEvent.click(canvas.getByText('Outside'));
    await settle();
    await expect(content()).toBeVisible();

    await userEvent.click(trigger);
    await expectClosed();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const trigger = canvas.getByText('Hover me');
    await expect(trigger).toHaveClass('cursor-default');
    await userEvent.hover(trigger);
    await userEvent.click(trigger);
    await settle();
    await expect(content()).not.toBeInTheDocument();
  },
};

export const WithoutContent: Story = {
  args: { content: undefined },
  play: async ({ canvas }) => {
    const trigger = canvas.getByText('Hover me');
    await userEvent.hover(trigger);
    await userEvent.click(trigger);
    await settle();
    await expect(content()).not.toBeInTheDocument();
  },
};

export const Shown: Story = {
  args: { 'show': true, 'onUpdate:show': fn() },
  play: async ({ args }) => {
    await expectOpen();
    await settle();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(args['onUpdate:show']).toHaveBeenCalledWith(false));
    // Controlled: it stays open until the parent changes `show`
    await expect(content()).toBeVisible();
  },
};

export const VModelShow: Story = {
  render: args => ({
    components: { DefaultTooltip },
    setup() {
      const show = ref(false);
      return { args, show };
    },
    template:
      '<div class="flex flex-col items-center gap-16 px-40 py-16">' +
      ' <DefaultTooltip v-bind="args" v-model:show="show">Hover me</DefaultTooltip>' +
      ' <output>{{ show ? "open" : "closed" }}</output>' +
      '</div>',
  }),
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expectOpen();
    await expect(canvas.getByRole('status')).toHaveTextContent('open');

    await userEvent.keyboard('{Escape}');
    await expectClosed();
    await expect(canvas.getByRole('status')).toHaveTextContent('closed');
  },
};

/** With `as-child` the slotted element is the trigger, so there is no extra button or tab stop. */
export const AsChild: Story = {
  render: args => ({
    components: { DefaultTooltip },
    setup() {
      return { args };
    },
    template:
      '<div class="p-24">' +
      ' <DefaultTooltip v-bind="args" as-child>' +
      '  <a href="#details" class="cursor-pointer text-sm underline">Details</a>' +
      ' </DefaultTooltip>' +
      '</div>',
  }),
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    const link = canvas.getByRole('link', { name: 'Details' });
    await expect(link).not.toHaveAttribute('type');

    await userEvent.tab();
    await expect(link).toHaveFocus();
    await expectOpen();
  },
};

export const AttributesAndClass: Story = {
  render: args => ({
    components: { DefaultTooltip },
    setup() {
      return { args };
    },
    template:
      '<DefaultTooltip v-bind="args" class="text-blue-600" aria-label="More information" data-testid="trigger">' +
      ' <span aria-hidden="true">(?)</span>' +
      '</DefaultTooltip>',
  }),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'More information' });
    await expect(trigger).toHaveAttribute('data-testid', 'trigger');
    await expect(trigger).toHaveClass('text-blue-600', 'cursor-pointer');
  },
};
