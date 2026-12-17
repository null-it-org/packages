import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { defineComponent, h, nextTick, provide } from 'vue';
import type { NavigationItem } from '../../types/NavigationItems';
import { SIDEBAR_COOKIE_NAME } from '../ui/sidebar/utils';
import DefaultSidebar from './DefaultSidebar.vue';

function clearCookie() {
  document.cookie = `${SIDEBAR_COOKIE_NAME}=; path=/; max-age=0`;
}

function setCookie(value: boolean) {
  return () => {
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${value}; path=/`;
    return clearCookie;
  };
}

// Story viewports are not applied in the test runner, so the breakpoint is forced
function forceMobile() {
  clearCookie();
  const original = window.matchMedia.bind(window);
  window.matchMedia = query => original(query === '(max-width: 767px)' ? 'all' : query);

  return () => {
    window.matchMedia = original;
  };
}

function cookieValue() {
  return document.cookie
    .split('; ')
    .find(cookie => cookie.startsWith(`${SIDEBAR_COOKIE_NAME}=`))
    ?.split('=')[1];
}

const meta: Meta<typeof DefaultSidebar> = {
  component: DefaultSidebar,
  parameters: {
    layout: 'fullscreen',
  },
  beforeEach: () => {
    clearCookie();
    return clearCookie;
  },
  render: args => ({
    components: { DefaultSidebar },
    setup() {
      return { args };
    },
    template:
      '<DefaultSidebar v-bind="args"><main class="p-6 max-md:pt-14">Page content goes here</main></DefaultSidebar>',
  }),
};

export default meta;
type Story = StoryObj<typeof DefaultSidebar>;

const items: Array<NavigationItem> = [
  { name: 'Home', route: 'home', icon: 'mdi:home-outline' },
  { name: 'Test', route: 'test', icon: 'mdi:flask-outline' },
  {
    name: 'Group',
    icon: 'mdi:account-group-outline',
    children: [
      { name: 'Child', route: 'child' },
      { name: 'Child 2', route: 'child2' },
    ],
  },
];

const link = (canvasElement: HTMLElement, name: string) => within(canvasElement).getByRole('link', { name });
const queryLink = (canvasElement: HTMLElement, name: string) => within(canvasElement).queryByRole('link', { name });
const group = (canvasElement: HTMLElement) => within(canvasElement).getByRole('button', { name: 'Group' });
const sidebar = (canvasElement: HTMLElement) => canvasElement.querySelector('.group.peer');
const openUserMenu = (canvasElement: HTMLElement) =>
  userEvent.click(within(canvasElement).getByRole('button', { name: 'Your profile' }));

export const Primary: Story = {
  args: {
    appName: 'Test app',
    username: 'Test User',
    layoutNavigationItems: items,
    userNavigationItems: [
      { name: 'Profile', route: 'profile', icon: 'mdi:account-outline' },
      { name: 'Settings', route: 'settings', icon: 'mdi:cog-outline' },
    ],
    isCurrent: (route: string) => route === 'test',
  },
  play: async ({ canvasElement }) => {
    await expect(link(canvasElement, 'Test')).toHaveAttribute('data-active', 'true');
    await expect(link(canvasElement, 'Test')).toHaveAttribute('aria-current', 'page');
    await expect(link(canvasElement, 'Home')).toHaveAttribute('data-active', 'false');
    await expect(link(canvasElement, 'Home')).not.toHaveAttribute('aria-current');
    await expect(link(canvasElement, 'Home')).toHaveAttribute('href', 'home');
    await expect(getComputedStyle(link(canvasElement, 'Home')).cursor).toBe('pointer');
  },
};

export const CollapseAndExpand: Story = {
  ...Primary,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByTestId('sidebar-trigger');
    await expect(sidebar(canvasElement)).toHaveAttribute('data-state', 'expanded');

    await userEvent.click(trigger);
    await expect(sidebar(canvasElement)).toHaveAttribute('data-state', 'collapsed');
    await expect(trigger).not.toBeVisible();
    await expect(cookieValue()).toBe('false');

    await userEvent.click(canvas.getByTestId('sidebar-icon'));
    await expect(sidebar(canvasElement)).toHaveAttribute('data-state', 'expanded');
    await expect(trigger).toBeVisible();
    await expect(cookieValue()).toBe('true');
  },
};

export const KeyboardToggle: Story = {
  ...Primary,
  play: async ({ canvasElement }) => {
    await userEvent.keyboard('{Control>}b{/Control}');
    await waitFor(() => expect(sidebar(canvasElement)).toHaveAttribute('data-state', 'collapsed'));

    within(canvasElement).getByTestId('sidebar-icon').focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(sidebar(canvasElement)).toHaveAttribute('data-state', 'expanded'));
  },
};

// Also covers a remount after the cookie changed: the primitive on its own reads it once per page load
export const CollapsedByCookie: Story = {
  ...Primary,
  beforeEach: setCookie(false),
  play: async ({ canvasElement }) => {
    await expect(sidebar(canvasElement)).toHaveAttribute('data-state', 'collapsed');
  },
};

export const ExpandedByCookie: Story = {
  ...Primary,
  beforeEach: setCookie(true),
  play: async ({ canvasElement }) => {
    await expect(sidebar(canvasElement)).toHaveAttribute('data-state', 'expanded');
  },
};

export const NestedItems: Story = {
  ...Primary,
  play: async ({ canvasElement }) => {
    await expect(group(canvasElement)).toHaveAttribute('aria-expanded', 'false');
    await expect(queryLink(canvasElement, 'Child')).toBeNull();

    await userEvent.click(group(canvasElement));
    await expect(group(canvasElement)).toHaveAttribute('aria-expanded', 'true');
    await expect(link(canvasElement, 'Child')).toBeVisible();
    await expect(link(canvasElement, 'Child 2')).toHaveAttribute('href', 'child2');

    await userEvent.click(group(canvasElement));
    await waitFor(() => expect(queryLink(canvasElement, 'Child')).toBeNull());
  },
};

export const NestedItemsKeyboard: Story = {
  ...Primary,
  play: async ({ canvasElement }) => {
    group(canvasElement).focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(link(canvasElement, 'Child')).toBeVisible());
    await userEvent.tab();
    await expect(link(canvasElement, 'Child')).toHaveFocus();
  },
};

// Regression: the children are hidden in icon mode, so clicking a group used to show nothing
export const GroupWhileCollapsed: Story = {
  ...Primary,
  beforeEach: setCookie(false),
  play: async ({ canvasElement }) => {
    await userEvent.click(group(canvasElement));
    await expect(sidebar(canvasElement)).toHaveAttribute('data-state', 'expanded');
    await waitFor(() => expect(link(canvasElement, 'Child')).toBeVisible());
  },
};

export const OnChildPage: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    isCurrent: (route: string) => route === 'child',
  },
  play: async ({ canvasElement }) => {
    await expect(group(canvasElement)).toHaveAttribute('data-active', 'true');
    await expect(group(canvasElement)).toHaveAttribute('aria-expanded', 'true');
    await expect(link(canvasElement, 'Child')).toHaveAttribute('data-active', 'true');
    await expect(link(canvasElement, 'Child 2')).toHaveAttribute('data-active', 'false');
  },
};

// Regression: an active group used to be forced open
export const ActiveGroupCanBeClosed: Story = {
  ...OnChildPage,
  play: async ({ canvasElement }) => {
    await userEvent.click(group(canvasElement));
    await expect(group(canvasElement)).toHaveAttribute('aria-expanded', 'false');
  },
};

export const OnUserPage: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    isCurrent: (route: string) => route === 'profile',
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-sidebar="menu-button"][data-active="true"]')).toBeNull();

    await openUserMenu(canvasElement);
    const profile = await within(document.body).findByRole('menuitem', { name: 'Profile' });
    await expect(profile).toHaveAttribute('aria-current', 'page');
  },
};

export const UrlMatchNested: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    isCurrent: () => false,
    layoutNavigationItems: [
      { name: 'Home', route: 'home', icon: 'mdi:home-outline' },
      {
        name: 'Group',
        icon: 'mdi:account-group-outline',
        activeRouteMatch: /.*/,
        children: [{ name: 'Child', route: 'child' }],
      },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(link(canvasElement, 'Home')).toHaveAttribute('data-active', 'false');
    await expect(group(canvasElement)).toHaveAttribute('data-active', 'true');
    await expect(link(canvasElement, 'Child')).toHaveAttribute('data-active', 'false');
  },
};

export const UrlMatchRoot: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    isCurrent: () => false,
    layoutNavigationItems: [
      { name: 'Home', route: 'home', icon: 'mdi:home-outline', activeRouteMatch: /^\/no-such-path$/ },
      { name: 'Test', route: 'test', icon: 'mdi:flask-outline', activeRouteMatch: /.*/ },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(link(canvasElement, 'Home')).toHaveAttribute('data-active', 'false');
    await expect(link(canvasElement, 'Test')).toHaveAttribute('data-active', 'true');
  },
};

const withRights = [
  { name: 'Home', route: 'home', icon: 'mdi:home-outline', requiredRights: ['home'] },
  { name: 'Test', route: 'test', icon: 'mdi:flask-outline', requiredRights: ['test'] },
  {
    name: 'Group',
    icon: 'mdi:account-group-outline',
    requiredRights: ['group'],
    children: [
      { name: 'Child', route: 'child', requiredRights: ['child1'] },
      { name: 'Child 2', route: 'child2', requiredRights: ['child2'] },
    ],
  },
] satisfies Array<NavigationItem>;

export const AllRights: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    userRights: ['home', 'test', 'group', 'child1', 'child2'],
    layoutNavigationItems: withRights,
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(group(canvasElement));
    for (const name of ['Home', 'Test', 'Child', 'Child 2']) {
      await expect(link(canvasElement, name)).toBeInTheDocument();
    }
  },
};

export const MissingRights: Story = {
  ...Primary,
  args: {
    ...AllRights.args,
    userRights: ['test', 'group', 'child1'],
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(group(canvasElement));
    await expect(queryLink(canvasElement, 'Home')).toBeNull();
    await expect(link(canvasElement, 'Test')).toBeInTheDocument();
    await expect(link(canvasElement, 'Child')).toBeInTheDocument();
    await expect(queryLink(canvasElement, 'Child 2')).toBeNull();
  },
};

export const NoChildRights: Story = {
  ...Primary,
  args: {
    ...AllRights.args,
    userRights: ['home', 'test', 'group'],
  },
  play: async ({ canvasElement }) => {
    await expect(link(canvasElement, 'Home')).toBeInTheDocument();
    await expect(within(canvasElement).queryByRole('button', { name: 'Group' })).toBeNull();
  },
};

export const EmptyRights: Story = {
  ...Primary,
  args: {
    ...AllRights.args,
    userRights: [],
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('[data-sidebar="content"] li')).toHaveLength(0);
  },
};

// Regression: children were only filtered if their parent had `requiredRights` itself
export const ChildRightsWithoutParentRights: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    userRights: ['child1'],
    layoutNavigationItems: [
      {
        name: 'Group',
        icon: 'mdi:account-group-outline',
        children: [
          { name: 'Child', route: 'child', requiredRights: ['child1'] },
          { name: 'Child 2', route: 'child2', requiredRights: ['child2'] },
        ],
      },
    ],
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(group(canvasElement));
    await expect(link(canvasElement, 'Child')).toBeInTheDocument();
    await expect(queryLink(canvasElement, 'Child 2')).toBeNull();
  },
};

// Regression: a group used to be marked active because of a child that was filtered out
export const HiddenActiveChild: Story = {
  ...Primary,
  args: {
    ...ChildRightsWithoutParentRights.args,
    isCurrent: (route: string) => route === 'child2',
  },
  play: async ({ canvasElement }) => {
    await expect(group(canvasElement)).toHaveAttribute('data-active', 'false');
  },
};

// Filtering must not modify the given items, or rights gained later could never bring items back
export const RightsChange: Story = {
  ...Primary,
  args: {
    ...AllRights.args,
    userRights: ['group', 'child1'],
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(group(canvasElement));
    await expect(queryLink(canvasElement, 'Child 2')).toBeNull();
    await expect(args.layoutNavigationItems[2].children).toHaveLength(2);
    await expect(withRights[2].children).toHaveLength(2);

    args.userRights = ['group', 'child1', 'child2'];
    await waitFor(() => expect(link(canvasElement, 'Child 2')).toBeInTheDocument());
    args.userRights = ['group', 'child1'];
    await waitFor(() => expect(queryLink(canvasElement, 'Child 2')).toBeNull());
  },
};

export const UserRightsOnUserItems: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    userRights: [],
    userNavigationItems: [
      { name: 'Profile', route: 'profile', icon: 'mdi:account-outline' },
      { name: 'Admin', route: 'admin', icon: 'mdi:shield-outline', requiredRights: ['admin'] },
    ],
  },
  play: async ({ canvasElement }) => {
    await openUserMenu(canvasElement);
    const body = within(document.body);
    await body.findByRole('menuitem', { name: 'Profile' });
    await expect(body.queryByRole('menuitem', { name: 'Admin' })).toBeNull();
  },
};

export const UserMenu: Story = {
  ...Primary,
  play: async ({ canvasElement }) => {
    await openUserMenu(canvasElement);

    // The links themselves are the menu items, so that they can be followed with the keyboard
    const menuItems = await within(document.body).findAllByRole('menuitem');
    await expect(menuItems).toHaveLength(2);
    await expect(menuItems[1].tagName).toBe('A');
    await expect(menuItems[1]).toHaveAttribute('href', 'settings');
    await expect(getComputedStyle(menuItems[1]).cursor).toBe('pointer');
  },
};

const followed = fn();

function recordLinkClick(event: MouseEvent) {
  const anchor = (event.target as Element).closest('a');
  if (anchor) {
    // Keep the test page from navigating away
    event.preventDefault();
    followed(anchor.getAttribute('href'));
  }
}

// Regression: the menu item used to be nested inside the link, so Enter did not follow it
export const UserMenuKeyboard: Story = {
  ...Primary,
  beforeEach: () => {
    followed.mockClear();
    document.addEventListener('click', recordLinkClick, { capture: true });
    return () => document.removeEventListener('click', recordLinkClick, { capture: true });
  },
  play: async ({ canvasElement }) => {
    within(canvasElement).getByRole('button', { name: 'Your profile' }).focus();
    await userEvent.keyboard('{Enter}');

    const profile = await within(document.body).findByRole('menuitem', { name: 'Profile' });
    await waitFor(() => expect(profile).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(followed).toHaveBeenCalledWith('profile'));
  },
};

export const NoUserNav: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    userNavigationItems: undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('sidebar-user')).toHaveTextContent('Test User');
    await expect(canvas.queryByRole('button', { name: 'Your profile' })).toBeNull();
    await expect(canvas.queryByTestId('sidebar-user-navigation-button-icon')).toBeNull();
  },
};

export const LogoAndProfilePicture: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    logo: '/favicon.svg',
    userProfilePicture: '/favicon.svg',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('sidebar-icon').querySelector('img')).toHaveAttribute('src', '/favicon.svg');
    await expect(canvas.getByTestId('sidebar-user-navigation-button').querySelector('img')).toHaveAttribute(
      'src',
      '/favicon.svg',
    );
  },
};

export const TransformRoute: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    transformRoute: (route: string) => `/admin/${route}`,
  },
  play: async ({ canvasElement }) => {
    await expect(link(canvasElement, 'Home')).toHaveAttribute('href', '/admin/home');
    // `isCurrent` receives the untransformed route
    await expect(link(canvasElement, 'Test')).toHaveAttribute('data-active', 'true');
  },
};

const RouterLink = defineComponent(
  (_props, { slots }) =>
    () =>
      h('a', { 'data-router-link': '' }, slots.default?.()),
);

export const ResolveLink: Story = {
  ...Primary,
  decorators: [
    story => ({
      components: { story },
      setup() {
        provide('uiConfig', {
          resolveLink: ({ href }: { href: string }) => ({ as: RouterLink, attrs: { href: `#${href}` } }),
        });
      },
      template: '<story />',
    }),
  ],
  play: async ({ canvasElement }) => {
    await expect(link(canvasElement, 'Home')).toHaveAttribute('data-router-link');
    await expect(link(canvasElement, 'Home')).toHaveAttribute('href', '#home');
    await expect(link(canvasElement, 'Test')).toHaveAttribute('data-active', 'true');
  },
};

