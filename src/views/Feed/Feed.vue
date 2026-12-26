<template>
  <div ref="feedRef" class="x-container feed x-container-auto-height">
    <DataTableLayout
      :table="table"
      :loading="feedTable.loading"
      :filtered="!!feedTable.search.trim() || hasSelection(filters)"
      :retry="feedTable.failed ? lookupFeed : undefined"
      auto-height
      :page-sizes="pageSizes"
      :total-items="totalItems"
      :on-page-size-change="handlePageSizeChange"
    >
      <template #toolbar>
        <LogTableToolbar
          :search="feedTable.search"
          :search-placeholder="t('view.feed.search_placeholder')"
          @update:search="searchFeed"
          @commit-search="input.flush"
        >
          <template #leading>
            <Popover :open="popoverOpen" @update:open="setCalendarOpen">
              <PopoverTrigger as-child>
                <Button type="button" :variant="hasDateFilter ? 'default' : 'outline'" size="icon-sm" :aria-label="dateLabel" :title="dateLabel">
                  <CalendarRange class="size-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent class="w-auto" side="bottom" align="start">
                <RangeCalendar
                  v-model="dateRange"
                  :locale="locale"
                  :max-value="todayDate"
                  :number-of-months="isNarrow ? 1 : 2"
                  :week-starts-on="weekStartsOn"
                />
                <div class="flex justify-end gap-2 mt-3">
                  <Button variant="outline" size="sm" @click="clearDateFilter">
                    {{ t("common.actions.clear") }}
                  </Button>
                  <Button size="sm" @click="applyDateFilter">
                    {{ t("common.actions.confirm") }}
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
            <FavoritesOnlyToggle :is-active="feedTable.vip" @update="setFavoritesOnly" />
          </template>
          <template #filters>
            <ListFilters v-model="filters" :groups="filterGroups" :count="feedTable.failed ? undefined : totalItems" :busy="feedTable.loading" />
            <ToggleGroup
              type="multiple"
              size="sm"
              :spacing="0.5"
              :aria-label="t('view.my_avatars.filter')"
              :model-value="activeFilterSelection"
              class="max-w-full flex-wrap justify-start bg-muted p-0.5 text-muted-foreground @max-[32rem]/toolbar:order-last @max-[32rem]/toolbar:w-full [&>button]:h-7 [&>button]:px-2 @max-[28rem]/toolbar:[&>button]:grow @max-[28rem]/toolbar:[&>button]:px-1 [&>button[data-state=on]]:bg-background [&>button[data-state=on]]:text-foreground [&>button[data-state=on]]:shadow-xs"
              @update:model-value="handleFeedFilterChange"
            >
              <ToggleGroupItem value="All">
                {{ t("view.search.avatar.all") }}
              </ToggleGroupItem>
              <ToggleGroupItem v-for="type in feedFilterTypes" :key="type" :value="type">
                {{ t("view.feed.filters." + type) }}
              </ToggleGroupItem>
            </ToggleGroup>
          </template>
        </LogTableToolbar>
      </template>
    </DataTableLayout>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import { useMediaQuery } from "@vueuse/core";
