<template>
  <div class="@container/summary flex min-w-0 flex-col gap-2" data-testid="connections-overview">
    <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
      <span class="inline-flex items-center gap-1.5 font-medium">
        <Clock3 class="size-4 text-muted-foreground" aria-hidden="true" />
        {{ timeToText(detail.totals.duration) }}
      </span>
      <button type="button" class="x-link min-h-6" @click="showAll('visits')">{{ t("view.connections.visits", detail.totals.visits) }}</button>
      <button type="button" class="x-link min-h-6" @click="showAll('days')">{{ t("view.connections.day_count", detail.totals.days) }}</button>
      <button v-if="!detail.subject.world" type="button" class="x-link min-h-6" @click="showAll('worlds')">
        {{ t("view.connections.world_count", detail.totals.worlds) }}
      </button>
    </div>
    <div
      class="grid grid-cols-1 divide-y overflow-hidden rounded-lg border border-border bg-muted/40 @[24rem]/summary:auto-cols-fr @[24rem]/summary:grid-flow-col @[24rem]/summary:grid-cols-none @[24rem]/summary:divide-x @[24rem]/summary:divide-y-0"
    >
      <button
        v-for="milestone in milestones"
        :key="milestone.label"
        type="button"
        class="flex min-w-0 cursor-pointer flex-wrap items-center gap-x-2 gap-y-0.5 px-3 py-2 text-left text-xs hover:bg-accent focus-visible:outline-offset-[-2px] @[24rem]/summary:flex-col @[24rem]/summary:items-stretch"
        :title="milestone.detail"
        @click="milestone.open"
      >
        <span class="flex w-full items-center gap-1 text-muted-foreground">
          <component :is="milestone.icon" class="size-3.5 shrink-0" aria-hidden="true" />
          <span class="min-w-0 flex-1">{{ milestone.label }}</span>
          <ChevronRight class="size-3.5 shrink-0" aria-hidden="true" />
        </span>
        <span class="text-sm font-semibold tabular-nums">{{ milestone.value }}</span>
        <span class="min-w-0 truncate text-muted-foreground">{{ milestone.detail }}</span>
      </button>
    </div>
    <span v-if="detail.first.originalName" class="truncate text-xs text-muted-foreground" :title="detail.first.originalName">
      {{ t("view.connections.then", { name: detail.first.originalName }) }}
    </span>
    <ConnectionTimeline :buckets="detail.timeline" :last="detail.last.start" :period="period" @filter="showPeriod" />
  </div>
</template>

<script setup lang="ts">
import { CalendarCheck, ChevronRight, Clock3, History, MapPin, UserPlus } from "lucide-vue-next";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { formatDateFilter } from "@/coordinators/date-coordinator";
import { timeToText } from "@/shared/utils/base/format";
import type { Detail, Selection, Tab, VisitRow, WindowFilter } from "./connections";
import ConnectionTimeline from "./ConnectionTimeline.vue";

const props = defineProps<{ detail: Detail; period: WindowFilter }>();
const emit = defineEmits<{ view: [change: Partial<Selection>]; visit: [row: VisitRow] }>();
const { t } = useI18n();

function showAll(tab: Tab) {
  emit("view", { tab, period: null, friends: false, search: "" });
}

function showPeriod(period: WindowFilter) {
  emit("view", { tab: "visits", period, friends: false, search: "" });
}

const milestones = computed(() => {
  const { first, reunion, added, before, last, gap, subject } = props.detail;
  const place = (visit: VisitRow) => (subject.world ? visit.group || timeToText(visit.duration) : visit.world.name);
  const items = [
    {
      label: t("view.connections.first"),
      icon: MapPin,
      date: first.start,
      value: formatDateFilter(first.start, "date"),
      detail: place(first),
      open: () => emit("visit", first),
    },
  ];
  if (added && before) {
    items.push({
      label: t("view.connections.added"),
      icon: UserPlus,
      date: added,
      value: formatDateFilter(added, "date"),
      detail: t("view.connections.prior", before),
      open: () => showPeriod("before"),
    });
  }
  if (reunion) {
    items.push({
      label: t("view.connections.reunion"),
      icon: History,
      date: reunion.start,
      value: formatDateFilter(reunion.start, "date"),
      detail: t("view.connections.gap", gap),
      open: () => emit("visit", reunion),
    });
  } else if (last.id !== first.id) {
    items.push({
      label: t("view.connections.latest"),
      icon: CalendarCheck,
      date: last.start,
      value: formatDateFilter(last.start, "date"),
      detail: place(last),
      open: () => emit("visit", last),
    });
  }
  return items.sort((a, b) => a.date - b.date);
});
</script>
