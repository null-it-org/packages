import type { Meta, StoryObj } from '@storybook/vue3-vite';

import SunCat from '@/assets/cat_in_the_sun.webp?inline';
import Chimney from '@/assets/cat_on_a_chimney.webp?inline';
import Thumbnail from '@/assets/cat_on_a_chimney_thumb.webp?inline';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { nextTick, ref } from 'vue';
import LightBox from './LightBox.vue';

const meta: Meta<typeof LightBox> = {
  component: LightBox,
  render: args => ({
    components: { LightBox },
    setup() {
      return { args, Thumbnail };
    },
    template: '<LightBox v-bind="args"><img :src="Thumbnail" alt="Open photo" /></LightBox>',
  }),
  args: {
    images: [{ src: Chimney, title: 'Cat on a Chimney' }],
  },
};

export default meta;
type Story = StoryObj<typeof LightBox>;
type LightBoxImages = { src: string; title: string }[];

function getOverlay(canvasElement: HTMLElement) {
  return within(getPopover(canvasElement)!);
}

function getPopover(canvasElement: HTMLElement): HTMLElement | null {
  // The overlay is teleported out of the canvas
  return within(canvasElement.ownerDocument.body).queryByTestId('light-box-popover');
}

async function open(canvasElement: HTMLElement): Promise<HTMLElement> {
  await userEvent.click(within(canvasElement).getByTestId('light-box-target'));
  return waitFor(async () => {
    const popover = getPopover(canvasElement);
    await expect(popover).toBeVisible();
    return popover!;
  });
}

async function expectClosed(canvasElement: HTMLElement): Promise<void> {
  await waitFor(() => expect(getPopover(canvasElement)).not.toBeInTheDocument());
}

async function expectImage(canvasElement: HTMLElement, image: LightBoxImages[number]): Promise<void> {
  // Re-query on every attempt: the library swaps elements out while loading and transitioning
  await waitFor(async () => {
    const popover = within(getPopover(canvasElement)!);
    await expect(popover.getByText(image.title)).toBeInTheDocument();
    await expect(popover.getByRole('img')).toHaveAttribute('src', image.src);
  });
}

async function close(canvasElement: HTMLElement): Promise<void> {
  await userEvent.click(getOverlay(canvasElement).getByLabelText('Close'));
  await expectClosed(canvasElement);
}

export const Primary: Story = {
  play: async ({ canvasElement, step, args }) => {
    await expect(getPopover(canvasElement)).not.toBeInTheDocument();
    await open(canvasElement);
    await expectImage(canvasElement, args.images[0]);

    await step('No navigation for a single image', async () => {
      const canvas = getOverlay(canvasElement);
      await expect(canvas.queryByLabelText('Next image')).not.toBeInTheDocument();
      await expect(canvas.queryByLabelText('Previous image')).not.toBeInTheDocument();
    });

    await step('Close with the button', async () => {
      await close(canvasElement);
    });

    await step('Close with Escape', async () => {
      await open(canvasElement);
      await userEvent.keyboard('{Escape}');
      await expectClosed(canvasElement);
    });

    await step('Close by clicking the backdrop', async () => {
      await userEvent.click(await open(canvasElement));
      await expectClosed(canvasElement);
    });
  },
};

export const ZoomAndRotate: Story = {
  play: async ({ canvasElement, step, args }) => {
    await open(canvasElement);
    await expectImage(canvasElement, args.images[0]);

    const click = (label: string) => userEvent.click(getOverlay(canvasElement).getByLabelText(label));
    const transform = () => within(getPopover(canvasElement)!).getByRole('img').parentElement!.style.transform;
    const scale = () => parseFloat(transform().match(/scale\(([\d.]+)\)/)![1]);
    const rotation = () => parseFloat(transform().match(/rotate\((-?[\d.]+)deg\)/)![1]);

    await step('Zoom', async () => {
      const original = scale();

      await click('Zoom in');
      await waitFor(() => expect(scale()).toBeGreaterThan(original));

      await click('Zoom out');
      await waitFor(() => expect(scale()).toBeCloseTo(original));

      await click('Zoom in');
      await click('Zoom in');
      await waitFor(() => expect(scale()).toBeGreaterThan(original));
      await click('Reset zoom');
      await waitFor(() => expect(scale()).toEqual(original));
    });

    await step('Rotate', async () => {
      await expect(rotation()).toEqual(0);
      for (const degrees of [90, 180, 270, 360]) {
        await click('Rotate right');
        await waitFor(() => expect(rotation()).toEqual(degrees));
      }
      for (const degrees of [270, 180, 90, 0]) {
        await click('Rotate left');
        await waitFor(() => expect(rotation()).toEqual(degrees));
      }
    });
  },
};

