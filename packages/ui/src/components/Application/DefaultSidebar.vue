<template>
  <SidebarProvider :class="props.class" :default-open>
    <SidebarPanel
      :app-name
      :layout-navigation-items="mappedLayoutItems"
      :logo
      :user-navigation-items="mappedUserItems"
      :user-profile-picture
      :username
    />
    <SidebarInset class="min-w-0">
      <slot />
    </SidebarInset>
  </SidebarProvider>
</template>

<script setup lang="ts">
import { computed, inject, type HTMLAttributes } from 'vue';
import type {
  BasicNavigationItem,
  NavigationItem,
  NavigationItemWithActive,
  NavigationSubItem,
  WithActive,
} from '../../types/NavigationItems';
import { SidebarInset, SidebarProvider } from '../ui/sidebar';
import { SIDEBAR_COOKIE_NAME } from '../ui/sidebar/utils';
import SidebarPanel from './Partials/SidebarPanel.vue';

export type DefaultSidebarProps = {
  appName: string;
  layoutNavigationItems: Array<NavigationItem>;
  userNavigationItems?: Array<BasicNavigationItem>;
  /** URL of the app logo. A generic icon is shown without one */
  logo?: string;
  userProfilePicture?: string;
  username: string;
  /** Rights of the current user. `null` disables filtering on `requiredRights` */
  userRights?: string[] | null;
  /** Turns an item's `route` into the href of its link */
  transformRoute?: (route: string) => string;
  /** Whether an item's (untransformed) `route` is the current one. Defaults to Ziggy's `route().current()` if available */
  isCurrent?: (route: string) => boolean;
  class?: HTMLAttributes['class'];
};

const props = withDefaults(defineProps<DefaultSidebarProps>(), {
  userNavigationItems: () => [],
  logo: undefined,
  userProfilePicture: undefined,
  userRights: null,
  transformRoute: (route: string) => route,
  isCurrent: undefined,
  class: undefined,
});

// Read on every mount: the provider's own default is only evaluated once, when its module loads
const defaultOpen = !document.cookie.split('; ').includes(`${SIDEBAR_COOKIE_NAME}=false`);

type ZiggyRoute = () => { current: (name: string) => boolean };
const ziggyRoute = inject<ZiggyRoute | null>('route', null);

function isRouteCurrent(route: string): boolean {
  return props.isCurrent ? props.isCurrent(route) : (ziggyRoute?.().current(route) ?? false);
}

function matchesPath(match: RegExp | undefined): boolean {
  return match?.test(window.location.pathname) ?? false;
}

function hasRights(item: { requiredRights?: string[] }): boolean {
  const { userRights } = props;

  return userRights === null || (item.requiredRights ?? []).every(right => userRights.includes(right));
}

function mapLink<T extends NavigationSubItem>(item: T): WithActive<T> {
  return {
    ...item,
    route: props.transformRoute(item.route),
    active: isRouteCurrent(item.route) || matchesPath(item.activeRouteMatch),
  };
}

// Filters on rights (without touching the given items), transforms routes to hrefs and adds the active state
const mappedLayoutItems = computed(() =>
  props.layoutNavigationItems.filter(hasRights).flatMap((item): Array<NavigationItemWithActive> => {
    if (!item.children) {
      return [mapLink(item)];
    }

    const children = item.children.filter(hasRights).map(mapLink);

    // A group without any visible children is not rendered
    if (!children.length) {
      return [];
    }

    return [{ ...item, children, active: children.some(child => child.active) || matchesPath(item.activeRouteMatch) }];
  }),
);

const mappedUserItems = computed(() => props.userNavigationItems.filter(hasRights).map(mapLink));
</script>
