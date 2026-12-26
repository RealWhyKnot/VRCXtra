<template>
  <div class="x-container x-container-auto-height">
    <div class="flex-1 min-h-0 flex flex-col">
      <DataTableLayout
        class="min-w-0 w-full"
        :table="table"
        :filtered="!!appliedSearch.trim() || hasSelection(filters)"
        auto-height
        :page-sizes="pageSizes"
        :total-items="totalItems"
        table-class="min-w-max w-max"
        :on-page-size-change="handlePageSizeChange"
        :on-row-click="handleRowClick"
        :row-details-label="(row) => userLookupLabel(row.original.id, row.original.displayName)"
      >
        <template #toolbar>
          <LogTableToolbar
            v-model:search="friendsListSearch"
            :search-placeholder="t('view.friend_list.search_placeholder')"
            @commit-search="friendsListSearchChange"
          >
            <template #leading>
              <FavoritesOnlyToggle :is-active="isFavoritesOnly" @update="setFavoritesOnly" />
            </template>
            <template #filters>
              <ListFilters v-model="filters" :groups="filterGroups" :count="totalItems" />
            </template>
            <template #actions>
              <template v-if="friendsListBulkUnfriendMode">
                <Button size="sm" variant="outline" :disabled="bulkBusy" @click="friendsListBulkUnfriendMode = false">
                  {{ t("common.actions.cancel") }}
                </Button>
                <Button size="sm" variant="destructive" :disabled="bulkBusy || !selectedRows.length" @click="showBulkUnfriendSelectionConfirm">
                  <Loader2 v-if="bulkBusy" class="animate-spin" />
                  {{ t("view.friend_list.bulk_unfriend_selection") }} ({{ selectedRows.length }})
                </Button>
              </template>
              <DropdownMenu v-else>
                <DropdownMenuTrigger as-child>
                  <Button size="sm" variant="outline" :title="isMutualFetching ? t('view.friend_list.mutual_loading_hint') : undefined">
                    <Loader2 v-if="isMutualFetching" class="animate-spin" />
                    {{ t("nav_tooltip.manage") }}
                    <ChevronDown />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem :disabled="isMutualFetching || isMutualOptOut" @select="loadMutualFriends">
                    {{ t("view.friend_list.load_mutual_friends") }}
                  </DropdownMenuItem>
                  <DropdownMenuItem @select="friendsListLoadUsers">{{ t("view.friend_list.load") }}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuCheckboxItem v-model="friendsListBulkUnfriendMode" indicator-position="right">
                    {{ t("view.friend_list.bulk_unfriend") }}
                  </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </template>
          </LogTableToolbar>
        </template>
      </DataTableLayout>
      <Dialog v-if="loadProgress" open>
        <DialogContent :show-close-button="false" class="sm:max-w-[420px]" @interact-outside.prevent @escape-key-down.prevent>
          <DialogHeader>
            <DialogTitle>{{ t("view.friend_list.load_dialog_title") }}</DialogTitle>
          </DialogHeader>
          <div class="mb-2" v-text="t('view.friend_list.load_dialog_message')"></div>
          <div class="flex items-center gap-2">
            <Progress :model-value="friendsListLoadingPercent" class="h-4 w-full" />
            <span class="text-xs w-10 text-right">{{ friendsListLoadingPercent }}%</span>
          </div>
          <div class="mt-2 text-right">
            <span>{{ loadProgress.current }} / {{ loadProgress.total }}</span>
          </div>
          <DialogFooter>
            <Button variant="secondary" @click="loadProgress = null">
              {{ t("view.friend_list.load_cancel") }}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  </div>
</template>

