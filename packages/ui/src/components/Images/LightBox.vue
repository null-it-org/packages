<template>
  <div :class="cn(props.class)" data-testid="light-box">
    <button
      ref="trigger"
      :disabled="images.length === 0"
      class="block cursor-zoom-in disabled:cursor-not-allowed"
      data-testid="light-box-target"
      type="button"
      @click="show"
    >
      <slot />
    </button>

    <!-- On `body`, so a transformed ancestor can't clip the overlay. Client only, for SSR -->
    <Teleport v-if="isMounted" to="body">
      <FocusScope :trapped="visible" loop @mount-auto-focus.prevent @unmount-auto-focus.prevent>
        <VueEasyLightbox
          :aria-modal="true"
          :imgs="images"
          :index="index"
          :visible="visible"
          aria-label="Image preview"
          data-testid="light-box-popover"
          role="dialog"
          @hide="hide"
          @on-index-change="onIndexChange"
        >
          <template #close-btn="{ close }">
            <button
              ref="closeButton"
              :class="cn(controlClass, 'fixed top-4 right-4')"
              aria-label="Close"
              type="button"
              @click="close"
            >
              <Icon icon="mdi:close" />
            </button>
          </template>

          <template #prev-btn="{ prev }">
            <button
              v-if="images.length > 1"
              :aria-disabled="index <= 0"
              :class="cn(controlClass, 'fixed top-1/2 left-4 -translate-y-1/2')"
              aria-label="Previous image"
              type="button"
              @click="prev"
            >
              <Icon icon="mdi:chevron-left" />
            </button>
          </template>

          <template #next-btn="{ next }">
            <button
              v-if="images.length > 1"
              :aria-disabled="index >= images.length - 1"
              :class="cn(controlClass, 'fixed top-1/2 right-4 -translate-y-1/2')"
              aria-label="Next image"
              type="button"
              @click="next"
            >
              <Icon icon="mdi:chevron-right" />
            </button>
          </template>

          <template #toolbar="{ toolbarMethods }">
            <div class="fixed bottom-4 left-1/2 flex -translate-x-1/2 gap-1">
              <button
                v-for="action in toolbarActions"
                :key="action.method"
                :aria-label="action.label"
                :class="controlClass"
                type="button"
                @click="(toolbarMethods as ToolbarMethods)[action.method]()"
              >
                <Icon :icon="action.icon" />
              </button>
            </div>
          </template>
        </VueEasyLightbox>
      </FocusScope>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { FocusScope } from 'reka-ui';
import { nextTick, onMounted, ref, useTemplateRef, type HTMLAttributes } from 'vue';
import VueEasyLightbox from 'vue-easy-lightbox';
import { cn } from '../../lib/utils';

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

type ToolbarMethods = Record<'zoomIn' | 'zoomOut' | 'resize' | 'rotateLeft' | 'rotateRight', () => void>;

const toolbarActions = [
  { method: 'zoomIn', label: 'Zoom in', icon: 'mdi:magnify-plus-outline' },
  { method: 'zoomOut', label: 'Zoom out', icon: 'mdi:magnify-minus-outline' },
  { method: 'resize', label: 'Reset zoom', icon: 'mdi:fit-to-screen-outline' },
  { method: 'rotateLeft', label: 'Rotate left', icon: 'mdi:rotate-left' },
  { method: 'rotateRight', label: 'Rotate right', icon: 'mdi:rotate-right' },
] as const;

const controlClass =
  'flex size-10 cursor-pointer items-center justify-center rounded-full bg-black/50 text-2xl text-white outline-none transition-colors hover:bg-black/70 focus-visible:ring-3 focus-visible:ring-white/70 aria-disabled:cursor-not-allowed aria-disabled:opacity-40';

const trigger = useTemplateRef('trigger');
const closeButton = useTemplateRef('closeButton');
const isMounted = ref(false);
const visible = ref(false);
const index = ref(props.startIndex);

onMounted(() => {
  isMounted.value = true;
});

async function show(): Promise<void> {
  index.value = props.startIndex;
  visible.value = true;
  await nextTick();
  closeButton.value?.focus();
}

async function hide(): Promise<void> {
  visible.value = false;
  // Wait until the focus trap is released
  await nextTick();
  trigger.value?.focus();
}

// Keep the bound index in sync, so reopening on startIndex is seen as a change
function onIndexChange(_oldIndex: number, newIndex: number): void {
  index.value = newIndex;
}
</script>
