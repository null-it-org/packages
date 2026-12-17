<template>
  <Card :class="cn('flex flex-col gap-2 rounded-md py-4', props.class)">
    <CardHeader v-if="title || $slots.title" class="py-0">
      <CardTitle class="text-primary text-lg">
        <slot name="title">{{ title }}</slot>
      </CardTitle>
    </CardHeader>

    <CardContent v-if="$slots.default" class="grow">
      <slot name="default" />
    </CardContent>

    <CardFooter v-if="$slots.footer" class="mt-auto pb-0">
      <slot name="footer" />
    </CardFooter>
  </Card>
</template>

<script setup lang="ts">
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { HTMLAttributes } from 'vue';

export type PanelProps = {
  title?: string;
  class?: HTMLAttributes['class'];
};

defineOptions({ name: 'UiPanel' });

const props = withDefaults(defineProps<PanelProps>(), {
  title: undefined,
  class: undefined,
});
</script>
