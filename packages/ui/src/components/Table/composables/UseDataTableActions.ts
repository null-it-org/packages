import { createColumnHelper, type DisplayColumnDef, type RowData } from '@tanstack/vue-table';
import { h } from 'vue';
import type { DataTableAction } from '../DataTableAction';
import DataTableButtonCell from '../Partials/DataTableButtonCell.vue';
import type { DataTableRow } from '../types';

/** With more actions than this, the last button becomes a dropdown with the remaining actions */
const maxRenderedButtons = 3;
/** Width in pixels of an icon button, including the gap next to it */
const buttonWidth = 36;
const cellPadding = 24;

export function useDataTableActions<T extends RowData>(actions: DataTableAction<T>[]): DisplayColumnDef<T>[] {
  if (!actions.length) {
    return [];
  }

  const helper = createColumnHelper<T>();
  const visible = actions.length <= maxRenderedButtons ? actions.length : maxRenderedButtons - 1;
  const width = Math.max(100, Math.min(actions.length, maxRenderedButtons) * buttonWidth + cellPadding);

  function column(id: string, header: string, size: number, buttons: number) {
    return helper.display({
      id,
      header,
      size,
      enableResizing: false,
      enableHiding: false,
      cell: ({ row }) =>
        h(DataTableButtonCell, {
          record: row.original as DataTableRow,
          buttonActions: (actions as unknown as DataTableAction[]).slice(0, buttons),
          dropdownActions: (actions as unknown as DataTableAction[]).slice(buttons),
        }),
    });
  }

  return [
    column('actions', 'Actions', width, visible),
    // On mobile there is only room for one button
    column('actions_mobile', '', buttonWidth + cellPadding, actions.length === 1 ? 1 : 0),
  ];
}
