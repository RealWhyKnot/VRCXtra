<template>
  <div class="x-container flex flex-col overflow-hidden">
    <Tabs v-model="activeSearchTab" :unmount-on-hide="false" aria-label="Search tabs" class="flex flex-col min-h-0 flex-1">
      <div class="flex flex-wrap items-center gap-2">
        <TabsList class="h-auto max-w-full flex-wrap justify-start" :aria-label="t('view.search.search_placeholder')">
          <TabsTrigger value="user">{{ t("view.search.user.header") }}</TabsTrigger>
          <TabsTrigger value="world">{{ t("view.search.world.header") }}</TabsTrigger>
          <TabsTrigger value="avatar">{{ t("view.search.avatar.header") }}</TabsTrigger>
          <TabsTrigger value="group">{{ t("view.search.group.header") }}</TabsTrigger>
          <TabsTrigger value="marketplace">{{ t("view.search.marketplace.header") }}</TabsTrigger>
        </TabsList>
        <ListFilters
          :key="activeSearchTab"
          v-model="filters"
          :groups="filterGroups"
          :count="resultCount"
          :busy="busy"
          :scope="activeSearchTab === 'avatar' ? undefined : t('filters.page')"
        />
        <div class="flex min-w-0 flex-[1_1_14rem] items-center gap-2">
          <InputGroupField
            :model-value="searchText"
            size="sm"
            :aria-label="searchPlaceholder"
            :placeholder="searchPlaceholder"
            class="flex-1"
            clearable
            @input="updateSearchText"
            @keyup.enter="search"
          />
          <TooltipWrapper side="bottom" :content="t('view.search.clear_results_tooltip')">
            <Button size="icon-sm" variant="ghost" :aria-label="t('view.search.clear_results_tooltip')" @click="handleClearSearch">
              <Trash2 />
            </Button>
          </TooltipWrapper>
        </div>
      </div>
      <TabsContent value="user" class="flex flex-col min-h-0 flex-1">
        <div class="flex flex-col min-h-0 flex-[9]">
          <div class="shrink-0 flex justify-end mb-2 text-sm">
            <label class="inline-flex items-center gap-2 ml-2">
              <Checkbox v-model="searchUserSortByLastLoggedIn" />
              <span>{{ t("view.search.user.sort_by_last_logged_in") }}</span>
            </label>
          </div>
          <div class="flex-1 overflow-y-auto min-h-0">
            <div v-if="isSearchUserLoading" class="flex items-center justify-center h-full">
              <Spinner class="text-2xl" />
            </div>
            <template v-else-if="searchUserResults.length > 0">
              <Item
                v-for="user in searchUserResults"
                :key="user.id"
                as="button"
                type="button"
                size="sm"
                class="w-full cursor-pointer text-left gap-2 p-2 hover:bg-muted x-hover-list"
                @click="showUserDialog(user.id)"
              >
                <ItemMedia class="relative size-10">
                  <Avatar class="size-full">
                    <AvatarImage :src="userImage(user, true)" loading="lazy" />
                    <AvatarFallback>
                      <User class="size-5 text-muted-foreground" />
                    </AvatarFallback>
                  </Avatar>
                  <IconFrame :icon-frame="user.iconFrame ?? ''" />
                </ItemMedia>
                <ItemContent class="min-w-0">
                  <ItemTitle class="flex flex-wrap items-center gap-1.5 max-w-full">
                    <span class="truncate">{{ user.displayName }}</span>
                    <span v-if="randomUserColours" class="shrink-0 text-xs font-normal" :class="user.$trustClass">
                      {{ user.$trustLevel }}
                    </span>
                    <span v-else class="shrink-0 text-xs font-normal [color:var(--user-colour,inherit)]" :style="{ '--user-colour': user.$userColour }">
                      {{ user.$trustLevel }}
                    </span>
                    <span v-for="item in user.$languages" :key="item.key" class="flags shrink-0" :class="languageClass(item.key)" :title="item.value" />
                  </ItemTitle>
                  <ItemDescription v-if="user.bio" class="line-clamp-1 text-xs!">
                    {{ replaceBioSymbols(user.bio) }}
                  </ItemDescription>
                </ItemContent>
              </Item>
            </template>
            <DataTableEmpty v-else :type="Object.keys(filters).length ? 'nomatch' : 'nodata'" />
          </div>
        </div>
        <SearchPagination
          :show="paginationConfig.show"
          :prev-disabled="paginationConfig.prevDisabled"
          :next-disabled="paginationConfig.nextDisabled"
          @prev="paginationConfig.onPrev"
          @next="paginationConfig.onNext"
        />
      </TabsContent>
      <TabsContent value="world" class="flex flex-col min-h-0 flex-1">
        <div class="flex flex-col min-h-0 flex-[9]">
          <div class="inline-flex flex-wrap items-center justify-end mb-2 w-full shrink-0 gap-2 text-sm">
            <label class="inline-flex items-center gap-2">
              <Checkbox v-model="searchWorldLabs" />
              <span>{{ t("view.search.world.community_lab") }}</span>
            </label>
            <Select :model-value="searchWorldCategoryIndex" class="mb-4" @update:model-value="handleSearchWorldCategorySelect">
              <SelectTrigger size="sm" class="max-w-full" :aria-label="t('view.search.world.category')">
                <SelectValue :placeholder="t('view.search.world.category')" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem
                    v-for="(row, rowIndex) in cachedConfig.dynamicWorldRows"
                    :key="'index' in row && row.index !== undefined ? row.index : rowIndex"
                    :value="'index' in row && row.index !== undefined ? row.index : rowIndex"
                  >
                    {{ row.name }}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          <div class="flex-1 overflow-y-auto min-h-0">
            <div v-if="isSearchWorldLoading" class="flex items-center justify-center h-full">
              <Spinner class="text-2xl" />
            </div>
            <template v-else-if="searchWorldResults.length > 0">
              <ItemGroup class="grid gap-2 grid-cols-[repeat(auto-fill,minmax(min(100%,180px),1fr))]">
                <Item
                  v-for="world in searchWorldResults"
                  :key="world.id"
                  variant="outline"
                  size="sm"
                  class="cursor-pointer gap-2 p-2 text-left hover:bg-muted"
                  as-child
                >
                  <button type="button" class="overflow-hidden" @click="showWorldDialog(world.id)">
                    <ItemHeader>
                      <img :src="world.thumbnailImageUrl" alt="" loading="lazy" class="aspect-[16/10] w-full rounded-sm bg-muted object-cover" />
                    </ItemHeader>
                    <ItemContent class="min-w-0">
                      <TooltipWrapper side="top" :content="world.name">
                        <ItemTitle class="truncate w-auto">{{ world.name }}</ItemTitle>
                      </TooltipWrapper>
                      <ItemDescription v-if="world.occupants" class="line-clamp-1 text-xs"> {{ world.authorName }} ({{ world.occupants }}) </ItemDescription>
                      <ItemDescription v-else class="line-clamp-1 text-xs">
                        {{ world.authorName }}
                      </ItemDescription>
                    </ItemContent>
                  </button>
                </Item>
              </ItemGroup>
            </template>
            <DataTableEmpty v-else :type="Object.keys(filters).length ? 'nomatch' : 'nodata'" />
          </div>
        </div>
        <SearchPagination
          :show="paginationConfig.show"
          :prev-disabled="paginationConfig.prevDisabled"
          :next-disabled="paginationConfig.nextDisabled"
          @prev="paginationConfig.onPrev"
          @next="paginationConfig.onNext"
        />
      </TabsContent>
      <TabsContent value="avatar" class="flex flex-col min-h-0 flex-1">
        <div class="flex flex-col min-h-0 flex-[9]">
          <div class="shrink-0 mb-3 flex items-center justify-end gap-2">
            <Select
              v-if="avatarRemoteDatabaseProviderList.length > 0"
              :model-value="avatarRemoteDatabaseProvider"
              @update:model-value="handleAvatarProviderSelect"
            >
              <SelectTrigger size="sm">
                <SelectValue :placeholder="t('view.search.avatar.search_provider')" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem v-for="provider in avatarRemoteDatabaseProviderList.filter(Boolean)" :key="provider" :value="provider">
                    {{ provider }}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <span v-else class="text-sm text-muted-foreground">
              {{ t("view.search.avatar.no_provider") }}
            </span>
            <Button size="sm" variant="outline" @click="isAvatarProviderDialogVisible = true">
              <Settings class="size-4" />
            </Button>
          </div>
          <div class="flex-1 overflow-y-auto min-h-0 mt-2">
            <div v-if="isSearchAvatarLoading" class="flex items-center justify-center h-full">
              <Spinner class="text-2xl" />
            </div>
            <template v-else-if="searchAvatarPage.length > 0">
              <ItemGroup class="grid gap-2 grid-cols-[repeat(auto-fill,minmax(min(100%,180px),1fr))]">
                <Item
                  v-for="avatar in searchAvatarPage"
                  :key="avatar.id"
                  variant="outline"
                  size="sm"
                  class="cursor-pointer gap-2 p-2 text-left hover:bg-muted"
                  as-child
                >
                  <button type="button" class="overflow-hidden" @click="showAvatarDialog(avatar.id)">
                    <ItemHeader>
                      <img
                        v-if="avatar.thumbnailImageUrl"
                        :src="avatar.thumbnailImageUrl"
                        alt=""
                        loading="lazy"
                        class="aspect-[16/10] w-full rounded-sm bg-muted object-cover"
                      />
                      <img v-else-if="avatar.imageUrl" :src="avatar.imageUrl" alt="" loading="lazy" class="aspect-[16/10] w-full rounded-sm object-cover" />
                    </ItemHeader>
                    <ItemContent class="min-w-0">
                      <TooltipWrapper side="top" :content="avatar.name">
                        <ItemTitle class="truncate w-auto">{{ avatar.name }}</ItemTitle>
                      </TooltipWrapper>
                      <ItemDescription class="line-clamp-1 text-xs">
                        {{ avatar.authorName }}
                      </ItemDescription>
                    </ItemContent>
                  </button>
                </Item>
              </ItemGroup>
            </template>
            <DataTableEmpty v-else :type="Object.keys(filters).length ? 'nomatch' : 'nodata'" />
          </div>
        </div>
        <SearchPagination
          :show="paginationConfig.show"
          :prev-disabled="paginationConfig.prevDisabled"
          :next-disabled="paginationConfig.nextDisabled"
          @prev="paginationConfig.onPrev"
          @next="paginationConfig.onNext"
        />
      </TabsContent>
      <TabsContent value="marketplace" class="flex flex-col min-h-0 flex-1">
        <div class="overflow-y-auto min-h-0 flex-[9]">
          <div v-if="isSearchMarketplaceLoading" class="flex items-center justify-center h-full">
            <Spinner class="text-2xl" />
          </div>
          <template v-else-if="searchMarketplaceResults.length > 0">
            <ItemGroup class="grid gap-2 grid-cols-[repeat(auto-fill,minmax(min(100%,180px),1fr))]">
              <Item
                v-for="avatar in searchMarketplaceResults"
                :key="avatar.id"
                variant="outline"
                size="sm"
                class="cursor-pointer gap-2 p-2 text-left hover:bg-muted"
                as-child
              >
                <button type="button" class="overflow-hidden" @click="showAvatarDialog(avatar.id)">
                  <ItemHeader>
                    <img
                      :src="avatar.thumbnailImageUrl || avatar.imageUrl"
                      alt=""
                      loading="lazy"
                      class="aspect-[16/10] w-full rounded-sm bg-muted object-cover"
                    />
                  </ItemHeader>
                  <ItemContent class="min-w-0">
                    <TooltipWrapper side="top" :content="avatar.name">
                      <ItemTitle class="truncate w-auto">{{ avatar.name }}</ItemTitle>
                    </TooltipWrapper>
                    <ItemDescription class="line-clamp-1 text-xs">
                      {{ avatar.authorName }}
                    </ItemDescription>
                    <ItemDescription class="line-clamp-1 text-xs">
                      {{ formatMarketplacePrice(avatar) }}
                    </ItemDescription>
                  </ItemContent>
                </button>
              </Item>
            </ItemGroup>
          </template>
          <DataTableEmpty v-else :type="Object.keys(filters).length ? 'nomatch' : 'nodata'" />
        </div>
        <SearchPagination
          :show="paginationConfig.show"
          :prev-disabled="paginationConfig.prevDisabled"
          :next-disabled="paginationConfig.nextDisabled"
          @prev="paginationConfig.onPrev"
          @next="paginationConfig.onNext"
        />
      </TabsContent>
      <TabsContent value="group" class="flex flex-col min-h-0 flex-1">
        <div class="overflow-y-auto min-h-0 flex-[9]">
          <div v-if="isSearchGroupLoading" class="flex items-center justify-center h-full">
            <Spinner class="text-2xl" />
          </div>
          <template v-else-if="searchGroupResults.length > 0">
            <Item
              v-for="(group, groupIndex) in searchGroupResults"
              :key="group.id ?? groupIndex"
              :as="group.id ? 'button' : 'div'"
              :class="{ 'cursor-pointer hover:bg-muted': group.id }"
              size="sm"
              class="w-full text-left gap-2 p-2 x-hover-list"
              @click="group.id && showGroupDialog(group.id)"
            >
              <ItemMedia variant="image">
                <Avatar class="rounded-sm">
                  <AvatarImage :src="getSmallThumbnailUrl(group.iconUrl)" loading="lazy" />
                  <AvatarFallback>
                    <Users class="size-5 text-muted-foreground" />
                  </AvatarFallback>
                </Avatar>
              </ItemMedia>
              <ItemContent class="min-w-0">
                <ItemTitle class="truncate max-w-full">
                  {{ group.name }}
                  <span class="font-normal">({{ group.memberCount }})</span>
                  <span class="text-muted-foreground font-mono text-xs font-normal"> {{ group.shortCode }}.{{ group.discriminator }} </span>
                </ItemTitle>
                <ItemDescription class="truncate text-xs!">
                  {{ group.description }}
                </ItemDescription>
              </ItemContent>
            </Item>
          </template>
          <DataTableEmpty v-else :type="Object.keys(filters).length ? 'nomatch' : 'nodata'" />
        </div>
        <SearchPagination
          :show="paginationConfig.show"
          :prev-disabled="paginationConfig.prevDisabled"
          :next-disabled="paginationConfig.nextDisabled"
          @prev="paginationConfig.onPrev"
          @next="paginationConfig.onNext"
        />
      </TabsContent>
    </Tabs>
    <AvatarProviderDialog v-model:is-avatar-provider-dialog-visible="isAvatarProviderDialogVisible" />
  </div>
