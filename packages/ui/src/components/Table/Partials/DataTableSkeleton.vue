<template>
  <div
    :class="['flex w-full flex-col items-center gap-2 transition-opacity', visible ? 'opacity-100' : 'opacity-0']"
    aria-label="Loading"
    data-testid="data-table-skeleton"
    role="status"
  >
    <Skeleton class="h-8 w-full rounded-lg" />
    <Skeleton class="h-11 w-full rounded-lg" />
    <Skeleton v-for="row in perPage" :key="row" class="h-12 w-full rounded-lg" />
    <Skeleton class="h-8 w-1/2 rounded-lg" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { Skeleton } from '../../ui/skeleton';

const props = withDefaults(defineProps<{ delay?: number; perPage?: number }>(), {
  delay: 50,
  perPage: 10,
});

// Stays invisible at first, so fast responses don't flash a skeleton
const visible = ref(props.delay <= 0);
let timeout: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
  timeout = setTimeout(() => (visible.value = true), props.delay);
});
onBeforeUnmount(() => clearTimeout(timeout));
</script>
