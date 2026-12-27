<template>
  <section ref="panel" class="@container/detail min-h-0 min-w-0 overflow-y-auto" data-history data-testid="connection-detail">
    <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 pb-2" data-testid="connection-target">
      <Button
        variant="ghost"
        size="sm"
        :class="['shrink-0 px-1', !canBack && '@[42rem]/connections:hidden']"
        data-testid="connections-back"
        @click="emit('back')"
      >
        <ArrowLeft />{{ t("view.connections.back") }}
      </Button>
      <template v-for="(entity, index) in detail.entities" :key="entity.id">
        <span v-if="index > 0" class="text-muted-foreground" aria-hidden="true">{{ entity.id.startsWith("usr_") ? "+" : "/" }}</span>
        <span class="inline-flex min-w-0 max-w-full items-center gap-1.5">
          <ConnectionMark :entity="entity" />
          <button
            type="button"
            class="x-link min-h-8 min-w-0 truncate text-base font-semibold"
            :aria-label="t('view.connections.open', { name: entity.name })"
            :title="entity.name"
            @click="open(entity)"
          >
            {{ entity.name }}
          </button>
          <Button
            v-if="detail.entities.length > 1"
            :aria-label="t('common.actions.remove') + ' ' + entity.name"
            size="icon-sm"
            variant="ghost"
            class="size-6"
            @click="remove(entity.id)"
            ><X class="size-3.5"
          /></Button>
        </span>
      </template>
      <TooltipWrapper v-if="detail.mutual" :content="t('view.connections.mutual_hint')">
        <span class="flex items-center gap-1 text-xs text-muted-foreground"><UsersRound class="size-3.5" />{{ t("view.connections.mutual") }}</span>
      </TooltipWrapper>
      <span v-else-if="detail.entities.length === 1 && detail.entities[0]?.friend" class="text-xs text-muted-foreground">{{
        t("view.connections.friend")
      }}</span>
    </div>
    <div v-if="detail.visit" class="mb-2 flex min-w-0 flex-col gap-1.5 rounded-md bg-muted/60 px-3 py-2" data-testid="connection-visit">
      <span class="flex flex-wrap items-center gap-x-2 text-xs tabular-nums">
        <span class="font-medium">{{ formatDateFilter(detail.visit.start, "long") }}</span>
        <span>{{ timeToText(detail.visit.duration) }}</span>
      </span>
      <button type="button" class="x-text-link w-fit text-sm" :title="detail.visit.world.name" @click="open(detail.visit.world)">
        {{ detail.visit.world.name }}
      </button>
      <button v-if="detail.visit.host" type="button" class="x-text-link w-fit text-xs" @click="open(detail.visit.host)">{{ detail.visit.host.name }}</button>
      <span v-else-if="detail.visit.group" class="truncate text-xs text-muted-foreground" :title="detail.visit.group">{{ detail.visit.group }}</span>
      <span v-if="detail.visit.originalName" class="truncate text-xs text-muted-foreground">{{
        t("view.connections.then", { name: detail.visit.originalName })
      }}</span>
    </div>
    <ConnectionSummary v-else :detail="detail" :period="selection.period" @visit="visit" @view="filter" />
    <div ref="controls" data-controls class="flex flex-col gap-2 border-b border-border py-2">
      <div v-if="periodLabel && !detail.visit" class="flex flex-wrap gap-1">
        <Button variant="secondary" size="sm" :aria-label="t('common.actions.clear') + ' ' + periodLabel" @click="filter({ period: null })">
          <span class="min-w-0 truncate">{{ periodLabel }}</span><X />
        </Button>
      </div>
      <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <button
          v-for="tab in detail.tabs"
          :key="tab.id"
          type="button"
          class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 border-b-2 border-transparent text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:border-foreground aria-pressed:text-foreground"
          :aria-pressed="detail.tab === tab.id"
          :data-tab="tab.id"
          @click="changeTab(tab.id)"
        >
          {{ tabName(tab.id) }}<span class="text-xs tabular-nums">{{ tab.count }}</span>
        </button>
        <div v-if="canSearch" class="flex min-w-0 flex-1 basis-48 items-center justify-end gap-1">
          <TooltipWrapper v-if="detail.tab === 'people'" :content="t('view.connections.friends_only')">
            <Button
              size="icon-sm"
              :variant="selection.friends ? 'default' : 'outline'"
              :aria-pressed="selection.friends"
              :aria-label="t('view.connections.friends_only')"
              @click="emit('view', { friends: !selection.friends })"
              ><UserCheck
            /></Button>
          </TooltipWrapper>
          <InputGroupField
            size="sm"
            class="max-w-52 min-w-0 flex-1"
            clearable
            :maxlength="100"
            :model-value="selection.search"
            :placeholder="placeholder"
            :aria-label="t('nav_tooltip.search') + ' · ' + tabName(detail.tab)"
            @update:model-value="emit('view', { search: $event })"
          >
            <template #leading><Search class="size-4" /></template>
          </InputGroupField>
        </div>
      </div>
    </div>
    <p v-if="isHighlight && detail.tab === 'firsts'" class="pt-2 text-xs text-muted-foreground">{{ t("view.connections.together_hint") }}</p>
    <div data-evidence data-testid="connection-evidence" @keydown="navigateRows">
      <button
        v-for="row in detail.rows.items"
        :key="'entity' in row ? row.entity.id : 'from' in row ? row.from : row.id"
        :data-anchor="'entity' in row ? row.entity.id : 'from' in row ? row.from : row.id"
        type="button"
        class="flex min-h-11 w-full cursor-pointer items-center gap-2 border-b border-border px-1.5 py-1.5 text-left text-sm hover:bg-accent focus-visible:outline-offset-[-2px]"
        @click="'entity' in row ? follow(row) : 'from' in row ? showDay(row) : visit(row)"
      >
        <template v-if="'entity' in row">
          <ConnectionMark :entity="row.entity" />
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="truncate font-medium" :title="row.entity.name">{{ row.entity.name }}</span>
            <span v-if="row.firstVisit" class="truncate text-xs text-muted-foreground tabular-nums" :title="row.firstVisit.world"
              >{{ formatDateFilter(row.firstAt, "date") }}{{ detail.subject.world ? "" : " · " + row.firstVisit.world }}</span
            >
            <span v-else-if="row.mutual || row.entity.friend" class="truncate text-xs text-muted-foreground">
              {{ row.mutual ? t("view.connections.mutual") : t("view.connections.friend") }}
            </span>
          </span>
          <span class="flex shrink-0 flex-col items-end gap-x-4 text-xs tabular-nums @[26rem]/detail:flex-row @[26rem]/detail:items-center">
            <span v-if="!detail.visit && !row.firstVisit" class="text-muted-foreground">{{ t("view.connections.visits", row.visits) }}</span>
            <span class="min-w-14 text-right font-medium">{{ timeToText(row.firstVisit?.duration ?? row.duration) }}</span>
          </span>
        </template>
        <template v-else-if="'from' in row">
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="font-medium tabular-nums">{{ formatDateFilter(row.from, "date") }}</span>
            <span class="truncate text-xs text-muted-foreground" :title="routeText(row)">{{ routeText(row) }}</span>
          </span>
          <span class="flex shrink-0 flex-col items-end gap-x-4 text-xs tabular-nums @[26rem]/detail:flex-row @[26rem]/detail:items-center">
            <span class="text-muted-foreground">{{ t("view.connections.visits", row.visits) }}</span>
            <span class="min-w-14 text-right font-medium">{{ timeToText(row.duration) }}</span>
          </span>
        </template>
        <template v-else>
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="truncate font-medium" :title="row.world.name">{{ row.world.name }}</span>
            <span class="truncate text-xs text-muted-foreground tabular-nums" :title="row.group">
              {{ formatDateFilter(row.start, "date") }} · {{ formatDateFilter(row.start, "time") }}{{ row.group ? " · " + row.group : "" }}
            </span>
          </span>
          <span class="flex shrink-0 flex-col items-end gap-x-4 text-xs tabular-nums @[26rem]/detail:flex-row @[26rem]/detail:items-center">
            <span class="inline-flex items-center gap-1 text-muted-foreground" :aria-label="t('view.connections.others', row.others)"
              ><UsersRound class="size-3.5" aria-hidden="true" />{{ row.others }}</span
            >
            <span class="min-w-14 text-right font-medium">{{ timeToText(row.duration) }}</span>
          </span>
        </template>
        <ChevronRight class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
      <p v-if="!detail.rows.count" class="py-6 text-center text-sm text-muted-foreground">
        {{ t(detail.visit && !detail.visit.others ? "view.connections.no_others" : "common.no_matching_records") }}
      </p>
    </div>
    <ConnectionPager :page="detail.rows" @change="page" />
  </section>
