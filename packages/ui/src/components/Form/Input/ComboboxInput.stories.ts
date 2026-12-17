import type { Meta, StoryObj } from '@storybook/vue3-vite';

import ComboboxInput, { type ComboboxInputValue } from './ComboboxInput.vue';
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

const value = ref<ComboboxInputValue>(null);
const search = ref('');

const one = { label: 'Option 1', value: '1' };
const two = { label: 'Option 2', value: '2' };
const three = { label: 'Option 3', value: '3' };
const options = [one, two, three];

/** The list is portalled out of the canvas, and everything outside of it is hidden while it is open */
async function open(trigger: HTMLElement) {
  await userEvent.click(trigger);
  const list = await screen.findByRole('listbox');
  await waitFor(() => expect(list).toBeVisible());
  return list;
}

/** reka-ui highlights the first option a frame or two after opening, which would undo a key press that is faster */
const settled = () => new Promise(resolve => setTimeout(resolve, 150));

const closed = () => waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
const option = (name: string) => screen.findByRole('option', { name });
const highlighted = (name: string) =>
  waitFor(() =>
    expect(
      screen.queryAllByRole('option').map(el => `${el.textContent?.trim()}:${el.hasAttribute('data-highlighted')}`),
      name,
    ).toContain(`${name}:true`),
  );

const meta: Meta<typeof ComboboxInput> = {
  component: ComboboxInput,
  render: args => ({
    components: { ComboboxInput },
    setup() {
      return { args, value, search };
    },
    template: '<ComboboxInput v-bind="args" v-model="value" v-model:search="search" />',
  }),
  args: {
    label: 'Label',
    description: 'Description',
    required: true,
    options,
  },
  beforeEach: () => {
    value.value = null;
    search.value = '';
  },
};

export default meta;
type Story = StoryObj<typeof ComboboxInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: /^Label.*Select an option$/ });
    await expect(trigger.id).toMatch(/^input-.+/);
    await expect(trigger).toHaveAttribute('aria-invalid', 'false');
    await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).not.toHaveAttribute('aria-required');
    await expect(trigger.getBoundingClientRect().height).toBe(36);
    await expect(getComputedStyle(trigger).cursor).toBe('pointer');
    await expect(canvas.queryByRole('button', { name: 'Clear Label' })).not.toBeInTheDocument();

    const list = await open(trigger);
    await expect(list).toHaveAccessibleName('Label');
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Search Label' })).toHaveFocus());
    const item = await option('Option 2');
    await expect(getComputedStyle(item).cursor).toBe('pointer');

    await userEvent.click(item);
    await closed();
    await expect(value.value).toEqual(two);
    await expect(trigger).toHaveTextContent('Option 2');
    await expect(trigger).toHaveAccessibleName(/^Label.*Option 2$/);
  },
};

export const ReselectKeepsValue: Story = {
  beforeEach: () => {
    value.value = two;
  },
  play: async ({ canvas }) => {
    await open(canvas.getByTestId('combobox-input-trigger'));
    const item = await option('Option 2');
    await expect(item).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(item);
    await closed();
    await expect(value.value).toEqual(two);
  },
};

export const Filtering: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await open(trigger);
    const input = await screen.findByRole('combobox', { name: 'Search Label' });
    await waitFor(() => expect(input).toHaveFocus());

    await userEvent.type(input, 'ION 3');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    await expect(screen.getByRole('option')).toHaveTextContent('Option 3');
    await expect(search.value).toBe('ION 3');

    await userEvent.clear(input);
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));

    await userEvent.type(input, 'nothing matches this');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('No results'));
    await expect(screen.queryAllByRole('option')).toHaveLength(0);

    // The search term does not survive closing the list
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(search.value).toBe('');
    await open(trigger);
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
  },
};

