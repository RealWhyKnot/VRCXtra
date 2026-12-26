<template>
  <div class="x-container x-container-auto-height" data-testid="friend-log-view">
    <DataTableLayout
      :table="table"
      :loading="friendLogTable.loading"
      :filtered="!!friendLogSearch.trim() || hasSelection(filters)"
      :retry="failed ? retryPage : undefined"
      auto-height
      :page-sizes="pageSizes"
      :total-items="totalItems"
      :on-page-size-change="handlePageSizeChange"
    >
      <template #toolbar>
        <LogTableToolbar v-model:search="searchInput" :search-placeholder="t('view.friend_log.search_placeholder')">
          <template #filters>
            <ListFilters v-model="filters" :groups="filterGroups" :count="failed ? undefined : totalItems" :busy="friendLogTable.loading" />
          </template>
        </LogTableToolbar>
      </template>
    </DataTableLayout>
  </div>
</template>

<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onDeactivated, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import ListFilters from "@/components/filters/ListFilters.vue";
import { dateGroup } from "@/shared/filters/dates";
import { typeGroup } from "@/shared/filters/activity";
import { hasSelection, type FilterValues } from "@/shared/filters/selection";
import { useAppearanceSettingsStore } from "../../stores/settings/appearance";
import { useFriendStore } from "../../stores/friend";
import { useModalStore } from "../../stores/modal";
import type { FriendLogHistoryRow } from "../../stores/friend-types";
import DataTableLayout from "../../components/ui/data-table/DataTableLayout.vue";
import LogTableToolbar from "../../components/ui/data-table/LogTableToolbar.vue";
import { createColumns } from "./columns.tsx";
import { database } from "../../services/database";
import { removeFromArray } from "../../shared/utils/base/array";
import { createLatestRequestGuard } from "../../shared/utils/async-sequence";
import { friendLogTypes } from "../../shared/constants/friend-log";
import { usePagedDataTable } from "../../composables/use-paged-data-table";
import { toStringList } from "../../composables/use-persisted-string-array";

import { watchState } from "../../services/watch-state";

const searchDebounceMs = 300;

const appearanceSettingsStore = useAppearanceSettingsStore();
const modalStore = useModalStore();
const { hideUnfriends } = storeToRefs(appearanceSettingsStore);
const friendStore = useFriendStore();
const { friendLogTable, friendLogHistoryTotal } = storeToRefs(friendStore);
const loadGuard = createLatestRequestGuard();
const failed = ref(false);
let isViewActive = true;
let hasPendingRefresh = false;
let waitingRequest: number | null = null;
let searchTimer: ReturnType<typeof setTimeout> | null = null;

const { t } = useI18n();

const friendLogTypeFilter = computed(() => toStringList(friendLogTable.value.filters[0]?.value));

const friendLogSearch = computed(() => {
  const value = friendLogTable.value.filters[1]?.value;
  return typeof value === "string" ? value : "";
});

const searchInput = ref(friendLogSearch.value);

function clearSearchTimer() {
  if (searchTimer !== null) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
}

function commitSearch(value: string) {
  clearSearchTimer();
  const filter = friendLogTable.value.filters[1];
  if (filter && filter.value !== value) {
    filter.value = value;
  }
}

watch(searchInput, (value) => {
  clearSearchTimer();
  searchTimer = setTimeout(() => commitSearch(value), searchDebounceMs);
});

watch(friendLogSearch, (value) => {
  if (searchTimer === null && searchInput.value !== value) {
    searchInput.value = value;
  }
});

watch(
  () => hideUnfriends.value,
  (isHidden) => {
    const filter = friendLogTable.value.filters[2];
    if (filter) filter.value = isHidden;
  },
  { immediate: true }
);

const filterGroups = computed(() => [
  dateGroup(t),
  typeGroup(
    t,
    friendLogTypes.filter((type) => !hideUnfriends.value || type !== "Unfriend"),
    "view.friend_log.filters"
  ),
]);
const filters = computed<FilterValues>({
  get: () => ({ ...friendStore.friendLogFilters, type: friendLogTypeFilter.value }),
  set: ({ type, ...rest }) => {
    if (type !== friendLogTypeFilter.value) friendStore.setFriendLogTypeFilter(type ?? []);
    friendStore.friendLogFilters = rest;
  },
});

function logFriendLogError(error: unknown) {
  console.error(error);
}

