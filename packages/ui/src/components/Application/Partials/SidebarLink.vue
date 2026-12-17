<template>
  <component :is="link.as" :aria-current="active ? 'page' : undefined" v-bind="link.attrs">
    <slot />
  </component>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { defaultUiConfig } from '../../../lib/uiConfig';
import type { UiConfig } from '../../../types/UiConfig';

export type SidebarLinkProps = {
  href: string;
  active: boolean;
};

const props = defineProps<SidebarLinkProps>();

const uiConfig = inject<UiConfig>('uiConfig', defaultUiConfig);

const link = computed(() => uiConfig.resolveLink({ href: props.href }));
</script>
