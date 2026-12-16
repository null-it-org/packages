import type { Component } from 'vue';
import type { LinkProps } from './LinkProps';

export type ResolvedLink = {
  /** Tag name or component to render, e.g. `'a'`, `RouterLink` or Inertia's `Link` */
  as: string | Component;
  /** Attributes or props passed to `as` */
  attrs: Record<string, unknown>;
};

export type UiConfig = {
  resolveLink: (link: LinkProps) => ResolvedLink;
  /** Maximum number of breadcrumbs shown; the oldest entries are dropped first */
  maxBreadCrumbs: number;
};