</template>

<script setup lang="ts">
import Select from "@/components/ui/select/Select.vue";
import SelectContent from "@/components/ui/select/SelectContent.vue";
import SelectGroup from "@/components/ui/select/SelectGroup.vue";
import SelectItem from "@/components/ui/select/SelectItem.vue";
import SelectTrigger from "@/components/ui/select/SelectTrigger.vue";
import SelectValue from "@/components/ui/select/SelectValue.vue";
import { Settings, Trash2, User, Users } from "lucide-vue-next";
import Avatar from "@/components/ui/avatar/Avatar.vue";
import AvatarFallback from "@/components/ui/avatar/AvatarFallback.vue";
import AvatarImage from "@/components/ui/avatar/AvatarImage.vue";
import IconFrame from "@/components/IconFrame.vue";
import DataTableEmpty from "@/components/ui/data-table/DataTableEmpty.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import AvatarProviderDialog from "../Settings/dialogs/AvatarProviderDialog.vue";
import SearchPagination from "./components/SearchPagination.vue";
import Item from "@/components/ui/item/Item.vue";
import ItemContent from "@/components/ui/item/ItemContent.vue";
import ItemDescription from "@/components/ui/item/ItemDescription.vue";
import ItemGroup from "@/components/ui/item/ItemGroup.vue";
import ItemHeader from "@/components/ui/item/ItemHeader.vue";
import ItemMedia from "@/components/ui/item/ItemMedia.vue";
import ItemTitle from "@/components/ui/item/ItemTitle.vue";

