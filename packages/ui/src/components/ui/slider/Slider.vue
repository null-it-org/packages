<script setup lang="ts">
import type { SliderRootEmits, SliderRootProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { reactiveOmit } from '@vueuse/core';
import { SliderRange, SliderRoot, SliderThumb, SliderTrack, useForwardPropsEmits } from 'reka-ui';
import { cn } from '@/lib/utils';

const props = defineProps<
  SliderRootProps & {
    class?: HTMLAttributes['class'];
    thumbAttrs?: (index: number) => Record<string, unknown>;
  }
>();
const emits = defineEmits<SliderRootEmits>();

const delegatedProps = reactiveOmit(props, 'class', 'thumbAttrs');

const forwarded = useForwardPropsEmits(delegatedProps, emits);
</script>

<template>
  <SliderRoot
    :class="
      cn(
        'relative flex w-full cursor-pointer touch-none items-center select-none data-[disabled]:cursor-not-allowed data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2 data-[orientation=vertical]:flex-col',
        props.class,
      )
    "
    v-bind="forwarded"
  >
    <SliderTrack
      class="bg-secondary relative h-2 w-full grow overflow-hidden rounded-full data-[orientation=vertical]:w-2"
    >
      <SliderRange class="bg-primary absolute h-full data-[orientation=vertical]:w-full" />
    </SliderTrack>
    <SliderThumb
      v-for="(_, key) in modelValue"
      :key="key"
      v-bind="thumbAttrs?.(key)"
      class="border-primary bg-background ring-offset-background focus-visible:ring-ring block h-5 w-5 cursor-grab rounded-full border-2 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:cursor-grabbing data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
    />
  </SliderRoot>
</template>
