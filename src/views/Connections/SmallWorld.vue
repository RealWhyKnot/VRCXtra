<template>
  <section ref="panel" class="@container/compare min-h-0 min-w-0 overflow-y-auto" data-history data-testid="small-world">
    <div class="mb-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <Button variant="ghost" size="sm" class="px-1 @[42rem]/connections:hidden" data-testid="connections-back" @click="emit('back')">
        <ArrowLeft />{{ t("view.connections.back") }}
      </Button>
      <Link2 class="size-4 text-muted-foreground" aria-hidden="true" />
      <span class="font-medium">{{ t("view.connections.linked") }}</span>
      <span v-if="comparison.recorded" class="text-muted-foreground">{{ formatDateFilter(comparison.recorded, "date") }}</span>
    </div>
    <p :class="['mb-2 text-xs text-muted-foreground', !isHighlight && '@[42rem]/connections:hidden']">{{ t("view.connections.separate") }}</p>
    <div class="grid min-w-0 grid-cols-2 gap-2">
      <div
        v-for="(side, index) in comparison.members"
        :key="side.entity.id"
        :class="['min-w-0 rounded-md border-t-[3px] bg-muted/60 px-2 py-2 @[23rem]/compare:px-3', index === 0 ? 'border-(--chart-1)' : 'border-(--chart-2)']"
      >
        <div class="mb-1 flex min-w-0 items-center gap-1.5">
          <ConnectionMark class="hidden @[23rem]/compare:inline-flex" :entity="side.entity" />
          <button
            type="button"
            class="x-link min-h-8 truncate text-sm font-semibold @[23rem]/compare:text-base"
            :title="side.entity.name"
            :aria-label="t('view.connections.open', { name: side.entity.name })"
            @click="showUserDialog(side.entity.id)"
          >
            {{ side.entity.name }}
          </button>
        </div>
        <button
          type="button"
          class="flex min-h-7 w-full cursor-pointer items-center justify-between gap-1 rounded-sm text-left text-sm hover:bg-accent"
          :data-anchor="side.entity.id"
          @click="showVisits(side)"
        >
          <span class="x-link">{{ t("view.connections.visits", side.visits) }}</span>
          <ChevronRight class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
        <div class="mt-1.5 flex flex-col gap-0.5 text-xs">
          <span class="text-muted-foreground">{{ t("view.connections.first") }}</span>
          <span class="font-medium tabular-nums">{{ formatDateFilter(side.first, "date") }}</span>
          <span class="truncate text-muted-foreground" :title="side.world.name">{{ side.world.name }}</span>
        </div>
      </div>
    </div>
    <div v-if="comparison.tabs.length" ref="controls" data-controls class="mt-3 flex flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 flex-wrap gap-x-3">
        <button
          v-for="tab in comparison.tabs"
          :key="tab.id"
          type="button"
          class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 border-b-2 border-transparent text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:border-foreground aria-pressed:text-foreground"
          :data-tab="tab.id"
          :aria-pressed="comparison.tab === tab.id"
          @click="changeTab(tab.id)"
        >
          {{ names[tab.id] }}<span class="text-xs tabular-nums">{{ tab.count }}</span>
        </button>
      </div>
      <InputGroupField
        v-if="canSearch"
        class="max-w-52 min-w-0 flex-1 basis-36"
        size="sm"
        clearable
        :model-value="selection.search"
        :placeholder="
          comparison.tab === 'people'
            ? t('view.connections.search_people')
            : comparison.tab === 'worlds'
              ? t('view.connections.search_worlds')
              : t('view.tools.my_groups.search_placeholder')
        "
        :aria-label="t('nav_tooltip.search') + ' · ' + names[comparison.tab]"
        :maxlength="100"
        @update:model-value="emit('view', { search: $event })"
      >
        <template #leading><Search class="size-4" /></template>
      </InputGroupField>
    </div>
    <table v-if="comparison.rows.count" class="mt-2 w-full table-fixed text-sm">
      <thead>
        <tr class="border-b border-border text-xs text-muted-foreground">
          <th scope="col" class="w-[42%] px-1 pb-2 text-left font-medium">{{ t("view.connections.seen_with") }}</th>
          <th v-for="side in comparison.members" :key="side.entity.id" scope="col" class="truncate px-1 pb-2 font-medium" :title="side.entity.name">
            {{ side.entity.name }}
          </th>
        </tr>
      </thead>
      <tbody data-evidence>
        <tr v-for="row in comparison.rows.items" :key="row.entity.id" class="h-11 border-b border-border hover:bg-muted/40">
          <th scope="row" class="px-1 text-left font-medium">
            <button type="button" class="x-text-link" :title="row.entity.name" @click="open(row.entity)">{{ row.entity.name }}</button>
          </th>
          <td v-for="(side, index) in comparison.members" :key="side.entity.id" class="px-1">
            <button
              type="button"
              class="group/count relative flex h-8 w-full cursor-pointer items-center justify-center gap-1 overflow-hidden rounded-sm bg-muted font-medium tabular-nums hover:ring-1 hover:ring-foreground"
              :data-anchor="row.entity.id + side.entity.id"
              :title="description(row, index)"
              :aria-label="description(row, index)"
              @click="showVisits(side, row.entity)"
            >
              <span
                aria-hidden="true"
                class="absolute inset-y-0 left-0 w-(--share) opacity-25 group-hover/count:opacity-40"
                :class="index === 0 ? 'bg-(--chart-1)' : 'bg-(--chart-2)'"
                :style="{ '--share': ((row.visits[index] ?? 0) / side.visits) * 100 + '%' }"
              ></span>
              <span class="relative">{{ row.visits[index] }}</span>
              <ChevronRight class="relative size-3.5 text-muted-foreground" aria-hidden="true" />
            </button>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="py-6 text-center text-sm text-muted-foreground">
      {{ t(comparison.tabs.length ? "common.no_matching_records" : "view.connections.separate_empty") }}
    </p>
    <ConnectionPager :page="comparison.rows" @change="page" />
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft, ChevronRight, Link2, Search } from "lucide-vue-next";
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "@/components/ui/button/Button.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";
import { formatDateFilter } from "@/coordinators/date-coordinator";
import { showGroupDialog } from "@/coordinators/group-dialog-coordinator";
import { showUserDialog } from "@/coordinators/user-coordinator";
import { showWorldDialog } from "@/coordinators/world-coordinator";
import {
  initialSelection,
  subjectFor,
  type CompareTab,
  type Comparison,
  type ComparisonMember,
  type ComparisonRow,
  type Entity,
  type Selection,
} from "./connections";
import ConnectionMark from "./ConnectionMark.vue";
import ConnectionPager from "./ConnectionPager.vue";

