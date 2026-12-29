import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { CommunicationError } from '@null-it-org/communication';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { ref } from 'vue';
import DataTable from './DataTable.vue';
import { DataTableActionButton } from './DataTableActionButtons';
import { DataTableConfig } from './DataTableConfig';

type Product = {
  id: number;
  sku: string;
  name: string;
  price: number | null;
  active: boolean;
  created_at: string | null;
  tags: { name: string }[];
};

const url = 'https://api.example.test/products';
const products: Product[] = Array.from({ length: 40 }, (_, i) => ({
  id: i + 1,
  sku: `SKU-${String(i + 1).padStart(3, '0')}`,
  name: `Product ${i + 1}`,
  price: 9.95 + i,
  active: i % 2 === 0,
  created_at: '2026-03-15T12:00:00Z',
  tags: [{ name: 'first' }, { name: 'second' }],
}));

type Call = {
  url: URL;
  /** Answers the request with a page of rows */
  respond: (rows: Product[], total?: number) => void;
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

function autoRespond(call: Call) {
  const params = call.url.searchParams;
  const term = params.get('filter[sku]')?.toLowerCase();
  let matches = term ? products.filter(product => product.sku.toLowerCase().includes(term)) : [...products];
  if (params.get('sort') === '-name') {
    matches = matches.reverse();
  }

  const page = Number(params.get('page'));
  const perPage = Number(params.get('per_page'));
  call.respond(matches.slice((page - 1) * perPage, page * perPage), matches.length);
}

function mockFetch() {
  const original = window.fetch.bind(window);

  window.fetch = (input, init) => {
    const href = input instanceof Request ? input.url : String(input);
    if (!href.startsWith(url)) {
      return original(input, init);
    }

    // Deliberately doesn't reject on abort: the table has to ignore late responses itself
    return new Promise<Response>((resolve, reject) => {
      const call: Call = {
        url: new URL(href),
        respond: (rows, total = rows.length) => resolve(json({ data: rows, total })),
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

/** The table of the current story. The URL is left alone, unless a story tests the URL sync. */
function baseConfig() {
  return new DataTableConfig<Product>('filter', true, 'hidden_columns', true);
}

function fullConfig(config = baseConfig()) {
  return config
    .addColumn('sku', 'SKU', { type: 'search' }, { enableSorting: false })
    .addColumn('name', 'Name')
    .addPriceColumn('price', 'Price')
    .addBooleanColumn('active', 'Active')
    .addDateColumn('created_at', 'Created at');
}

let config: DataTableConfig<Product> = fullConfig();
const currentPage = ref(1);
const selected = ref<(string | number)[] | undefined>(undefined);
const mounted = ref(true);
const onRequestError = fn();
const onEdit = fn();
const onDelete = fn();
const onDownload = fn();
const onArchive = fn();

function withActions(target: DataTableConfig<Product>) {
  return target
    .addAction({ click: onEdit }, DataTableActionButton.Edit)
    .addAction({ href: record => `#product-${record.id}` }, DataTableActionButton.Sync)
    .addAction({ click: onDownload, label: 'Download', icon: 'mdi:download' })
    .addAction({ href: record => `#archive-${record.id}`, click: onArchive, label: 'Archive', icon: 'mdi:archive' })
    .addAction({ click: onDelete }, DataTableActionButton.Delete);
}

/** The request with the given index, once it has been made */
async function request(index: number) {
  await waitFor(() => expect(calls.length).toBeGreaterThan(index));
  return calls[index];
}

async function lastParams(expected: Record<string, string | null>) {
  await waitFor(async () => {
    const params = calls.at(-1)!.url.searchParams;
    await expect(Object.fromEntries(Object.keys(expected).map(key => [key, params.get(key)]))).toEqual(expected);
  });
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

type Canvas = ReturnType<typeof within>;

async function rows(canvas: Canvas, count: number) {
  await waitFor(() => expect(canvas.queryAllByTestId('data-table-row')).toHaveLength(count));
  return canvas.getAllByTestId('data-table-row');
}

const meta: Meta<typeof DataTable> = {
  component: DataTable,
  parameters: { layout: 'padded' },
  argTypes: {
    config: { control: false, table: { disable: true } },
  },
  args: {
    url,
    perPage: 5,
  },
  render: args => ({
    components: { DataTable },
    setup() {
      return { args, config, currentPage, selected, mounted, onRequestError };
    },
    template: `
      <DataTable
        v-if="mounted"
        v-bind="args"
        v-model:current-page="currentPage"
        v-model:selected="selected"
        :config="config"
        @request-error="onRequestError"
      />
    `,
  }),
  beforeEach: () => {
    calls = [];
    manual = false;
    config = fullConfig();
    currentPage.value = 1;
    selected.value = undefined;
    mounted.value = true;
    for (const mock of [onRequestError, onEdit, onDelete, onDownload, onArchive]) {
      mock.mockClear();
    }

    return mockFetch();
  },
};

export default meta;
type Story = StoryObj<typeof DataTable>;

export const Primary: Story = {
  beforeEach: () => {
    config = withActions(fullConfig());
    selected.value = [2];
  },
  play: async ({ canvas }) => {
    const [first] = await rows(canvas, 5);
    await expect(first).toHaveTextContent('SKU-001');
    await expect(first).toHaveTextContent('Product 1');
    await expect(canvas.getByTestId('data-table-summary')).toHaveTextContent('Showing 5 of 40');
  },
};

export const Loading: Story = {
  args: { skeletonDelay: 200 },
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    const skeleton = canvas.getByTestId('data-table-skeleton');
    await expect(skeleton).toHaveClass('opacity-0');
    await waitFor(() => expect(skeleton).toHaveClass('opacity-100'));
    await expect(canvas.queryByTestId('data-table-render')).not.toBeInTheDocument();
  },
};

export const LoadingFinishes: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    const first = await request(0);
    await expect(canvas.getByTestId('data-table-skeleton')).toBeInTheDocument();
    first.respond(products.slice(0, 2));
    await rows(canvas, 2);
    await expect(canvas.queryByTestId('data-table-skeleton')).not.toBeInTheDocument();
  },
};

export const KeepsRowsWhileReloading: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond(products.slice(0, 5), 40);
    await rows(canvas, 5);
    await userEvent.click(within(canvas.getByTestId('data-table-pagination')).getByText('2'));
    await request(1);
    await expect(canvas.getByTestId('data-table-render')).toHaveAttribute('aria-busy', 'true');
    await rows(canvas, 5);
    calls[1].respond(products.slice(5, 7), 40);
    await rows(canvas, 2);
    await expect(canvas.getByTestId('data-table-render')).toHaveAttribute('aria-busy', 'false');
  },
};

export const Empty: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond([]);
    await waitFor(() => expect(canvas.getByTestId('data-table-empty')).toHaveTextContent('No results'));
    await expect(canvas.queryByTestId('data-table-pagination')).not.toBeInTheDocument();
  },
};