</template>

<script setup lang="ts">
import { ArrowLeft, ChevronRight, Search, UserCheck, UsersRound, X } from "lucide-vue-next";
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "@/components/ui/button/Button.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";
import TooltipWrapper from "@/components/ui/tooltip/TooltipWrapper.vue";
import { formatDateFilter } from "@/coordinators/date-coordinator";
import { showGroupDialog } from "@/coordinators/group-dialog-coordinator";
import { showUserDialog } from "@/coordinators/user-coordinator";
import { showWorldDialog } from "@/coordinators/world-coordinator";
import { timeToText } from "@/shared/utils/base/format";
import { navigateRows } from "./connection-navigation";
import ConnectionMark from "./ConnectionMark.vue";
import ConnectionPager from "./ConnectionPager.vue";
import ConnectionSummary from "./ConnectionSummary.vue";
import { initialSelection, subjectFor, type DayRow, type Detail, type Entity, type Item, type Selection, type Tab, type VisitRow } from "./connections";

const props = defineProps<{ detail: Detail; selection: Selection; canBack: boolean; isHighlight: boolean }>();
const emit = defineEmits<{ view: [change: Partial<Selection>, remember?: boolean]; back: [] }>();
const { t } = useI18n();
const panel = ref<HTMLElement>();
const controls = ref<HTMLElement>();

