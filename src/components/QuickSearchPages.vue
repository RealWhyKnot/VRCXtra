<script setup lang="ts">
import { Check, ChevronRight } from "lucide-vue-next";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import CommandGroup from "@/components/ui/command/CommandGroup.vue";
import CommandItem from "@/components/ui/command/CommandItem.vue";
import { useQuickSearchStore } from "../stores/quick-search";
import type { SearchPage } from "./quick-search-pages";

defineProps<{ pages: SearchPage[] }>();

const router = useRouter();
const search = useQuickSearchStore();
const { t } = useI18n();

function isCurrentPage(page: SearchPage) {
  const current = router.currentRoute.value;
  return current.name === page.name && (!page.params || current.params["id"] === page.params.id);
}

async function visit(page: SearchPage) {
  if (!search.isOpen) return;
  search.close();
  if (!isCurrentPage(page)) await router.push(page.params ? { name: page.name, params: page.params } : { name: page.name });
}
</script>

<template>
  <CommandGroup :heading="t('side_panel.search_pages')">
    <CommandItem
      v-for="page in pages"
      :key="page.key"
      :value="'page ' + page.key"
      class="gap-3"
      :aria-current="isCurrentPage(page) ? 'page' : undefined"
      @select="visit(page)"
    >
      <i :class="page.icon" class="w-6 text-center text-lg" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate" :title="page.title">{{ page.title }}</span>
      <span v-if="page.section" class="max-w-2/5 truncate text-xs text-muted-foreground">{{ page.section }}</span>
      <Check v-if="isCurrentPage(page)" aria-hidden="true" />
      <ChevronRight v-else aria-hidden="true" />
    </CommandItem>
  </CommandGroup>
</template>
