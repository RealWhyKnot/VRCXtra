<template>
  <div class="x-container">
    <FavoritesPanels v-model:groups-open="groupsOpen" config-key="VRCX_FavoritesFriendSplitter">
      <template #toolbar>
        <FavoritesToolbar
          v-model:filters="filters"
          v-model:search-query="friendFavoriteSearch"
          v-model:toolbar-menu-open="friendToolbarMenuOpen"
          v-model:card-scale-value="friendCardScaleValue"
          v-model:card-spacing-value="friendCardSpacingValue"
          :filter-groups="filterGroups"
          :result-count="friendFavoriteSearchResults.length"
          :sort-value="sortFavorites ? 'date' : 'name'"
          :search-placeholder="t('view.favorite.worlds.search')"
          :card-scale-percent="friendCardScalePercent"
          :card-scale-slider="friendCardScaleSlider"
          :card-spacing-percent="friendCardSpacingPercent"
          :card-spacing-slider="friendCardSpacingSlider"
          @update:sort-value="handleSortFavoritesChange"
          @import="handleFriendImportClick"
          @export="handleFriendExportClick"
        />
      </template>
      <template #groups>
        <div class="h-full pr-2 overflow-auto flex flex-col gap-3">
          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-between font-semibold text-sm">
              <span>{{ t("view.favorite.worlds.vrchat_favorites") }}</span>
              <TooltipWrapper side="bottom" :content="t('view.favorite.refresh_favorites_tooltip')">
                <Button
                  class="rounded-full"
                  variant="ghost"
                  size="icon-sm"
                  :disabled="isFavoriteLoading"
                  :aria-label="t('view.favorite.refresh_favorites_tooltip')"
                  @click.stop="handleRefreshFavorites"
                >
                  <Spinner v-if="isFavoriteLoading" />
                  <RefreshCw v-else />
                </Button>
              </TooltipWrapper>
            </div>
            <div class="flex flex-col gap-2">
              <template v-if="favoriteFriendGroups.length">
                <FavoritesGroupItem
                  v-for="group in favoriteFriendGroups"
                  :key="group.key"
                  :name="group.displayName"
                  :active="!hasSearchInput && isGroupActive('remote', group.key)"
                  :count="group.count"
                  :capacity="group.capacity"
                  :visibility="group.visibility"
                  @select="handleGroupClick('remote', group.key)"
                >
                  <DropdownMenu
                    :open="activeGroupMenu === remoteGroupMenuKey(group.key)"
                    @update:open="handleGroupMenuVisible(remoteGroupMenuKey(group.key), $event)"
                  >
                    <DropdownMenuTrigger as-child>
                      <Button class="rounded-full" variant="ghost" size="icon-sm" :aria-label="`${t('nav_tooltip.manage')} ${group.displayName}`" @click.stop>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="right" class="w-55">
                      <DropdownMenuItem @click="handleRemoteRename(group)">
                        <span>{{ t("view.favorite.rename_tooltip") }}</span>
                      </DropdownMenuItem>
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>
                          <span>{{ t("view.favorite.visibility_tooltip") }}</span>
                        </DropdownMenuSubTrigger>
                        <DropdownMenuPortal>
                          <DropdownMenuSubContent side="right" align="start" class="w-45">
                            <DropdownMenuCheckboxItem
                              v-for="visibility in friendGroupVisibilityOptions"
                              :key="visibility"
                              :model-value="group.visibility === visibility"
                              indicator-position="right"
                              @select="handleVisibilitySelection(group, visibility)"
                            >
                              <span>{{ t(`view.favorite.visibility.${visibility}`) }}</span>
                            </DropdownMenuCheckboxItem>
                          </DropdownMenuSubContent>
                        </DropdownMenuPortal>
                      </DropdownMenuSub>
                      <DropdownMenuItem variant="destructive" @click="handleRemoteClear(group)">
                        <span>{{ t("view.favorite.clear") }}</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </FavoritesGroupItem>
              </template>
              <div v-else class="text-center text-xs py-3">
                <DataTableEmpty type="nodata" />
              </div>
            </div>
          </div>
          <div class="flex flex-col gap-2">
            <div class="flex items-center justify-between font-semibold text-sm">
              <span>{{ t("view.favorite.worlds.local_favorites") }}</span>
              <Button class="rounded-full" size="icon-sm" variant="ghost" :aria-label="t('common.actions.refresh')" @click.stop="getLocalFriendFavorites"
                ><RefreshCcw />
              </Button>
            </div>
            <div class="flex flex-col gap-2">
              <template v-if="localFriendFavoriteGroups.length">
                <FavoritesGroupItem
                  v-for="group in localFriendFavoriteGroups"
                  :key="group"
                  :name="group"
                  :active="!hasSearchInput && isGroupActive('local', group)"
                  :count="localFriendFavGroupLength(group)"
                  @select="handleGroupClick('local', group)"
                >
                  <DropdownMenu :open="activeGroupMenu === localGroupMenuKey(group)" @update:open="handleGroupMenuVisible(localGroupMenuKey(group), $event)">
                    <DropdownMenuTrigger as-child>
                      <Button class="rounded-full" size="icon-sm" variant="ghost" :aria-label="`${t('nav_tooltip.manage')} ${group}`" @click.stop
                        ><Ellipsis
                      /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="right" class="w-50">
                      <DropdownMenuItem @click="handleLocalRename(group)">
                        <span>{{ t("view.favorite.rename_tooltip") }}</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" @click="handleLocalDelete(group)">
                        <span>{{ t("view.favorite.delete_tooltip") }}</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </FavoritesGroupItem>
              </template>
              <div v-else class="text-center text-xs py-3">
                <DataTableEmpty type="nodata" />
              </div>
              <Button v-if="!isCreatingLocalGroup" size="sm" variant="outline" @click="startLocalGroupCreation">
                <Plus />{{ t("view.favorite.worlds.new_group") }}
              </Button>
              <InputGroupField
                v-else
                :ref="localGroups.newLocalGroupInput"
                v-model="newLocalGroupName"
                size="sm"
                class="w-full"
                :placeholder="t('view.favorite.worlds.new_group')"
                @keyup.enter="handleLocalGroupCreationConfirm"
                @keyup.esc="cancelLocalGroupCreation"
                @blur="cancelLocalGroupCreation"
              />
            </div>
          </div>
        </div>
      </template>
      <FavoritesContentHeader
        v-model:edit-mode="friendEditMode"
        :edit-mode-disabled="isSearchActive || (!activeRemoteGroup && !activeLocalGroupName)"
        :edit-mode-visible="friendEditMode && !isSearchActive"
        :is-all-selected="isAllFriendsSelected"
        :has-selection="hasFriendSelection"
        :show-copy-button="!isLocalGroupSelected"
        @toggle-select-all="toggleSelectAllFriends"
        @clear-selection="clearSelectedFriends"
        @copy-selection="copySelectedFriends"
        @bulk-unfavorite="showFriendBulkUnfavoriteSelectionConfirm"
      >
        <template #title>
          <span v-if="isSearchActive">{{ t("filters.all_groups") }} · {{ friendFavoriteSearchResults.length }}</span>
          <template v-else-if="activeRemoteGroup">
            <span>
              {{ activeRemoteGroup.displayName }}
              <small>{{ activeRemoteGroup.count }}/{{ activeRemoteGroup.capacity }}</small>
            </span>
          </template>
          <span v-else-if="activeLocalGroupName">
            {{ activeLocalGroupName }}
            <small>{{ activeLocalGroupCount }}</small>
          </span>
          <span v-else>No Group Selected</span>
        </template>
      </FavoritesContentHeader>
      <div :ref="cardScaling.containerRef" class="flex-1 min-h-0">
        <template v-if="activeRemoteGroup && !isSearchActive">
          <div class="h-full pr-2 overflow-auto">
            <template v-if="currentFriendFavorites.length">
              <div class="favorites-card-list" :style="friendFavoritesGridStyle(currentFriendFavorites.length)">
                <FavoritesFriendItem
                  v-for="favorite in currentFriendFavorites"
                  :key="favorite.id"
                  :favorite="favorite"
                  :group="activeRemoteGroup"
                  :selected="selectedFavoriteFriends.includes(favorite.id)"
                  :edit-mode="friendEditMode"
                  @toggle-select="toggleFriendSelection(favorite.id, $event)"
                />
              </div>
            </template>
            <div v-else class="flex items-center justify-center text-[13px] h-full">
              <DataTableEmpty type="nodata" />
            </div>
          </div>
        </template>
        <template v-else-if="!isSearchActive && activeLocalGroupName && isLocalGroupSelected">
          <div class="h-full pr-2 overflow-auto">
            <template v-if="currentLocalFriendFavorites.length">
              <div class="favorites-card-list" :style="friendFavoritesGridStyle(currentLocalFriendFavorites.length)">
                <FavoritesFriendItem
                  v-for="favorite in currentLocalFriendFavorites"
                  :key="favorite.id"
                  :favorite="favorite"
                  :group="{ key: activeLocalGroupName, type: 'local' }"
                  :selected="selectedFavoriteFriends.includes(favorite.id)"
                  :edit-mode="friendEditMode"
                  @toggle-select="toggleFriendSelection(favorite.id, $event)"
                />
              </div>
            </template>
            <div v-else class="flex items-center justify-center text-[13px] h-full">
              <DataTableEmpty type="nodata" />
            </div>
          </div>
        </template>
        <template v-else-if="!isSearchActive">
          <div class="flex items-center justify-center text-[13px] h-full">No Group Selected</div>
        </template>
        <template v-else>
          <div class="h-full pr-2 overflow-auto">
            <div v-if="friendFavoriteSearchResults.length" class="favorites-card-list" :style="friendFavoritesGridStyle(friendFavoriteSearchResults.length)">
              <FavoritesFriendItem v-for="favorite in friendFavoriteSearchResults" :key="favorite.id" :favorite="favorite" />
            </div>
            <div v-else class="flex items-center justify-center text-[13px] h-full">
              <DataTableEmpty type="nomatch" />
            </div>
          </div>
        </template>
      </div>
    </FavoritesPanels>
    <FriendExportDialog v-model:friend-export-dialog-visible="friendExportDialogVisible" />
  </div>
