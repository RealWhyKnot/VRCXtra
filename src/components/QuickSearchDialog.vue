<script setup lang="ts">
import Command from "@/components/ui/command/Command.vue";
import CommandGroup from "@/components/ui/command/CommandGroup.vue";
import CommandInput from "@/components/ui/command/CommandInput.vue";
import CommandItem from "@/components/ui/command/CommandItem.vue";
import CommandList from "@/components/ui/command/CommandList.vue";
import Dialog from "@/components/ui/dialog/Dialog.vue";
import DialogCloseButton from "@/components/ui/dialog/DialogCloseButton.vue";
import DialogContent from "@/components/ui/dialog/DialogContent.vue";
import DialogDescription from "@/components/ui/dialog/DialogDescription.vue";
import DialogHeader from "@/components/ui/dialog/DialogHeader.vue";
import DialogTitle from "@/components/ui/dialog/DialogTitle.vue";
import { Trash2, X } from "lucide-vue-next";
import { computed, shallowRef, watch } from "vue";
import Button from "@/components/ui/button/Button.vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import { useQuickSearchStore } from "../stores/quick-search";
import { useUserDisplay } from "../composables/use-user-display";

import { useDashboardStore } from "../stores/dashboard";
import { matchPages, searchPages } from "./quick-search-pages";
import QuickSearchPages from "./QuickSearchPages.vue";
import QuickSearchSync from "./QuickSearchSync.vue";
import QuickSearchThumbnail from "./QuickSearchThumbnail.vue";

const { userImage } = useUserDisplay();
const quickSearchStore = useQuickSearchStore();
const {
  isOpen,
  query,
  friendResults,
  ownAvatarResults,
  favoriteAvatarResults,
  ownWorldResults,
  favoriteWorldResults,
  ownGroupResults,
  joinedGroupResults,
  hasResults,
  historyResults: recent,
} = storeToRefs(quickSearchStore);
const { selectResult, removeFromHistory, clearHistory } = quickSearchStore;
const { t } = useI18n();

const categories = [
  { key: "all", label: "view.search.avatar.all", hint: "side_panel.search_categories" },
  { key: "friend", label: "side_panel.search_friends", hint: "side_panel.search_scope_all" },
  { key: "avatar", label: "side_panel.search_avatars", hint: "side_panel.search_scope_avatars" },
  { key: "world", label: "side_panel.search_worlds", hint: "side_panel.search_scope_worlds" },
  { key: "group", label: "side_panel.search_groups", hint: "side_panel.search_scope_joined" },
  { key: "page", label: "side_panel.search_pages", hint: "view.settings.interface.navigation.header" },
] as const;
const selectedCategory = shallowRef<(typeof categories)[number]>(categories[0]);
const scope = computed(() => selectedCategory.value.key);
const searchLabel = computed(() => `${t("nav_tooltip.search")}, ${t(selectedCategory.value.label)}`);
const includes = (type: string) => scope.value === "all" || scope.value === type;
const historyResults = computed(() => recent.value.filter((item) => includes(item.type)));
const pages = computed(() => searchPages(t, useDashboardStore().getDashboardNavDefinitions()));
const pageResults = computed(() => {
  if (!includes("page") || (scope.value === "all" && query.value.trim().length < 2)) return [];
  const matches = matchPages(pages.value, query.value);
  return scope.value === "page" ? matches : matches.slice(0, 5);
});
const pagesFirst = computed(() => scope.value === "page" || pageResults.value[0]?.title.toLocaleLowerCase() === query.value.trim().toLocaleLowerCase());
const hasMatches = computed(() => {
  switch (scope.value) {
    case "all":
      return hasResults.value || pageResults.value.length > 0;
    case "page":
      return pageResults.value.length > 0;
    case "friend":
      return friendResults.value.length > 0;
    case "avatar":
      return ownAvatarResults.value.length + favoriteAvatarResults.value.length > 0;
    case "world":
      return ownWorldResults.value.length + favoriteWorldResults.value.length > 0;
    case "group":
      return ownGroupResults.value.length + joinedGroupResults.value.length > 0;
  }
});
watch(isOpen, (isVisible) => {
  if (!isVisible) selectedCategory.value = categories[0];
});

