<template>
  <CollapsibleRoot v-model:open="expanded" as="li" data-testid="sidebar-layout-group">
    <CollapsibleTrigger as-child>
      <SidebarMenuButton
        :is-active="item.active"
        class="[&[data-state=open]>.chevron]:rotate-90"
        data-testid="sidebar-parent-button"
        @click.capture="onClick"
      >
        <Icon :icon="item.icon" />
        <span>{{ item.name }}</span>
        <Icon
          aria-hidden="true"
          class="chevron ml-auto shrink-0 transition-transform group-data-[collapsible=icon]:hidden"
          icon="mdi:chevron-right"
        />
      </SidebarMenuButton>
    </CollapsibleTrigger>

    <CollapsibleContent>
      <SidebarMenuSub>
        <SidebarMenuSubItem v-for="child in item.children" :key="child.route">
          <SidebarMenuSubButton
            :is-active="child.active"
            class="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:font-medium"
            as-child
          >
            <SidebarLink :active="child.active" :href="child.route" data-testid="sidebar-layout-subitem">
              <span>{{ child.name }}</span>
            </SidebarLink>
          </SidebarMenuSubButton>
        </SidebarMenuSubItem>
      </SidebarMenuSub>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui';
import { ref, watch } from 'vue';
import type { NestedItemWithActive } from '../../../types/NavigationItems';
import {
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '../../ui/sidebar';
import SidebarLink from './SidebarLink.vue';

export type SidebarGroupItemProps = {
  item: NestedItemWithActive;
};

const props = defineProps<SidebarGroupItemProps>();

const { state, isMobile, setOpen } = useSidebar();

const expanded = ref(props.item.active);

// Open the group when navigating into it, but leave it up to the user otherwise
watch(
  () => props.item.active,
  active => {
    if (active) {
      expanded.value = true;
    }
  },
);

// The children are hidden while the sidebar is collapsed to icons, so expand the sidebar first
function onClick(event: MouseEvent): void {
  if (isMobile.value || state.value === 'expanded') {
    return;
  }

  event.stopImmediatePropagation();
  setOpen(true);
  expanded.value = true;
}
</script>
