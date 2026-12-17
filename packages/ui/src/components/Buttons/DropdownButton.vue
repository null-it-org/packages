<template>
  <DropdownMenu>
    <DropdownMenuTrigger :disabled="disabled" as-child>
      <BaseButton
        :aria-label="label ? undefined : 'Actions'"
        :class="cn('disabled:pointer-events-auto disabled:cursor-not-allowed', props.class)"
        :disabled="disabled"
        :icon="icon"
        :size="size"
        :variant="variant"
        v-bind="$attrs"
      >
        <template v-if="label" #default>{{ label }}</template>
      </BaseButton>
    </DropdownMenuTrigger>
    <DropdownMenuContent>
      <template v-for="(option, index) in options" :key="index">
        <DropdownMenuItem
          :as-child="!!resolveOptionLink(option)"
          :class="optionVariants[option.variant ?? 'default']"
          :data-dropdown-item-action="option.label"
          :disabled="option.disabled"
          @select="option.onClick?.()"
        >
          <component
            :is="resolveOptionLink(option)!.as"
            v-if="resolveOptionLink(option)"
            v-bind="resolveOptionLink(option)!.attrs"
          >
            <Icon v-if="option.icon" :icon="option.icon" aria-hidden="true" class="size-4 shrink-0" />
            {{ option.label }}
          </component>
          <template v-else>
            <Icon v-if="option.icon" :icon="option.icon" aria-hidden="true" class="size-4 shrink-0" />
            {{ option.label }}
          </template>
        </DropdownMenuItem>
      </template>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script setup lang="ts">
import { defaultUiConfig } from '../../lib/uiConfig';
import { cn } from '../../lib/utils';
import type { LinkProps } from '../../types/LinkProps';
import type { ResolvedLink, UiConfig } from '../../types/UiConfig';
import { Icon, type IconifyIconProps } from '@iconify/vue';
import { inject, type HTMLAttributes } from 'vue';
import type { ButtonVariants } from '../ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import BaseButton from './BaseButton.vue';

export type DropdownButtonOption = {
  label: string;
  icon?: string;
  onClick?: () => void;
  variant?: 'default' | 'destructive' | 'positive';
  disabled?: boolean;
} & Partial<LinkProps>;

export type DropdownButtonProps = {
  options: DropdownButtonOption[];
  icon?: string | IconifyIconProps;
  /** Text on the trigger. Without it the trigger is icon-only, labelled "Actions" unless an `aria-label` is passed */
  label?: string;
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
  disabled?: boolean;
  class?: HTMLAttributes['class'];
};

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DropdownButtonProps>(), {
  icon: 'mdi:chevron-down',
  label: undefined,
  variant: 'outline',
  size: 'default',
});

const uiConfig = inject<UiConfig>('uiConfig', defaultUiConfig);

const optionVariants = {
  default: '',
  destructive: 'text-destructive focus:bg-destructive/10 focus:text-destructive',
  positive: 'text-green-800 focus:bg-green-500/20 focus:text-green-800 dark:text-green-300 dark:focus:text-green-300',
};

// Disabled links are rendered as a plain item, so they can't be followed
function resolveOptionLink({
  href,
  method,
  target,
  download,
  disabled,
}: DropdownButtonOption): ResolvedLink | undefined {
  return href && !disabled ? uiConfig.resolveLink({ href, method, target, download }) : undefined;
}
</script>