export const KeyboardNavigation: Story = {
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    const input = await screen.findByRole('combobox', { name: 'Search Label' });
    await waitFor(() => expect(input).toHaveFocus());

    await highlighted('Option 1');
    await settled();
    await userEvent.keyboard('{ArrowDown}');
    await highlighted('Option 2');
    await userEvent.keyboard('{ArrowDown}');
    await highlighted('Option 3');
    await userEvent.keyboard('{ArrowUp}');
    await highlighted('Option 2');
    await userEvent.keyboard('{Enter}');

    await closed();
    await expect(value.value).toEqual(two);
    await waitFor(() => expect(trigger).toHaveFocus());

    // Enter opens it again, Escape closes it without changing the value
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(value.value).toEqual(two);
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const FilterThenEnter: Story = {
  play: async ({ canvas }) => {
    await open(canvas.getByTestId('combobox-input-trigger'));
    const input = await screen.findByRole('combobox', { name: 'Search Label' });
    await waitFor(() => expect(input).toHaveFocus());
    await userEvent.type(input, '3');
    await highlighted('Option 3');
    await userEvent.keyboard('{Enter}');
    await closed();
    await expect(value.value).toEqual(three);
  },
};

export const WithoutFiltering: Story = {
  args: { allowFiltering: false },
  play: async ({ canvas }) => {
    await open(canvas.getByTestId('combobox-input-trigger'));
    const input = await screen.findByTestId('combobox-input-search');
    await expect(input).toHaveAttribute('readonly');
    await expect(input.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    await waitFor(() => expect(input).toHaveFocus());

    await highlighted('Option 1');
    await settled();
    await userEvent.keyboard('{ArrowDown}');
    await highlighted('Option 2');
    await userEvent.keyboard('{Enter}');
    await closed();
    await expect(value.value).toEqual(two);
  },
};

export const Clearing: Story = {
  beforeEach: () => {
    value.value = two;
  },
  play: async ({ canvas }) => {
    const clear = canvas.getByRole('button', { name: 'Clear Label' });
    await expect(getComputedStyle(clear).cursor).toBe('pointer');
    await userEvent.click(clear);

    await expect(value.value).toBeNull();
    // Clearing doesn't open the list
    await expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await expect(clear).not.toBeInTheDocument();
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await expect(trigger).toHaveTextContent('Select an option');
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const ClearingWithKeyboard: Story = {
  beforeEach: () => {
    value.value = two;
  },
  play: async ({ canvas }) => {
    canvas.getByTestId('combobox-input-trigger').focus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Clear Label' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(value.value).toBeNull();
  },
};

export const Multiple: Story = {
  args: { multiple: true },
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    const list = await open(trigger);
    await expect(list).toHaveAttribute('aria-multiselectable', 'true');

    await userEvent.click(await option('Option 1'));
    await waitFor(() => expect(value.value).toEqual([one]));
    // The list stays open for further selections
    await userEvent.click(await option('Option 3'));
    await waitFor(() => expect(value.value).toEqual([one, three]));
    await expect(screen.getByRole('option', { name: 'Option 1' })).toHaveAttribute('aria-selected', 'true');
    await expect(screen.getByRole('option', { name: 'Option 2' })).toHaveAttribute('aria-selected', 'false');

    await userEvent.click(await option('Option 1'));
    await waitFor(() => expect(value.value).toEqual([three]));
    await userEvent.click(await option('Option 2'));
    await waitFor(() => expect(value.value).toEqual([three, two]));

    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(trigger).toHaveTextContent('Option 3 +1');
    await expect(trigger).toHaveAttribute('title', 'Option 3, Option 2');

    await userEvent.click(canvas.getByRole('button', { name: 'Clear Label' }));
    await expect(value.value).toEqual([]);
  },
};

export const MultipleKeyboard: Story = {
  args: { multiple: true },
  beforeEach: () => {
    value.value = [];
  },
  play: async ({ canvas }) => {
    canvas.getByTestId('combobox-input-trigger').focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(screen.getByTestId('combobox-input-search')).toHaveFocus());
    await highlighted('Option 1');
    await settled();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(value.value).toEqual([one]));
    await settled();
    await userEvent.keyboard('{ArrowDown}');
    await highlighted('Option 2');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(value.value).toEqual([one, two]));
  },
};

export const IncompleteValue: Story = {
  beforeEach: () => {
    value.value = '3';
  },
  play: async ({ canvas }) => {
    await waitFor(() => expect(value.value).toEqual(three));
    await expect(canvas.getByTestId('combobox-input-trigger')).toHaveTextContent('Option 3');
  },
};

export const IncompleteValueNotInList: Story = {
  beforeEach: () => {
    value.value = '999';
  },
  play: async ({ canvas }) => {
    await expect(value.value).toBe('999');
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await expect(trigger).toHaveTextContent('999');

    // The raw value is not a search term
    await open(trigger);
    await settled();
    await expect(screen.getByTestId('combobox-input-search')).toHaveValue('');
    await expect(search.value).toBe('');
    await expect(screen.getAllByRole('option')).toHaveLength(3);
  },
};

export const MultipleIncompleteValues: Story = {
  args: { multiple: true },
  beforeEach: () => {
    value.value = ['1', '2'];
  },
  play: async ({ canvas }) => {
    await waitFor(() => expect(value.value).toEqual([one, two]));
    await expect(canvas.getByTestId('combobox-input-trigger')).toHaveTextContent('Option 1 +1');
  },
};

export const MultipleIncompleteValuesNotInList: Story = {
  args: { multiple: true },
  beforeEach: () => {
    value.value = ['999', '2'];
  },
  play: async () => {
    await waitFor(() => expect(value.value).toEqual(['999', two]));
  },
};

const lateOptions = ref<typeof options>([]);