const props = defineProps<{ comparison: Comparison; selection: Selection; isHighlight: boolean }>();
const emit = defineEmits<{ view: [change: Partial<Selection>, remember?: boolean]; back: [] }>();
const { t } = useI18n();
const panel = ref<HTMLElement>();
const controls = ref<HTMLElement>();
const names = computed(() => ({
  people: t("view.tools.people_patterns.friends"),
  worlds: t("side_panel.search_worlds"),
  groups: t("side_panel.search_groups"),
}));
const canSearch = computed(() => Boolean(props.selection.search || props.comparison.tabs.some((tab) => tab.id === props.comparison.tab && tab.count > 5)));

function changeTab(tab: CompareTab) {
  if (tab !== props.comparison.tab) emit("view", { tab, search: "" });
}

function showVisits(side: ComparisonMember, entity?: Entity) {
  const target = subjectFor(side.entity.id);
  if (entity?.id.startsWith("wrld_")) target.world = entity.id;
  else if (entity?.id.startsWith("grp_")) target.group = entity.id;
  else if (entity) target.partner = entity.id;
  emit("view", { ...initialSelection(target), tab: "visits" }, true);
}

function description(row: ComparisonRow, index: number) {
  return t("view.connections.compare", {
    person: props.comparison.members[index]?.entity.name,
    name: row.entity.name,
    visits: t("view.connections.visits", row.visits[index] ?? 0),
  });
}

function open(entity: Entity) {
  if (entity.id.startsWith("wrld_")) showWorldDialog(entity.id);
  else if (entity.id.startsWith("grp_")) showGroupDialog(entity.id);
  else showUserDialog(entity.id);
}

function page(index: number) {
  emit("view", { page: index });
  controls.value?.scrollIntoView({ block: "start" });
}

watch(
  () => JSON.stringify(props.comparison.subject),
  () => panel.value?.scrollTo(0, 0)
);
</script>
