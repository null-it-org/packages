<template>
  <Sidebar class="select-none" collapsible="icon">
    <template v-if="isMobile">
      <SheetTitle class="sr-only">Sidebar</SheetTitle>
      <SheetDescription class="sr-only">Application navigation</SheetDescription>
    </template>

    <SidebarHeader class="flex-row items-center">
      <button
        aria-label="Toggle sidebar"
        class="focus-visible:ring-sidebar-ring flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md outline-none focus-visible:ring-2"
        data-testid="sidebar-icon"
        type="button"
        @click="toggleSidebar"
      >
        <img v-if="logo" :src="logo" alt="" class="size-8" />
        <Icon v-else aria-hidden="true" class="size-6" icon="mdi:menu" />
      </button>
      <span class="min-w-0 flex-1 truncate text-lg font-semibold group-data-[collapsible=icon]:hidden">
        {{ appName }}
      </span>
      <SidebarTrigger v-show="open || isMobile" data-testid="sidebar-trigger" />
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            <template v-for="item in layoutNavigationItems" :key="item.route ?? item.name">
              <SidebarGroupItem v-if="item.children" :item />

              <SidebarMenuItem v-else>
                <SidebarMenuButton
                  :is-active="item.active"
                  class="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground"
                  as-child
                >
                  <SidebarLink :active="item.active" :href="item.route" data-testid="sidebar-layout-item">
                    <Icon :icon="item.icon" />
                    <span>{{ item.name }}</span>
                  </SidebarLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </template>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu v-if="userNavigationItems.length">
            <DropdownMenuTrigger as-child>
              <SidebarMenuButton class="group/user" data-testid="sidebar-user-navigation-button">
                <img
                  v-if="userProfilePicture"
                  :src="userProfilePicture"
                  alt=""
                  class="size-6 shrink-0 rounded-full group-data-[collapsible=icon]:-m-1"
                  loading="lazy"
                />
                <Icon v-else aria-hidden="true" icon="mdi:account-circle-outline" />
                <span class="sr-only">Your profile</span>
                <span aria-hidden="true" class="truncate">{{ username }}</span>
                <Icon
                  aria-hidden="true"
                  class="text-muted-foreground ml-auto transition-transform group-data-[state=open]/user:rotate-180"
                  data-testid="sidebar-user-navigation-button-icon"
                  icon="mdi:chevron-right"
                />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent :side="isMobile ? 'top' : 'right'" align="end" class="min-w-40">
              <DropdownMenuItem
                v-for="item in userNavigationItems"
                :key="item.route"
                :class="
                  item.active &&
                  'bg-sidebar-primary text-sidebar-primary-foreground focus:bg-sidebar-primary/80 focus:text-sidebar-primary-foreground'
                "
                as-child
              >
                <SidebarLink :active="item.active" :href="item.route" data-testid="sidebar-user-navigation-item">
                  <Icon :icon="item.icon" />
                  {{ item.name }}
                </SidebarLink>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <!-- Without menu items there is nothing to press, so this is not a button -->
          <div v-else class="flex h-8 items-center gap-2 overflow-hidden p-2 text-sm" data-testid="sidebar-user">
            <img
              v-if="userProfilePicture"
              :src="userProfilePicture"
              alt=""
              class="size-6 shrink-0 rounded-full group-data-[collapsible=icon]:-m-1"
              loading="lazy"
            />
            <Icon v-else aria-hidden="true" class="size-4 shrink-0" icon="mdi:account-circle-outline" />
            <span class="truncate">{{ username }}</span>
          </div>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  </Sidebar>

  <SidebarTrigger v-if="isMobile" class="fixed top-3 left-2 z-20" data-testid="mobile-sidebar-trigger" />
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import type { BasicNavigationItem, NavigationItemWithActive, WithActive } from '../../../types/NavigationItems';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../ui/dropdown-menu';
import { SheetDescription, SheetTitle } from '../../ui/sheet';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from '../../ui/sidebar';
import SidebarGroupItem from './SidebarGroupItem.vue';
import SidebarLink from './SidebarLink.vue';

export type SidebarPanelProps = {
  appName: string;
  username: string;
  layoutNavigationItems: Array<NavigationItemWithActive>;
  userNavigationItems: Array<WithActive<BasicNavigationItem>>;
  logo?: string;
  userProfilePicture?: string;
};

withDefaults(defineProps<SidebarPanelProps>(), {
  logo: undefined,
  userProfilePicture: undefined,
});

const { toggleSidebar, open, isMobile } = useSidebar();
</script>