/** A value can be set before its options are loaded */
export const OptionsArriveLater: Story = {
  beforeEach: () => {
    value.value = '2';
    lateOptions.value = [];
  },
  render: args => ({
    components: { ComboboxInput },
    setup() {
      return { args, value, lateOptions };
    },
    template: '<ComboboxInput v-bind="args" v-model="value" :options="lateOptions" />',
  }),
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await expect(trigger).toHaveTextContent('2');
    lateOptions.value = [...options];
    await waitFor(() => expect(trigger).toHaveTextContent('Option 2'));
    await expect(value.value).toEqual(two);

    // A cleared value stays cleared when the options change again
    await userEvent.click(canvas.getByRole('button', { name: 'Clear Label' }));
    lateOptions.value = [...options];
    await new Promise(resolve => setTimeout(resolve, 100));
    await expect(value.value).toBeNull();
  },
};

/** Options are objects with their own keys, and their values keep their type */
export const NumericValues: Story = {
  args: {
    labelKey: 'name',
    valueKey: 'id',
    options: [
      { id: 0, name: 'None', stock: 0 },
      { id: 2, name: 'sunt', stock: 12 },
      { id: 5, name: 'inventore', stock: 38 },
    ],
  },
  beforeEach: () => {
    value.value = 0;
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await waitFor(() => expect(value.value).toEqual({ id: 0, name: 'None', stock: 0 }));
    await expect(trigger).toHaveTextContent('None');

    await open(trigger);
    await userEvent.click(await option('inventore'));
    await closed();
    await expect(value.value).toStrictEqual({ id: 5, name: 'inventore', stock: 38 });
  },
};

/** A value that only looks like an option's value, but has another type, is not that option */
export const ValueOfAnotherType: Story = {
  beforeEach: () => {
    value.value = 2;
  },
  play: async () => {
    await new Promise(resolve => setTimeout(resolve, 100));
    await expect(value.value).toBe(2);
  },
};

export const NumericLabels: Story = {
  args: {
    options: [
      { label: 2024, value: 'a' },
      { label: 2025, value: 'b' },
    ],
  },
  play: async ({ canvas }) => {
    await open(canvas.getByTestId('combobox-input-trigger'));
    await userEvent.type(await screen.findByRole('combobox', { name: 'Search Label' }), '25');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    await expect(screen.getByRole('option')).toHaveTextContent('2025');
  },
};

export const ExternalFiltering: Story = {
  args: { localFilter: false },
  play: async ({ canvas }) => {
    await open(canvas.getByTestId('combobox-input-trigger'));
    await userEvent.type(await screen.findByRole('combobox', { name: 'Search Label' }), 'xyz');
    await waitFor(() => expect(search.value).toBe('xyz'));
    await expect(screen.getAllByRole('option')).toHaveLength(3);
  },
};

export const LargeDataset: Story = {
  args: {
    options: Array.from({ length: 1000 }, (_, i) => ({ label: `Option ${i + 1}`, value: `${i + 1}` })),
  },
  play: async ({ canvas }) => {
    await open(canvas.getByTestId('combobox-input-trigger'));
    await option('Option 1');
    // Only the options around the visible part of the list are rendered
    await expect(screen.getAllByRole('option').length).toBeLessThan(100);

    await userEvent.type(await screen.findByRole('combobox', { name: 'Search Label' }), '999');
    await userEvent.click(await option('Option 999'));
    await closed();
    await expect(value.value).toEqual({ label: 'Option 999', value: '999' });
  },
};

const onReachedBottom = fn();

export const ReachedBottom: Story = {
  args: LargeDataset.args,
  beforeEach: () => {
    onReachedBottom.mockClear();
  },
  render: args => ({
    components: { ComboboxInput },
    setup() {
      return { args, value, onReachedBottom };
    },
    template: '<ComboboxInput v-bind="args" v-model="value" @reached-bottom="onReachedBottom" />',
  }),
  play: async ({ canvas }) => {
    await open(canvas.getByTestId('combobox-input-trigger'));
    await option('Option 1');
    const scroller = screen.getByTestId('combobox-input-options');

    scroller.scrollTop = 1000;
    scroller.dispatchEvent(new Event('scroll'));
    await expect(onReachedBottom).not.toHaveBeenCalled();

    scroller.scrollTop = scroller.scrollHeight;
    scroller.dispatchEvent(new Event('scroll'));
    await waitFor(() => expect(onReachedBottom).toHaveBeenCalled());
  },
};

export const Placeholder: Story = {
  args: { placeholder: 'Custom placeholder' },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('combobox-input-trigger')).toHaveTextContent('Custom placeholder');
  },
};

export const PlaceholderRender: Story = {
  args: {
    multiple: true,
    placeholderRender: selection => `${(selection as unknown[]).length} selected`,
  },
  beforeEach: () => {
    value.value = [one, two];
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('combobox-input-trigger')).toHaveTextContent('2 selected');
  },
};

