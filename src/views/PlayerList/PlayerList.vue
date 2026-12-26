<template>
  <div ref="playerListRef" class="x-container x-container-auto-height">
    <div class="flex h-full min-h-0 flex-col overflow-y-auto overflow-x-hidden">
      <div v-if="currentInstanceWorld.ref.id" ref="playerListHeaderRef" class="mb-7 flex min-h-[120px]">
        <ImagePreviewButton
          v-if="!worldImageError && currentInstanceWorld.ref.thumbnailImageUrl"
          :label="currentInstanceWorld.ref.name || currentInstanceWorld.ref.id"
          class="aspect-4/3 w-[min(28%,10rem)] self-start overflow-hidden"
          @click="showCurrentWorldImage"
        >
          <img :src="currentInstanceWorld.ref.thumbnailImageUrl" class="size-full object-cover" alt="" loading="lazy" @error="worldImageError = true" />
        </ImagePreviewButton>
        <div v-else class="flex aspect-4/3 w-[min(28%,10rem)] shrink-0 items-center justify-center self-start rounded-md bg-muted">
          <Image class="size-8 text-muted-foreground" />
        </div>
        <div class="ml-2 flex min-w-0 flex-1 flex-col">
          <div>
            <button
              type="button"
              class="x-text-link font-bold!"
              :title="currentInstanceWorld.ref.name || currentInstanceWorld.ref.id"
              @click="showCurrentWorldDialog"
            >
              <Home v-if="currentUser.$homeLocation?.worldId === currentInstanceWorld.ref.id" class="inline-block" />
              {{ currentInstanceWorld.ref.name || currentInstanceWorld.ref.id }}
            </button>
          </div>
          <div>
            <button
              type="button"
              class="x-text-link x-grey font-mono"
              :disabled="!currentInstanceWorld.ref.authorId"
              @click="showUserDialog(currentInstanceWorld.ref.authorId)"
              v-text="currentInstanceWorld.ref.authorName || currentInstanceWorld.ref.authorId"
            ></button>
          </div>
          <div class="mt-1.5">
            <Badge v-if="currentInstanceWorld.ref.$isLabs" class="mr-1.5" variant="outline">
              {{ t("dialog.world.tags.labs") }}
            </Badge>
            <Badge v-else-if="currentInstanceWorld.ref.releaseStatus === 'public'" class="mr-1.5" variant="outline">
              {{ t("dialog.world.tags.public") }}
            </Badge>
            <Badge v-else-if="currentInstanceWorld.ref.releaseStatus === 'private'" class="mr-1.5" variant="outline">
              {{ t("dialog.world.tags.private") }}
            </Badge>
            <TooltipWrapper v-if="currentInstanceWorld.isPC" side="top" content="PC">
              <Badge class="text-platform-pc border-platform-pc! mr-1.5" variant="outline"
                ><Monitor class="h-4 w-4" />
                <span v-if="readFileSize('standalonewindows')" class="x-grey text-platform-pc border-l-[0.8px] border-solid ml-1.5 pl-1.5 pb-px">{{
                  readFileSize("standalonewindows")
                }}</span>
              </Badge>
            </TooltipWrapper>
            <TooltipWrapper v-if="currentInstanceWorld.isQuest" side="top" content="Android">
              <Badge class="text-platform-quest border-platform-quest! mr-1.5" variant="outline"
                ><Smartphone class="h-4 w-4" />
                <span v-if="readFileSize('android')" class="x-grey text-platform-quest border-l-[0.8px] border-solid ml-1.5 pl-1.5 pb-px">{{
                  readFileSize("android")
                }}</span>
              </Badge>
            </TooltipWrapper>
            <TooltipWrapper v-if="currentInstanceWorld.isIos" side="top" content="iOS">
              <Badge class="text-platform-ios border-platform-ios mr-1.5" variant="outline"
                ><Apple class="h-4 w-4 text-platform-ios" />
                <span v-if="readFileSize('ios')" class="x-grey text-platform-ios border-platform-ios border-l-[0.8px] border-solid ml-1.5 pl-1.5 pb-px">{{
                  readFileSize("ios")
                }}</span>
              </Badge>
            </TooltipWrapper>
            <Badge v-if="currentInstanceWorld.avatarScalingDisabled" class="mr-1.5 mt-1.5" variant="outline">
              {{ t("dialog.world.tags.avatar_scaling_disabled") }}
            </Badge>
            <Badge v-if="currentInstanceWorld.inCache" class="mr-1.5" variant="outline">
              <span>{{ currentInstanceWorld.cacheSize }} {{ t("dialog.world.tags.cache") }}</span>
            </Badge>
          </div>
          <div class="mt-1.5">
            <LocationWorld :locationobject="currentInstanceLocation" :currentuserid="currentUser.id" class="w-fit" />
            <span v-if="lastLocation.playerList.size > 0" class="ml-1.5">
              {{ lastLocation.playerList.size }}
              <template v-if="lastLocation.friendList.size > 0">({{ lastLocation.friendList.size }})</template>
              &nbsp;&horbar; <Timer v-if="lastLocation.date" :epoch="lastLocation.date" />
            </span>
          </div>
          <div class="mt-1.5">
            <span
              v-show="currentInstanceWorld.ref.name !== currentInstanceWorld.ref.description"
              class="inline-block max-w-full align-middle text-xs break-words"
              v-text="currentInstanceWorld.ref.description"
            ></span>
          </div>
        </div>
        <div class="ml-5 flex flex-col">
          <div class="box-border flex items-center p-1.5 text-[13px] cursor-default">
            <div class="flex-1 overflow-hidden">
              <span class="block truncate font-medium leading-[18px]">{{ t("dialog.world.info.capacity") }}</span>
              <span class="block truncate text-xs"
                >{{ commaNumber(currentInstanceWorld.ref.recommendedCapacity) }} ({{ commaNumber(currentInstanceWorld.ref.capacity) }})</span
              >
            </div>
          </div>
          <div class="box-border flex items-center p-1.5 text-[13px] cursor-default">
            <div class="flex-1 overflow-hidden">
              <span class="block truncate font-medium leading-[18px]">{{ t("dialog.world.info.last_updated") }}</span>
              <span class="block truncate text-xs">{{ formatDateFilter(readFileCreatedAt("standalonewindows"), "long") }}</span>
            </div>
          </div>
          <div class="box-border flex items-center p-1.5 text-[13px] cursor-default">
            <div class="flex-1 overflow-hidden">
              <span class="block truncate font-medium leading-[18px]">{{ t("dialog.world.info.created") }}</span>
              <span class="block truncate text-xs">{{ formatDateFilter(currentInstanceWorld.ref.created_at, "long") }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="photonLoggingEnabled" ref="playerListPhotonRef" class="mb-2">
        <PhotonEventTable @show-chatbox-blacklist="showChatboxBlacklistDialog" />
      </div>

      <div class="current-instance-table flex min-h-0 min-w-0 flex-1">
        <DataTableLayout
          class="[&_th]:px-2.5! [&_th]:py-0.75! [&_td]:px-2.5! [&_td]:py-0.75! [&_tr]:h-7!"
          :table="playerListTable"
          :filtered="!!search.trim() || hasSelection(filters)"
          auto-height
          :loading="false"
          :show-pagination="false"
          :on-row-click="handlePlayerListRowClick"
          :row-details-label="(row) => userLookupLabel(row.original.ref.id, row.original.ref.displayName)"
        >
          <template #toolbar>
            <div v-if="currentInstanceUsersData.length || search || hasSelection(filters)" class="flex min-w-0 flex-wrap items-center gap-2">
              <ListFilters v-model="filters" :groups="filterGroups" :count="visiblePlayers.length" />
              <InputGroupField
                v-model="search"
                size="sm"
                clearable
                class="min-w-32 flex-1"
                :placeholder="t('filters.search_players')"
                :aria-label="t('filters.search_players')"
              />
            </div>
          </template>
        </DataTableLayout>
      </div>
    </div>
    <ChatboxBlacklistDialog
      :chatbox-blacklist-dialog="chatboxBlacklistDialog"
      @delete-chatbox-user-blacklist="deleteChatboxUserBlacklist"
      @update-open="setChatboxBlacklistOpen"
    />
  </div>
</template>

<script setup lang="ts">
import ImagePreviewButton from "@/components/ImagePreviewButton.vue";
import { computed, onActivated, onMounted, ref, watch } from "vue";
import { Apple, Home, Image, Monitor, Smartphone } from "lucide-vue-next";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import { useAppearanceSettingsStore } from "../../stores/settings/appearance";
import { useGalleryStore } from "../../stores/gallery";
import { useInstanceStore } from "../../stores/instance";
import { useLocationStore } from "../../stores/location";
import { usePhotonStore } from "../../stores/photon";
import { useUserStore } from "../../stores/user";
import { commaNumber } from "../../shared/utils/base/string";
import { formatDateFilter } from "../../coordinators/date-coordinator";
import ListFilters from "@/components/filters/ListFilters.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";
import { friendshipGroup, rankGroup, platformGroup, notesGroup, statusGroup, languageGroup, matchesPerson } from "@/shared/filters/people";
import { hasSelection, matchesChoice, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import Badge from "../../components/ui/badge/Badge.vue";
import DataTableLayout from "../../components/ui/data-table/DataTableLayout.vue";
import { createColumns, type PlayerListRow } from "./columns.tsx";
import { useVrcxVueTable } from "../../lib/table/use-vrcx-vue-table";
import { logFailure } from "../../stores/log-failure";
import type { InstanceUserEntry } from "../../stores/instance-types";

import ChatboxBlacklistDialog from "./dialogs/ChatboxBlacklistDialog.vue";
import Timer from "../../components/Timer.vue";
import { showUserDialog, lookupUser } from "../../coordinators/user-coordinator";
import { showWorldDialog } from "../../coordinators/world-coordinator";
import { userLookupLabel } from "@/shared/utils/user-lookup";

import PhotonEventTable from "./components/PhotonEventTable.vue";
import { useUserDisplay } from "../../composables/use-user-display";

const { randomUserColours } = storeToRefs(useAppearanceSettingsStore());
const { userImage } = useUserDisplay();
const photonStore = usePhotonStore();
const { photonLoggingEnabled, chatboxUserBlacklist } = storeToRefs(photonStore);
const { saveChatboxUserBlacklist } = photonStore;

const { lastLocation } = storeToRefs(useLocationStore());
const { currentInstanceLocation, currentInstanceWorld, currentInstanceUsersData } = storeToRefs(useInstanceStore());

const worldImageError = ref(false);

watch(
  () => currentInstanceWorld.value.ref.id,
  () => {
    worldImageError.value = false;
  }
);
const { getCurrentInstanceUserList } = useInstanceStore();
const { showFullscreenImageDialog } = useGalleryStore();
const { currentUser } = storeToRefs(useUserStore());

const { t } = useI18n();

const chatboxBlacklistDialog = ref({
  visible: false,
  loading: false,
});

function readFileAnalysisEntry(platform: string): object | undefined {
  const entry: unknown = currentInstanceWorld.value.fileAnalysis[platform];
  if (typeof entry !== "object" || entry === null) return undefined;
  return entry;
}

function readFileSize(platform: string): unknown {
  const entry = readFileAnalysisEntry(platform);
  if (!entry || !("_fileSize" in entry)) return undefined;
  return entry._fileSize;
}

function readFileCreatedAt(platform: string): string | undefined {
  const entry = readFileAnalysisEntry(platform);
  if (!entry || !("created_at" in entry)) return undefined;
  return typeof entry.created_at === "string" ? entry.created_at : undefined;
}

function showCurrentWorldImage() {
  const { imageUrl, thumbnailImageUrl } = currentInstanceWorld.value.ref;
  const source = imageUrl?.trim() ? imageUrl : thumbnailImageUrl;
  if (source) showFullscreenImageDialog(source, "");
}

function showCurrentWorldDialog() {
  const worldId = currentInstanceWorld.value.ref.id;
  if (worldId) showWorldDialog(worldId);
}

function setChatboxBlacklistOpen(isOpen: boolean) {
  chatboxBlacklistDialog.value.visible = isOpen;
}

function showChatboxBlacklistDialog() {
  const D = chatboxBlacklistDialog.value;
  D.visible = true;
}

function selectCurrentInstanceRow(row: InstanceUserEntry | null) {
  if (row === null) {
    return;
  }
  const userRef = row.ref;
  if (userRef.id) {
    showUserDialog(userRef.id);
  } else {
    void lookupUser({ displayName: userRef.displayName }).catch(logFailure("Failed to look up user:"));
  }
}

function deleteChatboxUserBlacklist(userId: string) {
  chatboxUserBlacklist.value.delete(userId);
  void saveChatboxUserBlacklist()
    .then(() => getCurrentInstanceUserList())
    .catch(logFailure("Failed to save chatbox user blacklist:"));
}

function addChatboxUserBlacklist(userId: string, displayName: string) {
  chatboxUserBlacklist.value.set(userId, displayName);
  void saveChatboxUserBlacklist()
    .then(() => getCurrentInstanceUserList())
    .catch(logFailure("Failed to save chatbox user blacklist:"));
}

function sortAlphabetically(a: string | undefined, b: string | undefined) {
  if (!a || !b) return 0;
  return a.toLowerCase().localeCompare(b.toLowerCase());
}

const search = ref("");
const filters = ref<FilterValues>({});
const filterGroups = computed<FilterGroup[]>(() => [
  friendshipGroup(t),
  platformGroup(t),
  rankGroup(t),
  statusGroup(t),
  languageGroup(
    t,
    currentInstanceUsersData.value.map((row) => row.ref)
  ),
  notesGroup(t),
  ...(photonLoggingEnabled.value || filters.value["role"]?.length
    ? [
        {
          key: "role",
          label: t("filters.role"),
          options: [
            { value: "isMaster", label: t("filters.master") },
            { value: "isModerator", label: t("filters.moderator") },
          ],
        },
      ]
    : []),
  {
    key: "moderation",
    label: t("nav_tooltip.moderation"),
    options: [
      { value: "isMuted", label: t("filters.muted") },
      { value: "isBlocked", label: t("filters.blocked") },
    ],
  },
]);
const visiblePlayers = computed(() => {
  const term = search.value.trim().toLocaleLowerCase();
  const selected = filters.value;
  if (!term && !Object.keys(selected).length) return currentInstanceUsersData.value;
  return currentInstanceUsersData.value.filter((row: PlayerListRow) => {
    if (term && ![row.displayName, row.ref.note, row.ref.$memo, row.groupOnNameplate].some((text) => text?.toLocaleLowerCase().includes(term))) return false;
    if (!matchesPerson(row.ref, selected) || !matchesChoice(selected, "friend", row.isFriend ? "yes" : "no")) return false;
    const roles = selected["role"];
    if (roles?.length && !roles.some((role) => (role === "isMaster" ? row.isMaster : row.isModerator))) return false;
    const moderation = selected["moderation"];
    return !moderation?.length || moderation.some((value) => (value === "isMuted" ? row.isMuted : row.isBlocked));
  });
});

const playerListColumns = computed(() =>
  createColumns({
    randomUserColours,
    chatboxUserBlacklist,
    onBlockChatbox: addChatboxUserBlacklist,
    onUnblockChatbox: deleteChatboxUserBlacklist,
    sortAlphabetically,
    userImage,
  })
);

const { table: playerListTable } = useVrcxVueTable<PlayerListRow>({
  persistKey: "playerList",
  get data() {
    return visiblePlayers.value;
  },
  columns: playerListColumns,
  enablePagination: false,
  getRowId: (row) => `${row.ref.id ?? ""}:${row.displayName}`,
});

watch(
  playerListColumns,
  (next) => {
    playerListTable.setOptions((prev) => ({
      ...prev,
      columns: next,
    }));
  },
  { immediate: true }
);

watch(
  photonLoggingEnabled,
  (isEnabled) => {
    const column = playerListTable.getColumn("photonId");
    if (!column) {
      return;
    }
    column.toggleVisibility(isEnabled);
  },
  { immediate: true }
);

const handlePlayerListRowClick = (row: { original: PlayerListRow } | undefined) => {
  selectCurrentInstanceRow(row?.original ?? null);
};

onMounted(() => {
  getCurrentInstanceUserList();
});

onActivated(() => {
  getCurrentInstanceUserList();
});
</script>