export const ServerError: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).fail(500);
    await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('Could not load the data.'));
    await expect(onRequestError).toHaveBeenCalledOnce();
    await expect(onRequestError.mock.calls[0][0]).toBeInstanceOf(CommunicationError);
    await expect(onRequestError.mock.calls[0][0]).toMatchObject({ statusCode: 500 });
  },
};

export const RetryAfterError: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).disconnect();
    const retry = await canvas.findByRole('button', { name: 'Try again' });
    await expect(onRequestError).toHaveBeenCalledOnce();

    await userEvent.click(retry);
    (await request(1)).respond(products.slice(0, 3));
    await rows(canvas, 3);
    await expect(canvas.queryByRole('alert')).not.toBeInTheDocument();
  },
};

export const InvalidResponse: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    (await request(0)).respond(undefined as unknown as Product[], 0);
    await canvas.findByRole('alert');
    await expect(onRequestError).toHaveBeenCalledOnce();
  },
};

export const Sorting: Story = {
  beforeEach: () => {
    currentPage.value = 3;
    config = baseConfig().addColumn('sku', 'SKU', undefined, { enableSorting: false }).addColumn('name', 'Name');
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    await lastParams({ page: '3', sort: null });
    const head = () => canvas.getAllByTestId('data-table-head')[1];
    await expect(canvas.getAllByTestId('data-table-sort-button')).toHaveLength(1);

    await userEvent.click(canvas.getByRole('button', { name: 'Sort Name ascending' }));
    await lastParams({ page: '1', sort: 'name' });
    await expect(currentPage.value).toBe(1);
    await expect(head()).toHaveAttribute('aria-sort', 'ascending');
    // Sorting and resetting the page are one request
    await expect(calls).toHaveLength(2);

    await userEvent.click(await canvas.findByRole('button', { name: 'Sort Name descending' }));
    await lastParams({ sort: '-name' });
    await waitFor(() => expect(canvas.getAllByTestId('data-table-row')[0]).toHaveTextContent('Product 40'));
    await expect(head()).toHaveAttribute('aria-sort', 'descending');

    await userEvent.click(await canvas.findByRole('button', { name: 'Stop sorting by Name' }));
    await lastParams({ sort: null });
    await expect(head()).not.toHaveAttribute('aria-sort');
  },
};

