import type { UiConfig } from '../types/UiConfig';

export const defaultUiConfig: UiConfig = {
  maxBreadCrumbs: 5,
  // `method` has no meaning on a plain anchor, so it's left out
  resolveLink: ({ href, target, download }) => ({
    as: 'a',
    attrs: { href, target, download: download === false ? undefined : download },
  }),
};