<script setup lang="ts">
import ListFilters from "@/components/filters/ListFilters.vue";
import { favoritesGroup } from "@/shared/filters/activity";
import { hasSelection, matchesChoice, toggleChoice, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import { friendStateGroup, languageGroup, matchesPerson, notesGroup, platformGroup, rankGroup, statusGroup } from "@/shared/filters/people";
import { dateGroup, useDateWindow, withinWindow } from "@/shared/filters/dates";
import Dialog from "@/components/ui/dialog/Dialog.vue";
import DialogContent from "@/components/ui/dialog/DialogContent.vue";
import DialogFooter from "@/components/ui/dialog/DialogFooter.vue";
import DialogHeader from "@/components/ui/dialog/DialogHeader.vue";
import DialogTitle from "@/components/ui/dialog/DialogTitle.vue";
import { computed, nextTick, onBeforeUnmount, reactive, ref, shallowRef, watch } from "vue";
import Button from "@/components/ui/button/Button.vue";
import DropdownMenu from "@/components/ui/dropdown-menu/DropdownMenu.vue";
import DropdownMenuCheckboxItem from "@/components/ui/dropdown-menu/DropdownMenuCheckboxItem.vue";
import DropdownMenuContent from "@/components/ui/dropdown-menu/DropdownMenuContent.vue";
import DropdownMenuItem from "@/components/ui/dropdown-menu/DropdownMenuItem.vue";
import DropdownMenuSeparator from "@/components/ui/dropdown-menu/DropdownMenuSeparator.vue";
import DropdownMenuTrigger from "@/components/ui/dropdown-menu/DropdownMenuTrigger.vue";
import Progress from "@/components/ui/progress/Progress.vue";
import { ChevronDown, Loader2 } from "lucide-vue-next";
import { storeToRefs } from "pinia";
import { toast } from "vue-sonner";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";

import { useAppearanceSettingsStore } from "../../stores/settings/appearance";
import { useChartsStore } from "../../stores/charts";
import { useFriendStore } from "../../stores/friend";
import type { FriendContext } from "../../stores/friend-types";
import { useModalStore } from "../../stores/modal";
import { useSearchStore } from "../../stores/search";
import { useUserStore } from "../../stores/user";
import { friendRequest } from "../../api/friend";
import { userRequest } from "../../api/user";
import DataTableLayout from "../../components/ui/data-table/DataTableLayout.vue";
import FavoritesOnlyToggle from "../../components/ui/data-table/FavoritesOnlyToggle.vue";
import LogTableToolbar from "../../components/ui/data-table/LogTableToolbar.vue";
import { createColumns } from "./columns.tsx";
import { localeIncludes, replaceBioSymbols } from "../../shared/utils/base/string";
import { removeConfusables, removeWhitespace } from "../../services/confusables";
import { useVrcxVueTable } from "../../lib/table/use-vrcx-vue-table";
import { userLookupLabel } from "@/shared/utils/user-lookup";
import { lookupUser } from "../../coordinators/user-coordinator";
import { logFailure } from "../../stores/log-failure";
import { confirmDeleteFriend, handleFriendDelete } from "../../coordinators/friend-relationship-coordinator";
import { useUserDisplay } from "../../composables/use-user-display";
import { database } from "../../services/database";
import type { VrcxUser } from "../../types/vrcx";

type FriendProfile = {
  bio: string | null;
  bioLinks: string[];
};

type FriendSearchEntry = {
  signature: string;
  bio: string;
  displayName: string;
  memo: string;
  normalizedDisplayName: string;
  note: string;
  rank: string;
  status: string;
};

const { t } = useI18n();

const { friends, allFavoriteFriendIds } = storeToRefs(useFriendStore());
const modalStore = useModalStore();
const { getAllUserStats, getAllUserMutualCount, getAllUserMutualOptedOut } = useFriendStore();
const chartsStore = useChartsStore();
const isMutualFetching = computed(() => chartsStore.mutualGraphStatus.isFetching);
const isMutualOptOut = computed(() => useUserStore().currentUser.hasSharedConnectionsOptOut);
const appearanceSettingsStore = useAppearanceSettingsStore();
const { randomUserColours } = storeToRefs(appearanceSettingsStore);
const { userImage } = useUserDisplay();

const { stringComparer, friendsListSearch } = storeToRefs(useSearchStore());

const searchFields = {
  displayName: "table.friendList.displayName",
  rank: "table.friendList.rank",
  status: "table.friendList.status",
  bio: "dialog.user.info.bio",
  note: "dialog.user.info.note",
  memo: "dialog.user.info.memo",
};
const filters = ref<FilterValues>({});
const lastSeenRange = useDateWindow(filters);
const isFavoritesOnly = computed(() => !!filters.value["favorites"]?.length);
function setFavoritesOnly(isEnabled: boolean) {
  if (isFavoritesOnly.value !== isEnabled) filters.value = toggleChoice(filters.value, favoritesGroup(t), "only");
}
const languages = computed(() =>
  languageGroup(
    t,
    Array.from(friends.value.values(), (item) => item.ref)
  )
);
const filterGroups = computed<FilterGroup[]>(() => [
  favoritesGroup(t),
  friendStateGroup(t),
  platformGroup(t),
  statusGroup(t),
  rankGroup(t),
  notesGroup(t),
  dateGroup(t, t("table.friendList.lastSeen")),
  languages.value,
  { key: "fields", label: t("filters.search_in"), prefix: true, options: Object.entries(searchFields).map(([value, key]) => ({ value, label: t(key) })) },
]);
const friendsListBulkUnfriendMode = ref(false);
const bulkBusy = ref(false);
const loadProgress = shallowRef<{ current: number; total: number } | null>(null);
const appliedSearch = ref(friendsListSearch.value);
const selectedFriends = ref(new Set<string>());
const friendsListDisplayData = computed(filterFriendList);
const pageSizes = computed(() => appearanceSettingsStore.tablePageSizes);
const defaultSorting = [{ id: "friendNumber", desc: true }];

const selectedRows = computed(() => (selectedFriends.value.size ? friendsListDisplayData.value.filter((item) => selectedFriends.value.has(item.id)) : []));
const friendsListLoadingPercent = computed(() => {
  const progress = loadProgress.value;
  return progress?.total ? Math.round((progress.current / progress.total) * 100) : 0;
});

const friendSearchCache = new Map<string, FriendSearchEntry>();
const friendProfiles = shallowRef(new Map<string | null, FriendProfile>());
const FRIEND_LIST_SEARCH_DEBOUNCE_MS = 150;
const FRIEND_STATS_REFRESH_INTERVAL_MS = 30000;
let friendsListSearchTimer: ReturnType<typeof setTimeout> | null = null;
let friendStatsRefreshInFlight: Promise<PromiseSettledResult<void>[]> | null = null;
let lastFriendStatsRefreshAt = 0;
let lastFriendStatsRefreshKey = "";

const friendsListColumns = computed(() =>
  createColumns({
    randomUserColours,
    selectedFriends,
    onToggleFriendSelection: toggleFriendSelection,
    onConfirmDeleteFriend: confirmDeleteFriend,
    userImage,
    friendProfiles,
  })
);

const { table, pagination } = useVrcxVueTable({
  persistKey: "friendList",
  data(sorting) {
    const rows = friendsListDisplayData.value;
    if (!sorting.length) return rows;
    const sortKeys = new Set(sorting.map(({ id }) => id));
    sortKeys.add("friendNumber");
    for (const column of friendsListColumns.value) {
      if (column.id && sortKeys.has(column.id) && "accessorFn" in column) rows.forEach(column.accessorFn);
    }
    return rows.slice();
  },
  columns: friendsListColumns.value,
  getRowId: (row) => row.id,
  enablePinning: true,

  initialSorting: defaultSorting,
  initialPagination: {
    pageIndex: 0,
    pageSize: appearanceSettingsStore.tablePageSize,
  },
});

const totalItems = computed(() => {
  return table.getFilteredRowModel().rows.length;
});

const handlePageSizeChange = (size: number) => {
  pagination.value = {
    ...pagination.value,
    pageIndex: 0,
    pageSize: size,
  };
};

const handleRowClick = (row: { original: VrcxUser | null | undefined }) => {
  const friend = row.original;
  if (friend) void lookupUser({ userId: friend.id, displayName: friend.displayName }).catch(logFailure("Failed to look up user:"));
};

watch(
  friendsListColumns,
  (next) => {
    table.setOptions((prev) => ({
      ...prev,
      columns: next,
    }));
  },
  { immediate: true }
);

watch(
  friendsListBulkUnfriendMode,
  (isEnabled) => {
    if (!isEnabled) selectedFriends.value.clear();
    table.getColumn("bulkSelect")?.toggleVisibility(isEnabled);
  },
  { immediate: true }
);

const route = useRoute();

watch(
  () => route.path,
  () => {
    refreshFriendStats().catch(logFriendListError);
    loadFriendProfiles().catch(logFriendListError);
    nextTick().then(applyFriendsListSearchChange, logFriendListError);
  },
  { immediate: true }
);

watch(
  () => friends.value.size,
  () => {
    friendSearchCache.clear();
    refreshFriendStats({ force: true }).catch(logFriendListError);
    loadFriendProfiles().catch(logFriendListError);
    applyFriendsListSearchChange();
  }
);

watch(friendsListSearch, scheduleFriendsListSearchChange);
watch(filters, friendsListSearchChange);

onBeforeUnmount(() => {
  loadProgress.value = null;
  if (friendsListSearchTimer) {
    clearTimeout(friendsListSearchTimer);
  }
});

function logFriendListError(error: unknown) {
  console.error(error);
}

async function loadFriendProfiles() {
  const profiles = await database.getAllUserProfiles();
  friendProfiles.value = new Map(profiles.map((profile): [string | null, FriendProfile] => [profile.userId, profile]));
  friendSearchCache.clear();
}

function getFriendStatsRefreshKey() {
  return Array.from(friends.value.keys()).sort().join("\u0000");
}

async function refreshFriendStats({ force = false }: { force?: boolean } = {}) {
  const friendStatsRefreshKey = getFriendStatsRefreshKey();
  if (!friendStatsRefreshKey) {
    return;
  }
  const now = Date.now();
  const isStillFresh = friendStatsRefreshKey === lastFriendStatsRefreshKey && now - lastFriendStatsRefreshAt < FRIEND_STATS_REFRESH_INTERVAL_MS;
  if (!force && (friendStatsRefreshInFlight || isStillFresh)) {
    return friendStatsRefreshInFlight;
  }
  friendStatsRefreshInFlight = Promise.allSettled([getAllUserStats(), getAllUserMutualCount(), getAllUserMutualOptedOut()])
    .then((results) => {
      if (results.every((result) => result.status === "fulfilled")) {
        lastFriendStatsRefreshAt = Date.now();
        lastFriendStatsRefreshKey = friendStatsRefreshKey;
      }
      return results;
    })
    .finally(() => {
      friendStatsRefreshInFlight = null;
    });
  return friendStatsRefreshInFlight;
}

function scheduleFriendsListSearchChange() {
  if (friendsListSearchTimer) {
    clearTimeout(friendsListSearchTimer);
  }
  friendsListSearchTimer = setTimeout(() => {
    friendsListSearchTimer = null;
    applyFriendsListSearchChange();
  }, FRIEND_LIST_SEARCH_DEBOUNCE_MS);
}

function friendsListSearchChange() {
  if (friendsListSearchTimer) {
    clearTimeout(friendsListSearchTimer);
    friendsListSearchTimer = null;
  }
  applyFriendsListSearchChange();
}

function getFriendSearchEntry(ctx: FriendContext) {
  if (!ctx.ref?.id) {
    return null;
  }
  const friendRef: Partial<VrcxUser> = ctx.ref;
  const signature = [
    friendRef.$memo ?? "",
    friendRef.displayName ?? "",
    friendRef.note ?? "",
    friendProfiles.value.get(ctx.id)?.bio ?? "",
    friendRef.statusDescription ?? "",
    friendRef.$trustLevel ?? "",
  ].join("\u0000");
  const cached = friendSearchCache.get(ctx.id);
  if (cached?.signature === signature) {
    return cached;
  }
  const entry: FriendSearchEntry = {
    signature,
    bio: replaceBioSymbols(friendProfiles.value.get(ctx.id)?.bio),
    displayName: friendRef.displayName ?? "",
    memo: friendRef.$memo ?? "",
    normalizedDisplayName: removeConfusables(friendRef.displayName ?? ""),
    note: friendRef.note ?? "",
    rank: (friendRef.$trustLevel ?? "").toUpperCase(),
    status: friendRef.statusDescription ?? "",
  };
  friendSearchCache.set(ctx.id, entry);
  return entry;
}

function applyFriendsListSearchChange() {
  appliedSearch.value = friendsListSearch.value;
  table.setPageIndex(0);
}

function filterFriendList() {
  const query = appliedSearch.value.trim();
  const selected = filters.value;
  const seen = lastSeenRange.value;
  const cleanedQuery = removeWhitespace(query);
  const upperQuery = query.toUpperCase();
  const fields = selected["fields"]?.length ? selected["fields"] : Object.keys(searchFields);
  const results: VrcxUser[] = [];
  const isEntryMatchingQuery = (entry: FriendSearchEntry) => {
    if (fields.includes("displayName") && entry.displayName) {
      if (localeIncludes(entry.displayName, cleanedQuery, stringComparer.value)) return true;
      if (localeIncludes(entry.normalizedDisplayName, cleanedQuery, stringComparer.value)) return true;
    }
    if (fields.includes("memo") && entry.memo && localeIncludes(entry.memo, query, stringComparer.value)) return true;
    if (fields.includes("note") && entry.note && localeIncludes(entry.note, query, stringComparer.value)) return true;
    if (fields.includes("bio") && entry.bio && localeIncludes(entry.bio, query, stringComparer.value)) return true;
    if (fields.includes("status") && entry.status && localeIncludes(entry.status, query, stringComparer.value)) return true;
    return fields.includes("rank") && entry.rank.includes(upperQuery);
  };
  for (const ctx of friends.value.values()) {
    if (!ctx.ref) continue;
    if (isFavoritesOnly.value && !allFavoriteFriendIds.value.has(ctx.id)) continue;
    if (selected["state"]?.length && !matchesChoice(selected, "state", ctx.state)) continue;
    if (!matchesPerson(ctx.ref, selected) || (seen && !withinWindow(ctx.ref.$lastSeen, seen))) continue;
    if (query) {
      const searchEntry = getFriendSearchEntry(ctx);
      if (!searchEntry || !isEntryMatchingQuery(searchEntry)) continue;
    }
    results.push(ctx.ref);
  }
  return results;
}

function toggleFriendSelection(id: string) {
  if (selectedFriends.value.has(id)) {
    selectedFriends.value.delete(id);
  } else {
    selectedFriends.value.add(id);
  }
}

async function showBulkUnfriendSelectionConfirm() {
  if (bulkBusy.value) return;
  if (friendsListSearchTimer) friendsListSearchChange();
  if (!selectedRows.value.length) return;
  const pending = selectedRows.value.map(({ id, displayName }) => ({ id, displayName }));
  bulkBusy.value = true;
  try {
    const { ok } = await modalStore.confirm({
      title: `Delete ${pending.length} friends?`,
      description:
        `Are you sure you want to delete ${pending.length} friends?\n` +
        "This can negatively affect your trust rank,\n" +
        "This action cannot be undone.\n\n" +
        pending.map((item) => item.displayName).join("\n"),
    });
    if (!ok) return;
    let unfriendedCount = 0;
    for (const { id } of pending) {
      try {
        await friendRequest.deleteFriend({ userId: id }).then((args) => handleFriendDelete(args));
        selectedFriends.value.delete(id);
        unfriendedCount++;
      } catch (error) {
        logFriendListError(error);
      }
    }
    await modalStore.alert({
      description: `Unfriended ${unfriendedCount} of ${pending.length} friends.`,
      title: "Bulk Unfriend Complete",
    });
  } catch (error) {
    logFriendListError(error);
  } finally {
    bulkBusy.value = false;
  }
}

async function friendsListLoadUsers() {
  if (loadProgress.value) return;
  const progress = reactive({ current: 0, total: 0 });
  loadProgress.value = progress;
  try {
    await loadFriendProfiles();
    if (loadProgress.value !== progress) return;
    const toFetch = Array.from(friends.value.values())
      .flatMap((ctx) => (ctx.ref ? [{ userId: ctx.id, needsUser: !ctx.ref.date_joined, needsProfile: !friendProfiles.value.has(ctx.id) }] : []))
      .filter((item) => item.needsUser || item.needsProfile);
    progress.total = toFetch.length;
    let failures = 0;
    for (const { userId, needsUser, needsProfile } of toFetch) {
      if (loadProgress.value !== progress) return;
      try {
        if (needsUser) await userRequest.getUser({ userId });
        if (needsProfile && loadProgress.value === progress) await userRequest.getPublicProfile({ userId });
      } catch {
        failures++;
      }
      progress.current++;
    }
    if (loadProgress.value !== progress) return;
    if (failures) {
      console.warn("Friend profiles failed to load:", failures);
      toast.error(`${t("message.user.load_failed")} (${failures} / ${progress.total})`);
    } else {
      toast.success(t("view.friend_list.load_complete"));
    }
  } catch (error) {
    if (loadProgress.value === progress) toast.error(t("message.user.load_failed"));
    logFriendListError(error);
  } finally {
    if (loadProgress.value === progress) loadProgress.value = null;
    if (progress.current) loadFriendProfiles().catch(logFriendListError);
  }
}

async function loadMutualFriends() {
  if (isMutualFetching.value) return;
  await chartsStore.fetchMutualGraph();
  await Promise.allSettled([getAllUserMutualCount(), getAllUserMutualOptedOut()]);
}
</script>