export const SortingWithKeyboard: Story = {
  beforeEach: () => {
    config = baseConfig().addColumn('name', 'Name');
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    canvas.getByTestId('data-table-sort-button').focus();
    await userEvent.keyboard('{Enter}');
    await lastParams({ sort: 'name' });
  },
};

export const HeaderFilter: Story = {
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    const input = canvas.getByRole('textbox', { name: 'Filter by SKU' });

    await userEvent.type(input, 'SKU-017');
    await wait(100);
    // Nothing is requested until the filter is submitted
    await expect(calls).toHaveLength(1);

    await userEvent.keyboard('{Enter}');
    await lastParams({ 'filter[sku]': 'SKU-017' });
    await rows(canvas, 1);
    await expect(canvas.getByTestId('data-table-active-filter-sku')).toHaveTextContent('SKU: SKU-017');

    await userEvent.click(canvas.getByRole('button', { name: 'Remove filter SKU' }));
    await lastParams({ 'filter[sku]': null });
    await rows(canvas, 5);
    await expect(input).toHaveValue('');
  },
};

export const FilterResetsPage: Story = {
  beforeEach: () => {
    currentPage.value = 3;
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    await lastParams({ page: '3' });
    await userEvent.type(canvas.getByRole('textbox', { name: 'Filter by SKU' }), 'SKU-01{Enter}');
    await lastParams({ 'page': '1', 'filter[sku]': 'SKU-01' });
    await expect(currentPage.value).toBe(1);
    await wait(100);
    await expect(calls).toHaveLength(2);
  },
};

const statusFilter = {
  type: 'select' as const,
  options: [
    { value: 1, label: 'Draft' },
    { value: 2, label: 'Published' },
  ],
};

export const FilterSheet: Story = {
  beforeEach: () => {
    config = fullConfig().addColumn('status', 'Status', statusFilter);
  },
  play: async ({ canvas, step }) => {
    await rows(canvas, 5);

    async function open() {
      await waitFor(() => expect(screen.queryByTestId('data-table-filter-sheet')).not.toBeInTheDocument());
      await userEvent.click(canvas.getByTestId('data-table-filter-sheet-trigger'));
      return within(await screen.findByTestId('data-table-filter-sheet'));
    }

    async function choose(sheet: Canvas, type: string, option: string) {
      await userEvent.click(
        within(sheet.getByTestId(`data-table-filter-sheet-${type}`)).getByTestId('combobox-input-trigger'),
      );
      await userEvent.click(await screen.findByRole('option', { name: option }));
      await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
    }

    await step('Closing without applying discards the changes', async () => {
      const sheet = await open();
      await userEvent.type(sheet.getByRole('textbox', { name: 'SKU' }), 'nope');
      await userEvent.click(sheet.getByRole('button', { name: 'Close' }));
      const reopened = await open();
      await expect(reopened.getByRole('textbox', { name: 'SKU' })).toHaveValue('');
      await expect(calls).toHaveLength(1);
      await userEvent.keyboard('{Escape}');
    });

    await step('Apply a boolean and a select filter', async () => {
      const sheet = await open();
      await choose(sheet, 'boolean', 'Yes');
      await choose(sheet, 'select', 'Published');
      await userEvent.click(sheet.getByTestId('data-table-filter-sheet-submit'));

      await lastParams({ 'filter[active]': 'true', 'filter[status]': '2' });
      await expect(canvas.getByTestId('data-table-active-filter-active')).toHaveTextContent('Active: Yes');
      await expect(canvas.getByTestId('data-table-active-filter-status')).toHaveTextContent('Status: Published');
    });

    await step('Clear all filters', async () => {
      await userEvent.click(await canvas.findByRole('button', { name: 'Clear all filters' }));
      await lastParams({ 'filter[active]': null, 'filter[status]': null });
      await expect(canvas.queryByTestId('data-table-clear-filters')).not.toBeInTheDocument();
    });
  },
};

export const FilterSheetOpen: Story = {
  beforeEach: () => {
    config = fullConfig().addColumn('status', 'Status', statusFilter);
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    await userEvent.click(canvas.getByTestId('data-table-filter-sheet-trigger'));
    const sheet = within(await screen.findByTestId('data-table-filter-sheet'));
    await expect(sheet.getByRole('textbox', { name: 'SKU' })).toBeInTheDocument();
    for (const type of ['search', 'boolean', 'daterange', 'select']) {
      await expect(sheet.getByTestId(`data-table-filter-sheet-${type}`)).toBeInTheDocument();
    }
  },
};

