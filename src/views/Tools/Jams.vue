<template>
  <div class="x-container x-container-auto-height">
    <div class="mb-2 ml-2 flex min-w-0 shrink-0 flex-wrap items-center gap-2">
      <Button variant="ghost" size="sm" class="mr-1" @click="goBack">
        <ArrowLeft />
        {{ t(selectedJam ? "view.tools.jams.title" : "nav_tooltip.tools") }}
      </Button>
      <span class="header min-w-18 flex-1 truncate" :title="title">{{ title }}</span>
      <div class="flex min-w-0 max-w-full flex-wrap items-center gap-2">
        <ToggleGroup v-if="!selectedJam" type="single" variant="outline" size="sm" :model-value="type" @update:model-value="selectType">
          <ToggleGroupItem value="world">{{ t("view.tools.jams.world") }}</ToggleGroupItem>
          <ToggleGroupItem value="avatar">{{ t("view.tools.jams.avatar") }}</ToggleGroupItem>
        </ToggleGroup>
        <ListFilters
          v-model="scope.filters"
          :groups="filterGroups"
          :count="hasError ? undefined : selectedJam ? filteredSubmissions.length : filteredJams.length"
          :busy="isLoading"
        />
        <InputGroupField
          v-model="scope.search"
          size="sm"
          clearable
          :maxlength="100"
          :placeholder="t('view.feed.search_placeholder')"
          :aria-label="t('view.feed.search_placeholder')"
          class="min-w-32 flex-1 basis-44"
        />
      </div>
    </div>

    <DataTableLayout
      v-if="selectedJam"
      :table="submissionTable.table"
      :loading="isLoading"
      :retry="hasError ? loadRows : undefined"
      :filtered="filtered"
      auto-height
      :page-sizes="pageSizes"
      :total-items="filteredSubmissions.length"
      :on-page-size-change="(size) => resizeTable(submissionTable, size)"
    />
    <DataTableLayout
      v-else
      :table="jamTable.table"
      :loading="isLoading"
      :retry="hasError ? loadRows : undefined"
      :filtered="filtered"
      auto-height
      :page-sizes="pageSizes"
      :total-items="filteredJams.length"
      :on-page-size-change="(size) => resizeTable(jamTable, size)"
    />
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, ChevronRight } from "lucide-vue-next";
import { computed, h, onActivated, ref, shallowRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { jamRequest, type JamState, type JamType } from "@/api/jam";
import Badge from "@/components/ui/badge/Badge.vue";
import Button from "@/components/ui/button/Button.vue";
import ListFilters from "@/components/filters/ListFilters.vue";
import DataTableLayout from "@/components/ui/data-table/DataTableLayout.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";
import { dateGroup, useDateWindow, withinWindow } from "@/shared/filters/dates";
import { hasSelection, matchesChoice, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import { useUserStore } from "@/stores/user";
import ToggleGroup from "@/components/ui/toggle-group/ToggleGroup.vue";
import ToggleGroupItem from "@/components/ui/toggle-group/ToggleGroupItem.vue";
import { showAvatarDialog } from "@/coordinators/avatar-coordinator";
import { formatDateFilter } from "@/coordinators/date-coordinator";
import { showWorldDialog } from "@/coordinators/world-coordinator";
import { useVrcxVueTable, type VrcxColumn } from "@/lib/table/use-vrcx-vue-table";
import { useAppearanceSettingsStore } from "@/stores/settings/appearance";
import { logError } from "@/stores/vrcx-messages";
import type { Json } from "@/types/vrcx";
import type { Jam, JamSubmission } from "vrchat";
import { sortButton } from "./table-cells.tsx";

defineOptions({ name: "JamsView" });

const { t } = useI18n();
const router = useRouter();
const appearanceSettingsStore = useAppearanceSettingsStore();

const type = ref<JamType>("world");
const userStore = useUserStore();
const selectedJam = shallowRef<Json<Jam>>();
const jams = shallowRef<Json<Jam>[]>([]);
const submissions = shallowRef<Json<JamSubmission>[]>([]);
const isLoading = ref(false);
const hasError = ref(false);
let generation = 0;

const states: JamState[] = ["submissions_open", "announced", "submissions_closed", "winners_selected", "closed"];
type JamFilters = { search: string; filters: FilterValues };
const jamScope = ref<JamFilters>({ search: "", filters: {} });
const submissionScope = ref<JamFilters>({ search: "", filters: {} });
const scope = computed(() => (selectedJam.value ? submissionScope.value : jamScope.value));
const stateFilter = computed(() => states.find((value) => jamScope.value.filters["state"]?.includes(value)));
const filterGroups = computed<FilterGroup[]>(() =>
  selectedJam.value
    ? [
        dateGroup(t, t("view.tools.jams.submitted")),
        {
          key: "mine",
          label: t("view.tools.jams.submission"),
          single: true,
          options: [
            { value: "me", label: t("filters.by_me") },
            { value: "others", label: t("filters.by_others") },
          ],
        },
      ]
    : [
        { key: "state", label: t("view.tools.jams.state"), single: true, options: states.map((value) => ({ value, label: jamState(value) })) },
        {
          key: "date",
          label: t("view.tools.jams.closes"),
          single: true,
          prefix: true,
          options: [
            { value: "today", label: t("filters.today") },
            { value: "nextWeek", label: t("filters.next_week") },
            { value: "nextMonth", label: t("filters.next_month") },
          ],
        },
      ]
);
const range = useDateWindow(computed(() => scope.value.filters));
const filtered = computed(() => !!scope.value.search.trim() || hasSelection(scope.value.filters));

const title = computed(() => asText(selectedJam.value?.title) || t("view.tools.jams.title"));
const pageSizes = computed(() => appearanceSettingsStore.tablePageSizes);

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readDate(dates: unknown, key: "submissionsOpened" | "submissionsClosed" | "closed"): string {
  if (typeof dates !== "object" || dates === null) return "";
  const value: unknown = Reflect.get(dates, key);
  return typeof value === "string" ? value : "";
}

function closingDate(jam: Json<Jam>) {
  return readDate(jam.stateChangeDates, "submissionsClosed") || readDate(jam.stateChangeDates, "closed");
}

const filteredJams = computed(() => {
  const query = jamScope.value.search.trim().toLowerCase();
  return jams.value.filter((jam) => {
    if (stateFilter.value && jam.state !== stateFilter.value) return false;
    if (!withinWindow(closingDate(jam), range.value)) return false;
    return !query || [jam.title, jam.description, jamState(asText(jam.state))].some((value) => asText(value).toLowerCase().includes(query));
  });
});

const filteredSubmissions = computed(() => {
  const { search, filters } = submissionScope.value;
  const query = search.trim().toLowerCase();
  const me = filters["mine"]?.length ? userStore.currentUser.id : undefined;
  return submissions.value.filter((row) => {
    if (!withinWindow(row.created_at, range.value)) return false;
    if (!matchesChoice(filters, "mine", me && row.submitterId ? (row.submitterId === me ? "me" : "others") : undefined)) return false;
    return !query || asText(row.description).toLowerCase().includes(query) || asText(row.contentId).toLowerCase().includes(query);
  });
});

const jamColumns = computed<VrcxColumn<Json<Jam>>[]>(() => [
  {
    accessorKey: "title",
    size: 260,
    minSize: 160,
    meta: { stretch: true, label: () => t("view.tools.jams.title") },
    header: ({ column }) => sortButton(column, t("view.tools.jams.title")),
    cell: ({ row }) => {
      const label = asText(row.original.title) || row.original.id;
      if (!row.original.id) return h("span", { class: "truncate pl-2" }, label);
      return h(
        "button",
        {
          type: "button",
          class:
            "flex w-full min-h-6 min-w-0 cursor-pointer items-center gap-1 rounded-sm pl-2 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
          title: label,
          onClick: () => selectJam(row.original),
        },
        [h("span", { class: "min-w-0 truncate" }, label), h(ChevronRight, { class: "size-3.5 shrink-0 text-muted-foreground", "aria-hidden": "true" })]
      );
    },
  },
  {
    accessorKey: "state",
    size: 164,
    minSize: 132,
    meta: { label: () => t("view.tools.jams.state") },
    header: ({ column }) => sortButton(column, t("view.tools.jams.state")),
    cell: ({ row }) => {
      const stateLabel = jamState(asText(row.original.state));
      return h(Badge, { variant: "outline", class: "max-w-full", title: stateLabel }, () => h("span", { class: "truncate" }, stateLabel));
    },
  },
  {
    id: "opens",
    accessorFn: (row) => readDate(row.stateChangeDates, "submissionsOpened"),
    size: 130,
    minSize: 100,
    meta: { label: () => t("view.tools.jams.opens") },
    header: ({ column }) => sortButton(column, t("view.tools.jams.opens")),
    cell: ({ row }) =>
      h("span", { class: "block truncate pl-2 tabular-nums text-muted-foreground" }, dateLabel(readDate(row.original.stateChangeDates, "submissionsOpened"))),
  },
  {
    id: "closes",
    accessorFn: closingDate,
    size: 130,
    minSize: 100,
    meta: { label: () => t("view.tools.jams.closes") },
    header: ({ column }) => sortButton(column, t("view.tools.jams.closes")),
    cell: ({ row }) => h("span", { class: "block truncate pl-2 tabular-nums text-muted-foreground" }, dateLabel(closingDate(row.original))),
  },
]);

const submissionColumns = computed<VrcxColumn<Json<JamSubmission>>[]>(() => [
  {
    id: "submission",
    accessorFn: (row) => asText(row.description) || asText(row.contentId),
    size: 192,
    minSize: 160,
    meta: { stretch: true, label: () => t("view.tools.jams.submission") },
    header: ({ column }) => sortButton(column, t("view.tools.jams.submission")),
    cell: ({ row }) => {
      const id = asText(row.original.contentId);
      const label = asText(row.original.description) || id;
      if (!/^(avtr|wrld)_\S+$/.test(id)) return h("span", { class: "truncate pl-2" }, label);
      return h(
        "button",
        {
          type: "button",
          class:
            "flex w-full min-h-6 min-w-0 cursor-pointer items-center gap-1 rounded-sm pl-2 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
          title: label,
          "aria-haspopup": "dialog",
          onClick: () => openSubmission(id),
        },
        [h("span", { class: "x-link min-w-0 truncate" }, label)]
      );
    },
  },
  {
    id: "submitted",
    accessorKey: "created_at",
    size: 140,
    minSize: 110,
    meta: { label: () => t("view.tools.jams.submitted") },
    header: ({ column }) => sortButton(column, t("view.tools.jams.submitted")),
    cell: ({ row }) => h("span", { class: "block truncate pl-2 tabular-nums text-muted-foreground" }, formatDateFilter(row.original.created_at, "short")),
  },
]);

const initialPagination = { pageIndex: 0, pageSize: appearanceSettingsStore.tablePageSize };
const tableOptions = { autoResetPageIndex: false };

const jamTable = useVrcxVueTable({
  persistKey: "jams",
  get data() {
    return filteredJams.value;
  },
  columns: jamColumns,
  getRowId: (row) => row.id,
  initialPagination,
  tableOptions,
});

const submissionTable = useVrcxVueTable({
  persistKey: "jamSubmissions",
  get data() {
    return filteredSubmissions.value;
  },
  columns: submissionColumns,
  getRowId: (row) => row.id,
  initialPagination,
  tableOptions,
});

function resizeTable(target: { pagination: { value: { pageIndex: number; pageSize: number } } }, size: number) {
  target.pagination.value = { ...target.pagination.value, pageIndex: 0, pageSize: size };
}

function resetPage(target: { pagination: { value: { pageIndex: number; pageSize: number } } }) {
  target.pagination.value = { ...target.pagination.value, pageIndex: 0 };
}

watch(stateFilter, () => {
  if (!selectedJam.value) void loadRows().catch(logError);
});

watch([() => scope.value.search, () => scope.value.filters, range], () => {
  resetPage(selectedJam.value ? submissionTable : jamTable);
});

onActivated(() => void loadRows().catch(logError));

async function loadRows() {
  const requestGeneration = ++generation;
  isLoading.value = true;
  hasError.value = false;
  try {
    const jam = selectedJam.value;
    if (jam) {
      const rows = await jamRequest.getSubmissions(jam.id);
      if (requestGeneration === generation) submissions.value = rows;
    } else {
      const rows = await jamRequest.getJams(type.value, stateFilter.value);
      if (requestGeneration === generation) jams.value = rows;
    }
  } catch (error) {
    if (requestGeneration === generation) {
      hasError.value = true;
      if (selectedJam.value) submissions.value = [];
      else jams.value = [];
    }
    logError(error);
  } finally {
    if (requestGeneration === generation) isLoading.value = false;
  }
}

function selectType(value: unknown) {
  if ((value !== "world" && value !== "avatar") || type.value === value) return;
  type.value = value;
  jamScope.value.search = "";
  resetPage(jamTable);
  void loadRows().catch(logError);
}

function selectJam(jam: Json<Jam>) {
  submissionScope.value = { search: "", filters: {} };
  selectedJam.value = jam;
  resetPage(submissionTable);
  void loadRows().catch(logError);
}

function goBack() {
  if (selectedJam.value) {
    selectedJam.value = undefined;
    resetPage(jamTable);
    void loadRows().catch(logError);
  } else {
    void router.push({ name: "tools" }).catch(logError);
  }
}

function openSubmission(contentId: unknown) {
  const id = asText(contentId);
  if (id.startsWith("avtr_")) showAvatarDialog(id);
  else if (id.startsWith("wrld_")) showWorldDialog(id);
}

function jamState(state: string) {
  if (state === "submissions_open") return t("view.tools.jams.open");
  if (state === "submissions_closed") return t("view.tools.jams.submissions_closed");
  if (state === "winners_selected") return t("view.tools.jams.winners_selected");
  if (state === "announced") return t("view.tools.jams.announced");
  if (state === "closed") return t("view.tools.jams.closed");
  return state;
}

function dateLabel(date: string | null | undefined) {
  return date ? formatDateFilter(date, "short") : "\u2014";
}
</script>
