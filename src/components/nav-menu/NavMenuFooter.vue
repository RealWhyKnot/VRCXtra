<template>
  <SidebarFooter class="px-2 py-3">
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <SidebarMenuButton :tooltip="t('nav_tooltip.help_support')">
              <i class="ri-question-line inline-flex size-6 items-center justify-center text-lg" />
              <span v-show="!isCollapsed" class="truncate">{{ t("nav_tooltip.help_support") }}</span>
              <ChevronRight v-if="!isCollapsed" class="ml-auto" aria-hidden="true" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" class="w-56">
            <DropdownMenuItem @click="emit('show-changelog')">
              <span>{{ t("nav_menu.changelog") }}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{{ t("nav_menu.resources") }}</DropdownMenuLabel>
            <DropdownMenuItem @click="emit('support-link', 'wiki')">
              <span>{{ t("nav_menu.wiki") }}</span>
              <ArrowUpRight class="ml-auto size-4" aria-hidden="true" />
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{{ t("nav_menu.get_help") }}</DropdownMenuLabel>
            <DropdownMenuItem @click="emit('support-link', 'github')">
              <span>{{ t("nav_menu.github") }}</span>
              <ArrowUpRight class="ml-auto size-4" aria-hidden="true" />
            </DropdownMenuItem>
            <DropdownMenuItem @click="emit('support-link', 'discord')">
              <span>{{ t("nav_menu.discord") }}</span>
              <ArrowUpRight class="ml-auto size-4" aria-hidden="true" />
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>

      <SidebarMenuItem class="flex gap-1 group-data-[collapsible=icon]:flex-col">
        <SidebarMenuButton
          class="min-w-0"
          :tooltip="t('nav_tooltip.settings')"
          :is-active="isSettingsRoute"
          :aria-current="isSettingsRoute ? 'page' : undefined"
          @click="emit('settings-click')"
        >
          <i class="ri-settings-3-line inline-flex size-6 items-center justify-center text-lg" aria-hidden="true" />
          <span v-show="!isCollapsed">{{ t("nav_tooltip.settings") }}</span>
        </SidebarMenuButton>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <SidebarMenuButton class="relative w-8 shrink-0 justify-center" :title="t('nav_tooltip.manage')" :tooltip="t('nav_tooltip.manage')">
              <Ellipsis aria-hidden="true" />
              <span v-if="hasPendingUpdate || hasPendingInstall" class="absolute top-1.5 right-1 h-1.5 w-1.5 rounded-full bg-red-500"></span>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" class="w-54">
            <DropdownMenuItem @select="emit('open-github')">
              <img class="size-6" :src="vrcxLogo" alt="" />
              <div class="flex min-w-0 flex-col">
                <span class="flex items-center gap-1 font-medium">
                  VRCXtra
                  <Heart class="text-primary fill-current stroke-none" />
                </span>
                <span class="text-xs text-muted-foreground">{{ version }}</span>
              </div>
              <ArrowUpRight class="ml-auto size-4" aria-hidden="true" />
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem v-if="hasPendingUpdate || hasPendingInstall" @click="emit('show-vrcx-update-dialog')">
              <span>{{ t("nav_menu.update_available") }}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator v-if="hasPendingUpdate || hasPendingInstall" />

            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <span>{{ t("view.settings.appearance.appearance.theme_mode") }}</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent side="right" align="start" class="w-54">
                <DropdownMenuCheckboxItem
                  v-for="theme in themes"
                  :key="theme"
                  :model-value="themeMode === theme"
                  indicator-position="right"
                  @select="emit('theme-select', theme)"
                >
                  <span>{{ themeDisplayName(theme) }}</span>
                </DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel class="px-2 py-2 font-normal">
                  <div class="flex items-center justify-around">
                    <TooltipWrapper v-for="theme in themeColors" :key="theme.key" side="top" :content="themeColorDisplayName(theme)" :delay-duration="600">
                      <button
                        type="button"
                        :disabled="isApplyingThemeColor"
                        :aria-pressed="currentThemeColor === theme.key"
                        :aria-label="themeColorDisplayName(theme)"
                        :title="themeColorDisplayName(theme)"
                        class="h-3.5 w-3.5 shrink-0 rounded-sm transition-transform hover:scale-125 cursor-pointer [background-color:var(--theme-swatch,transparent)]"
                        :class="currentThemeColor === theme.key ? 'ring-1 ring-ring ring-offset-1 ring-offset-background' : ''"
                        :style="{ '--theme-swatch': theme.swatch }"
                        @click="emit('theme-color-select', theme)"
                      ></button>
                    </TooltipWrapper>
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <span>{{ t("view.settings.appearance.appearance.table_density") }}</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent side="right" align="start" class="w-54">
                <DropdownMenuCheckboxItem
                  :model-value="tableDensity === 'standard'"
                  indicator-position="right"
                  @select="emit('table-density-select', 'standard')"
                >
                  <span>{{ t("view.settings.appearance.appearance.table_density_comfortable") }}</span>
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  :model-value="tableDensity === 'comfortable'"
                  indicator-position="right"
                  @select="emit('table-density-select', 'comfortable')"
                >
                  <span>{{ t("view.settings.appearance.appearance.table_density_standard") }}</span>
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  :model-value="tableDensity === 'compact'"
                  indicator-position="right"
                  @select="emit('table-density-select', 'compact')"
                >
                  <span>{{ t("view.settings.appearance.appearance.table_density_compact") }}</span>
                </DropdownMenuCheckboxItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem @click="emit('open-custom-nav')">
              <span>{{ t("nav_menu.custom_nav.header") }}</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" @click="emit('logout-click')">
              <span>{{ t("dialog.user.actions.logout") }}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>

      <SidebarMenuItem>
        <SidebarMenuButton :tooltip="isCollapsed ? t('nav_tooltip.expand_menu') : t('nav_tooltip.collapse_menu')" @click="emit('toggle-nav-collapse')">
          <i class="ri-side-bar-line inline-flex size-6 items-center justify-center text-[19px]" />
          <span v-show="!isCollapsed">{{ t("nav_tooltip.collapse_menu") }}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </SidebarFooter>