import { computed, onUnmounted, ref, watch } from "vue";
import { useMagicKeys, whenever } from "@vueuse/core";
import { toast } from "vue-sonner";
import Button from "@/components/ui/button/Button.vue";
import Checkbox from "@/components/ui/checkbox/Checkbox.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";

import Tabs from "@/components/ui/tabs/Tabs.vue";
import TabsContent from "@/components/ui/tabs/TabsContent.vue";
import TabsList from "@/components/ui/tabs/TabsList.vue";
import TabsTrigger from "@/components/ui/tabs/TabsTrigger.vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";
import type { AcceptableValue } from "reka-ui";

import { useAppearanceSettingsStore } from "../../stores/settings/appearance";
import { useAuthStore } from "../../stores/auth";
import { useAvatarProviderStore } from "../../stores/avatar-provider";
import { useSearchStore } from "../../stores/search";
import { replaceBioSymbols } from "../../shared/utils/base/string";
import { convertFileUrlToImageUrl } from "../../shared/utils/common";
import { languageClass } from "../../shared/utils/user";
import { useUserDisplay } from "../../composables/use-user-display";
import { showAvatarDialog } from "../../coordinators/avatar-coordinator";
import { showGroupDialog } from "../../coordinators/group-dialog-coordinator";
import { showUserDialog } from "../../coordinators/user-coordinator";
import { showWorldDialog } from "../../coordinators/world-coordinator";
import ListFilters from "@/components/filters/ListFilters.vue";
import { formatMarketplacePrice, useSearchResults } from "./composables/use-search-results";