const canSearch = computed(
  () =>
    props.detail.tab !== "days" &&
    Boolean(props.selection.search || props.selection.friends || props.detail.tabs.some((tab) => tab.id === props.detail.tab && tab.count > 5))
);
const placeholder = computed(() => {
  if (props.detail.tab === "groups") return t("view.tools.my_groups.search_placeholder");
  if (props.detail.tab === "visits") return t("view.connections.search_visits");
  return t(props.detail.tab === "worlds" ? "view.connections.search_worlds" : "view.connections.search_people");
});

const periodLabel = computed(() => {
  const filter = props.selection.period;
  if (!filter) return "";
  if (filter === "before") return t("view.connections.before");
  if (filter === "since") return t("view.connections.since");
  const start = formatDateFilter(filter.from, "date");
  const end = formatDateFilter(Math.min(filter.until - 1, props.detail.last.start), "date");
  return start === end ? start : start + " \u2013 " + end;
});

function tabName(tab: Tab) {
  if (tab === "days") return t("view.connections.day_label");
  if (tab === "firsts") return t(props.detail.subject.person ? "view.connections.firsts" : "view.connections.here_first");
  if (tab === "people") return t(props.detail.subject.person ? "view.connections.with_you" : "view.connections.people");
  if (tab === "groups") return t("side_panel.search_groups");
  if (tab === "worlds") return t("side_panel.search_worlds");
  return t("view.connections.visit_label");
}

function open(entity: Entity) {
  if (entity.id.startsWith("wrld_")) showWorldDialog(entity.id);
  else if (entity.id.startsWith("grp_")) showGroupDialog(entity.id);
  else showUserDialog(entity.id);
}

function routeText(row: DayRow) {
  if (row.worlds === 1) return row.path[0];
  return row.path.join(" → ") + (row.visits > row.path.length ? " → …" : "");
}

function showDay(row: DayRow) {
  const { period } = props.selection;
  const from = period === "since" ? Math.max(row.from, props.detail.added) : row.from;
  const until = period === "before" ? Math.min(row.until, props.detail.added) : row.until;
  emit("view", { tab: "visits", period: { from, until }, friends: false, search: "" }, true);
}

function visit(row: VisitRow) {
  emit("view", { visit: row.id, period: null, tab: "people", search: "", friends: false }, true);
}

function remove(id: string) {
  const { person, partner, world, group } = props.detail.subject;
  emit(
    "view",
    initialSelection({
      group: group === id ? "" : group,
      world: world === id ? "" : world,
      person: person === id ? partner : person,
      partner: partner === id || person === id ? "" : partner,
    }),
    true
  );
}

function follow(row: Item) {
  const current = props.detail.subject;
  const id = row.entity.id;
  if (props.detail.visit || (current.partner && id.startsWith("usr_"))) {
    emit("view", initialSelection(subjectFor(id)), true);
    return;
  }
  const next = { ...current };
  if (id.startsWith("wrld_")) next.world = id;
  else if (id.startsWith("grp_")) next.group = id;
  else if (current.person) next.partner = id;
  else next.person = id;
  const selection = initialSelection(next);
  if (row.firstVisit) {
    emit("view", { ...selection, tab: "people", visit: row.firstVisit.id }, true);
    return;
  }
  const { period } = props.selection;
  if (period) {
    const { first, last, added } = props.detail;
    const range = typeof period === "object" ? period : period === "before" ? { from: first.start, until: added } : { from: added, until: last.start + 1 };
    selection.period = { basis: current, ...range };
    selection.tab = "visits";
  }
  emit("view", selection, true);
}

function changeTab(tab: Tab) {
  if (tab !== props.detail.tab) emit("view", { tab, friends: false, search: "" });
}

function filter(change: Partial<Selection>) {
  emit("view", change);
  if (!change.tab) controls.value?.scrollIntoView({ block: "nearest" });
}

function page(index: number) {
  emit("view", { page: index });
  controls.value?.scrollIntoView({ block: "start" });
}

watch(
  () => JSON.stringify([props.detail.subject, props.detail.visit?.id]),
  () => panel.value?.scrollTo(0, 0)
);
</script>
