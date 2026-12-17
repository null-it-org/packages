import type { ColumnDef, RowData } from '@tanstack/vue-table';
import type { ComboboxInputProps } from '../Form/Input/ComboboxInput.vue';
import type { RemoteComboboxInputProps } from '../Form/Input/RemoteComboboxInput.vue';

export type DataTableRow = Record<string, unknown>;

type FilterBase = {
  /** Sent as `filter[key]`. Defaults to the id of the column. */
  key?: string;
  placeholder?: string;
};

export type DataTableFilter =
  | (FilterBase & {
      type: 'select';
      options: Record<string, unknown>[];
      labelKey?: string;
      valueKey?: string;
      multiple?: boolean;
    })
  | (FilterBase & {
      type: 'remoteselect';
      url: string;
      labelKey?: string;
      valueKey?: string;
      multiple?: boolean;
      searchKey?: string;
      filters?: RemoteComboboxInputProps['filters'];
      sorts?: string[];
      includes?: string[];
      perPage?: number;
      placeholderRender?: ComboboxInputProps['placeholderRender'];
    })
  | (FilterBase & { type: 'search' })
  | (FilterBase & { type: 'date' })
  | (FilterBase & { type: 'daterange' })
  | (FilterBase & { type: 'boolean'; trueLabel?: string; falseLabel?: string });

export type DataTableColumn<T extends RowData = DataTableRow> = {
  type: 'accessor' | 'display';
  filter?: DataTableFilter;
  tanstackDefinition: ColumnDef<T> & { id: string };
};