export const Multiple: Story = {
  args: {
    images: [
      { src: Chimney, title: 'Cat on a Chimney' },
      { src: SunCat, title: 'Cat in the Sun' },
    ],
  },
  play: async ({ canvasElement, step, args }) => {
    const [first, second] = args.images as [LightBoxImages[number], LightBoxImages[number]];
    await open(canvasElement);
    await expectImage(canvasElement, first);
    const canvas = getOverlay(canvasElement);

    await step('Buttons navigate and stop at both ends', async () => {
      await expect(canvas.getByLabelText('Previous image')).toHaveAttribute('aria-disabled', 'true');
      await expect(getComputedStyle(canvas.getByLabelText('Previous image')).cursor).toBe('not-allowed');

      await userEvent.click(canvas.getByLabelText('Next image'));
      await expectImage(canvasElement, second);
      await expect(canvas.getByLabelText('Next image')).toHaveAttribute('aria-disabled', 'true');

      await userEvent.click(canvas.getByLabelText('Next image'));
      await expectImage(canvasElement, second);

      await userEvent.click(canvas.getByLabelText('Previous image'));
      await expectImage(canvasElement, first);
    });

    await step('Arrow keys navigate', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expectImage(canvasElement, second);
      await userEvent.keyboard('{ArrowLeft}');
      await expectImage(canvasElement, first);
    });

    await step('Reopening starts at startIndex again', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expectImage(canvasElement, second);
      await close(canvasElement);
      await open(canvasElement);
      await expectImage(canvasElement, first);
    });
  },
};

export const StartIndex: Story = {
  args: {
    ...Multiple.args,
    startIndex: 1,
  },
  play: async ({ canvasElement, args }) => {
    await open(canvasElement);
    await expectImage(canvasElement, args.images[1]);
  },
};

export const KeyboardOpen: Story = {
  play: async ({ canvasElement, args }) => {
    const target = within(canvasElement).getByRole('button', { name: 'Open photo' });
    await expect(getComputedStyle(target).cursor).toBe('zoom-in');

    await userEvent.tab();
    await expect(target).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expectImage(canvasElement, args.images[0]);
  },
};

export const KeyboardControls: Story = {
  args: Multiple.args,
  play: async ({ canvasElement, step, args }) => {
    const [first, second] = args.images as [LightBoxImages[number], LightBoxImages[number]];
    const target = within(canvasElement).getByTestId('light-box-target');
    await open(canvasElement);
    await expectImage(canvasElement, first);

    const control = (label: string) => getOverlay(canvasElement).getByLabelText(label);
    // DOM order: navigation, close, toolbar
    const order = [
      'Zoom in',
      'Zoom out',
      'Reset zoom',
      'Rotate left',
      'Rotate right',
      'Previous image',
      'Next image',
      'Close',
    ];

    await step('Focus moves into the overlay', async () => {
      await waitFor(() => expect(control('Close')).toHaveFocus());
    });

    await step('Tab reaches every control and stays inside the overlay', async () => {
      for (const label of order) {
        await userEvent.tab();
        await expect(control(label)).toHaveFocus();
      }
      await userEvent.tab({ shift: true });
      await expect(control('Next image')).toHaveFocus();
    });

    await step('Focus cannot be moved behind the overlay', async () => {
      target.focus();
      await waitFor(() => expect(getPopover(canvasElement)!.contains(document.activeElement)).toBe(true));
    });

    await step('Controls are operated from the keyboard', async () => {
      control('Next image').focus();
      await userEvent.keyboard('{Enter}');
      await expectImage(canvasElement, second);
    });

    await step('Focus returns to the trigger on close', async () => {
      control('Close').focus();
      await userEvent.keyboard('{Enter}');
      await expectClosed(canvasElement);
      await waitFor(() => expect(target).toHaveFocus());
    });
  },
};

export const TransformedAncestor: Story = {
  decorators: [
    () => ({ template: '<div style="transform: translateZ(0); width: 120px; overflow: hidden"><story /></div>' }),
  ],
  play: async ({ canvasElement }) => {
    const popover = await open(canvasElement);
    await expect(canvasElement).not.toContainElement(popover);
    await expect(popover.getBoundingClientRect().width).toBe(document.documentElement.clientWidth);
  },
};

export const NoImages: Story = {
  args: {
    images: [],
  },
  play: async ({ canvasElement }) => {
    const target = within(canvasElement).getByTestId('light-box-target');
    await expect(target).toBeDisabled();
    await expect(getComputedStyle(target).cursor).toBe('not-allowed');

    target.click();
    await nextTick();
    await expect(getPopover(canvasElement)).not.toBeInTheDocument();
  },
};

// Regression: images and startIndex were only read once, on mount
const reactiveImages = ref<LightBoxImages>([]);
const reactiveStartIndex = ref(0);

export const ReactiveProps: Story = {
  render: () => ({
    components: { LightBox },
    setup() {
      reactiveImages.value = [{ src: Chimney, title: 'Cat on a Chimney' }];
      reactiveStartIndex.value = 0;
      return { reactiveImages, reactiveStartIndex, Thumbnail };
    },
    template:
      '<LightBox :images="reactiveImages" :start-index="reactiveStartIndex">' +
      ' <img :src="Thumbnail" alt="Open photo" />' +
      '</LightBox>',
  }),
  play: async ({ canvasElement }) => {
    await open(canvasElement);
    await expectImage(canvasElement, reactiveImages.value[0]);
    await close(canvasElement);

    reactiveImages.value = [
      { src: Chimney, title: 'Replaced first' },
      { src: SunCat, title: 'Replaced second' },
    ];
    reactiveStartIndex.value = 1;
    await nextTick();

    await open(canvasElement);
    await expectImage(canvasElement, reactiveImages.value[1]);
  },
};

export const CustomClass: Story = {
  args: {
    class: 'rounded-xl border p-2',
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByTestId('light-box')).toHaveClass('rounded-xl', 'border', 'p-2');
  },
};
