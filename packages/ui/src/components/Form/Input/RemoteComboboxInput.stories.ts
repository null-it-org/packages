import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { CommunicationError } from '@null-it-org/communication';
import RemoteComboboxInput from './RemoteComboboxInput.vue';
import type { ComboboxInputValue } from './ComboboxInput.vue';
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test';
import { ref } from 'vue';

type Product = { id: number; name: string };

const url = 'https://api.example.test/products';
const products: Product[] = Array.from({ length: 120 }, (_, i) => ({ id: i + 1, name: `Product ${i + 1}` }));

type Call = {
  url: URL;
  headers: Record<string, string>;
  signal: AbortSignal | null | undefined;
  /** Answers the request with a page of options */
  respond: (data: Product[], page?: number, lastPage?: number) => void;
  /** Answers the request with an error status */
  fail: (status: number) => void;
  /** Lets the request fail without any response */
  disconnect: () => void;
};

/** Every request made by the current story */
let calls: Call[] = [];
/** When true, requests stay pending until the story answers them through `calls` */
let manual = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function page(data: Product[], current: number, last: number) {
  return { data, current_page: current, last_page: last, per_page: 50, path: url, from: 1, to: 0, total: 0 };
}

function autoRespond(call: Call) {
  const term = call.url.searchParams.get('filter[name]')?.toLowerCase();
  const matches = term ? products.filter(product => product.name.toLowerCase().includes(term)) : products;
  const current = Number(call.url.searchParams.get('page'));
  call.respond(matches.slice((current - 1) * 50, current * 50), current, Math.max(1, Math.ceil(matches.length / 50)));
}

function mockFetch() {
  const original = window.fetch.bind(window);

  window.fetch = (input, init) => {
    const href = input instanceof Request ? input.url : String(input);
    if (!href.includes('/products')) {
      return original(input, init);
    }

    // Deliberately doesn't reject on abort: the component has to ignore late responses itself
    return new Promise<Response>((resolve, reject) => {
      const call: Call = {
        url: new URL(href),
        headers: (init?.headers ?? {}) as Record<string, string>,
        signal: init?.signal,
        respond: (data, current = 1, last = 1) => resolve(json(page(data, current, last))),
        fail: status => resolve(json({ message: 'Nope' }, status)),
        disconnect: () => reject(new TypeError('Failed to fetch')),
      };
      calls.push(call);
      if (!manual) {
        autoRespond(call);
      }
    });
  };

  return () => {
    window.fetch = original;
  };
}

const value = ref<ComboboxInputValue>(null);
const mounted = ref(true);
const filters = ref<Record<string, string>>({});
const onRequestError = fn();

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** The request with the given index, once it has been made */
async function request(index: number) {
  await waitFor(() => expect(calls.length).toBeGreaterThan(index));
  return calls[index];
}

type Canvas = { findByTestId: (id: string) => Promise<HTMLElement> };

async function open(canvas: Canvas) {
  await userEvent.click(await canvas.findByTestId('combobox-input-trigger'));
  const list = await screen.findByRole('listbox');
  await waitFor(() => expect(list).toBeVisible());
  return screen.findByTestId('combobox-input-search');
}

async function type(input: HTMLElement, text: string) {
  await waitFor(() => expect(input).toHaveFocus());
  await userEvent.type(input, text);
}

async function scrollToBottom() {
  const scroller = await screen.findByTestId('combobox-input-options');
  scroller.scrollTop = scroller.scrollHeight;
  scroller.dispatchEvent(new Event('scroll'));
}

const closed = () => waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
const option = (name: string) => screen.findByRole('option', { name });