</template>

<script setup lang="ts">
import { ArrowUpRight, ChevronRight, Ellipsis, Heart } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { computed } from "vue";

import TooltipWrapper from "@/components/ui/tooltip/TooltipWrapper.vue";
import DropdownMenu from "@/components/ui/dropdown-menu/DropdownMenu.vue";
import DropdownMenuCheckboxItem from "@/components/ui/dropdown-menu/DropdownMenuCheckboxItem.vue";
import DropdownMenuContent from "@/components/ui/dropdown-menu/DropdownMenuContent.vue";
import DropdownMenuItem from "@/components/ui/dropdown-menu/DropdownMenuItem.vue";
import DropdownMenuLabel from "@/components/ui/dropdown-menu/DropdownMenuLabel.vue";
import DropdownMenuSeparator from "@/components/ui/dropdown-menu/DropdownMenuSeparator.vue";
import DropdownMenuSub from "@/components/ui/dropdown-menu/DropdownMenuSub.vue";
import DropdownMenuSubContent from "@/components/ui/dropdown-menu/DropdownMenuSubContent.vue";
import DropdownMenuSubTrigger from "@/components/ui/dropdown-menu/DropdownMenuSubTrigger.vue";
import DropdownMenuTrigger from "@/components/ui/dropdown-menu/DropdownMenuTrigger.vue";
import SidebarFooter from "@/components/ui/sidebar/SidebarFooter.vue";
import SidebarMenu from "@/components/ui/sidebar/SidebarMenu.vue";
import SidebarMenuButton from "@/components/ui/sidebar/SidebarMenuButton.vue";
import SidebarMenuItem from "@/components/ui/sidebar/SidebarMenuItem.vue";

import type { NavThemeColor } from "./nav-menu-types";

withDefaults(
  defineProps<{
    isCollapsed?: boolean;
    isDarkMode?: boolean;
    hasPendingUpdate?: boolean;
    hasPendingInstall?: boolean;
    version?: string;
    vrcxLogo: string;
    themes?: string[];
    themeMode?: string;
    tableDensity?: string;
    themeColors?: NavThemeColor[];
    currentThemeColor?: string;
    isApplyingThemeColor?: boolean;
    themeDisplayName: (theme: string) => string;
    themeColorDisplayName: (theme: NavThemeColor) => string;
  }>(),
  {
    isCollapsed: false,
    isDarkMode: false,
    hasPendingUpdate: false,
    hasPendingInstall: false,
    version: "-",
    themes: () => [],
    themeMode: "system",
    tableDensity: "standard",
    themeColors: () => [],
    currentThemeColor: "",
    isApplyingThemeColor: false,
  }
);

const emit = defineEmits<{
  "show-changelog": [];
  "support-link": [id: string];
  "toggle-theme": [];
  "show-vrcx-update-dialog": [];
  "settings-click": [];
  "theme-select": [theme: string];
  "theme-color-select": [theme: NavThemeColor];
  "table-density-select": [density: string];
  "open-custom-nav": [];
  "logout-click": [];
  "toggle-nav-collapse": [];
  "open-github": [];
}>();
const { t } = useI18n();

const router = useRouter();
const isSettingsRoute = computed(() => router.currentRoute.value.name === "settings");
</script>