defineOptions({ name: "SearchView" });

const { randomUserColours } = storeToRefs(useAppearanceSettingsStore());
const { avatarRemoteDatabaseProviderList, avatarRemoteDatabaseProvider, isAvatarProviderDialogVisible } = storeToRefs(useAvatarProviderStore());
const { setAvatarProvider } = useAvatarProviderStore();

function handleAvatarProviderSelect(value: AcceptableValue | AcceptableValue[]) {
  if (typeof value === "string") {
    setAvatarProvider(value);
  }
}

const { searchText } = storeToRefs(useSearchStore());
const { clearSearch } = useSearchStore();
const { cachedConfig } = storeToRefs(useAuthStore());

const { t } = useI18n();
const { userImage } = useUserDisplay();

const activeSearchTab = ref("user");

const keys = useMagicKeys();
const stopPrevWatch = whenever(
  () => keys["Alt+ArrowLeft"]?.value,
  () => {
    if (!paginationConfig.value.prevDisabled) {
      paginationConfig.value.onPrev();
    }
  }
);
const stopNextWatch = whenever(
  () => keys["Alt+ArrowRight"]?.value,
  () => {
    if (!paginationConfig.value.nextDisabled) {
      paginationConfig.value.onNext();
    }
  }
);
onUnmounted(() => {
  stopPrevWatch();
  stopNextWatch();
});