function isDeletableFriendLogRow(row: FriendLogHistoryRow): row is FriendLogHistoryRow & { created_at: string; type: string; userId: string } {
  return row.created_at !== null && row.type !== null && row.userId !== null;
}

function deleteFriendLogPrompt(row: FriendLogHistoryRow) {
  modalStore
    .confirm({
      description: t("confirm.delete_log"),
      title: "Confirm",
    })
    .then(({ ok }) => (ok ? deleteFriendLog(row) : undefined))
    .catch(logFriendLogError);
}

function deleteFriendLog(row: FriendLogHistoryRow) {
  removeFromArray(friendLogTable.value.data, row);
  if (isDeletableFriendLogRow(row)) {
    void database
      .deleteFriendLogHistory(row)
      .then(() => requestLoad(true))
      .catch(logFriendLogError);
  }
}

const columns = createColumns({
  onDelete: deleteFriendLog,
  onDeletePrompt: deleteFriendLogPrompt,
});

const { table, pagination, sorting, pageSizes, totalItems, handlePageSizeChange } = usePagedDataTable(
  {
    persistKey: "friendLog",
    get data() {
      return friendLogTable.value.data;
    },
    columns,
    getRowId: (row) => `${row.type ?? ""}:${row.rowId ?? row.userId ?? row.created_at ?? ""}`,
    initialSorting: [],
    tableOptions: {
      autoResetPageIndex: false,
      manualPagination: true,
      manualSorting: true,
      manualFiltering: true,
      get rowCount() {
        return friendLogHistoryTotal.value;
      },
    },
  },
  { getTotalItems: () => friendLogHistoryTotal.value }
);

function canLoadPage() {
  return isViewActive && watchState.isLoggedIn;
}

async function loadPage(shouldRefresh: boolean) {
  if (!canLoadPage()) {
    return;
  }
  const request = loadGuard.next();
  hasPendingRefresh ||= shouldRefresh;
  waitingRequest = request;
  friendLogTable.value.loading = true;
  try {
    await Promise.all([friendStore.friendLogFiltersReady, database.waitForFriendLogHistoryWrites()]);
    if (!loadGuard.isCurrent(request)) return;
    waitingRequest = null;
    if (!canLoadPage()) {
      friendLogTable.value.loading = false;
      return;
    }
    const shouldRefreshPage = hasPendingRefresh;
    hasPendingRefresh = false;
    await friendStore.loadFriendLogHistoryPage(
      pagination.value.pageIndex,
      pagination.value.pageSize,
      sorting.value.some((entry) => entry.id === "created_at" && !entry.desc),
      shouldRefreshPage
    );
    if (loadGuard.isCurrent(request)) failed.value = false;
  } catch (error) {
    if (!loadGuard.isCurrent(request)) return;
    failed.value = true;
    friendLogTable.value.loading = false;
    throw error;
  } finally {
    if (waitingRequest === request) waitingRequest = null;
  }
}

function retryPage() {
  requestLoad(true);
}

function requestLoad(shouldRefresh: boolean) {
  void loadPage(shouldRefresh).catch(logFriendLogError);
}

function deactivateView() {
  isViewActive = false;
  loadGuard.invalidate();
  hasPendingRefresh = false;
  if (waitingRequest !== null) {
    waitingRequest = null;
    friendLogTable.value.loading = false;
  }
  commitSearch(searchInput.value);
}

onBeforeUnmount(deactivateView);
onDeactivated(deactivateView);
onActivated(() => {
  if (isViewActive) return;
  isViewActive = true;
  requestLoad(true);
});

watch(
  [
    () => watchState.isLoggedIn,
    friendLogTypeFilter,
    () => friendStore.friendLogRange,
    friendLogSearch,
    () => hideUnfriends.value,
    sorting,
    () => pagination.value.pageSize,
    () => pagination.value.pageIndex,
  ],
  (current, previous) => {
    const isPageTurn = current.slice(0, -1).every((value, index) => Object.is(value, previous[index]));
    if (isPageTurn) {
      requestLoad(false);
      return;
    }
    if (pagination.value.pageIndex !== 0) {
      hasPendingRefresh = true;
      pagination.value = { ...pagination.value, pageIndex: 0 };
      return;
    }
    requestLoad(true);
  },
  { immediate: true }
);

watch(
  () => friendLogTable.value.data.some((row) => row.rowId == null),
  (hasLiveRows) => {
    if (hasLiveRows) {
      requestLoad(true);
    }
  }
);
</script>
