import type { Meta, StoryObj } from '@storybook/vue3-vite';

import CodeBlock from './CodeBlock.vue';
import hljs from 'highlight.js/lib/core';
import { expect, fn, spyOn, userEvent, waitFor } from 'storybook/test';
import { nextTick, ref } from 'vue';

const meta: Meta<typeof CodeBlock> = {
  component: CodeBlock,
};

export default meta;
type Story = StoryObj<typeof CodeBlock>;

// highlight.js is loaded asynchronously, the first load can take a moment
const wait = { timeout: 5000 };

function code(canvasElement: HTMLElement): HTMLElement {
  return canvasElement.querySelector<HTMLElement>('pre code')!;
}

export const Primary: Story = {
  args: {
    code: { hello: 'world' },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(code(canvasElement).querySelector('.hljs-attr')).not.toBeNull(), wait);
    await expect(code(canvasElement).textContent).toBe('{\n  "hello": "world"\n}');
    await expect(code(canvasElement)).toHaveClass('hljs', 'language-json');
  },
};

export const Javascript: Story = {
  args: {
    code: `function helloWorld() {
  console.log('Hello, world!');
}`,
    language: 'javascript',
  },
  play: async ({ canvasElement, args }) => {
    await waitFor(() => expect(code(canvasElement).querySelector('.hljs-keyword')).not.toBeNull(), wait);
    await expect(code(canvasElement).textContent).toBe(args.code);
    await expect(code(canvasElement)).toHaveClass('language-javascript');
  },
};

export const Autodetected: Story = {
  args: {
    code: `<!DOCTYPE html>
<html lang="en">
  <body>
    <p class="greeting">Hello</p>
  </body>
</html>`,
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(code(canvasElement)).toHaveClass('language-xml'), wait);
    await expect(code(canvasElement).querySelector('.hljs-tag')).not.toBeNull();
  },
};

export const ObjectWithExplicitLanguage: Story = {
  args: {
    code: { hello: 'world' },
    language: 'plaintext',
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(code(canvasElement)).toHaveClass('language-plaintext'), wait);
    await expect(code(canvasElement).querySelector('span')).toBeNull();
  },
};

export const EscapesMarkup: Story = {
  args: {
    code: '<img src="x" onerror="alert(1)"><script>alert(2)</script>',
    language: 'xml',
  },
  play: async ({ canvasElement, args }) => {
    await waitFor(() => expect(code(canvasElement).querySelector('.hljs-tag')).not.toBeNull(), wait);
    await expect(code(canvasElement).querySelector('img, script')).toBeNull();
    await expect(code(canvasElement).textContent).toBe(args.code);
  },
};

export const UnknownLanguage: Story = {
  args: {
    code: '<b>not bold</b>',
    language: 'not-a-language',
  },
  beforeEach: () => {
    const warn = spyOn(console, 'warn').mockImplementation(fn());
    return () => warn.mockRestore();
  },
  play: async ({ canvasElement, args }) => {
    await waitFor(
      () => expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('"not-a-language" is not registered')),
      wait,
    );
    await expect(code(canvasElement).textContent).toBe(args.code);
    await expect(code(canvasElement).children).toHaveLength(0);
  },
};

export const ConsumerRegisteredLanguage: Story = {
  args: {
    code: 'shout hello',
    language: 'shoutlang',
  },
  beforeEach: () => {
    hljs.registerLanguage('shoutlang', () => ({ keywords: 'shout', contains: [] }));
    return () => hljs.unregisterLanguage('shoutlang');
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(code(canvasElement).querySelector('.hljs-keyword')).toHaveTextContent('shout'), wait);
  },
};

export const Empty: Story = {
  play: async ({ canvasElement }) => {
    await expect(code(canvasElement).textContent).toBe('');
  },
};

export const CustomClass: Story = {
  args: {
    code: 'SELECT id FROM users;',
    language: 'sql',
  },
  render: args => ({
    components: { CodeBlock },
    setup: () => ({ args }),
    template: '<CodeBlock v-bind="args" class="w-96 text-lg" />',
  }),
  play: async ({ canvas }) => {
    const pre = canvas.getByTestId('code-block');
    await expect(pre).toHaveClass('w-96', 'text-lg');
    await expect(pre).not.toHaveClass('text-sm');
  },
};

export const LongLines: Story = {
  args: {
    code: `const message = '${'a very long line '.repeat(20)}';`,
    language: 'javascript',
  },
  render: args => ({
    components: { CodeBlock },
    setup: () => ({ args }),
    template: '<CodeBlock v-bind="args" class="w-96" />',
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(code(canvasElement).querySelector('.hljs-string')).not.toBeNull(), wait);
    const element = code(canvasElement);
    await expect(element.scrollWidth).toBeGreaterThan(element.clientWidth);
    // The scrollable region must be reachable by keyboard
    await userEvent.tab();
    await expect(element).toHaveFocus();
  },
};

const reactiveCode = ref<string | object>('');
const reactiveLanguage = ref<string>();

export const ReactiveUpdates: Story = {
  render: () => ({
    components: { CodeBlock },
    setup() {
      reactiveCode.value = 'const first = 1;';
      reactiveLanguage.value = 'javascript';
      return { reactiveCode, reactiveLanguage };
    },
    template: '<CodeBlock :code="reactiveCode" :language="reactiveLanguage" />',
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(code(canvasElement).querySelector('.hljs-keyword')).toHaveTextContent('const'), wait);

    reactiveCode.value = 'let second = 2;';
    await waitFor(() => expect(code(canvasElement).querySelector('.hljs-keyword')).toHaveTextContent('let'));
    await expect(code(canvasElement).textContent).toBe('let second = 2;');

    // Two updates in quick succession: only the last one may end up rendered
    reactiveCode.value = 'var stale = 3;';
    await nextTick();
    reactiveLanguage.value = undefined;
    reactiveCode.value = { latest: true };
    await waitFor(() => expect(code(canvasElement)).toHaveClass('language-json'));
    await expect(code(canvasElement).textContent).toBe('{\n  "latest": true\n}');
    await expect(code(canvasElement)).not.toHaveClass('language-javascript');
  },
};