const searchPlaceholder = computed(() => {
  if (activeSearchTab.value === "avatar") {
    return t("view.search.avatar.search_placeholder_avatar");
  }
  return t("view.search.search_placeholder");
});

const {
  filters,
  filterGroups,
  resultCount,
  paginationConfig,
  busy,
  clearResults,
  runSearchTask,
  searchUserResults,
  searchUserSortByLastLoggedIn,
  isSearchUserLoading,
  searchUser,
  searchWorldResults,
  searchWorldLabs,
  searchWorldCategoryIndex,
  isSearchWorldLoading,
  searchWorld,
  handleSearchWorldCategorySelect,
  searchAvatarPage,
  isSearchAvatarLoading,
  searchAvatar,
  searchGroupResults,
  isSearchGroupLoading,
  searchGroup,
  searchMarketplaceResults,
  isSearchMarketplaceLoading,
  searchMarketplace,
  hasMarketplaceResults,
} = useSearchResults(activeSearchTab);

watch(activeSearchTab, (tab) => {
  if (tab === "marketplace" && !searchText.value && !hasMarketplaceResults.value && !isSearchMarketplaceLoading.value) {
    runSearchTask(searchMarketplace());
  }
});

function getSmallThumbnailUrl(url: string | null | undefined) {
  return convertFileUrlToImageUrl(url);
}

function handleClearSearch() {
  clearResults();
  clearSearch();
}

function updateSearchText(text: string) {
  searchText.value = text;
}

function search() {
  if (activeSearchTab.value === "avatar" && (!searchText.value || searchText.value.length < 3)) {
    toast.warning(t("view.search.avatar.min_chars_warning"));
    return;
  }
  switch (activeSearchTab.value) {
    case "user":
      runSearchTask(searchUser());
      break;
    case "world":
      searchWorld({});
      break;
    case "avatar":
      runSearchTask(searchAvatar());
      break;
    case "marketplace":
      runSearchTask(searchMarketplace());
      break;
    case "group":
      runSearchTask(searchGroup());
      break;
  }
}
</script>
