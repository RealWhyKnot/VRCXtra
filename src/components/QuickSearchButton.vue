<template>
  <div class="@container/quick min-w-0">
    <button
      type="button"
      class="border-input dark:bg-input/30 flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border px-1.5 text-sm shadow-xs transition-colors hover:border-ring hover:bg-accent focus-visible:outline-2 focus-visible:outline-foreground"
      :aria-label="t('side_panel.search_placeholder')"
      :title="`${t('side_panel.search_placeholder')} (${shortcut})`"
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      @click="search.open()"
    >
      <Search class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span class="hidden min-w-0 flex-1 truncate text-left @[120px]/quick:block"
        ><span class="@[188px]/quick:hidden">{{ t("nav_tooltip.search") }}</span
        ><span class="hidden @[188px]/quick:inline">{{ t("side_panel.search_placeholder") }}</span></span
      >
      <Kbd class="hidden shrink-0 @[78px]/quick:inline-flex">{{ shortcut }}</Kbd>
    </button>
  </div>
</template>

<script setup lang="ts">
import { Search } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import Kbd from "@/components/ui/kbd/Kbd.vue";
import { useQuickSearchStore } from "../stores/quick-search";

const search = useQuickSearchStore();
const { t } = useI18n();
const shortcut = navigator.platform.toUpperCase().includes("MAC") ? "⌘ K" : "Ctrl K";
</script>
