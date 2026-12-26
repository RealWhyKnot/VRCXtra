<template>
  <div ref="gameLogRef" class="x-container x-container-auto-height w-full max-w-full min-w-0 overflow-x-hidden">
    <template v-if="sessionsViewMode === 'sessions'">
      <GameLogSessions>
        <template #leading>
          <GameLogViewToggle :mode="sessionsViewMode" @change="handleViewModeChange" />
        </template>
      </GameLogSessions>
    </template>

    <template v-else>
      <DataTableLayout
        class="w-full max-w-full min-w-0 overflow-hidden"
        :table="table"
        :loading="gameLogTable.loading"
        :filtered="!!gameLogTable.search.trim() || !!gameLogTable.creator || !!gameLogTable.participant || hasSelection(filters)"
        :retry="gameLogTable.failed ? lookupGameLog : undefined"
        auto-height
        :page-sizes="pageSizes"
        :total-items="totalItems"
        :on-page-size-change="handlePageSizeChange"
      >
        <template #toolbar>
          <LogTableToolbar>
            <template #leading>
              <GameLogViewToggle :mode="sessionsViewMode" @change="handleViewModeChange" />
              <FavoritesOnlyToggle :is-active="gameLogTable.vip" @update="setFavoritesOnly" />
            </template>
            <template #filters>
              <GameLogFilters
                v-model="filters"
                :groups="filterGroups"
                :count="gameLogTable.failed ? undefined : totalItems"
                :busy="gameLogTable.loading"
                @input="input.schedule"
                @commit="input.commitNow"
              />
            </template>
            <template #search>
              <InputGroupField
                :model-value="gameLogTable.search"
                :aria-label="t('view.game_log.search_placeholder')"
                size="sm"
                class="min-w-32 flex-[1.25]"
                :placeholder="t('view.game_log.search_placeholder')"
                clearable
                @update:model-value="searchGameLog"
                @keyup.enter="lookupGameLog"
                @change="input.flush"
              />
            </template>
          </LogTableToolbar>
        </template>
      </DataTableLayout>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import GameLogFilters from "./components/GameLogFilters.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";
import { dateGroup } from "@/shared/filters/dates";
import { typeGroup, favoritesGroup } from "@/shared/filters/activity";
import { hasSelection, type FilterValues } from "@/shared/filters/selection";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import { useGameLogStore } from "../../stores/gameLog";
import { useModalStore } from "../../stores/modal";
import { logFailure } from "../../stores/log-failure";
import type { GameLogEntry } from "../../stores/gameLog/types";
import DataTableLayout from "../../components/ui/data-table/DataTableLayout.vue";
import FavoritesOnlyToggle from "../../components/ui/data-table/FavoritesOnlyToggle.vue";
import LogTableToolbar from "../../components/ui/data-table/LogTableToolbar.vue";
import { createColumns } from "./columns.tsx";
import { database } from "../../services/database";
import { usePagedDataTable } from "../../composables/use-paged-data-table";
import { createTableRowIds } from "../../shared/utils/row-keys";
import { useFilterInput } from "@/composables/use-filter-input";
import GameLogSessions from "./components/GameLogSessions.vue";
import GameLogViewToggle from "./components/GameLogViewToggle.vue";
import type { SessionsViewMode } from "../../stores/gameLog/types";

const gameLogStore = useGameLogStore();
const { gameLogTableLookup, setSessionsViewMode } = gameLogStore;
const { gameLogTable, gameLogTableData, sessionsViewMode } = storeToRefs(gameLogStore);
const modalStore = useModalStore();

function readNonEmptyText(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function getGameLogCreatedAt(row: GameLogEntry): string {
  return (
    readNonEmptyText(row.created_at) ??
    readNonEmptyText("createdAt" in row ? row.createdAt : undefined) ??
    readNonEmptyText("dt" in row ? row.dt : undefined) ??
    ""
  );
}

const { t } = useI18n();

function deleteGameLogEntryPrompt(row: GameLogEntry) {
  void modalStore
    .confirm({
      description: t("confirm.delete_log"),
      title: t("common.actions.confirm"),
    })
    .then(({ ok }) => {
      if (ok) {
        deleteGameLogEntry(row);
      }
    })
    .catch(logFailure("Failed to confirm game log deletion:"));
}

function deleteGameLogEntry(row: GameLogEntry) {
  const index = gameLogTableData.value.findIndex((entry) => entry === row);
  if (index !== -1) {
    gameLogTableData.value = [...gameLogTableData.value.slice(0, index), ...gameLogTableData.value.slice(index + 1)];
  }
  database.deleteGameLogEntry({
    type: row.type,
    created_at: row.created_at,
    videoUrl: row.videoUrl ?? null,
    location: row.location ?? null,
    data: row.data ?? null,
    message: row.message ?? null,
    resourceUrl: row.resourceUrl ?? null,
  });
}

const columns = createColumns({
  getCreatedAt: getGameLogCreatedAt,
  onDelete: deleteGameLogEntry,
  onDeletePrompt: deleteGameLogEntryPrompt,
});

const gameLogFilterTypes = ["Location", "OnPlayerJoined", "OnPlayerLeft", "PortalSpawn", "VideoPlay", "Event", "External", "StringLoad", "ImageLoad"] as const;

const filterGroups = computed(() => [dateGroup(t), typeGroup(t, gameLogFilterTypes, "view.game_log.filters"), favoritesGroup(t)]);
const filters = computed<FilterValues>({
  get: () => ({
    ...gameLogTable.value.extra,
    type: gameLogTable.value.filter,
    ...(gameLogTable.value.vip ? { favorites: ["only"] } : {}),
  }),
  set: ({ type, favorites, ...extra }) => {
    gameLogTable.value.filter = type ?? [];
    gameLogTable.value.vip = !!favorites?.length;
    gameLogTable.value.extra = extra;
    lookupGameLog();
  },
});

const input = useFilterInput(lookupGameLog);

function searchGameLog(value: unknown) {
  gameLogTable.value.search = typeof value === "string" ? value : "";
  input.schedule(gameLogTable.value.search);
}

function lookupGameLog() {
  input.cancel();
  pagination.value.pageIndex = 0;
  void gameLogTableLookup().catch(logFailure("Failed to look up game log table:"));
}

function setFavoritesOnly(isActive: boolean) {
  gameLogTable.value.vip = isActive;
  lookupGameLog();
}

const getGameLogRowId = createTableRowIds();

const { table, pagination, pageSizes, totalItems, handlePageSizeChange } = usePagedDataTable(
  {
    persistKey: "gameLog",
    get data() {
      return gameLogTableData.value;
    },
    columns,
    getRowId: getGameLogRowId,
    initialSorting: [],
    tableOptions: {
      autoResetPageIndex: false,
    },
  },
  { isClampedToMaxTableSize: true }
);

function handleViewModeChange(mode: SessionsViewMode) {
  void setSessionsViewMode(mode).catch(logFailure("Failed to change sessions view mode:"));
}
</script>
