<template>
  <Sonner v-bind="props" :class="cn('toaster group', props.class)" :style="{ ...themeStyle, ...props.style }">
    <template #success-icon>
      <Icon class="size-4" data-icon="mdi:check-circle-outline" icon="mdi:check-circle-outline" />
    </template>
    <template #info-icon>
      <Icon class="size-4" data-icon="mdi:information-outline" icon="mdi:information-outline" />
    </template>
    <template #warning-icon>
      <Icon class="size-4" data-icon="mdi:alert-outline" icon="mdi:alert-outline" />
    </template>
    <template #error-icon>
      <Icon class="size-4" data-icon="mdi:alert-octagon-outline" icon="mdi:alert-octagon-outline" />
    </template>
    <template #loading-icon>
      <div>
        <Icon class="size-4 animate-spin" data-icon="mdi:loading" icon="mdi:loading" />
      </div>
    </template>
    <template #close-icon>
      <Icon class="size-4" data-icon="mdi:close" icon="mdi:close" />
    </template>
  </Sonner>
</template>

<script setup lang="ts">
import { cn } from '@/lib/utils';
import { Icon } from '@iconify/vue';
import type { ToasterProps } from 'vue-sonner';
import { Toaster as Sonner } from 'vue-sonner';

defineOptions({ name: 'NotificationToaster' });

const props = defineProps<ToasterProps>();

const themeStyle = {
  '--normal-bg': 'var(--popover)',
  '--normal-text': 'var(--popover-foreground)',
  '--normal-border': 'var(--border)',
  '--border-radius': 'var(--radius)',
};
</script>
