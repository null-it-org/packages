import type { Meta, StoryObj } from '@storybook/vue3-vite';

import SliderInput from './SliderInput.vue';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

const value = ref<number[]>();
const onValueCommit = fn();

const meta: Meta<typeof SliderInput> = {
  component: SliderInput,
  render: args => ({
    components: { SliderInput },
    setup() {
      return { args, value, onValueCommit };
    },
    template: '<SliderInput v-bind="args" v-model="value" @value-commit="onValueCommit" />',
  }),
  args: {
    label: 'Label',
    required: true,
    min: 0,
    max: 25,
  },
  beforeEach: () => {
    value.value = [5];
    onValueCommit.mockClear();
  },
};

export default meta;
type Story = StoryObj<typeof SliderInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const thumb = canvas.getByRole('slider', { name: 'Label' });
    await expect(thumb.id).toMatch(/^input-.+/);
    await expect(thumb).toHaveAttribute('aria-invalid', 'false');
    await expect(thumb).not.toHaveAttribute('aria-required');
    await expect(thumb).toHaveAttribute('aria-valuenow', '5');
    await expect(thumb).toHaveAttribute('aria-valuemin', '0');
    await expect(thumb).toHaveAttribute('aria-valuemax', '25');
    await expect(getComputedStyle(thumb).cursor).toBe('grab');
    await expect(getComputedStyle(canvas.getByTestId('slider-input-input')).cursor).toBe('pointer');
    await expect(canvas.getByTestId('slider-input-wrapper').getBoundingClientRect().height).toEqual(36);
    await expect(canvas.getByTestId('slider-input-value')).toHaveTextContent('5');
  },
};

export const Keyboard: Story = {
  play: async ({ canvas }) => {
    const thumb = canvas.getByRole('slider');
    await userEvent.tab();
    await expect(thumb).toHaveFocus();
    for (const [key, expected] of [
      ['{ArrowRight}', 6],
      ['{ArrowUp}', 7],
      ['{ArrowLeft}', 6],
      ['{ArrowDown}', 5],
      ['{PageUp}', 15],
      ['{PageDown}', 5],
      ['{End}', 25],
      ['{ArrowRight}', 25],
      ['{Home}', 0],
      ['{ArrowLeft}', 0],
    ] as const) {
      await userEvent.keyboard(key);
      await waitFor(() => expect(value.value).toEqual([expected]));
      await waitFor(() => expect(thumb).toHaveAttribute('aria-valuenow', String(expected)));
    }

    await expect(canvas.getByTestId('slider-input-value')).toHaveTextContent('0');
  },
};

export const ValueCommit: Story = {
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(onValueCommit).toHaveBeenCalledWith([6]));
  },
};

export const Step: Story = {
  args: { step: 0.5, max: 6 },
  play: async () => {
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(value.value).toEqual([5.5]));
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    await waitFor(() => expect(value.value).toEqual([6]));
  },
};

export const Pointer: Story = {
  play: async ({ canvas }) => {
    const slider = canvas.getByTestId('slider-input-input');
    // Reka captures the pointer, which the browser refuses for synthetic events
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'setPointerCapture')!;
    Object.defineProperty(Element.prototype, 'setPointerCapture', { ...original, value: () => {} });
    try {
      const { right, top, height } = slider.getBoundingClientRect();
      slider.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, clientX: right, clientY: top + height / 2 }),
      );
      await waitFor(() => expect(value.value).toEqual([25]));
    } finally {
      Object.defineProperty(Element.prototype, 'setPointerCapture', original);
    }
  },
};

export const ExternalValue: Story = {
  play: async ({ canvas }) => {
    value.value = [17];
    await waitFor(() => expect(canvas.getByRole('slider')).toHaveAttribute('aria-valuenow', '17'));
    await expect(canvas.getByTestId('slider-input-value')).toHaveTextContent('17');
  },
};

export const NoValue: Story = {
  args: { min: 3 },
  beforeEach: () => {
    value.value = undefined;
  },
  play: async ({ canvas }) => {
    const thumb = canvas.getByRole('slider', { name: 'Label' });
    await expect(thumb).toHaveAttribute('aria-valuenow', '3');
    await expect(value.value).toBeUndefined();
    thumb.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(value.value).toEqual([4]));
  },
};

export const Range: Story = {
  beforeEach: () => {
    value.value = [5, 20];
  },
  play: async ({ canvas }) => {
    const minimum = canvas.getByRole('slider', { name: 'Label: minimum' });
    const maximum = canvas.getByRole('slider', { name: 'Label: maximum' });
    await expect(minimum.id).toMatch(/^input-.+/);
    await expect(maximum).not.toHaveAttribute('id');
    await expect(canvas.getAllByTestId('slider-input-value')).toHaveLength(2);

    await userEvent.tab();
    await expect(minimum).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(value.value).toEqual([6, 20]));
    await userEvent.tab();
    await expect(maximum).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(value.value).toEqual([6, 19]));
  },
};

