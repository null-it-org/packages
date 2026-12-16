import { h, type FunctionalComponent } from 'vue';
import type { BaseButtonProps } from './BaseButton.vue';
import BaseButton from './BaseButton.vue';

export { default as BaseButton, type BaseButtonProps } from './BaseButton.vue';

type DefaultButtonType = Pick<BaseButtonProps, 'icon' | 'variant' | 'type'>;

function createButton(defaults: DefaultButtonType, label: string): FunctionalComponent<BaseButtonProps> {
  return (props, { attrs, slots }) =>
    h(
      BaseButton,
      {
        // Without content the button is icon-only, so it needs an accessible name
        ...(slots.default ? {} : { 'aria-label': label }),
        ...props,
        ...defaults,
        ...attrs,
      },
      slots,
    );
}

export const DeleteButton = createButton({ icon: 'mdi:trash-can-outline', variant: 'destructive' }, 'Delete');

export const SyncButton = createButton({ icon: 'mdi:sync', variant: 'default' }, 'Sync');

export const SubmitButton = createButton(
  { type: 'submit', icon: 'mdi:content-save-outline', variant: 'positive' },
  'Submit',
);

export { default as DropdownButton, type DropdownButtonOption, type DropdownButtonProps } from './DropdownButton.vue';
