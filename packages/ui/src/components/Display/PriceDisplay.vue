<template>
  <span :class="cn('block w-full text-right', props.class)">{{ formatPrice(price, currency, locale) }}</span>
</template>

<script setup lang="ts">
import { type Currency, formatPrice } from '@/lib/Currency';
import { cn } from '@/lib/utils';
import type { HTMLAttributes } from 'vue';

export type PriceDisplayProps = {
  currency: Currency;
  price: number;
  locale?: string;
  class?: HTMLAttributes['class'];
};

const props = withDefaults(defineProps<PriceDisplayProps>(), {
  locale: 'nl-NL',
  class: undefined,
});
</script>