</template>

<script setup lang="ts">
import FavoritesGroupItem from "./components/FavoritesGroupItem.vue";
import { Ellipsis, MoreHorizontal, Plus, RefreshCcw, RefreshCw } from "lucide-vue-next";
import { computed, ref, watch } from "vue";
import Button from "@/components/ui/button/Button.vue";
import DataTableEmpty from "@/components/ui/data-table/DataTableEmpty.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import DropdownMenu from "../../components/ui/dropdown-menu/DropdownMenu.vue";
import DropdownMenuCheckboxItem from "../../components/ui/dropdown-menu/DropdownMenuCheckboxItem.vue";
import DropdownMenuContent from "../../components/ui/dropdown-menu/DropdownMenuContent.vue";
import DropdownMenuItem from "../../components/ui/dropdown-menu/DropdownMenuItem.vue";
import { DropdownMenuPortal } from "reka-ui";
import DropdownMenuSub from "../../components/ui/dropdown-menu/DropdownMenuSub.vue";
import DropdownMenuSubContent from "../../components/ui/dropdown-menu/DropdownMenuSubContent.vue";
import DropdownMenuSubTrigger from "../../components/ui/dropdown-menu/DropdownMenuSubTrigger.vue";
import DropdownMenuTrigger from "../../components/ui/dropdown-menu/DropdownMenuTrigger.vue";
import { useAppearanceSettingsStore } from "../../stores/settings/appearance";
import { useFavoriteStore } from "../../stores/favorite";
import type { FavoriteObjectCtx } from "../../stores/favorite-types";
import { isVrcxUser } from "../../stores/friend-types";
import { logFailure } from "../../stores/log-failure";
import { useUserStore } from "../../stores/user";
import { useFavoriteFilters } from "./composables/use-favorite-filters";
import { matchesChoice } from "@/shared/filters/selection";
import { friendStateGroup, platformGroup, statusGroup, notesGroup, rankGroup, matchesPerson } from "@/shared/filters/people";
import { useFriendStore } from "@/stores/friend";
import type { VrcxUser } from "../../types/vrcx";
import { useFavoritesCardScaling } from "./composables/use-favorites-card-scaling.ts";
import { useFavoritesGroupPanel } from "./composables/use-favorites-group-panel.ts";
import { useFavoritesLocalGroups } from "./composables/use-favorites-local-groups.ts";
import { friendGroupVisibilityOptions, useFriendGroupActions } from "./composables/use-friend-group-actions.ts";
import { useFriendSelection } from "./composables/use-friend-selection.ts";
import { refreshFavorites, getLocalWorldFavorites, getLocalFriendFavorites } from "../../coordinators/favorite-coordinator";
import FavoritesPanels from "./components/FavoritesPanels.vue";
import FavoritesContentHeader from "./components/FavoritesContentHeader.vue";
import FavoritesFriendItem from "./components/FavoritesFriendItem.vue";
import FavoritesToolbar from "./components/FavoritesToolbar.vue";
import FriendExportDialog from "./dialogs/FriendExportDialog.vue";
import "./favorites-layout.css";