export const NoFilterSheetWithOnlySearch: Story = {
  beforeEach: () => {
    config = baseConfig().addColumn('sku', 'SKU', { type: 'search' });
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    await expect(canvas.queryByTestId('data-table-filter-sheet-trigger')).not.toBeInTheDocument();
  },
};

export const CustomFilterKey: Story = {
  beforeEach: () => {
    config = baseConfig().addColumn('name', 'Name', { type: 'search', key: 'title' });
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    await userEvent.type(canvas.getByRole('textbox', { name: 'Filter by Name' }), 'mug{Enter}');
    await lastParams({ 'filter[title]': 'mug', 'filter[name]': null });
  },
};

export const ConfigFiltersAndIncludes: Story = {
  beforeEach: () => {
    config = fullConfig().setFilters({ sku: 'SKU-007' }).setIncludes(['parent', 'tags']);
  },
  play: async ({ canvas }) => {
    await rows(canvas, 1);
    await lastParams({ 'filter[sku]': 'SKU-007', 'include': 'parent,tags' });

    // A filter of the user can't replace a filter of the config
    await userEvent.type(canvas.getByRole('textbox', { name: 'Filter by SKU' }), 'other{Enter}');
    await canvas.findByTestId('data-table-active-filter-sku');
    await wait(200);
    await expect(calls.every(call => call.url.searchParams.get('filter[sku]') === 'SKU-007')).toBe(true);
  },
};

export const UrlSync: Story = {
  beforeEach: () => {
    const original = window.location.href;
    const next = new URL(original);
    next.searchParams.set('products[sku]', 'SKU-02');
    next.searchParams.set('products[removed]', 'x');
    next.searchParams.set('products[active]', 'banana');
    history.replaceState(history.state, '', next);
    config = fullConfig(new DataTableConfig<Product>('products', false, 'products_hidden', true));

    return () => history.replaceState(history.state, '', original);
  },
  play: async ({ canvas }) => {
    const first = await request(0);
    await expect(first.url.searchParams.get('filter[sku]')).toBe('SKU-02');
    await expect(first.url.searchParams.get('filter[active]')).toBeNull();
    await expect(await canvas.findByRole('textbox', { name: 'Filter by SKU' })).toHaveValue('SKU-02');

    // Parameters that are no filter (anymore) are dropped from the URL
    await waitFor(async () => {
      const params = new URLSearchParams(window.location.search);
      await expect(params.has('products[removed]')).toBe(false);
      await expect(params.has('products[active]')).toBe(false);
    });

    const input = canvas.getByRole('textbox', { name: 'Filter by SKU' });
    await userEvent.clear(input);
    await userEvent.type(input, 'SKU-03{Enter}');
    await waitFor(() => expect(new URLSearchParams(window.location.search).get('products[sku]')).toBe('SKU-03'));

    await userEvent.click(await canvas.findByRole('button', { name: 'Clear all filters' }));
    await waitFor(() => expect(new URLSearchParams(window.location.search).has('products[sku]')).toBe(false));
  },
};

export const Pagination: Story = {
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    await lastParams({ page: '1', per_page: '5' });
    const pagination = within(canvas.getByTestId('data-table-pagination'));
    await expect(pagination.getByRole('button', { name: 'Previous Page' })).toBeDisabled();

    await userEvent.click(pagination.getByText('3'));
    await lastParams({ page: '3' });
    await waitFor(() => expect(canvas.getAllByTestId('data-table-row')[0]).toHaveTextContent('SKU-011'));
    await expect(currentPage.value).toBe(3);

    await userEvent.click(pagination.getByRole('button', { name: 'Next Page' }));
    await lastParams({ page: '4' });

    // The parent controls the page too
    currentPage.value = 8;
    await lastParams({ page: '8' });
    await waitFor(() => expect(pagination.getByRole('button', { name: 'Next Page' })).toBeDisabled());
  },
};

export const OutOfOrderResponses: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    const first = await request(0);
    currentPage.value = 2;
    const second = await request(1);

    second.respond(products.slice(5, 7), 40);
    await rows(canvas, 2);

    first.respond(products.slice(0, 5), 40);
    await wait(300);
    await expect(canvas.getAllByTestId('data-table-row')).toHaveLength(2);
    await expect(canvas.getAllByTestId('data-table-row')[0]).toHaveTextContent('SKU-006');
  },
};

