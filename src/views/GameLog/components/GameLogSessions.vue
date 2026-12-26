<template>
  <div class="flex h-full w-full max-w-full min-w-0 flex-col overflow-hidden">
    <div class="flex min-w-0 max-w-full shrink-0 flex-wrap items-center gap-2 border-b border-border px-0 pb-2">
      <div class="flex min-w-0 max-w-full shrink-0 flex-wrap items-center gap-2">
        <slot name="leading" />

        <FavoritesOnlyToggle :is-active="sessionsVipFilter" @update="gameLogStore.toggleSessionsVipFilter()" />

        <Popover v-model:open="datePopoverOpen">
          <PopoverTrigger as-child>
            <Button
              variant="outline"
              size="sm"
              class="h-8 shrink-0 gap-1.5"
              :class="hasDateFilter && 'bg-accent text-accent-foreground'"
              :aria-label="t('view.tools.group.calendar')"
            >
              <CalendarRange class="size-4" />
              <Badge v-if="hasDateFilter" variant="secondary" class="ml-0.5 h-4.5 min-w-4.5 rounded-full px-1 text-xs"> 1 </Badge>
            </Button>
          </PopoverTrigger>
          <PopoverContent class="w-auto" side="bottom" align="start">
            <RangeCalendar
              v-model="dateRange"
              :locale="locale"
              :max-value="todayDate"
              :maximum-days="sessionsDateRangeMaxDays"
              :number-of-months="isNarrow ? 1 : 2"
              :week-starts-on="weekStartsOn"
              :is-date-unavailable="isDateUnavailable"
            />
            <div class="mt-3 flex justify-end gap-2">
              <Button variant="outline" size="sm" @click="handleClearDateRange">
                {{ t("common.actions.clear") }}
              </Button>
              <Button size="sm" @click="handleApplyDateRange">
                {{ t("common.actions.confirm") }}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <GameLogFilters
        v-model="filters"
        :groups="filterGroups"
        :count="sessionsHasMore || gameLogStore.sessionsFailure ? undefined : segments.length"
        :busy="sessionsLoading"
        @input="entityDebounce.schedule"
        @commit="entityDebounce.commitNow"
      />

      <ToggleGroup
        type="multiple"
        variant="outline"
        size="sm"
        :model-value="sessionsEventFilterSelection"
        class="min-w-0 max-w-full flex-wrap justify-start"
        @update:model-value="gameLogStore.handleSessionsEventFilterChange"
      >
        <ToggleGroupItem value="All">
          {{ t("view.search.avatar.all") }}
        </ToggleGroupItem>
        <ToggleGroupItem v-for="type in sessionsEventFilterTypes" :key="type" :value="type">
          {{ t(`view.game_log.filters.${type}`) }}
        </ToggleGroupItem>
      </ToggleGroup>

      <InputGroupField
        :model-value="sessionsSearch"
        size="sm"
        class="min-w-32 max-w-full flex-1"
        :placeholder="t('view.game_log.search_placeholder')"
        clearable
        @update:model-value="handleSessionsSearchInput"
        @keyup.enter="gameLogStore.setSessionsSearch(sessionsSearch)"
        @change="gameLogStore.setSessionsSearch(sessionsSearch)"
      />
    </div>

    <div ref="scrollContainerRef" class="sessions-scroll min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
      <DataTableEmpty v-if="gameLogStore.sessionsFailure === 'lookup'" :retry="retrySessions" />
      <div v-else-if="showInitialSkeleton" class="flex flex-col gap-4 p-4">
        <div v-for="i in 3" :key="i" class="space-y-2">
          <Skeleton class="h-5 w-48" />
          <Skeleton class="h-3 w-24" />
          <div class="space-y-1.5 pl-2">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-4 w-3/4" />
            <Skeleton class="h-4 w-5/6" />
          </div>
        </div>
      </div>

      <div v-else-if="segments.length === 0" class="m-4">
        <DataTableEmpty
          v-if="!sessionsLoading"
          :type="
            hasSelection(filters) || sessionsSearch.trim() || gameLogStore.entityCreatorDisplay || gameLogStore.entityParticipantDisplay ? 'nomatch' : 'nodata'
          "
        />
      </div>

      <template v-else>
        <GameLogSessionsSegment
          v-for="(segment, idx) in segments"
          :key="segment.id"
          :segment="segment"
          :is-last="idx === segments.length - 1"
          :is-latest="idx === 0"
        />

        <div ref="sentinelRef" class="flex items-center justify-center py-4 pb-6 text-[0.8125rem] text-muted-foreground">
          <template v-if="sessionsLoading">
            <Spinner class="mr-2" />
            {{ t("common.load_more") }}...
          </template>
          <Button v-else-if="gameLogStore.sessionsFailure === 'more'" size="sm" variant="outline" @click="loadMoreSegments">{{
            t("common.actions.retry")
          }}</Button>
          <template v-else-if="!sessionsHasMore">
            <span>{{ t("common.no_more") }}</span>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from "vue";