const meta: Meta<typeof RemoteComboboxInput> = {
  component: RemoteComboboxInput,
  render: args => ({
    components: { RemoteComboboxInput },
    setup() {
      return { args, value, mounted, onRequestError };
    },
    template: '<RemoteComboboxInput v-if="mounted" v-bind="args" v-model="value" @request-error="onRequestError" />',
  }),
  args: {
    url,
    label: 'Product',
    labelKey: 'name',
    valueKey: 'id',
    debounce: 100,
  },
  beforeEach: () => {
    calls = [];
    manual = false;
    value.value = null;
    mounted.value = true;
    filters.value = {};
    onRequestError.mockClear();
    return mockFetch();
  },
};

export default meta;
type Story = StoryObj<typeof RemoteComboboxInput>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    await open(canvas);
    await expect(calls).toHaveLength(1);
    await expect(calls[0].url.searchParams.get('page')).toBe('1');
    await expect(calls[0].url.searchParams.has('filter[name]')).toBe(false);

    await userEvent.click(await option('Product 2'));
    await closed();
    await expect(value.value).toEqual({ id: 2, name: 'Product 2' });
    await expect(canvas.getByTestId('combobox-input-trigger')).toHaveTextContent('Product 2');
  },
};

export const InitialLoad: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    const first = await request(0);
    await expect(canvas.getByTestId('combobox-input-skeleton')).toBeVisible();
    await expect(canvas.queryByTestId('combobox-input-trigger')).not.toBeInTheDocument();

    first.respond(products.slice(0, 3));
    await open(canvas);
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
    await expect(calls).toHaveLength(1);
  },
};

export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvas }) => {
    await request(0);
    await wait(100);
    // The caller's loading state outlasts the request
    await expect(canvas.getByTestId('combobox-input-skeleton')).toBeVisible();
  },
};

export const DebouncedSearch: Story = {
  args: { debounce: 400 },
  play: async ({ canvas }) => {
    const input = await open(canvas);
    await type(input, 'Product 11');
    await wait(150);
    await expect(calls).toHaveLength(1);

    const search = await request(1);
    await expect(search.url.searchParams.get('filter[name]')).toBe('Product 11');
    // 11 and 110 - 119
    await option('Product 110');
    await wait(500);
    await expect(calls).toHaveLength(2);
  },
};

export const SearchKey: Story = {
  args: { searchKey: 'title' },
  play: async ({ canvas }) => {
    await type(await open(canvas), 'abc');
    const search = await request(1);
    await expect(search.url.searchParams.get('filter[title]')).toBe('abc');
  },
};

export const ClearedSearchSendsNoFilter: Story = {
  play: async ({ canvas }) => {
    const input = await open(canvas);
    await type(input, '119');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    await userEvent.clear(input);
    const cleared = await request(2);
    await expect(cleared.url.searchParams.has('filter[name]')).toBe(false);
  },
};

export const ClosingResetsSearch: Story = {
  play: async ({ canvas }) => {
    await type(await open(canvas), '119');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    await userEvent.keyboard('{Escape}');
    await closed();
    const reset = await request(2);
    await expect(reset.url.searchParams.has('filter[name]')).toBe(false);
    await open(canvas);
    await option('Product 1');
  },
};

export const OutOfOrderResponses: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond(products.slice(0, 3));
    const input = await open(canvas);

    await type(input, 'a');
    const slow = await request(1);
    await type(input, 'b');
    const fast = await request(2);
    await expect(slow.signal?.aborted).toBe(true);
    await expect(fast.signal?.aborted).toBe(false);

    fast.respond([{ id: 500, name: 'Newest' }]);
    await option('Newest');

    slow.respond([{ id: 501, name: 'Outdated' }]);
    await wait(150);
    await expect(screen.getAllByRole('option').map(el => el.textContent?.trim())).toEqual(['Newest']);
  },
};

export const OutdatedErrorIsIgnored: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond(products.slice(0, 3));
    const input = await open(canvas);

    await type(input, 'a');
    const slow = await request(1);
    await type(input, 'b');
    (await request(2)).respond([{ id: 500, name: 'Newest' }]);
    await option('Newest');

    slow.fail(500);
    await wait(150);
    await expect(onRequestError).not.toHaveBeenCalled();
    await expect(canvas.queryByText('Could not load the options')).not.toBeInTheDocument();
    await option('Newest');
  },
};

