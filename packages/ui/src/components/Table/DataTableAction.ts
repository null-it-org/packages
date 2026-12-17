import type { LinkProps } from '../../types/LinkProps';
import type { DataTableRow } from './types';

export type DataTableAction<T = DataTableRow> = {
  /** Visible in the dropdown, and the accessible name of an icon-only button */
  label?: string;
  icon?: string;
  variant?: 'default' | 'destructive' | 'positive';
  /** Makes the action a link, resolved through `uiConfig.resolveLink` */
  href?: (record: T) => string | { url: string; method: LinkProps['method'] };
  target?: LinkProps['target'];
  click?: (record: T) => void;
};
