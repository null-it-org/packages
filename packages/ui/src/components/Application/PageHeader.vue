<template>
  <div :class="cn('inline-block pb-2', props.class)">
    <BreadCrumbs
      v-if="resolvedBreadCrumbs"
      :bread-crumbs="resolvedBreadCrumbs"
      class="mb-2"
      data-testid="bread-crumbs"
    />

    <div class="mt-6 sm:mt-0 md:flex md:items-center md:justify-between">
      <div class="min-w-0 flex-1">
        <h1
          class="text-foreground text-2xl/7 font-bold sm:truncate sm:text-3xl sm:tracking-tight"
          data-testid="page-header-title"
        >
          {{ title }}
        </h1>

        <h2
          v-if="subtitle"
          class="text-muted-foreground text-base/9 sm:truncate sm:text-lg sm:tracking-tight"
          data-testid="page-header-subtitle"
        >
          {{ subtitle }}
        </h2>
      </div>
      <div v-if="$slots.buttons" class="mt-4 flex shrink-0 gap-2 md:mt-0 md:ml-4">
        <slot name="buttons" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { cn } from '../../lib/utils';
import type { BreadCrumbEntry } from '../../types/BreadCrumbEntry';
import { usePage } from '@inertiajs/vue3';
import { computed, type HTMLAttributes } from 'vue';
import BreadCrumbs from './BreadCrumbs.vue';

export type PageHeaderProps = {
  title: string;
  subtitle?: string;
  /** Defaults to the `breadcrumbs` prop of the current Inertia page */
  breadCrumbs?: BreadCrumbEntry[];
  class?: HTMLAttributes['class'];
};

const props = withDefaults(defineProps<PageHeaderProps>(), {
  subtitle: undefined,
  breadCrumbs: undefined,
});

defineSlots<{
  buttons?: () => unknown;
}>();

const page = usePage();

// A computed rather than a prop default, so it follows Inertia visits when the header lives in a persistent layout
const resolvedBreadCrumbs = computed(
  () => props.breadCrumbs ?? (page.props?.breadcrumbs as BreadCrumbEntry[] | undefined),
);
</script>
