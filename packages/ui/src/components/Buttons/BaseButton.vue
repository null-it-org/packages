<template>
  <Button
    :as="link?.as ?? 'button'"
    :class="[
      'disabled:pointer-events-auto disabled:cursor-not-allowed',
      isDisabledLink && 'cursor-not-allowed opacity-50',
      props.class,
    ]"
    :size="resolveSize(!!$slots.default)"
    :variant="variant"
    v-bind="elementAttrs"
    data-testid="base-button"
    @click.capture="onClickCapture"
  >
    <Icon v-if="iconProps" class="icon" v-bind="iconProps" data-testid="base-button-icon" />
    <slot />
  </Button>
</template>

<script setup lang="ts">
import { defaultUiConfig } from '../../lib/uiConfig';
import type { LinkProps } from '../../types/LinkProps';
import type { UiConfig } from '../../types/UiConfig';
import { Icon, type IconifyIconProps } from '@iconify/vue';
import { computed, inject, onMounted, useAttrs, useSlots, type HTMLAttributes } from 'vue';
import type { ButtonVariants } from '../ui/button';
import Button from '../ui/button/Button.vue';

const uiConfig = inject<UiConfig>('uiConfig', defaultUiConfig);

export type BaseButtonProps = {
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
  class?: HTMLAttributes['class'];
  icon?: string | IconifyIconProps;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
} & Partial<LinkProps>;

const props = withDefaults(defineProps<BaseButtonProps>(), {
  variant: 'default',
  size: 'default',
  type: 'button',
  download: undefined,
});

const isDisabledLink = computed(() => !!props.href && props.disabled);

const link = computed(() => {
  if (!props.href) {
    return undefined;
  }

  // Without an href the anchor can't be followed or focused
  if (props.disabled) {
    return { as: 'a', attrs: { 'role': 'link', 'aria-disabled': true } };
  }

  const { href, method, target, download } = props;
  return uiConfig.resolveLink({ href, method, target, download });
});

const elementAttrs = computed(() => link.value?.attrs ?? { type: props.type, disabled: props.disabled });

const iconProps = computed<IconifyIconProps | undefined>(() =>
  !props.icon ? undefined : typeof props.icon === 'string' ? { icon: props.icon } : props.icon,
);

// A function rather than a computed, because slot presence is not a reactive dependency
function resolveSize(hasContent: boolean): ButtonVariants['size'] {
  const size = props.size ?? 'default';

  // If there is nothing in the default slot and we have an icon, button becomes square for icon
  if (!props.icon || hasContent || size.startsWith('icon')) {
    return size;
  }

  return size === 'default' ? 'icon' : (`icon-${size}` as ButtonVariants['size']);
}

function onClickCapture(event: MouseEvent): void {
  if (isDisabledLink.value) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

const attrs = useAttrs();
const slots = useSlots();
onMounted(() => {
  if (props.icon && !slots.default && !attrs['aria-label'] && !attrs['aria-labelledby'] && !attrs.title) {
    console.warn('[ui] Icon-only buttons need an accessible name. Pass `aria-label`, `aria-labelledby` or `title`.');
  }
});
</script>
