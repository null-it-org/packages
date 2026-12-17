<template>
  <TooltipProvider :delay-duration="0">
    <Tooltip
      :disabled="isDisabled(!!$slots.content)"
      :open="open && !isDisabled(!!$slots.content)"
      disable-closing-trigger
      @update:open="onOpenChange"
    >
      <TooltipTrigger
        :as-child="asChild"
        :class="cn(!asChild && triggerClasses(isDisabled(!!$slots.content)), props.class)"
        :type="asChild ? undefined : 'button'"
        v-bind="$attrs"
        @click="onTriggerClick(!!$slots.content)"
      >
        <slot />
      </TooltipTrigger>

      <TooltipContent
        :align="position.align"
        :class="
          cn(
            'bg-primary text-primary-foreground max-w-(--reka-tooltip-content-available-width) overflow-visible border-transparent',
            contentClass,
          )
        "
        :side="position.side"
        data-testid="default-tooltip-content"
        @escape-key-down="setOpen(false)"
        @pointer-down-outside="onPointerDownOutside"
      >
        <slot name="content">{{ content }}</slot>
        <TooltipArrow class="fill-primary" />
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>

<script setup lang="ts">
import { cn } from '../../lib/utils';
import { TooltipArrow, type TooltipContentProps } from 'reka-ui';
import { computed, ref, type HTMLAttributes } from 'vue';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

type Side = NonNullable<TooltipContentProps['side']>;
type Align = NonNullable<TooltipContentProps['align']>;

/** `auto` prefers the top. Every placement flips to another side when there is no room. */
export type Placement = `${Side | 'auto'}${'' | '-start' | '-end'}`;

export type DefaultTooltipProps = {
  /** Text shown in the tooltip. Use the `content` slot for markup. */
  content?: string;
  placement?: Placement;
  /** When false, the tooltip opens and closes by clicking the trigger instead. */
  showOnHover?: boolean;
  /** Keep the tooltip open when clicking outside of it. */
  disableClickAway?: boolean;
  disabled?: boolean;
  /** Controls visibility when set. Supports `v-model:show`. */
  show?: boolean;
  underline?: boolean;
  /** Use the element in the default slot as the trigger, instead of wrapping it in a button. */
  asChild?: boolean;
  class?: HTMLAttributes['class'];
  contentClass?: HTMLAttributes['class'];
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DefaultTooltipProps>(), {
  content: undefined,
  placement: 'top',
  showOnHover: true,
  show: undefined,
  underline: true,
});

const emit = defineEmits<{
  'update:show': [show: boolean];
}>();

const internalOpen = ref(false);
const open = computed(() => props.show ?? internalOpen.value);

const position = computed(() => {
  const [side, align = 'center'] = props.placement.split('-') as [Side | 'auto', Align?];
  return { side: side === 'auto' ? 'top' : side, align };
});

// Takes slot presence as an argument, because it is not a reactive dependency
function isDisabled(hasContentSlot: boolean): boolean {
  return props.disabled || (!props.content && !hasContentSlot);
}

function triggerClasses(disabled: boolean) {
  return [
    'rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
    disabled ? 'cursor-default' : 'cursor-pointer',
    props.underline && 'underline decoration-slate-400 decoration-dotted underline-offset-3',
  ];
}

function setOpen(value: boolean): void {
  if (value === open.value) {
    return;
  }

  internalOpen.value = value;
  emit('update:show', value);
}

// reka-ui requests changes on hover, focus, blur, scroll etc. None of those apply to a click tooltip
function onOpenChange(value: boolean): void {
  if (props.showOnHover) {
    setOpen(value);
  }
}

function onTriggerClick(hasContentSlot: boolean): void {
  if (isDisabled(hasContentSlot)) {
    return;
  }

  // In hover mode a click only opens, which is what makes the tooltip reachable on touch screens
  setOpen(props.showOnHover || !open.value);
}

function onPointerDownOutside(event: Event): void {
  // Already prevented when the pointer is on our own trigger, which handles its own clicks
  if (event.defaultPrevented) {
    return;
  }

  if (props.disableClickAway) {
    event.preventDefault();
  } else {
    setOpen(false);
  }
}
</script>
