<template>
  <pre :class="cn('text-sm', props.class)" data-testid="code-block"><code
    v-if="html !== undefined"
    :class="codeClass"
    :innerHTML="html"
    tabindex="0"
  /><code v-else :class="codeClass" tabindex="0">{{ text }}</code></pre>
</template>

<script lang="ts">
import type { HLJSApi } from 'highlight.js';

let highlighter: Promise<HLJSApi> | undefined;

// Loaded on first use, so consumers that never render a CodeBlock don't download highlight.js
function loadHighlighter(): Promise<HLJSApi> {
  highlighter ??= import('highlight.js/lib/common').then(
    module => module.default,
    (error: unknown) => {
      highlighter = undefined;
      throw error;
    },
  );

  return highlighter;
}
</script>

<script setup lang="ts">
import { cn } from '@/lib/utils';
import { computed, ref, watch, type HTMLAttributes } from 'vue';

export type CodeBlockProps = {
  code?: string | object;
  language?: string;
  class?: HTMLAttributes['class'];
};

const props = withDefaults(defineProps<CodeBlockProps>(), {
  code: '',
  language: undefined,
  class: undefined,
});

const text = computed(() => (typeof props.code === 'string' ? props.code : JSON.stringify(props.code, null, 2)));
// Objects are always serialised to JSON, so there is nothing to detect
const language = computed(() => props.language || (typeof props.code === 'string' ? undefined : 'json'));

const html = ref<string>();
const detectedLanguage = ref<string>();
const codeClass = computed(() => [
  'hljs block overflow-x-auto rounded p-4',
  detectedLanguage.value && `language-${detectedLanguage.value}`,
]);

watch(
  [text, language],
  async ([code, lang], _, onCleanup) => {
    let stale = false;
    onCleanup(() => (stale = true));

    // Show the new code as plain text until it has been highlighted
    html.value = undefined;
    detectedLanguage.value = lang;

    // Highlighting is client-side only
    if (typeof window === 'undefined' || !code) {
      return;
    }

    try {
      const hljs = await loadHighlighter();
      if (stale || (lang && !hljs.getLanguage(lang))) {
        if (!stale) {
          console.warn(`[ui] CodeBlock: language "${lang}" is not registered with highlight.js.`);
        }
        return;
      }

      const result = lang ? hljs.highlight(code, { language: lang }) : hljs.highlightAuto(code);
      html.value = result.value;
      detectedLanguage.value = result.language;
    } catch (error) {
      console.error('[ui] CodeBlock: highlighting failed.', error);
    }
  },
  { immediate: true },
);
</script>

<!-- A style import instead of a script import, so the theme is bundled into style.css rather than left in index.js -->
<style>
@import 'highlight.js/styles/vs2015.min.css';
</style>
