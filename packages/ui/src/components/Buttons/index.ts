import { h, type FunctionalComponent } from 'vue';
import type { BaseButtonProps } from './BaseButton.vue';
import BaseButton from './BaseButton.vue';

export { default as BaseButton, type BaseButtonProps } from './BaseButton.vue';

type DefaultButtonType = Pick<BaseButtonProps, 'icon' | 'variant' | 'type'>;

function createButton(defaults: DefaultButtonType, label: string): FunctionalComponent<BaseButtonProps> {
  return (props, { attrs, slots }) => {
    // Bindings that resolve to `undefined` must not wipe out the defaults
    const given = Object.fromEntries(Object.entries({ ...props, ...attrs }).filter(([, value]) => value !== undefined));
    const isNamed = slots.default || given['aria-labelledby'] || given.title;

    return h(
      BaseButton,
      {
        // Without content the button is icon-only, so it needs an accessible name
        ...(isNamed ? {} : { 'aria-label': label }),
        ...defaults,
        ...given,
      },
      slots,
    );
  };
}

export const AddButton = createButton({ icon: 'mdi:plus', variant: 'default' }, 'Add');

export const CancelButton = createButton({ icon: 'mdi:close-circle-outline', variant: 'outline' }, 'Cancel');

export const CloneButton = createButton({ icon: 'mdi:content-copy', variant: 'secondary' }, 'Clone');

export const ConnectButton = createButton({ icon: 'mdi:link-variant', variant: 'secondary' }, 'Connect');

export const DeleteButton = createButton({ icon: 'mdi:trash-can-outline', variant: 'destructive' }, 'Delete');

export const EditButton = createButton({ icon: 'mdi:pencil-outline', variant: 'default' }, 'Edit');

export const ReloadButton = createButton({ icon: 'mdi:reload', variant: 'outline' }, 'Reload');

export const SaveButton = createButton({ icon: 'mdi:content-save-outline', variant: 'positive' }, 'Save');

export const SettingsButton = createButton({ icon: 'mdi:cog-outline', variant: 'secondary' }, 'Settings');

export const SyncButton = createButton({ icon: 'mdi:sync', variant: 'default' }, 'Sync');

export const SubmitButton = createButton(
  { type: 'submit', icon: 'mdi:content-save-outline', variant: 'positive' },
  'Submit',
);

export { default as DropdownButton, type DropdownButtonOption, type DropdownButtonProps } from './DropdownButton.vue';