import ListFilters from "@/components/filters/ListFilters.vue";
import { useFilterInput } from "@/composables/use-filter-input";
import { dateGroup, rangeLabel } from "@/shared/filters/dates";
import { favoritesGroup, typeGroup } from "@/shared/filters/activity";
import { hasSelection, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import { CalendarRange } from "lucide-vue-next";
import { fromDate, getLocalTimeZone, today } from "@internationalized/date";
import type { DateRange } from "reka-ui";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import dayjs from "dayjs";

import Popover from "../../components/ui/popover/Popover.vue";
import PopoverContent from "../../components/ui/popover/PopoverContent.vue";
import PopoverTrigger from "../../components/ui/popover/PopoverTrigger.vue";
import { useAppearanceSettingsStore } from "../../stores/settings/appearance";
import { useFeedStore } from "../../stores/feed";
import { logFailure } from "../../stores/log-failure";
import ToggleGroup from "../../components/ui/toggle-group/ToggleGroup.vue";
import ToggleGroupItem from "../../components/ui/toggle-group/ToggleGroupItem.vue";
import Button from "../../components/ui/button/Button.vue";
import DataTableLayout from "../../components/ui/data-table/DataTableLayout.vue";
import FavoritesOnlyToggle from "../../components/ui/data-table/FavoritesOnlyToggle.vue";
import LogTableToolbar from "../../components/ui/data-table/LogTableToolbar.vue";
import RangeCalendar from "../../components/ui/range-calendar/RangeCalendar.vue";
import { columns as baseColumns } from "./columns.tsx";
import { usePagedDataTable } from "../../composables/use-paged-data-table";
import { createTableRowIds } from "../../shared/utils/row-keys";

defineOptions({ name: "FeedView" });

const feedStore = useFeedStore();
const { feedTable, feedTableData } = storeToRefs(feedStore);
const isNarrow = useMediaQuery("(max-width: 720px)");
const appearanceSettingsStore = useAppearanceSettingsStore();
const { weekStartsOn } = storeToRefs(appearanceSettingsStore);

const { t, locale } = useI18n();
const feedFilterTypes = ["GPS", "Online", "Offline", "Status", "Avatar", "Bio"];

const popoverOpen = ref(false);
const timeZone = getLocalTimeZone();
const todayDate = shallowRef(today(timeZone));
const dateRange = shallowRef<DateRange | null>(null);
const hasDateFilter = computed(() => !!(feedTable.value.dateFrom || feedTable.value.dateTo));
const dateLabel = computed(() => {
  const { dateFrom, dateTo } = feedTable.value;
  if (!dateFrom && !dateTo) return t("view.game_log.sessions.date_range");
  return rangeLabel(locale.value, dateFrom, dateTo);
});

const filterGroups = computed<FilterGroup[]>(() => [
  dateGroup(t),
  { key: "person", label: t("side_panel.friends"), options: feedStore.people },
  { key: "custom", label: t("table.feed.date"), summaryOnly: true, options: [{ value: "range", label: dateLabel.value }] },
  favoritesGroup(t),
  { ...typeGroup(t, feedFilterTypes, "view.feed.filters"), summaryOnly: true },
]);
const filters = computed<FilterValues>({
  get: () => ({
    ...feedTable.value.extra,
    ...(hasDateFilter.value ? { custom: ["range"] } : {}),
    ...(feedTable.value.vip ? { favorites: ["only"] } : {}),
    ...(feedTable.value.filter.length ? { type: feedTable.value.filter } : {}),
  }),
  set: ({ custom, favorites, type, ...extra }) => {
    if (!custom?.length || extra["date"]?.length) {
      feedTable.value.dateFrom = "";
      feedTable.value.dateTo = "";
    }
    feedTable.value.vip = !!favorites?.length;
    feedTable.value.filter = type ?? [];
    feedTable.value.extra = extra;
    lookupFeed();
  },
});

function setCalendarOpen(isOpen: boolean) {
  if (isOpen) {
    const { dateFrom, dateTo } = feedStore.activeDates;
    todayDate.value = today(timeZone);
    dateRange.value =
      dateFrom || dateTo
        ? {
            start: dateFrom ? fromDate(new Date(dateFrom), timeZone) : undefined,
            end: dateTo ? fromDate(new Date(dateTo), timeZone) : undefined,
          }
        : null;
  }
  popoverOpen.value = isOpen;
}

function applyDateFilter() {
  delete feedTable.value.extra["date"];
  if (dateRange.value?.start) {
    const s = dateRange.value.start;
    feedTable.value.dateFrom = dayjs(`${s.year}-${s.month}-${s.day}`).startOf("day").toISOString();
  } else {
    feedTable.value.dateFrom = "";
  }
  if (dateRange.value?.end) {
    const e = dateRange.value.end;
    feedTable.value.dateTo = dayjs(`${e.year}-${e.month}-${e.day}`).endOf("day").toISOString();
  } else {
    feedTable.value.dateTo = "";
  }
  popoverOpen.value = false;
  lookupFeed();
}

function clearDateFilter() {
  delete feedTable.value.extra["date"];
  dateRange.value = null;
  feedTable.value.dateFrom = "";
  feedTable.value.dateTo = "";
  popoverOpen.value = false;
  lookupFeed();
}

const input = useFilterInput(lookupFeed);

function searchFeed(query: string) {
  feedTable.value.search = query;
  input.schedule(query);
}

function lookupFeed() {
  input.cancel();
  pagination.value.pageIndex = 0;
  void feedStore.feedTableLookup().catch(logFailure("Failed to look up feed table:"));
}

function setFavoritesOnly(isActive: boolean) {
  feedTable.value.vip = isActive;
  lookupFeed();
}

const getFeedRowId = createTableRowIds();

const { table, pagination, pageSizes, totalItems, handlePageSizeChange } = usePagedDataTable(
  {
    get data() {
      return feedTableData.value;
    },
    persistKey: "feed",
    columns: baseColumns,
    getRowId: getFeedRowId,
    enableExpanded: true,
    getRowCanExpand: () => true,
    initialSorting: [],
    initialExpanded: {},
    tableOptions: {
      autoResetExpanded: false,
      autoResetPageIndex: false,
    },
  },
  { isClampedToMaxTableSize: true }
);

const activeFilterSelection = computed(() => {
  const filter = feedTable.value.filter;
  if (!Array.isArray(filter) || filter.length === 0) {
    return ["All"];
  }
  return filter;
});

function handleFeedFilterChange(value: unknown) {
  const selected = Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  const wasAll = activeFilterSelection.value.includes("All");
  const hasAll = selected.includes("All");
  const types = selected.filter((v) => v !== "All");

  if (hasAll && !wasAll) {
    feedTable.value.filter = [];
  } else if (wasAll && types.length) {
    feedTable.value.filter = types;
  } else {
    feedTable.value.filter = types.length === feedFilterTypes.length ? [] : types.length ? types : [];
  }
  lookupFeed();
}
</script>

<style scoped>
.feed :deep(.x-text-removed) {
  text-decoration: line-through;
  color: var(--color-feed-removed-text);
  background-color: var(--color-feed-removed-bg);
  padding: 2px;
  border-radius: 4px;
}

.feed :deep(.x-text-added) {
  color: var(--color-feed-added-text);
  background-color: var(--color-feed-added-bg);
  padding: 2px;
  border-radius: 4px;
}
</style>
