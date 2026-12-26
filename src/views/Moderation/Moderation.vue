<template>
  <div class="x-container x-container-auto-height">
    <DataTableLayout
      :table="table"
      :filtered="!!playerModerationSearch.trim() || hasSelection(filters)"
      :loading="isTableLoading"
      auto-height
      :page-sizes="pageSizes"
      :total-items="totalItems"
      :on-page-size-change="handlePageSizeChange"
    >
      <template #toolbar>
        <LogTableToolbar v-model:search="playerModerationSearch" :search-placeholder="t('view.moderation.search_placeholder')">
          <template #filters>
            <ListFilters v-model="filters" :groups="filterGroups" :count="totalItems" :busy="isTableLoading" />
          </template>
          <template #actions>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <Button
                  class="rounded-full"
                  variant="ghost"
                  size="icon-sm"
                  :disabled="playerModerationTable.loading"
                  :aria-label="t('view.moderation.clear_type_placeholder')"
                >
                  <Trash2 class="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" class="w-[220px]">
                <DropdownMenuLabel>
                  {{ t("view.moderation.clear_type_placeholder") }}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem v-for="item in moderationTypes.filter(isPlayerModerationType)" :key="item" @click="clearPlayerModerationsByType(item)">
                  {{ moderationTypeLabel(t, item) }}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <TooltipWrapper side="bottom" :content="t('view.moderation.refresh_tooltip')">
              <Button
                class="rounded-full"
                variant="ghost"
                size="icon-sm"
                :disabled="playerModerationTable.loading"
                :aria-label="t('view.moderation.refresh_tooltip')"
                @click="refreshPlayerModerations()"
              >
                <Spinner v-if="playerModerationTable.loading" />
                <RefreshCw v-else />
              </Button>
            </TooltipWrapper>
          </template>
        </LogTableToolbar>
      </template>
    </DataTableLayout>
  </div>
</template>

<script setup lang="ts">
import ListFilters from "@/components/filters/ListFilters.vue";
import { useActivityFilters } from "@/composables/use-activity-filters";
import DropdownMenu from "@/components/ui/dropdown-menu/DropdownMenu.vue";
import DropdownMenuContent from "@/components/ui/dropdown-menu/DropdownMenuContent.vue";
import DropdownMenuItem from "@/components/ui/dropdown-menu/DropdownMenuItem.vue";
import DropdownMenuLabel from "@/components/ui/dropdown-menu/DropdownMenuLabel.vue";
import DropdownMenuSeparator from "@/components/ui/dropdown-menu/DropdownMenuSeparator.vue";
import DropdownMenuTrigger from "@/components/ui/dropdown-menu/DropdownMenuTrigger.vue";
import { computed, watch } from "vue";
import type { PlayerModerationType } from "vrchat";
import Button from "@/components/ui/button/Button.vue";
import { RefreshCw, Trash2 } from "lucide-vue-next";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import { useModalStore } from "../../stores/modal";
import { useModerationStore } from "../../stores/moderation";
import type { PlayerModerationEntry } from "../../stores/moderation";
import { runRefreshPlayerModerationsFlow as refreshPlayerModerations } from "../../coordinators/moderation-coordinator";
import DataTableLayout from "../../components/ui/data-table/DataTableLayout.vue";
import { createColumns } from "./columns.tsx";
import { moderationTypes, moderationFilterTypes, moderationTypeLabel } from "../../shared/constants/moderation";
import { playerModerationRequest } from "../../api/player-moderation";
import { usePagedDataTable } from "../../composables/use-paged-data-table";
import { useUserStore } from "@/stores/user";
import { dateGroup, withinWindow } from "@/shared/filters/dates";
import { hasSelection, matchesChoice } from "@/shared/filters/selection";
import LogTableToolbar from "../../components/ui/data-table/LogTableToolbar.vue";

defineOptions({ name: "ModerationView" });

const { t } = useI18n();
const { playerModerationTable, isPlayerModerationFilterReady } = storeToRefs(useModerationStore());
const { handlePlayerModerationDelete, setPlayerModerationTypeFilter } = useModerationStore();
const modalStore = useModalStore();

