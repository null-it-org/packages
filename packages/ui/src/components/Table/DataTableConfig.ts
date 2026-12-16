import { Icon } from '@iconify/vue';
import {
  type AccessorKeyColumnDef,
  type ColumnDef,
  type ColumnDefTemplate,
  createColumnHelper,
  type DisplayColumnDef,
  type HeaderContext,
} from '@tanstack/vue-table';
import { h, ref, type Ref } from 'vue';
import { Currency } from '../../lib/Currency';
import PriceDisplay from '../Display/PriceDisplay.vue';
import { useDataTableActions } from './composables/UseDataTableActions';
import type { DataTableAction } from './DataTableAction';
import { type DataTableActionButton, getActionDefaults } from './DataTableActionButtons';
import DataTableListCell from './Partials/DataTableListCell.vue';
import type { DataTableColumn, DataTableFilter, DataTableRow } from './types';

type Header<T extends DataTableRow> = string | ColumnDefTemplate<HeaderContext<T, unknown>>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Definition<T extends DataTableRow> = Partial<Omit<ColumnDef<T, any>, 'id'>> & { accessorKey?: string };
/** Key of the row, nested keys allowed in dot-format (e.g. `relation.name`) */
type ColumnId<T> = (keyof T & string) | (string & {});

type Filters = Record<string, string | number | boolean | Array<string | number>>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class DataTableConfig<T extends DataTableRow = any> {
  private columns: DataTableColumn<T>[] = [];
  private actions: DataTableAction<T>[] = [];
  private includes: Ref<string[]> = ref([]);
  private filters: Ref<Filters> = ref({});

  /**
   * @param queryParameterKey Applied filters are kept in the URL as `queryParameterKey[filterKey]`
   * @param hiddenColumnsParameterKey Hidden columns are kept in the URL under this key
   */
  constructor(
    public readonly queryParameterKey: string = 'filter',
    public readonly disableQueryParameterSync: boolean = false,
    public readonly hiddenColumnsParameterKey: string = 'hidden_columns',
    public readonly disableHiddenColumnsParameterSync: boolean = false,
  ) {}

  public setIncludes(includes: string[]) {
    this.includes.value = includes;
    return this;
  }

  /** Filters that are always applied. They take precedence over the filters of the user. */
  public setFilters(filters: Filters) {
    this.filters.value = filters;
    return this;
  }

  public hasActions(): boolean {
    return this.actions.length > 0;
  }

  public getIncludes(): string[] {
    return this.includes.value;
  }

  public getFilters(): Filters {
    return this.filters.value;
  }

  public getTanstackColumns(): ColumnDef<T, unknown>[] {
    const helper = createColumnHelper<T>();
    const columns = this.columns.map(column =>
      column.type === 'accessor'
        ? ({ accessorKey: column.tanstackDefinition.id, ...column.tanstackDefinition } as AccessorKeyColumnDef<T>)
        : helper.display(column.tanstackDefinition as DisplayColumnDef<T>),
    );

    return [...columns, ...useDataTableActions(this.actions)] as ColumnDef<T, unknown>[];
  }

  public getColumns(): DataTableColumn<T>[] {
    return this.columns;
  }

  public getColumn(id: string): DataTableColumn<T> | null {
    return this.columns.find(column => column.tanstackDefinition.id === id) ?? null;
  }

  public addColumn(
    id: ColumnId<T>,
    header?: Header<T>,
    filter?: DataTableFilter,
    definition?: Definition<T>,
    type: 'accessor' | 'display' = 'accessor',
  ) {
    this.columns.push({
      filter,
      type,
      tanstackDefinition: {
        enableHiding: true,
        ...definition,
        header: header ?? id,
        id,
        enableColumnFilter: Boolean(filter),
      } as DataTableColumn<T>['tanstackDefinition'],
    });

    return this;
  }

  /**
   * @param accessorKey Laravel pluck-style nested key (e.g. `children.*.name`)
   */
  public addListColumn(
    id: ColumnId<T>,
    accessorKey: string,
    header?: Header<T>,
    filter?: DataTableFilter,
    definition?: Definition<T>,
  ) {
    return this.addColumn(
      id,
      header,
      filter,
      {
        ...definition,
        cell: ({ row }) => h(DataTableListCell, { record: row.original, accessorKey }),
      } as Definition<T>,
      // There is usually no value under the id, so it isn't an accessor
      'display',
    );
  }

  public addDateColumn(id: ColumnId<T>, header?: Header<T>, filter: DataTableFilter = { type: 'daterange' }) {
    return this.addColumn(id, header, filter, {
      cell: ({ cell }) => {
        const value = cell.getValue();
        const date = value ? new Date(String(value)) : undefined;
        if (!date || Number.isNaN(date.getTime())) {
          return null;
        }

        return h(
          'time',
          {
            datetime: String(value),
            title: new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeStyle: 'long' }).format(date),
          },
          new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(date),
        );
      },
    } as Definition<T>);
  }

  public addBooleanColumn(
    id: ColumnId<T>,
    header?: Header<T>,
    filter?: { key?: string; trueLabel?: string; falseLabel?: string },
    definition?: Definition<T>,
  ) {
    return this.addColumn(id, header, { type: 'boolean', ...filter }, {
      minSize: 100,
      size: 120,
      ...definition,
      // Sorting booleans is useless and only provides more difficult layouts
      enableSorting: false,
      cell: ({ cell }) => {
        const value = Boolean(cell.getValue());

        return h(
          'div',
          { class: 'flex w-full justify-center' },
          h(Icon, {
            'icon': value ? 'mdi:check' : 'mdi:close',
            'role': 'img',
            'aria-hidden': false,
            'aria-label': value ? (filter?.trueLabel ?? 'Yes') : (filter?.falseLabel ?? 'No'),
            'class': [value ? 'text-green-600' : 'text-red-600', 'size-6'],
          }),
        );
      },
    } as Definition<T>);
  }

  public addPriceColumn(id: ColumnId<T>, header?: Header<T>, currency: Currency = Currency.EUR) {
    return this.addColumn(id, header, undefined, {
      cell: ({ cell }) => {
        const value = cell.getValue();
        return value === null || value === undefined || value === ''
          ? null
          : h(PriceDisplay, { currency, price: Number(value) });
      },
    } as Definition<T>);
  }

  public addAction(action: DataTableAction<T>, type?: DataTableActionButton) {
    this.actions.push({ label: 'Action', ...(type ? getActionDefaults(type) : {}), ...action } as DataTableAction<T>);
    return this;
  }
}
