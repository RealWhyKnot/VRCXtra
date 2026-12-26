<template>
  <div class="mt-5">
    <div class="gap-2 mb-2 flex items-center flex-wrap">
      <ListFilters v-model="filters" :groups="filterGroups" :count="tab === 'previous' ? previousTotal : currentTotal" />
      <InputGroupField
        v-model="photonEventTableFilter"
        size="sm"
        :aria-label="t('filters.search_events')"
        :placeholder="t('filters.search_events')"
        clearable
        class="min-w-32 flex-1"
        @input="photonEventTableFilterChange"
      />
      <Button size="sm" variant="outline" @click="emitShowChatboxBlacklist">{{ t("view.player_list.photon.chatbox_blacklist") }}</Button>
      <TooltipWrapper side="bottom" :content="t('view.player_list.photon.status_tooltip')">
        <div class="inline-flex items-center text-sm">
          <span v-if="ipcEnabled && !photonEventIcon">🟢</span>
          <span v-else-if="ipcEnabled">⚪</span>
          <span v-else>🔴</span>
        </div>
      </TooltipWrapper>
    </div>
    <TabsUnderline :model-value="tab" :items="photonTabs" :unmount-on-hide="false" @update:model-value="tab = String($event)">
      <template #current>
        <DataTableLayout
          class="min-w-0 w-full mb-2"
          :table="currentTable"
          :loading="false"
          :table-style="tableStyle"
          :page-sizes="pageSizes"
          :total-items="currentTotal"
          :filtered="filtered"
        />
      </template>
      <template #previous>
        <DataTableLayout
          class="min-w-0 w-full mb-2"
          :table="previousTable"
          :loading="false"
          :table-style="tableStyle"
          :page-sizes="pageSizes"
          :total-items="previousTotal"
          :filtered="filtered"
        />
      </template>
    </TabsUnderline>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import Button from "@/components/ui/button/Button.vue";
import DataTableLayout from "@/components/ui/data-table/DataTableLayout.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";
import TabsUnderline from "@/components/ui/tabs/TabsUnderline.vue";
import { localeIncludes } from "@/shared/utils/base/string";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";
import { useSearchStore } from "@/stores/search";
import { useVrcxVueTable } from "@/lib/table/use-vrcx-vue-table";

import { useGalleryStore } from "../../../stores/gallery";
import { usePhotonStore } from "../../../stores/photon";
import { useVrcxStore } from "../../../stores/vrcx";
import { showAvatarDialog } from "../../../coordinators/avatar-coordinator";
import { showGroupDialog } from "../../../coordinators/group-dialog-coordinator";
import { showWorldDialog } from "../../../coordinators/world-coordinator";
import ListFilters from "@/components/filters/ListFilters.vue";
import { useActivityFilters } from "@/composables/use-activity-filters";
import { favoritesGroup } from "@/shared/filters/activity";
import { dateGroup, withinWindow } from "@/shared/filters/dates";
import { friendshipGroup } from "@/shared/filters/people";
import { hasSelection, matchesChoice, type FilterGroup } from "@/shared/filters/selection";
import { createTableRowIds } from "@/shared/utils/row-keys";
import { createColumns } from "./photon-event-columns.tsx";
import { photonEventLabel, photonEventTableTypeFilterList } from "../../../shared/constants/photon";
import { lookupUser } from "../../../coordinators/user-coordinator";
import { logFailure } from "../../../stores/log-failure";
import { toUserRef } from "../../GameLog/columns.tsx";
import type { PhotonEventEntry } from "../../../stores/photon-types";

const emit = defineEmits<{
  "show-chatbox-blacklist": [];
}>();
const { t } = useI18n();

const photonStore = usePhotonStore();
const photonTabs = computed(() => [
  { value: "current", label: t("view.player_list.photon.current") },
  { value: "previous", label: t("view.player_list.photon.previous") },
]);
const { photonEventTableTypeFilter, photonEventTableFilter, photonEventTable, photonEventTablePrevious, photonEventIcon } = storeToRefs(photonStore);
const { photonEventTableFilterChange, showUserFromPhotonId } = photonStore;

const { stringComparer } = storeToRefs(useSearchStore());

const { showFullscreenImageDialog } = useGalleryStore();
const { ipcEnabled } = storeToRefs(useVrcxStore());

const pageSizes = [10, 25, 50, 100];
const tableStyle = { maxHeight: "320px" };