export const OutOfOrderFailure: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    const first = await request(0);
    currentPage.value = 2;
    (await request(1)).respond(products.slice(5, 7), 40);
    await rows(canvas, 2);

    first.fail(500);
    await wait(300);
    await expect(canvas.queryByRole('alert')).not.toBeInTheDocument();
    await expect(onRequestError).not.toHaveBeenCalled();
  },
};

export const UnmountWhileLoading: Story = {
  beforeEach: () => {
    manual = true;
  },
  play: async () => {
    const first = await request(0);
    mounted.value = false;
    await wait(50);
    first.fail(500);
    await wait(200);
    await expect(onRequestError).not.toHaveBeenCalled();
  },
};

const tableRef = ref<{ refetch: () => Promise<void> }>();

/** Regression test: `refetch` used to be read from a child that wasn't mounted yet, so it was always `undefined` */
export const Refetch: Story = {
  render: args => ({
    components: { DataTable },
    setup() {
      return { args, config, tableRef };
    },
    template: '<DataTable ref="tableRef" v-bind="args" :config="config" />',
  }),
  beforeEach: () => {
    manual = true;
  },
  play: async ({ canvas }) => {
    const first = await request(0);
    // Exposed before the first response has arrived
    await expect(tableRef.value?.refetch).toBeTypeOf('function');
    first.respond(products.slice(0, 2));
    await rows(canvas, 2);

    const refetched = tableRef.value!.refetch();
    (await request(1)).respond(products.slice(0, 3));
    await refetched;
    await rows(canvas, 3);
  },
};

export const RowActions: Story = {
  beforeEach: () => {
    config = withActions(baseConfig().addColumn('sku', 'SKU'));
  },
  play: async ({ canvas }) => {
    const [first] = await rows(canvas, 5);
    const row = within(first);
    await expect(row.getAllByTestId('data-table-row-button')).toHaveLength(2);

    await userEvent.click(row.getByRole('button', { name: 'Edit' }));
    await expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));

    await expect(row.getByRole('link', { name: 'Sync' })).toHaveAttribute('href', '#product-1');

    await userEvent.click(row.getByRole('button', { name: 'More actions' }));
    const menu = within(await screen.findByRole('menu'));
    await expect(menu.getAllByRole('menuitem')).toHaveLength(3);
    // Actions in the dropdown keep their link
    await expect(menu.getByRole('menuitem', { name: 'Archive' })).toHaveAttribute('href', '#archive-1');

    await userEvent.click(menu.getByRole('menuitem', { name: 'Delete' }));
    await expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  },
};

export const ThreeActions: Story = {
  beforeEach: () => {
    config = baseConfig()
      .addColumn('sku', 'SKU')
      .addAction({}, DataTableActionButton.Edit)
      .addAction({}, DataTableActionButton.Clone)
      .addAction({}, DataTableActionButton.Delete);
  },
  play: async ({ canvas }) => {
    const [first] = await rows(canvas, 5);
    await expect(within(first).getAllByTestId('data-table-row-button')).toHaveLength(3);
    await expect(within(first).queryByRole('button', { name: 'More actions' })).not.toBeInTheDocument();
  },
};

export const CustomLabelDoesNotLeak: Story = {
  beforeEach: () => {
    baseConfig().addAction({ label: 'Edit product' }, DataTableActionButton.Edit);
    config = baseConfig().addColumn('sku', 'SKU').addAction({}, DataTableActionButton.Edit);
  },
  play: async ({ canvas }) => {
    const [first] = await rows(canvas, 5);
    await expect(within(first).getByRole('button', { name: 'Edit' })).toBeInTheDocument();
  },
};

export const MobileActions: Story = {
  beforeEach: () => {
    config = withActions(baseConfig().addColumn('sku', 'SKU'));
    const original = window.matchMedia.bind(window);
    window.matchMedia = query => {
      const list = original(query);
      return query.includes('max-width')
        ? Object.defineProperty(list, 'matches', { value: true, configurable: true })
        : list;
    };

    return () => {
      window.matchMedia = original;
    };
  },
  play: async ({ canvas }) => {
    const [first] = await rows(canvas, 5);
    await expect(within(first).queryAllByTestId('data-table-row-button')).toHaveLength(0);
    await userEvent.click(within(first).getByRole('button', { name: 'More actions' }));
    const menu = within(await screen.findByRole('menu'));
    await expect(menu.getAllByRole('menuitem')).toHaveLength(5);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  },
};