export const OptionSlot: Story = {
  render: args => ({
    components: { ComboboxInput },
    setup() {
      return { args, value };
    },
    template: `
      <ComboboxInput v-bind="args" v-model="value">
        <template #option="{ option, label }">{{ label }} <code>#{{ option.value }}</code></template>
      </ComboboxInput>`,
  }),
  play: async ({ canvas }) => {
    await open(canvas.getByTestId('combobox-input-trigger'));
    await waitFor(() => expect(screen.getAllByRole('option')[1]).toHaveTextContent('Option 2 #2'));
  },
};

export const EmptyState: Story = {
  args: { options: [] },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByTestId('combobox-input-trigger'));
    await waitFor(() => expect(screen.getByTestId('combobox-input-empty')).toBeVisible());
    await expect(screen.getByRole('status')).toHaveTextContent('No results');
    await userEvent.keyboard('{Enter}');
    await expect(value.value).toBeNull();
  },
};

export const PreselectedValue: Story = {
  beforeEach: () => {
    value.value = two;
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('combobox-input-trigger')).toHaveTextContent('Option 2');
    await open(canvas.getByTestId('combobox-input-trigger'));
    await expect(await option('Option 2')).toHaveAttribute('aria-selected', 'true');
  },
};

export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('combobox-input-skeleton')).toBeVisible();
    await expect(canvas.getByTestId('combobox-input-skeleton').getBoundingClientRect().height).toBe(36);
    await expect(canvas.queryByTestId('combobox-input-trigger')).not.toBeInTheDocument();
  },
};

export const Error: Story = {
  args: { error: 'This is an error message' },
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await expect(trigger).toHaveAttribute('aria-invalid', 'true');
    await expect(trigger).toHaveAccessibleDescription(/This is an error message/);
    await expect(canvas.getByText('This is an error message')).toBeVisible();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  beforeEach: () => {
    value.value = two;
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await expect(trigger).toBeDisabled();
    await expect(getComputedStyle(trigger).cursor).toBe('not-allowed');
    await expect(canvas.queryByRole('button', { name: 'Clear Label' })).not.toBeInTheDocument();
    await userEvent.click(trigger);
    await new Promise(resolve => setTimeout(resolve, 100));
    await expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await expect(value.value).toEqual(two);
  },
};

export const FormSubmission: Story = {
  args: { name: 'choice' },
  beforeEach: () => {
    value.value = two;
  },
  render: args => ({
    components: { ComboboxInput },
    setup() {
      return { args, value };
    },
    template: '<form data-testid="form"><ComboboxInput v-bind="args" v-model="value" /></form>',
  }),
  play: async ({ canvas }) => {
    const form = canvas.getByTestId<HTMLFormElement>('form');
    await expect(new FormData(form).getAll('choice')).toEqual(['2']);
    await userEvent.click(canvas.getByRole('button', { name: 'Clear Label' }));
    await waitFor(() => expect(new FormData(form).getAll('choice')).toEqual([]));
  },
};

export const MultipleFormSubmission: Story = {
  ...FormSubmission,
  args: { name: 'choice', multiple: true },
  beforeEach: () => {
    value.value = [one, three];
  },
  play: async ({ canvas }) => {
    await expect(new FormData(canvas.getByTestId<HTMLFormElement>('form')).getAll('choice[]')).toEqual(['1', '3']);
  },
};

const onFocus = fn();

/** Attributes and listeners end up on the trigger, `class` on the root, and the list is as wide as the trigger */
export const AttributesAndWidth: Story = {
  beforeEach: () => {
    onFocus.mockClear();
  },
  render: args => ({
    components: { ComboboxInput },
    setup() {
      return { args, value, onFocus };
    },
    template:
      '<ComboboxInput v-bind="args" v-model="value" id="custom" class="w-96" data-custom="yes" @focus="onFocus" />',
  }),
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await expect(trigger).toHaveAttribute('id', 'custom');
    await expect(trigger).toHaveAttribute('data-custom', 'yes');
    await expect(canvas.getByTestId('combobox-input')).toHaveClass('w-96');
    trigger.focus();
    await expect(onFocus).toHaveBeenCalled();

    const list = await open(trigger);
    await waitFor(() => expect(list.offsetWidth).toBe(trigger.offsetWidth));
  },
};

export const Full: Story = {
  args: { error: 'This is an error message', description: 'This is a description message' },
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('combobox-input-trigger');
    await expect(trigger).toHaveAccessibleDescription(/This is a description message.*This is an error message/);
  },
};

export const NoLabel: Story = {
  args: { label: undefined, description: undefined },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('button', { name: 'Select an option' });
    await open(trigger);
    await expect(await screen.findByRole('combobox', { name: 'Search' })).toBeVisible();
  },
};