export const MinStepsBetweenThumbs: Story = {
  args: { minStepsBetweenThumbs: 3 },
  beforeEach: () => {
    value.value = [10, 13];
  },
  play: async ({ canvas }) => {
    canvas.getByRole('slider', { name: 'Label: minimum' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value).toEqual([10, 13]);
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(value.value).toEqual([9, 13]));
  },
};

export const ThreeThumbs: Story = {
  beforeEach: () => {
    value.value = [5, 12, 20];
  },
  play: async ({ canvas }) => {
    for (let i = 1; i <= 3; i++) {
      await expect(canvas.getByRole('slider', { name: `Label: value ${i} of 3` })).toBeVisible();
    }
  },
};

export const LabelClick: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByTestId('form-label-label'));
    await expect(canvas.getByRole('slider')).toHaveFocus();
  },
};

export const HideValue: Story = {
  args: { hideValue: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('slider-input-value')).not.toBeInTheDocument();
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const thumb = canvas.getByRole('slider');
    await expect(thumb).toHaveAttribute('aria-invalid', 'true');
    await expect(thumb).toHaveAccessibleDescription('This is an error message');
    await expect(canvas.getByTestId('validation-error')).toHaveAttribute('id', `${thumb.id}-error`);
  },
};

export const Description: Story = {
  args: { description: 'This is a description message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('slider')).toHaveAccessibleDescription('This is a description message');
    await expect(canvas.getByRole('button', { name: 'More information about Label' })).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const thumb = canvas.getByRole('slider', { name: 'Label' });
    await expect(thumb).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.getByTestId('slider-input-value')).toHaveAttribute('aria-disabled', 'true');
    await expect(getComputedStyle(thumb).cursor).toBe('not-allowed');
    await expect(getComputedStyle(canvas.getByTestId('slider-input-input')).cursor).toBe('not-allowed');
    await expect(canvas.getByTestId('form-label-label')).toHaveClass('cursor-not-allowed');
    await userEvent.tab();
    await expect(thumb).not.toHaveFocus();
    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 50));
    await expect(value.value).toEqual([5]);
    await expect(onValueCommit).not.toHaveBeenCalled();
  },
};

export const Full: Story = {
  args: { description: 'This is a description message', error: 'This is an error message' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('slider')).toHaveAccessibleDescription(
      'This is a description message This is an error message',
    );
  },
};

export const NoLabel: Story = {
  render: () => ({
    components: { SliderInput },
    template: `
      <div>
        <SliderInput aria-label="Volume" :model-value="[40]" />
        <SliderInput aria-label="Price" :model-value="[10, 90]" />
      </div>`,
  }),
  play: async ({ canvas }) => {
    await expect(canvas.queryByTestId('form-label-label')).not.toBeInTheDocument();
    await expect(canvas.getByRole('slider', { name: 'Volume' })).toBeVisible();
    await expect(canvas.getByRole('slider', { name: 'Price: minimum' })).toBeVisible();
    await expect(canvas.getByRole('slider', { name: 'Price: maximum' })).toBeVisible();
  },
};

const onFocus = fn();
/** Regression test: attributes and listeners of the caller end up on the thumb, `class` on the root. */
export const Attributes: Story = {
  render: () => ({
    components: { SliderInput },
    setup: () => ({ onFocus }),
    template: '<SliderInput id="volume" class="px-4" label="Volume" data-custom="yes" @focus="onFocus" />',
  }),
  play: async ({ canvas }) => {
    onFocus.mockClear();
    const thumb = canvas.getByRole('slider', { name: 'Volume' });
    await expect(thumb).toHaveAttribute('id', 'volume');
    await expect(thumb).toHaveAttribute('data-custom', 'yes');
    await expect(thumb).not.toHaveClass('px-4');

    const root = canvas.getByTestId('slider-input');
    await expect(root).toHaveClass('px-4');
    await expect(root).not.toHaveAttribute('data-custom');

    thumb.focus();
    await expect(onFocus).toHaveBeenCalled();
  },
};

export const NativeForm: Story = {
  render: () => ({
    components: { SliderInput },
    template: '<form><SliderInput label="Volume" name="volume" :model-value="[30]" /></form>',
  }),
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form')!;
    await waitFor(() => expect([...new FormData(form).values()]).toEqual(['30']));
  },
};
