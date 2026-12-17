import type { DataTableAction } from './DataTableAction';

export enum DataTableActionButton {
  Edit = 'editButton',
  Delete = 'deleteButton',
  Clone = 'cloneButton',
  Sync = 'syncButton',
}

type ActionDefaults = Pick<DataTableAction, 'label' | 'icon' | 'variant'>;

const defaults: Record<DataTableActionButton, ActionDefaults> = {
  [DataTableActionButton.Edit]: { label: 'Edit', icon: 'mdi:pencil-outline' },
  [DataTableActionButton.Delete]: { label: 'Delete', icon: 'mdi:trash-can-outline', variant: 'destructive' },
  [DataTableActionButton.Clone]: { label: 'Clone', icon: 'mdi:content-copy' },
  [DataTableActionButton.Sync]: { label: 'Sync', icon: 'mdi:sync' },
};

/** A copy, so a table that changes its action doesn't change it for other tables */
export function getActionDefaults(key: DataTableActionButton): ActionDefaults {
  return { ...defaults[key] };
}