export const Selection: Story = {
  beforeEach: () => {
    selected.value = [];
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    const boxes = () => canvas.getAllByRole('checkbox', { name: 'Select row' });
    const all = () => canvas.getByRole('checkbox', { name: 'Select all rows' });

    await userEvent.click(boxes()[1]);
    // The ids stay numbers
    await waitFor(() => expect(selected.value).toEqual([2]));
    await waitFor(() => expect(all()).toHaveAttribute('aria-checked', 'mixed'));
    await expect(canvas.getAllByTestId('data-table-row')[1]).toHaveAttribute('data-state', 'selected');

    await userEvent.click(all());
    await waitFor(() => expect([...selected.value!].sort()).toEqual([1, 2, 3, 4, 5]));

    // The selection is kept when going to another page
    currentPage.value = 2;
    await waitFor(() => expect(canvas.getAllByTestId('data-table-row')[0]).toHaveTextContent('SKU-006'));
    await expect(boxes()[0]).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(boxes()[0]);
    await waitFor(() => expect([...selected.value!].sort()).toEqual([1, 2, 3, 4, 5, 6]));

    await userEvent.click(boxes()[0]);
    await waitFor(() => expect([...selected.value!].sort()).toEqual([1, 2, 3, 4, 5]));
  },
};

export const SelectionWithKeyboard: Story = {
  beforeEach: () => {
    selected.value = [];
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    canvas.getAllByRole('checkbox', { name: 'Select row' })[0].focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(selected.value).toEqual([1]));
  },
};

export const SelectBySku: Story = {
  args: { selectionAttribute: 'sku' },
  beforeEach: () => {
    selected.value = ['SKU-002'];
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    const boxes = canvas.getAllByRole('checkbox', { name: 'Select row' });
    await expect(boxes[1]).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(boxes[0]);
    await waitFor(() => expect([...selected.value!].sort()).toEqual(['SKU-001', 'SKU-002']));
  },
};

export const NoSelection: Story = {
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    await expect(canvas.queryByRole('checkbox')).not.toBeInTheDocument();
  },
};

export const ColumnTypes: Story = {
  beforeEach: () => {
    manual = true;
    config = fullConfig().addListColumn('tags', 'tags.*.name', 'Tags');
  },
  play: async ({ canvas }) => {
    (await request(0)).respond([products[0], { ...products[1], price: null, created_at: null }], 2);
    const [first, second] = await rows(canvas, 2);

    await expect(first).toHaveTextContent(/€\s9,95/);
    await expect(within(first).getByRole('img', { name: 'Yes' })).toBeInTheDocument();
    await expect(within(second).getByRole('img', { name: 'No' })).toBeInTheDocument();
    await expect(first.querySelector('time')).toHaveAttribute('datetime', '2026-03-15T12:00:00Z');
    await expect(first).toHaveTextContent('first, second');

    // Missing values render as empty cells
    await expect(second.querySelector('time')).toBeNull();
    await expect(second).not.toHaveTextContent('€');
  },
};

export const HideColumns: Story = {
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    const head = (id: string) =>
      canvas.queryAllByTestId('data-table-head').find(element => element.dataset.columnId === id);

    await userEvent.pointer({ keys: '[MouseRight]', target: head('name')! });
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Hide column' }));
    await waitFor(() => expect(head('name')).toBeUndefined());
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    await userEvent.pointer({ keys: '[MouseRight]', target: head('price')! });
    const trigger = await screen.findByRole('menuitem', { name: 'Columns' });
    trigger.focus();
    await userEvent.keyboard('{ArrowRight}');
    const entry = await screen.findByRole('menuitemcheckbox', { name: 'Name' });
    await expect(entry).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(entry);
    await waitFor(() => expect(head('name')).toBeDefined());
  },
};

export const HiddenColumnsFromUrl: Story = {
  beforeEach: () => {
    const original = window.location.href;
    const next = new URL(original);
    next.searchParams.set('products_hidden', 'name,price');
    history.replaceState(history.state, '', next);
    config = fullConfig(new DataTableConfig<Product>('products', true, 'products_hidden', false));

    return () => history.replaceState(history.state, '', original);
  },
  play: async ({ canvas }) => {
    await rows(canvas, 5);
    const ids = canvas.getAllByTestId('data-table-head').map(element => element.dataset.columnId);
    await expect(ids).toEqual(['sku', 'active', 'created_at']);
  },
};