export const Pagination: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond(products.slice(0, 50), 1, 3);
    await open(canvas);
    await option('Product 1');

    await scrollToBottom();
    const second = await request(1);
    await expect(second.url.searchParams.get('page')).toBe('2');
    // Scrolling on while the page is loading doesn't request more
    await scrollToBottom();
    await scrollToBottom();
    await wait(100);
    await expect(calls).toHaveLength(2);

    second.respond(products.slice(50, 100), 2, 3);
    await wait(100);
    // A loaded page doesn't make the next one load by itself
    await expect(calls).toHaveLength(2);

    await scrollToBottom();
    const third = await request(2);
    await expect(third.url.searchParams.get('page')).toBe('3');
    third.respond(products.slice(100), 3, 3);
    await wait(100);

    await scrollToBottom();
    await waitFor(async () => {
      await scrollToBottom();
      await expect(screen.getByRole('option', { name: 'Product 120' })).toBeInTheDocument();
    });
    await wait(100);
    // There is nothing after the last page
    await expect(calls).toHaveLength(3);
  },
};

export const SearchResetsPagination: Story = {
  play: async ({ canvas }) => {
    const input = await open(canvas);
    await option('Product 1');
    await scrollToBottom();
    await expect((await request(1)).url.searchParams.get('page')).toBe('2');
    await wait(100);

    await type(input, '119');
    const search = await request(2);
    await expect(search.url.searchParams.get('page')).toBe('1');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    await scrollToBottom();
    await wait(100);
    await expect(calls).toHaveLength(3);
  },
};

export const OverlappingPages: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond(products.slice(0, 12), 1, 2);
    await open(canvas);
    await option('Product 1');
    await scrollToBottom();
    // A record was inserted since the first page was loaded, so its last option is repeated
    (await request(1)).respond(products.slice(11, 13), 2, 2);
    await waitFor(async () => {
      await scrollToBottom();
      await expect(screen.getByRole('option', { name: 'Product 13' })).toBeInTheDocument();
    });
    await expect(screen.getAllByRole('option', { name: 'Product 12' })).toHaveLength(1);
  },
};

export const PreselectedValue: Story = {
  beforeEach: () => {
    value.value = 2;
  },
  play: async ({ canvas }) => {
    await waitFor(() => expect(value.value).toEqual({ id: 2, name: 'Product 2' }));
    await expect(canvas.getByTestId('combobox-input-trigger')).toHaveTextContent('Product 2');
  },
};

export const PreselectedValueNotInFirstPage: Story = {
  beforeEach: () => {
    value.value = { id: 999, name: 'Not in the options' };
  },
  play: async ({ canvas }) => {
    const trigger = await canvas.findByTestId('combobox-input-trigger');
    await expect(trigger).toHaveTextContent('Not in the options');
    const input = await open(canvas);
    await type(input, '119');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect(value.value).toEqual({ id: 999, name: 'Not in the options' });
    await expect(trigger).toHaveTextContent('Not in the options');
  },
};

export const PreselectedValueOnLaterPage: Story = {
  beforeEach: () => {
    value.value = 70;
  },
  play: async ({ canvas }) => {
    const trigger = await canvas.findByTestId('combobox-input-trigger');
    await expect(value.value).toBe(70);
    await expect(trigger).toHaveTextContent('70');

    const input = await open(canvas);
    // Outlasts the debounce: the raw value must not end up as the search term
    await wait(400);
    await expect(input).toHaveValue('');
    await expect(calls).toHaveLength(1);

    await option('Product 1');
    await scrollToBottom();
    await expect((await request(1)).url.searchParams.get('page')).toBe('2');
    await waitFor(() => expect(value.value).toEqual({ id: 70, name: 'Product 70' }));
    await expect(trigger).toHaveTextContent('Product 70');
  },
};

