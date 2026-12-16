<template>
  <div :class="cn('[&_.vel-btns-wrapper_.disable]:!cursor-not-allowed', props.class)" data-testid="light-box">
    <button
      :disabled="images.length === 0"
      class="block cursor-pointer disabled:cursor-not-allowed"
      data-testid="light-box-target"
      type="button"
      @click="show"
    >
      <slot />
    </button>

    <VueEasyLightbox
      :imgs="images"
      :index="index"
      :visible="visible"
      data-testid="light-box-popover"
      @hide="visible = false"
      @on-index-change="onIndexChange"
    />
  </div>
</template>

<script setup lang="ts">
import { cn } from '../../lib/utils';
import { ref, type HTMLAttributes } from 'vue';
import VueEasyLightbox from 'vue-easy-lightbox';

export type LightBoxImage = {
  src: string;
  title: string;
};

export type LightBoxProps = {
  images: LightBoxImage[];
  startIndex?: number;
  class?: HTMLAttributes['class'];
};

const props = withDefaults(defineProps<LightBoxProps>(), {
  startIndex: 0,
});

const visible = ref(false);
const index = ref(props.startIndex);

function show(): void {
  index.value = props.startIndex;
  visible.value = true;
}

// Keep the bound index in sync, so reopening on startIndex is seen as a change
function onIndexChange(_oldIndex: number, newIndex: number): void {
  index.value = newIndex;
}
</script>