const tab = ref("current");
const { filters, types, range } = useActivityFilters(
  () => photonEventTableTypeFilter.value,
  (value) => {
    photonEventTableTypeFilter.value = value;
    void photonEventTableFilterChange().catch(logFailure("Failed to save photon event filter:"));
  }
);
const filterGroups = computed<FilterGroup[]>(() => [
  dateGroup(t),
  friendshipGroup(t),
  { ...favoritesGroup(t), summaryOnly: false },
  {
    key: "type",
    label: t("table.playerList.type"),
    options: photonEventTableTypeFilterList.map((value) => ({ value, label: photonEventLabel(t, value) })),
  },
]);

const q = computed(() => photonEventTableFilter.value.trim().toLowerCase());
const filtered = computed(() => !!q.value || hasSelection(filters.value));
const typeFilterSet = computed(() => new Set(types.value));

const filterRows = (rows: PhotonEventEntry[]) => {
  const query = q.value;
  const events = typeFilterSet.value;
  const selected = filters.value;
  const dates = range.value;
  const comparer = stringComparer.value;

  return rows.filter((row) => {
    if (events.size && !events.has(row.type)) return false;
    if (!withinWindow(row.created_at, dates)) return false;
    if (!matchesChoice(selected, "friend", row.userId || row.displayName ? (row.isFriend ? "yes" : "no") : undefined)) return false;
    if (selected["favorites"]?.length && !row.isFavorite) return false;
    if (!query) return true;

    return [row.displayName, row.text, row.worldName, row.groupName, row.avatar?.name, photonEventLabel(t, row.type)].some(
      (value) => value && localeIncludes(value, query, comparer)
    );
  });
};

const currentRows = computed(() => filterRows(photonEventTable.value.data));
const previousRows = computed(() => filterRows(photonEventTablePrevious.value.data));

const currentTotal = computed(() => currentRows.value.length);
const previousTotal = computed(() => previousRows.value.length);

const showAvatarFromPhotonEvent = (avatarId: string | undefined) => {
  if (avatarId) showAvatarDialog(avatarId);
};

const showGroupFromPhotonEvent = (groupId: string | undefined) => {
  if (groupId) showGroupDialog(groupId);
};

const showWorldFromPhotonEvent = (location: string | undefined, shortName: string | undefined) => {
  if (location) showWorldDialog(location, shortName);
};

const showImageFromPhotonEvent = (imageUrl: string) => {
  showFullscreenImageDialog(imageUrl, "");
};

const currentColumns = computed(() =>
  createColumns({
    isPrevious: false,
    onShowUser: (row) => showUserFromPhotonId(row.photonId),
    onShowAvatar: showAvatarFromPhotonEvent,
    onShowGroup: showGroupFromPhotonEvent,
    onShowWorld: showWorldFromPhotonEvent,
    onShowImage: showImageFromPhotonEvent,
  })
);

const previousColumns = computed(() =>
  createColumns({
    isPrevious: true,
    onShowUser: (row) => void lookupUser(toUserRef(row)).catch(logFailure("Failed to look up user:")),
    onShowAvatar: showAvatarFromPhotonEvent,
    onShowGroup: showGroupFromPhotonEvent,
    onShowWorld: showWorldFromPhotonEvent,
    onShowImage: showImageFromPhotonEvent,
  })
);

const { table: currentTable } = useVrcxVueTable({
  persistKey: "photonEventTable:current",
  get data() {
    return currentRows.value;
  },
  columns: currentColumns.value,
  getRowId: createTableRowIds(),
  initialSorting: [{ id: "created_at", desc: true }],
  initialPagination: { pageIndex: 0, pageSize: photonEventTable.value.pageSize },
});

const { table: previousTable } = useVrcxVueTable({
  persistKey: "photonEventTable:previous",
  get data() {
    return previousRows.value;
  },
  columns: previousColumns.value,
  getRowId: createTableRowIds(),
  initialSorting: [{ id: "created_at", desc: true }],
  initialPagination: { pageIndex: 0, pageSize: photonEventTablePrevious.value.pageSize },
});

watch([filters, q, range], () => {
  currentTable.setPageIndex(0);
  previousTable.setPageIndex(0);
});

watch(currentColumns, (next) => {
  currentTable.setOptions((prev) => ({ ...prev, columns: next }));
});

watch(previousColumns, (next) => {
  previousTable.setOptions((prev) => ({ ...prev, columns: next }));
});

function emitShowChatboxBlacklist() {
  emit("show-chatbox-blacklist");
}
</script>