export const Multiple: Story = {
  args: { multiple: true },
  play: async ({ canvas }) => {
    const input = await open(canvas);
    await userEvent.click(await option('Product 1'));
    await waitFor(() => expect(value.value).toEqual([{ id: 1, name: 'Product 1' }]));
    await type(input, '119');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
    // The selection survives its option leaving the list
    await userEvent.click(await option('Product 119'));
    await waitFor(() =>
      expect(value.value).toEqual([
        { id: 1, name: 'Product 1' },
        { id: 119, name: 'Product 119' },
      ]),
    );
  },
};

export const RequestError: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).fail(500);
    // The skeleton makes way for the combobox, with the error underneath
    const trigger = await canvas.findByTestId('combobox-input-trigger');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-invalid', 'true'));
    await expect(trigger).toHaveAccessibleDescription('Could not load the options');
    await expect(onRequestError).toHaveBeenCalledTimes(1);
    const error: unknown = onRequestError.mock.calls[0][0];
    await expect(error).toBeInstanceOf(CommunicationError);
    await expect((error as CommunicationError).statusCode).toBe(500);
  },
};

export const RecoverFromError: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).fail(503);
    await canvas.findByText('Could not load the options');
    const input = await open(canvas);
    await type(input, 'a');
    (await request(1)).respond([{ id: 1, name: 'Found again' }]);
    await option('Found again');
    await waitFor(() => expect(screen.queryByText('Could not load the options')).not.toBeInTheDocument());
  },
};

export const NetworkError: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).disconnect();
    await canvas.findByText('Could not load the options');
    await expect(onRequestError).toHaveBeenCalledTimes(1);
  },
};

export const FailedSearchDropsOptions: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond(products.slice(0, 3));
    const input = await open(canvas);
    await option('Product 1');
    await type(input, 'x');
    (await request(1)).fail(500);
    await waitFor(() => expect(screen.getByTestId('combobox-input-empty')).toBeVisible());
    await expect(screen.queryAllByRole('option')).toHaveLength(0);
  },
};

export const NextPageError: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond(products.slice(0, 50), 1, 2);
    await open(canvas);
    await option('Product 1');
    await scrollToBottom();
    (await request(1)).fail(500);
    await waitFor(() => expect(onRequestError).toHaveBeenCalledTimes(1));
    // The loaded options stay, and scrolling retries the same page
    await expect(screen.queryByTestId('combobox-input-options')).toBeInTheDocument();
    await scrollToBottom();
    const retry = await request(2);
    await expect(retry.url.searchParams.get('page')).toBe('2');
    retry.respond(products.slice(50, 100), 2, 2);
  },
};

export const InvalidResponse: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond(null as unknown as Product[]);
    await canvas.findByText('Could not load the options');
  },
};

export const CallerErrorWins: Story = {
  args: { error: 'This is an error message' },
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).fail(500);
    await canvas.findByTestId('combobox-input-trigger');
    await waitFor(() => expect(onRequestError).toHaveBeenCalled());
    await expect(canvas.getByText('This is an error message')).toBeVisible();
    await expect(canvas.queryByText('Could not load the options')).not.toBeInTheDocument();
  },
};

export const UnmountDuringRequest: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    const pending = await request(0);
    await expect(pending.signal?.aborted).toBe(false);

    mounted.value = false;
    await waitFor(() => expect(canvas.queryByTestId('combobox-input')).not.toBeInTheDocument());
    await expect(pending.signal?.aborted).toBe(true);

    pending.fail(500);
    await wait(150);
    await expect(onRequestError).not.toHaveBeenCalled();
    await expect(calls).toHaveLength(1);
  },
};