type FavoriteFriendEntry = {
  id: string;
  name?: string | undefined;
  ref?: VrcxUser | undefined;
};

const groupsOpen = ref(false);

const { sortFavorites } = storeToRefs(useAppearanceSettingsStore());
const { setSortFavorites } = useAppearanceSettingsStore();
const favoriteStore = useFavoriteStore();
const {
  favoriteFriends,
  favoriteFriendGroups,
  groupedByGroupKeyFavoriteFriends,
  selectedFavoriteFriends,
  isFavoriteLoading,
  localFriendFavorites,
  localFriendFavoriteGroups,
} = storeToRefs(favoriteStore);
const { showFriendImportDialog, localFriendFavGroupLength, newLocalFriendFavoriteGroup } = favoriteStore;
const userStore = useUserStore();
const { cachedUsers } = storeToRefs(userStore);
const { t } = useI18n();

const cardScaling = useFavoritesCardScaling({
  configKey: "VRCX_FavoritesFriendCardScale",
  spacingConfigKey: "VRCX_FavoritesFriendCardSpacing",
  min: 0.6,
  max: 1,
  step: 0.01,
  spacingMin: 0.5,
  spacingMax: 1.5,
  spacingStep: 0.05,
  basePaddingY: 8,
  basePaddingX: 10,
  baseContentGap: 10,
  baseActionGap: 8,
  baseActionGroupGap: 6,
  baseActionMargin: 8,
  baseCheckboxMargin: 10,
});
const {
  slider: friendCardScaleSlider,
  spacingSlider: friendCardSpacingSlider,
  gridStyle: friendFavoritesGridStyle,
  cardScalePercent: friendCardScalePercent,
  cardSpacingPercent: friendCardSpacingPercent,
  cardScaleValue: friendCardScaleValue,
  cardSpacingValue: friendCardSpacingValue,
} = cardScaling;

