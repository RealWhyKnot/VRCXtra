<template>
  <div class="screenshot-metadata-page @container/shots x-container flex flex-col overflow-hidden">
    <div class="flex items-center gap-2">
      <Button variant="ghost" size="sm" @click="goBack">
        <ArrowLeft />
        {{ t("nav_tooltip.tools") }}
      </Button>
      <h1 class="header min-w-0 text-pretty leading-5 wrap-anywhere">{{ t("view.tools.pictures.screenshot") }}</h1>
    </div>

    <div class="flex items-center gap-2 my-2 flex-wrap">
      <Button size="sm" variant="outline" @click="getAndDisplayScreenshotFromFile">
        <FolderSearch />
        {{ t("dialog.screenshot_metadata.browse") }}
      </Button>
      <Button size="sm" variant="outline" @click="getAndDisplayLastScreenshot">
        <ImageIcon />
        {{ t("dialog.screenshot_metadata.last_screenshot") }}
      </Button>
      <Button
        v-if="searchViewMode === 'detail' && screenshotMetadataDialog.metadata.filePath && !screenshotMetadataDialog.loading"
        size="sm"
        variant="outline"
        @click="openImageFolder(screenshotMetadataDialog.metadata.filePath)"
      >
        <FolderOpen />
        {{ t("dialog.screenshot_metadata.open_folder") }}
        <ArrowUpRight class="size-3.5 text-muted-foreground" aria-hidden="true" />
      </Button>
      <div class="ml-auto flex min-w-0 flex-1 basis-[18rem] items-center justify-end gap-2">
        <InputGroupSearch
          :model-value="screenshotMetadataDialog.search"
          :placeholder="t('dialog.screenshot_metadata.search_placeholder')"
          :aria-label="t('dialog.screenshot_metadata.search_placeholder')"
          size="sm"
          class="min-w-0 flex-1 max-w-[20rem]"
          @update:model-value="updateSearch"
        />
        <Select :model-value="screenshotMetadataDialog.searchType" @update:model-value="handleSearchTypeChange">
          <SelectTrigger
            size="sm"
            class="max-w-[58%] @max-[24rem]/shots:gap-1 @max-[24rem]/shots:px-2 @max-[24rem]/shots:text-[13px]"
            :aria-label="t('dialog.screenshot_metadata.search_type_placeholder')"
            :title="searchTypeLabel"
          >
            <SelectValue>{{ searchTypeLabel }}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem v-for="type in screenshotMetadataDialog.searchTypes" :key="type" :value="type">
                {{ t(screenshotMetadataSearchTypeLabels.get(type) ?? type) }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <span v-if="searchViewMode === 'table' && searchResultsData.length" class="whitespace-pre-wrap text-xs">{{
        t("dialog.screenshot_metadata.result_count", { count: searchResultsData.length })
      }}</span>
      <span v-if="searchViewMode === 'table' && failedCount" role="status" class="text-xs text-muted-foreground"
        >{{ t("filters.load_failed") }} ({{ failedCount }})</span
      >
    </div>

    <div
      v-if="screenshotMetadataDialog.loading && !searchResultsData.length && screenshotMetadataDialog.search.trim().length >= 3"
      class="grid flex-1 place-items-center"
    >
      <Spinner />
    </div>
    <ScreenshotSearchTable
      v-else-if="searchViewMode === 'table'"
      ref="resultsTable"
      :rows="sortedSearchResults"
      :sort="searchSort"
      :has-match-column="searchHasMatchColumn"
      :selected-file-path="selectedSearchFilePath"
      @sort="toggleSearchSort"
      @select="selectSearchResult"
    />

    <div v-else class="flex min-h-0 flex-1 flex-col gap-2" :aria-busy="screenshotMetadataDialog.loading">
      <div v-if="searchResultsData.length" ref="detailsBar" class="flex shrink-0 items-center justify-between gap-2">
        <Button variant="ghost" size="sm" class="min-w-0 shrink" @click="backToResults">
          <ArrowLeft class="size-3.5" />
          <span class="truncate">{{ t("dialog.screenshot_metadata.back_to_results", { count: searchResultsData.length }) }}</span>
        </Button>
        <span v-if="searchIndex >= 0" class="shrink-0 text-xs tabular-nums text-muted-foreground" aria-live="polite">
          {{ searchIndex + 1 }} / {{ searchResultsData.length }}
        </span>
      </div>
      <div
        class="grid min-h-0 flex-1 auto-rows-max grid-cols-[minmax(0,1fr)] content-start gap-3 overflow-y-auto @min-[44rem]/shots:grid-cols-[minmax(0,1fr)_20rem] @min-[44rem]/shots:grid-rows-[minmax(0,1fr)]"
      >
        <div class="flex min-h-0 min-w-0 flex-col items-center" @dragover.prevent @dragenter.prevent @drop="handleDrop">
          <div
            class="relative flex h-[clamp(9rem,33vh,22rem)] min-h-0 w-full items-center justify-center rounded-md bg-muted/40 @min-[44rem]/shots:h-auto @min-[44rem]/shots:flex-1"
          >
            <template v-if="screenshotMetadataDialog.metadata.filePath">
              <ImagePreviewButton
                class="size-full min-h-0 min-w-0"
                :label="screenshotMetadataDialog.metadata.fileName || t('dialog.screenshot_metadata.header')"
                :disabled="screenshotMetadataDialog.loading"
                @click="showMetadataImageFullscreen(screenshotMetadataDialog.metadata.filePath)"
              >
                <img class="size-full object-contain" :src="screenshotMetadataDialog.metadata.filePath" alt="" />
              </ImagePreviewButton>
              <Button
                v-if="previous"
                variant="outline"
                size="icon-sm"
                class="absolute left-2 rounded-full bg-background/85"
                :aria-label="t('table.pagination.previous')"
                :disabled="screenshotMetadataDialog.loading"
                @click="openFile(previous)"
              >
                <ChevronLeft />
              </Button>
              <Button
                v-if="next"
                variant="outline"
                size="icon-sm"
                class="absolute right-2 rounded-full bg-background/85"
                :aria-label="t('table.pagination.next')"
                :disabled="screenshotMetadataDialog.loading"
                @click="openFile(next)"
              >
                <ChevronRight />
              </Button>
            </template>
            <span v-else-if="!screenshotMetadataDialog.loading" class="px-3 text-center text-sm text-muted-foreground" role="status">{{
              screenshotMetadataDialog.metadata.error || t("dialog.screenshot_metadata.drag")
            }}</span>
            <Spinner v-if="screenshotMetadataDialog.loading" class="absolute" />
          </div>
          <PreviousNext
            v-if="previous || next"
            :prev-disabled="!previous || screenshotMetadataDialog.loading"
            :next-disabled="!next || screenshotMetadataDialog.loading"
            :fullscreen="isPreviewOpen(screenshotMetadataDialog.metadata.filePath)"
            @prev="openFile(previous)"
            @next="openFile(next)"
          />
        </div>
        <div
          v-if="screenshotMetadataDialog.metadata.filePath"
          class="min-w-0 pr-1 wrap-anywhere @min-[44rem]/shots:overflow-y-auto"
          :inert="screenshotMetadataDialog.loading"
        >
          <template v-if="screenshotMetadataDialog.metadata.error">
            <pre class="whitespace-pre-wrap text-xs" v-text="screenshotMetadataDialog.metadata.error"></pre>
          </template>
          <template v-else>
            <div v-if="screenshotMetadataDialog.metadata.world || screenshotMetadataDialog.metadata.author" class="pb-4">
              <h4 class="text-[11px] font-medium uppercase tracking-[0.08em] mb-1.5 text-muted-foreground">
                {{ t("dialog.screenshot_metadata.section_location") }}
              </h4>
              <Location
                v-if="screenshotMetadataDialog.metadata.world"
                :location="screenshotMetadataDialog.metadata.world.instanceId"
                :hint="screenshotMetadataDialog.metadata.world.name"
              />
              <div v-if="screenshotMetadataDialog.metadata.author" class="flex items-center gap-1 text-muted-foreground">
                <Camera class="size-3.5 shrink-0" />
                <UserLookupLink :user-id="screenshotMetadataDialog.metadata.author.id" :display-name="screenshotMetadataDialog.metadata.author.displayName" />
              </div>
            </div>

            <div v-if="screenshotMetadataDialog.metadata.players?.length" class="border-t pt-4 pb-4">
              <h4 class="text-[11px] font-medium uppercase tracking-[0.08em] mb-1.5 text-muted-foreground">
                {{ t("dialog.screenshot_metadata.section_players") }} ({{ screenshotMetadataDialog.metadata.players.length }})
              </h4>
              <div class="flex flex-wrap gap-1 max-h-[180px] overflow-y-auto">
                <UserLookupLink
                  v-for="(user, index) in screenshotMetadataDialog.metadata.players"
                  :key="index"
                  class="bg-accent px-2 py-0.5 text-xs leading-5"
                  :user-id="user.id"
                  :display-name="user.displayName"
                />
              </div>
            </div>

            <div class="border-t pt-4 pb-4">
              <h4 class="text-[11px] font-medium uppercase tracking-[0.08em] mb-1.5 text-muted-foreground">
                {{ t("dialog.screenshot_metadata.section_file_info") }}
              </h4>
              <span v-if="screenshotMetadataDialog.metadata.dateTime !== undefined" class="text-sm">{{
                formatDateFilter(new Date(screenshotMetadataDialog.metadata.dateTime).toISOString(), "long")
              }}</span>
              <br />
              <span class="text-xs text-muted-foreground">
                <span v-if="screenshotMetadataDialog.metadata.fileResolution" v-text="screenshotMetadataDialog.metadata.fileResolution"></span>
                <span v-if="screenshotMetadataDialog.metadata.fileResolution && screenshotMetadataDialog.metadata.fileSize"> · </span>
                <span v-if="screenshotMetadataDialog.metadata.fileSize">{{ screenshotMetadataDialog.metadata.fileSize }}</span>
              </span>
              <br />
              <span class="text-xs text-muted-foreground" v-text="screenshotMetadataDialog.metadata.fileName"></span>
            </div>

            <div v-if="screenshotMetadataDialog.metadata.note" class="border-t pt-4 pb-4">
              <h4 class="text-[11px] font-medium uppercase tracking-[0.08em] mb-1.5 text-muted-foreground">
                {{ t("dialog.screenshot_metadata.section_note") }}
              </h4>
              <span class="text-sm text-muted-foreground" v-text="screenshotMetadataDialog.metadata.note"></span>
            </div>

            <div v-if="screenshotMetadataDialog.metadata.filePath" class="border-t pt-4 pb-4">
              <h4 class="text-[11px] font-medium uppercase tracking-[0.08em] mb-1.5 text-muted-foreground">
                {{ t("dialog.screenshot_metadata.section_actions") }}
              </h4>
              <div class="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" @click="copyImageToClipboard(screenshotMetadataDialog.metadata.filePath)">
                  <Copy />
                  {{ t("dialog.screenshot_metadata.copy_image") }}
                </Button>
                <Button
                  v-if="isLocalUserVrcPlusSupporter"
                  :disabled="screenshotMetadataDialog.isUploading"
                  size="sm"
                  variant="outline"
                  @click="uploadScreenshotToGallery"
                >
                  <Upload />
                  {{ t("dialog.screenshot_metadata.upload") }}
                </Button>
                <Button
                  v-if="screenshotMetadataDialog.metadata.filePath"
                  size="sm"
                  variant="destructive"
                  @click="deleteMetadata(screenshotMetadataDialog.metadata.filePath)"
                >
                  <Trash2 />
                  {{ t("dialog.screenshot_metadata.delete_metadata") }}
                </Button>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import Location from "@/components/Location.vue";
import type { AcceptableValue } from "reka-ui";
import { isLinuxHost } from "@/shared/constants/platform";
import Select from "@/components/ui/select/Select.vue";
import SelectContent from "@/components/ui/select/SelectContent.vue";
import SelectGroup from "@/components/ui/select/SelectGroup.vue";
import SelectItem from "@/components/ui/select/SelectItem.vue";
import SelectTrigger from "@/components/ui/select/SelectTrigger.vue";
import SelectValue from "@/components/ui/select/SelectValue.vue";
import { onMounted, reactive, computed, nextTick, useTemplateRef, watch } from "vue";
import { useGalleryStore } from "@/stores/gallery";
import { useUserStore } from "@/stores/user";
import { useVrcxStore } from "@/stores/vrcx";
import { ArrowLeft, ArrowUpRight, Camera, ChevronLeft, ChevronRight, Copy, FolderOpen, FolderSearch, ImageIcon, Trash2, Upload } from "lucide-vue-next";
import UserLookupLink from "@/components/UserLookupLink.vue";
import ImagePreviewButton from "@/components/ImagePreviewButton.vue";
import PreviousNext from "@/components/PreviousNext.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import Button from "@/components/ui/button/Button.vue";
import InputGroupSearch from "@/components/ui/input-group/InputGroupSearch.vue";
import ScreenshotSearchTable from "./components/ScreenshotSearchTable.vue";
import { useScreenshotNavigation } from "./composables/use-screenshot-navigation";
import type { ScreenshotDialogState } from "./composables/screenshot-metadata-parse";

import { formatDateFilter } from "@/coordinators/date-coordinator";
import { storeToRefs } from "pinia";
import { toast } from "vue-sonner";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { vrcPlusImageRequest } from "@/api/vrc-plus-image";

function logError(error: unknown) {
  console.error(error);
}

const router = useRouter();
const { t } = useI18n();

const { showFullscreenImageDialog, handleGalleryImageAdd } = useGalleryStore();
const { currentlyDroppingFile } = storeToRefs(useVrcxStore());
const { isLocalUserVrcPlusSupporter } = storeToRefs(useUserStore());
const { fullscreenImageDialog } = storeToRefs(useGalleryStore());

const screenshotMetadataDialog = reactive<ScreenshotDialogState>({
  loading: false,
  search: "",
  searchType: "Player Name",
  searchTypes: ["Player Name", "Player ID", "World Name", "World ID"],
  metadata: {},
  isUploading: false,
});

const screenshotMetadataSearchTypeLabels = new Map<string, string>([
  ["Player Name", "dialog.screenshot_metadata.search_types.player_name"],
  ["Player ID", "dialog.screenshot_metadata.search_types.player_id"],
  ["World Name", "dialog.screenshot_metadata.search_types.world_name"],
  ["World ID", "dialog.screenshot_metadata.search_types.world_id"],
]);

const searchTypeLabel = computed(() =>
  t(screenshotMetadataSearchTypeLabels.get(screenshotMetadataDialog.searchType) ?? "dialog.screenshot_metadata.search_type_placeholder")
);
const detailsBar = useTemplateRef<HTMLDivElement>("detailsBar");
const resultsTable = useTemplateRef<InstanceType<typeof ScreenshotSearchTable>>("resultsTable");
const {
  searchViewMode,
  searchResultsData,
  searchSort,
  sortedSearchResults,
  selectedSearchFilePath,
  searchIndex,
  failedCount,
  toggleSearchSort,
  previous,
  next,
  openFile,
  updateSearch,
} = useScreenshotNavigation(screenshotMetadataDialog);

function isPreviewOpen(path: string | undefined) {
  return Boolean(path && fullscreenImageDialog.value.visible && fullscreenImageDialog.value.imageUrl === path);
}

watch(
  () => screenshotMetadataDialog.metadata.filePath,
  (path, previousPath) => {
    if (path && isPreviewOpen(previousPath) && router.currentRoute.value.name === "screenshot-metadata") showMetadataImageFullscreen(path);
  }
);
const searchHasMatchColumn = computed(() => ["Player Name", "Player ID"].includes(screenshotMetadataDialog.searchType));

function handleSearchTypeChange(value: AcceptableValue) {
  if (typeof value !== "string" || !screenshotMetadataDialog.searchTypes.includes(value)) return;
  screenshotMetadataDialog.searchType = value;
  if (!searchHasMatchColumn.value && searchSort.key === "match") toggleSearchSort("dateTime");
  updateSearch(screenshotMetadataDialog.search);
}

async function selectSearchResult(index: number) {
  const wasKeyboard = document.activeElement?.matches("button:focus-visible");
  await openFile(sortedSearchResults.value[index]?.filePath);
  if (wasKeyboard && document.activeElement === document.body) detailsBar.value?.querySelector("button")?.focus();
}

async function backToResults() {
  searchViewMode.value = "table";
  await nextTick();
  resultsTable.value?.focusSelected();
}

function showMetadataImageFullscreen(path: string) {
  showFullscreenImageDialog(path, "");
}

onMounted(getAndDisplayLastScreenshot);

function goBack() {
  void router.push({ name: "tools" }).catch(logError);
}

function handleDrop(event: DragEvent) {
  if (currentlyDroppingFile.value === null) {
    return;
  }
  void openFile(currentlyDroppingFile.value, true).catch(logError);
  event.preventDefault();
}

async function getAndDisplayScreenshotFromFile() {
  let filePath: string;

  if (isLinuxHost()) {
    filePath = await window.electron.openFileDialog();
  } else {
    filePath = await window.AppApi.OpenFileSelectorDialog(await window.AppApi.GetVRChatPhotosLocation(), ".png", "PNG Files (*.png)|*.png");
  }

  if (filePath) await openFile(filePath, true);
}

function getAndDisplayLastScreenshot() {
  void openFile(window.AppApi.GetLastScreenshot(), true).catch(logError);
}

function copyImageToClipboard(path: string | undefined) {
  if (!path) {
    return;
  }
  void window.AppApi.CopyImageToClipboard(path)
    .then(() => {
      toast.success(t("message.image.copied_to_clipboard"));
    })
    .catch(logError);
}

function openImageFolder(path: string | undefined) {
  if (!path) {
    return;
  }
  void window.AppApi.OpenFolderAndSelectItem(path)
    .then(() => {
      toast.success(t("message.file.folder_opened"));
    })
    .catch(logError);
}

function deleteMetadata(path: string | undefined) {
  if (!path) {
    return;
  }
  void window.AppApi.DeleteScreenshotMetadata(path)
    .then((isDeleted) => {
      if (!isDeleted) {
        toast.error(t("message.screenshot_metadata.delete_failed"));
        return;
      }
      toast.success(t("message.screenshot_metadata.deleted"));
      if (path === screenshotMetadataDialog.metadata.filePath && !screenshotMetadataDialog.loading && searchViewMode.value === "detail")
        void openFile(path).catch(logError);
    })
    .catch(logError);
}

async function uploadScreenshotToGallery() {
  const D = screenshotMetadataDialog;
  const filePath = D.metadata.filePath;
  if (!filePath || D.isUploading) {
    return;
  }
  if (Number(D.metadata.fileSizeBytes) > 10000000) {
    toast.error(t("message.file.too_large"));
    return;
  }
  D.isUploading = true;
  try {
    const base64Body = await window.AppApi.GetScreenshotBase64(filePath);
    if (!base64Body) {
      toast.error(t("message.gallery.failed"));
      return;
    }
    const args = await vrcPlusImageRequest.uploadGalleryImage(base64Body);
    handleGalleryImageAdd(args);
    toast.success(t("message.gallery.uploaded"));
  } catch (err: unknown) {
    toast.error(t("message.gallery.failed"));
    console.error(err);
  } finally {
    D.isUploading = false;
  }
}
</script>