export const UnmountDuringDebounce: Story = {
  args: { debounce: 400 },
  play: async ({ canvas }) => {
    await type(await open(canvas), 'a');
    mounted.value = false;
    await wait(600);
    await expect(calls).toHaveLength(1);
  },
};

export const QueryParameters: Story = {
  args: {
    filters: { active: 'yes' },
    sorts: ['name', '-id'],
    includes: ['category', 'tags'],
    perPage: 25,
    headers: { 'X-Tenant': 'acme' },
  },
  play: async () => {
    const { url: requested, headers } = await request(0);
    await expect(Object.fromEntries(requested.searchParams)).toEqual({
      'page': '1',
      'per_page': '25',
      'include': 'category,tags',
      'sort': 'name,-id',
      'filter[active]': 'yes',
    });
    await expect(headers['X-Tenant']).toBe('acme');
  },
};

export const FiltersChange: Story = {
  render: args => ({
    components: { RemoteComboboxInput },
    setup() {
      return { args, value, filters };
    },
    template: '<RemoteComboboxInput v-bind="args" v-model="value" :filters="filters" />',
  }),
  play: async () => {
    await request(0);
    // An equal object is not a change
    filters.value = {};
    await wait(100);
    await expect(calls).toHaveLength(1);

    filters.value = { category: 'books' };
    const filtered = await request(1);
    await expect(filtered.url.searchParams.get('filter[category]')).toBe('books');
  },
};

export const RelativeUrl: Story = {
  args: { url: '/api/products?team=3' },
  play: async () => {
    const { url: requested } = await request(0);
    await expect(requested.origin).toBe(window.location.origin);
    await expect(requested.pathname).toBe('/api/products');
    await expect(requested.searchParams.get('team')).toBe('3');
  },
};

export const EmptyState: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond([]);
    await userEvent.click(await canvas.findByTestId('combobox-input-trigger'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('No results'));
  },
};

export const OptionSlot: Story = {
  render: args => ({
    components: { RemoteComboboxInput },
    setup() {
      return { args, value };
    },
    template: `
      <RemoteComboboxInput v-bind="args" v-model="value">
        <template #option="{ option, label }">{{ label }} <code>#{{ option.id }}</code></template>
      </RemoteComboboxInput>`,
  }),
  play: async ({ canvas }) => {
    await open(canvas);
    await waitFor(() => expect(screen.getAllByRole('option')[1]).toHaveTextContent('Product 2 #2'));
  },
};

export const Placeholder: Story = {
  args: { placeholder: 'Custom placeholder' },
  play: async ({ canvas }) => {
    await expect(await canvas.findByTestId('combobox-input-trigger')).toHaveTextContent('Custom placeholder');
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const trigger = await canvas.findByTestId('combobox-input-trigger');
    await expect(trigger).toBeDisabled();
    await expect(getComputedStyle(trigger).cursor).toBe('not-allowed');
    await userEvent.click(trigger);
    await wait(100);
    await expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  },
};

export const Full: Story = {
  args: { required: true, error: 'This is an error message', description: 'This is a description message' },
  play: async ({ canvas }) => {
    const trigger = await canvas.findByTestId('combobox-input-trigger');
    await expect(trigger).toHaveAccessibleDescription(/This is a description message.*This is an error message/);
  },
};

export const NoLabel: Story = {
  args: { label: undefined },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Select an option' })).toBeVisible();
  },
};

export const FormSubmission: Story = {
  beforeEach: () => {
    value.value = 2;
  },
  render: args => ({
    components: { RemoteComboboxInput },
    setup() {
      return { args, value };
    },
    template: '<form data-testid="form"><RemoteComboboxInput v-bind="args" name="product" v-model="value" /></form>',
  }),
  play: async ({ canvas }) => {
    await canvas.findByTestId('combobox-input-trigger');
    const form = canvas.getByTestId<HTMLFormElement>('form');
    await waitFor(() => expect(new FormData(form).getAll('product')).toEqual(['2']));
  },
};