export const ZiggyFallback: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    isCurrent: undefined,
  },
  decorators: [
    story => ({
      components: { story },
      setup() {
        provide('route', () => ({ current: (name: string) => name === 'home' }));
      },
      template: '<story />',
    }),
  ],
  play: async ({ canvasElement }) => {
    await expect(link(canvasElement, 'Home')).toHaveAttribute('data-active', 'true');
    await expect(link(canvasElement, 'Test')).toHaveAttribute('data-active', 'false');
  },
};

// Regression: without Ziggy the default `isCurrent` used to throw
export const WithoutZiggy: Story = {
  ...Primary,
  args: {
    ...Primary.args,
    isCurrent: undefined,
  },
  play: async ({ canvasElement }) => {
    await expect(link(canvasElement, 'Home')).toHaveAttribute('data-active', 'false');
    await expect(link(canvasElement, 'Test')).toHaveAttribute('data-active', 'false');
  },
};

export const ChangeActiveItem: Story = {
  ...Primary,
  play: async ({ canvasElement, args, step }) => {
    async function changeRoute(target: string) {
      args.isCurrent = (route: string) => route === target;
      await nextTick();
    }

    await step('Initial selection', async () => {
      await expect(link(canvasElement, 'Test')).toHaveAttribute('data-active', 'true');
    });

    await step('Home item', async () => {
      await changeRoute('home');
      await waitFor(() => expect(link(canvasElement, 'Home')).toHaveAttribute('data-active', 'true'));
      await expect(link(canvasElement, 'Test')).toHaveAttribute('data-active', 'false');
    });

    await step('Child item opens its group', async () => {
      await changeRoute('child');
      await waitFor(() => expect(group(canvasElement)).toHaveAttribute('aria-expanded', 'true'));
      await expect(group(canvasElement)).toHaveAttribute('data-active', 'true');
      await expect(link(canvasElement, 'Child')).toHaveAttribute('data-active', 'true');
      await expect(link(canvasElement, 'Home')).toHaveAttribute('data-active', 'false');
    });
  },
};

export const MobileTrigger: Story = {
  ...Primary,
  globals: {
    viewport: { value: 'iphone14' },
  },
  beforeEach: forceMobile,
  play: async ({ canvasElement }) => {
    const body = within(document.body);
    await expect(body.queryByRole('dialog')).toBeNull();

    await userEvent.click(await within(canvasElement).findByTestId('mobile-sidebar-trigger'));
    const dialog = await body.findByRole('dialog', { name: 'Sidebar' });
    await expect(within(dialog).getByRole('link', { name: 'Home' })).toBeInTheDocument();
    // The desktop state is left alone
    await expect(cookieValue()).toBeUndefined();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
  },
};

export const MobileOpen: Story = {
  ...Primary,
  globals: {
    viewport: { value: 'iphone14' },
  },
  beforeEach: forceMobile,
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByTestId('mobile-sidebar-trigger'));
    await within(document.body).findByRole('dialog', { name: 'Sidebar' });
  },
};