function handleSelect(item: Parameters<typeof selectResult>[0]) {
  selectResult(item);
}
</script>

<template>
  <Dialog v-model:open="isOpen">
    <DialogContent class="overflow-hidden p-0 sm:max-w-2xl" :show-close-button="false">
      <DialogHeader class="sr-only">
        <DialogTitle>{{ t("side_panel.search_placeholder") }}</DialogTitle>
        <DialogDescription>{{ t("side_panel.search_placeholder") }}</DialogDescription>
      </DialogHeader>
      <Command class="@container/search" highlight-on-hover>
        <QuickSearchSync />
        <div class="flex min-w-0 shrink-0 items-center gap-2 px-3 pt-2">
          <CommandInput class="text-[15px]" :aria-label="searchLabel" :placeholder="t('side_panel.search_placeholder')" />
          <DialogCloseButton class="size-8" @keydown.enter.stop @keydown.space.stop />
        </div>
        <div
          role="group"
          :aria-label="t('side_panel.search_categories')"
          class="grid grid-cols-3 gap-1 border-b px-3 py-2 @min-[30rem]/search:flex @min-[30rem]/search:flex-wrap"
        >
          <Button
            v-for="category in categories"
            :key="category.key"
            size="sm"
            type="button"
            :variant="scope === category.key ? 'secondary' : 'ghost'"
            :class="['h-8 min-w-0 rounded-full px-1 text-[13px] @min-[30rem]/search:px-3', { 'text-muted-foreground': scope !== category.key }]"
            :title="t(category.hint)"
            :aria-pressed="scope === category.key"
            @keydown.enter.stop
            @keydown.space.stop
            @pointerdown.prevent
            @click="selectedCategory = category"
          >
            {{ t(category.label) }}
          </Button>
        </div>
        <CommandList class="max-h-[min(400px,55vh)] overflow-y-auto overflow-x-hidden overscroll-contain">
          <QuickSearchPages v-if="pagesFirst && pageResults.length" :pages="pageResults" />
          <template v-if="scope !== 'page' && query.trim().length < 2">
            <CommandGroup v-if="historyResults.length > 0" :heading="t('side_panel.search_recent')">
              <CommandItem
                v-for="item in historyResults"
                :key="item.id"
                :value="'history ' + item.name + ' ' + item.id"
                class="gap-3"
                @select="handleSelect(item)"
              >
                <QuickSearchThumbnail :type="item.type" :src="'ref' in item && item.ref ? userImage(item.ref) : item.imageUrl" />
                <span class="flex-1 truncate x-user-colour" :style="{ '--user-colour': 'ref' in item ? item.ref?.$userColour : undefined }">
                  {{ item.name }}
                </span>
                <button
                  type="button"
                  class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  :aria-label="`${t('common.actions.remove')} ${item.name}`"
                  :title="t('common.actions.remove')"
                  @keydown.enter.stop
                  @keydown.space.stop
                  @pointerdown.stop
                  @click.stop="removeFromHistory(item.id)"
                >
                  <X class="size-3.5" />
                </button>
              </CommandItem>
              <CommandItem v-if="scope === 'all'" :value="'history-clear'" class="gap-3 text-muted-foreground" @select="clearHistory">
                <Trash2 class="size-4" />
                <span>{{ t("side_panel.search_clear_history") }}</span>
              </CommandItem>
            </CommandGroup>
            <div v-else class="px-3 py-5 text-center text-sm text-muted-foreground">{{ t("side_panel.search_min_chars") }}</div>
          </template>

          <template v-else>
            <div v-if="!hasMatches" role="status" class="py-6 text-center text-sm text-muted-foreground">
              {{ t("side_panel.search_no_results") }}
            </div>

            <CommandGroup v-if="includes('friend') && friendResults.length > 0" :heading="t('side_panel.friends')">
              <CommandItem
                v-for="item in friendResults"
                :key="item.id"
                :value="[item.name, item.memo, item.note, item.id].filter(Boolean).join(' ')"
                class="gap-3"
                @select="handleSelect(item)"
              >
                <QuickSearchThumbnail :type="item.type" :src="item.ref ? userImage(item.ref) : item.imageUrl" />
                <div class="flex flex-col min-w-0">
                  <span class="truncate x-user-colour" :style="{ '--user-colour': item.ref?.$userColour }">
                    {{ item.name }}
                  </span>
                  <span v-if="item.matchedField !== 'name' && item.memo" class="truncate text-xs text-muted-foreground">
                    {{ t("dialog.user.info.memo") }}: {{ item.memo }}
                  </span>
                  <span v-if="item.matchedField !== 'name' && item.note" class="truncate text-xs text-muted-foreground">
                    {{ t("dialog.user.info.note") }}: {{ item.note }}
                  </span>
                </div>
              </CommandItem>
            </CommandGroup>

            <CommandGroup v-if="includes('avatar') && ownAvatarResults.length > 0" :heading="t('side_panel.search_own_avatars')">
              <CommandItem v-for="item in ownAvatarResults" :key="item.id" :value="item.name + ' own ' + item.id" class="gap-3" @select="handleSelect(item)">
                <QuickSearchThumbnail :type="item.type" :src="item.imageUrl" />
                <span class="truncate">{{ item.name }}</span>
              </CommandItem>
            </CommandGroup>

            <CommandGroup v-if="includes('avatar') && favoriteAvatarResults.length > 0" :heading="t('side_panel.search_fav_avatars')">
              <CommandItem
                v-for="item in favoriteAvatarResults"
                :key="item.id"
                :value="item.name + ' fav ' + item.id"
                class="gap-3"
                @select="handleSelect(item)"
              >
                <QuickSearchThumbnail :type="item.type" :src="item.imageUrl" />
                <span class="truncate">{{ item.name }}</span>
              </CommandItem>
            </CommandGroup>

            <CommandGroup v-if="includes('world') && ownWorldResults.length > 0" :heading="t('side_panel.search_own_worlds')">
              <CommandItem v-for="item in ownWorldResults" :key="item.id" :value="item.name + ' own ' + item.id" class="gap-3" @select="handleSelect(item)">
                <QuickSearchThumbnail :type="item.type" :src="item.imageUrl" />
                <span class="truncate">{{ item.name }}</span>
              </CommandItem>
            </CommandGroup>

            <CommandGroup v-if="includes('world') && favoriteWorldResults.length > 0" :heading="t('side_panel.search_fav_worlds')">
              <CommandItem
                v-for="item in favoriteWorldResults"
                :key="item.id"
                :value="item.name + ' fav ' + item.id"
                class="gap-3"
                @select="handleSelect(item)"
              >
                <QuickSearchThumbnail :type="item.type" :src="item.imageUrl" />
                <span class="truncate">{{ item.name }}</span>
              </CommandItem>
            </CommandGroup>

            <CommandGroup v-if="includes('group') && ownGroupResults.length > 0" :heading="t('side_panel.search_own_groups')">
              <CommandItem v-for="item in ownGroupResults" :key="item.id" :value="item.name + ' own ' + item.id" class="gap-3" @select="handleSelect(item)">
                <QuickSearchThumbnail :type="item.type" :src="item.imageUrl" />
                <span class="truncate">{{ item.name }}</span>
              </CommandItem>
            </CommandGroup>

            <CommandGroup v-if="includes('group') && joinedGroupResults.length > 0" :heading="t('side_panel.search_joined_groups')">
              <CommandItem
                v-for="item in joinedGroupResults"
                :key="item.id"
                :value="item.name + ' joined ' + item.id"
                class="gap-3"
                @select="handleSelect(item)"
              >
                <QuickSearchThumbnail :type="item.type" :src="item.imageUrl" />
                <span class="truncate">{{ item.name }}</span>
              </CommandItem>
            </CommandGroup>
          </template>
          <QuickSearchPages v-if="!pagesFirst && pageResults.length" :pages="pageResults" />
        </CommandList>
      </Command>
    </DialogContent>
  </Dialog>
</template>

<style scoped>
:deep([data-slot="command-item"]) {
  font-size: 0.9375rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
}

:deep([data-slot="command-group-heading"]) {
  font-size: 0.8125rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
}
</style>