const friendExportDialogVisible = ref(false);
const friendFavoriteSearch = ref("");
const friendEditMode = ref(false);
const friendToolbarMenuOpen = ref(false);

const {
  activeGroupMenu,
  isLocalGroupSelected,
  remoteGroupMenuKey,
  localGroupMenuKey,
  activeRemoteGroup,
  activeLocalGroupName,
  activeLocalGroupCount,
  handleGroupMenuVisible,
  selectGroup,
  selectDefaultGroup,
  isGroupActive,
  ensureSelectedGroup,
} = useFavoritesGroupPanel({
  remoteGroups: favoriteFriendGroups,
  localGroups: localFriendFavoriteGroups,
  localFavorites: localFriendFavorites,
  clearSelection: () => {
    selectedFavoriteFriends.value = [];
  },
});

const localGroups = useFavoritesLocalGroups({
  createGroup: newLocalFriendFavoriteGroup,
  selectGroup,
});
const { isCreatingLocalGroup, newLocalGroupName, startLocalGroupCreation, cancelLocalGroupCreation, handleLocalGroupCreationConfirm } = localGroups;

const { handleVisibilitySelection, handleRemoteRename, handleRemoteClear, handleLocalRename, handleLocalDelete } = useFriendGroupActions({
  handleGroupMenuVisible,
  remoteGroupMenuKey,
  localGroupMenuKey,
  isGroupActive,
  selectGroup,
  selectDefaultGroup,
});

