<template>
  <div :class="props.class">
    <nav aria-label="Breadcrumb" class="hidden sm:flex">
      <ol class="flex items-center" role="list">
        <li
          v-for="(item, index) in items"
          :key="`${index}_${item.url}`"
          class="flex items-center"
          data-testid="bread-crumb-item"
        >
          <span v-if="index > 0" aria-hidden="true" class="text-muted-foreground shrink-0 px-2">/</span>
          <component
            :is="item.link.as"
            v-bind="item.link.attrs"
            :aria-current="item.isCurrent ? 'page' : undefined"
            :class="
              cn(
                'focus-visible:ring-ring/50 cursor-pointer rounded-sm text-sm outline-none focus-visible:ring-3',
                item.isCurrent ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground font-medium',
              )
            "
            :data-testid="item.isCurrent ? 'bread-crumb-current' : 'bread-crumb'"
          >
            {{ item.title }}
          </component>
        </li>
      </ol>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { defaultUiConfig } from '../../lib/uiConfig';
import { cn } from '../../lib/utils';
import type { BreadCrumbEntry } from '../../types/BreadCrumbEntry';
import type { UiConfig } from '../../types/UiConfig';
import { computed, inject, watchEffect, type HTMLAttributes } from 'vue';

export type BreadCrumbsProps = {
  /** From root to current page; the last entry is marked as the current page */
  breadCrumbs?: BreadCrumbEntry[];
  class?: HTMLAttributes['class'];
};

const props = withDefaults(defineProps<BreadCrumbsProps>(), {
  breadCrumbs: () => [],
});

const uiConfig = inject<UiConfig>('uiConfig', defaultUiConfig);

const items = computed(() => {
  // Not `slice(-max)`, as that would show everything for a maximum of 0
  const visible = props.breadCrumbs.slice(Math.max(0, props.breadCrumbs.length - uiConfig.maxBreadCrumbs));

  return visible.map(({ title, url }, index) => ({
    title,
    url,
    // By position rather than URL, so an earlier entry with the same URL isn't marked too
    isCurrent: index === visible.length - 1,
    link: uiConfig.resolveLink({ href: url }),
  }));
});

watchEffect(() => {
  if (new Set(props.breadCrumbs.map(({ url }) => url)).size !== props.breadCrumbs.length) {
    console.warn('[ui] Duplicate URLs found in breadCrumbs.');
  }
});
</script>