const playerModerationTypes = [
  "block",
  "hideAvatar",
  "interactOff",
  "interactOn",
  "mute",
  "muteChat",
  "showAvatar",
  "unmute",
  "unmuteChat",
] satisfies PlayerModerationType[];

function isPlayerModerationType(value: string): value is PlayerModerationType {
  return playerModerationTypes.some((item) => item === value);
}

function logModerationError(error: unknown) {
  console.error(error);
}

const userStore = useUserStore();
const {
  filters,
  types: playerModerationTypeFilter,
  range,
} = useActivityFilters(() => playerModerationTable.value.filters[0]?.value, setPlayerModerationTypeFilter);
const filterGroups = computed(() => {
  const types = {
    key: "type",
    label: t("table.moderation.type"),
    options: moderationFilterTypes.map((value) => ({ value, label: moderationTypeLabel(t, value) })),
  };
  return [
    dateGroup(t),
    {
      key: "source",
      label: t("table.moderation.source"),
      single: true,
      options: [
        { value: "me", label: t("filters.by_me") },
        { value: "others", label: t("filters.by_others") },
      ],
    },
    types,
  ];
});

const isTableLoading = computed(() => playerModerationTable.value.loading || !isPlayerModerationFilterReady.value);

const playerModerationSearch = computed({
  get: () => {
    const value = playerModerationTable.value.filters[1]?.value;
    return typeof value === "string" ? value : "";
  },
  set: (value: string) => {
    const filter = playerModerationTable.value.filters[1];
    if (filter) filter.value = value;
  },
});

function deletePlayerModeration(row: PlayerModerationEntry) {
  if (!isPlayerModerationType(row.type)) return;
  playerModerationRequest
    .deletePlayerModeration({
      moderated: row.targetUserId,
      type: row.type,
    })
    .then((args) => handlePlayerModerationDelete(args))
    .catch(logModerationError);
}

async function clearPlayerModerationsByType(type: string) {
  if (!isPlayerModerationType(type)) return;
  const { ok } = await modalStore.confirm({
    title: t("view.moderation.clear_confirm_title"),
    description: t("view.moderation.clear_confirm_description", {
      type: moderationTypeLabel(t, type),
    }),
    confirmText: t("view.moderation.clear_all"),
    destructive: true,
  });
  if (!ok) {
    return;
  }
  await playerModerationRequest.deletePlayerModerations({
    type,
  });
  await refreshPlayerModerations();
}

function deletePlayerModerationPrompt(row: PlayerModerationEntry) {
  modalStore
    .confirm({
      description: `Continue? Moderation ${row.type}`,
      title: "Confirm",
    })
    .then(({ ok }) => (ok ? deletePlayerModeration(row) : undefined))
    .catch(logModerationError);
}

const moderationDisplayData = computed(() => {
  if (!isPlayerModerationFilterReady.value) {
    return [];
  }
  const data = playerModerationTable.value.data;
  const typeSet = new Set(playerModerationTypeFilter.value.map((value) => value.toLowerCase()));
  const searchValue = playerModerationSearch.value.trim().toLowerCase();

  return data.filter((row) => {
    if (typeSet.size > 0 && !typeSet.has(row.type.toLowerCase())) {
      return false;
    }
    if (!withinWindow(row.created, range.value)) return false;
    if (!matchesChoice(filters.value, "source", row.sourceUserId === userStore.currentUser.id ? "me" : "others")) return false;
    if (searchValue) {
      const source = row.sourceDisplayName.toLowerCase();
      const target = row.targetDisplayName.toLowerCase();
      if (!source.includes(searchValue) && !target.includes(searchValue)) {
        return false;
      }
    }
    return true;
  });
});

const columns = createColumns({
  onDelete: deletePlayerModeration,
  onDeletePrompt: deletePlayerModerationPrompt,
});

const { table, pagination, pageSizes, totalItems, handlePageSizeChange } = usePagedDataTable({
  persistKey: "moderation",
  get data() {
    return moderationDisplayData.value;
  },
  columns,
  getRowId: (row) => row.id,
  initialSorting: [{ id: "created", desc: true }],
});
watch([filters, playerModerationSearch], () => {
  pagination.value.pageIndex = 0;
});
</script>