function toFriendEntry(favorite: FavoriteObjectCtx): FavoriteFriendEntry {
  return {
    id: favorite.id,
    name: favorite.name,
    ref: isVrcxUser(favorite.ref) ? favorite.ref : localFriendEntry(favorite.id).ref,
  };
}

function handleSortFavoritesChange(value: string) {
  const isDateSort = value === "date";
  if (isDateSort !== sortFavorites.value) {
    setSortFavorites();
  }
}

const hasFriendSelection = computed(() => selectedFavoriteFriends.value.length > 0);
const friendStore = useFriendStore();

function localFriendEntry(userId: string): FavoriteFriendEntry {
  const user = cachedUsers.value.get(userId) ?? friendStore.friends.get(userId)?.ref;
  const name = user?.displayName;
  return { id: userId, ref: user ?? undefined, name: name === "" ? userId : (name ?? userId) };
}

const {
  filters,
  filterGroups,
  results: friendFavoriteSearchResults,
  isSearchActive,
  hasSearchInput,
  resetSearch,
} = useFavoriteFilters({
  search: friendFavoriteSearch,
  remote: favoriteFriends,
  groups: favoriteFriendGroups,
  local: localFriendFavorites,
  sortByDate: sortFavorites,
  remoteEntry: toFriendEntry,
  localEntry: localFriendEntry,
  sections: () => [friendStateGroup(t), platformGroup(t), statusGroup(t), notesGroup(t), rankGroup(t)],
  matches: (entry, query, selected) => {
    const user = entry.ref;
    if (!matchesChoice(selected, "state", friendStore.friends.get(entry.id)?.state ?? user?.state) || !matchesPerson(user, selected)) return false;
    return !query || (user?.displayName ?? entry.name ?? "").toLowerCase().includes(query) || (user?.username ?? "").toLowerCase().includes(query);
  },
});

const closeFriendToolbarMenu = () => {
  friendToolbarMenuOpen.value = false;
};

function handleFriendImportClick() {
  closeFriendToolbarMenu();
  showFriendImportDialog();
}

function handleFriendExportClick() {
  closeFriendToolbarMenu();
  showFriendExportDialog();
}

const currentFriendFavorites = computed<FavoriteFriendEntry[]>(() => {
  if (!activeRemoteGroup.value) {
    return [];
  }
  return (groupedByGroupKeyFavoriteFriends.value[activeRemoteGroup.value.key] ?? []).map(toFriendEntry);
});

const currentLocalFriendFavorites = computed<FavoriteFriendEntry[]>(() => {
  if (!activeLocalGroupName.value) {
    return [];
  }
  const userIds = localFriendFavorites.value[activeLocalGroupName.value] ?? [];
  return userIds.map(localFriendEntry);
});

const isAllFriendsSelected = computed(() => {
  if (!activeRemoteGroup.value || !currentFriendFavorites.value.length) {
    return false;
  }
  return currentFriendFavorites.value.map((fav) => fav.id).every((id) => selectedFavoriteFriends.value.includes(id));
});

const { toggleFriendSelection, clearSelectedFriends, toggleSelectAllFriends, copySelectedFriends, showFriendBulkUnfavoriteSelectionConfirm } =
  useFriendSelection({
    selectedFavoriteFriends,
    friendEditMode,
    activeRemoteGroup,
    activeLocalGroupName,
    isLocalGroupSelected,
    currentFriendFavorites,
    isAllFriendsSelected,
  });

watch(
  () => favoriteFriendGroups.value.map((group) => `${group.key}:${group.count}`),
  () => {
    ensureSelectedGroup();
  },
  { immediate: true }
);

watch(isSearchActive, (isActive) => {
  if (isActive && friendEditMode.value) {
    friendEditMode.value = false;
  }
});

watch(
  () => friendEditMode.value,
  (isEditing) => {
    if (!isEditing) {
      clearSelectedFriends();
    }
  }
);

function showFriendExportDialog() {
  friendExportDialogVisible.value = true;
}

function handleRefreshFavorites() {
  refreshFavorites();
  void getLocalWorldFavorites().catch(logFailure("Refresh local world favorites"));
  void getLocalFriendFavorites().catch(logFailure("Refresh local friend favorites"));
}

function handleGroupClick(type: string, key: string) {
  groupsOpen.value = false;
  resetSearch();
  selectGroup(type, key);
}
</script>