import { useInfiniteScroll, useIntersectionObserver } from "@vueuse/core";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";
import { fromDate, getLocalTimeZone, today } from "@internationalized/date";
import type { DateRange } from "reka-ui";
import dayjs from "dayjs";
import { CalendarRange } from "lucide-vue-next";
import { useMediaQuery } from "@vueuse/core";
import { unref } from "vue";
import { dateGroup, rangeLabel } from "@/shared/filters/dates";
import { favoritesGroup, typeGroup } from "@/shared/filters/activity";
import { hasSelection, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import FavoritesOnlyToggle from "@/components/ui/data-table/FavoritesOnlyToggle.vue";
import GameLogFilters from "./GameLogFilters.vue";

import Badge from "../../../components/ui/badge/Badge.vue";
import Button from "../../../components/ui/button/Button.vue";
import DataTableEmpty from "../../../components/ui/data-table/DataTableEmpty.vue";
import InputGroupField from "../../../components/ui/input-group/InputGroupField.vue";
import Popover from "../../../components/ui/popover/Popover.vue";
import PopoverContent from "../../../components/ui/popover/PopoverContent.vue";
import PopoverTrigger from "../../../components/ui/popover/PopoverTrigger.vue";
import RangeCalendar from "../../../components/ui/range-calendar/RangeCalendar.vue";
import Skeleton from "../../../components/ui/skeleton/Skeleton.vue";
import Spinner from "../../../components/ui/spinner/Spinner.vue";
import ToggleGroup from "../../../components/ui/toggle-group/ToggleGroup.vue";
import ToggleGroupItem from "../../../components/ui/toggle-group/ToggleGroupItem.vue";
import { useAppearanceSettingsStore } from "../../../stores/settings/appearance";
import { useGameLogStore } from "../../../stores/gameLog";
import { logFailure } from "../../../stores/log-failure";
import { useFilterInput } from "@/composables/use-filter-input";
import GameLogSessionsSegment from "./GameLogSessionsSegment.vue";

const { t, locale } = useI18n();

const gameLogStore = useGameLogStore();
const appearanceSettingsStore = useAppearanceSettingsStore();
const {
  sessionsSegments,
  sessionsLoading,
  sessionsHasMore,
  sessionsVipFilter,
  sessionsSearch,
  sessionsDateFrom,
  sessionsDateTo,
  sessionsEventFilterSelection,
} = storeToRefs(gameLogStore);
const { weekStartsOn } = storeToRefs(appearanceSettingsStore);
const sessionsEventFilterTypes = gameLogStore.sessionsEventFilterTypes;
const sessionsDateRangeMaxDays = gameLogStore.sessionsDateRangeMaxDays;

const segments = computed(() => sessionsSegments.value);
const hasDateFilter = computed(() => !!sessionsDateFrom.value || !!sessionsDateTo.value);
const isNarrow = useMediaQuery("(max-width: 720px)");
const dates = computed(() => {
  const group = dateGroup(t);
  return { ...group, options: group.options.filter((item) => item.value !== "month") };
});
const filterGroups = computed<FilterGroup[]>(() => {
  const options = [dates.value, favoritesGroup(t), { ...typeGroup(t, unref(sessionsEventFilterTypes), "view.game_log.filters"), summaryOnly: true }];
  if (hasDateFilter.value) {
    const label = rangeLabel(locale.value, sessionsDateFrom.value, sessionsDateTo.value);
    options.push({ key: "custom", label: t("table.feed.date"), summaryOnly: true, options: [{ value: "range", label }] });
  }
  return options;
});
const filters = computed<FilterValues>({
  get: () => {
    const result: FilterValues = { type: sessionsEventFilterSelection.value.filter((type) => type !== "All") };
    if (sessionsVipFilter.value) result["favorites"] = ["only"];
    if (hasDateFilter.value) {
      const selected = gameLogStore.sessionsDatePreset;
      if (selected) result["date"] = [selected];
      else result["custom"] = ["range"];
    }
    return result;
  },
  set: (value) => {
    entityDebounce.cancel();
    sessionsVipFilter.value = !!value["favorites"]?.length;
    gameLogStore.sessionsEventFilters = value["type"] ?? [];
    const period = value["date"]?.[0];
    const update = period
      ? gameLogStore.setSessionsDatePreset(period)
      : hasDateFilter.value && !value["custom"]?.length
        ? gameLogStore.clearSessionsDateRange()
        : gameLogStore.loadSessionsSegments();
    update.catch(logFailure("Failed to filter game log sessions"));
  },
});
const shouldAutoFillSearchResults = computed(() => sessionsSearch.value.trim() !== "" && !hasDateFilter.value);

const scrollContainerRef = ref<HTMLDivElement | null>(null);
const sentinelRef = ref<HTMLDivElement | null>(null);
const datePopoverOpen = ref(false);
const dateRange = shallowRef<DateRange | null>(null);
const calendarTimeZone = getLocalTimeZone();
const todayDate = shallowRef(today(calendarTimeZone));
const searchAutoFillAttempts = ref(0);
const hasResolvedInitialLoad = ref(false);
const showInitialSkeleton = computed(() => sessionsLoading.value && segments.value.length === 0 && !hasResolvedInitialLoad.value);

type CalendarDateValue = { toDate: (timeZone: string) => Date };

function toNativeDate(dateValue: CalendarDateValue): Date {
  return dateValue.toDate(calendarTimeZone);
}

function syncDateRangeFromStore() {
  if (!sessionsDateFrom.value && !sessionsDateTo.value) {
    dateRange.value = null;
    return;
  }

  dateRange.value = {
    start: sessionsDateFrom.value ? fromDate(new Date(sessionsDateFrom.value), calendarTimeZone) : undefined,
    end: sessionsDateTo.value ? fromDate(new Date(sessionsDateTo.value), calendarTimeZone) : undefined,
  };
}

function isDateUnavailable(dateValue: CalendarDateValue): boolean {
  try {
    return toNativeDate(dateValue) > new Date();
  } catch {
    return true;
  }
}

async function handleApplyDateRange() {
  const range = dateRange.value;
  const startValue = range?.start ?? range?.end;
  const endValue = range?.end ?? range?.start;
  if (!startValue || !endValue) {
    await gameLogStore.clearSessionsDateRange();
    datePopoverOpen.value = false;
    return;
  }

  const start = toNativeDate(startValue);
  const end = toNativeDate(endValue);
  await gameLogStore.setSessionsDateRange(dayjs(start).startOf("day").toISOString(), dayjs(end).endOf("day").toISOString());
  datePopoverOpen.value = false;
}

async function handleClearDateRange() {
  dateRange.value = null;
  await gameLogStore.clearSessionsDateRange();
  datePopoverOpen.value = false;
}

function handleSessionsSearchInput(value: unknown) {
  const text = typeof value === "string" ? value : "";
  sessionsSearch.value = text;
  if (!text.trim()) {
    void gameLogStore.setSessionsSearch("").catch(logFailure("Failed to clear game log sessions search:"));
  }
}

const entityDebounce = useFilterInput(() => {
  void gameLogStore.loadSessionsSegments().catch(logFailure("Failed to filter game log sessions:"));
});

function retrySessions() {
  void gameLogStore.loadSessionsSegments().catch(logFailure("Failed to reload game log sessions:"));
}

function loadMoreSegments() {
  void gameLogStore.loadMoreSessionsSegments().catch(logFailure("Failed to load more game log sessions:"));
}

watch([sessionsDateFrom, () => gameLogStore.sessionsDatePreset], ([, current], [, previous]) => {
  if (current && current === previous) gameLogStore.loadSessionsSegments().catch(logFailure("Failed to refresh session dates"));
});

watch([datePopoverOpen, sessionsDateFrom, sessionsDateTo], ([isOpen]) => {
  if (isOpen) {
    todayDate.value = today(calendarTimeZone);
    syncDateRangeFromStore();
  }
});

watch([sessionsSearch, sessionsDateFrom, sessionsDateTo], () => {
  searchAutoFillAttempts.value = 0;
});

watch(
  sessionsLoading,
  (isLoading) => {
    if (!isLoading) {
      hasResolvedInitialLoad.value = true;
    }
  },
  { immediate: true }
);

useIntersectionObserver(
  sentinelRef,
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && !gameLogStore.sessionsFailure && !sessionsLoading.value && sessionsHasMore.value) {
        loadMoreSegments();
      }
    }
  },
  { root: scrollContainerRef, rootMargin: "200px" }
);

useInfiniteScroll(
  scrollContainerRef,
  () => {
    if (!gameLogStore.sessionsFailure && !sessionsLoading.value && sessionsHasMore.value) {
      loadMoreSegments();
    }
  },
  {
    distance: 320,
    canLoadMore: () => {
      const container = scrollContainerRef.value;
      if (!container) {
        return false;
      }
      return !gameLogStore.sessionsFailure && !sessionsLoading.value && sessionsHasMore.value && container.scrollHeight > container.clientHeight + 16;
    },
  }
);

watch(
  [segments, sessionsLoading, sessionsHasMore, shouldAutoFillSearchResults],
  async () => {
    if (
      gameLogStore.sessionsFailure ||
      !shouldAutoFillSearchResults.value ||
      sessionsLoading.value ||
      !sessionsHasMore.value ||
      searchAutoFillAttempts.value >= 3
    ) {
      return;
    }

    await nextTick();
    const container = scrollContainerRef.value;
    if (!container) {
      return;
    }

    if (container.scrollHeight <= container.clientHeight) {
      searchAutoFillAttempts.value += 1;
      loadMoreSegments();
    }
  },
  { flush: "post" }
);
</script>
