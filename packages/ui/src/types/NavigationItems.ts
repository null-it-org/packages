type RootNavigationItem = {
  name: string;
  /** Only show the item if the user has all of these rights */
  requiredRights?: string[];
  /** Marks the item as active when it matches the current pathname */
  activeRouteMatch?: RegExp;
};

/** A link inside a group. Sub items are rendered without an icon */
export type NavigationSubItem = RootNavigationItem & {
  route: string;
  icon?: string;
  children?: undefined;
};

export type BasicNavigationItem = NavigationSubItem & {
  icon: string;
};

export type NestedNavigationItem = RootNavigationItem & {
  icon: string;
  route?: undefined;
  children: Array<NavigationSubItem>;
};

export type NavigationItem = BasicNavigationItem | NestedNavigationItem;

export type WithActive<T> = T & { active: boolean };

export type NestedItemWithActive = WithActive<
  Omit<NestedNavigationItem, 'children'> & {
    children: Array<WithActive<NavigationSubItem>>;
  }
>;

export type NavigationItemWithActive = WithActive<BasicNavigationItem> | NestedItemWithActive;
