<template>
  <div class="x-dialog-summary">
    <div class="rounded-xl bg-(--profile-card) overflow-hidden flex flex-col">
      <div class="relative aspect-16/7 sm:aspect-4/3">
        <DialogImagePreview :src="avatarDialog.ref.thumbnailImageUrl" :image-url="avatarDialog.ref.imageUrl" :alt="avatarDialog.ref.name || avatarDialog.id" />
      </div>
      <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 p-3">
        <div class="contents">
          <div class="col-start-1 row-start-1 overflow-hidden">
            <button
              type="button"
              class="min-h-6 max-w-full cursor-pointer text-left font-bold wrap-anywhere"
              :title="`${t('common.actions.copy')} ${avatarDialog.ref.name || avatarDialog.id}`"
              @click="copyToClipboard(avatarDialog.ref.name || avatarDialog.id)"
            >
              {{ avatarDialog.ref.name || avatarDialog.id }}
            </button>
          </div>
          <div class="col-start-1 row-start-2 min-w-0">
            <button
              type="button"
              class="x-text-link x-grey font-mono text-xs"
              :disabled="!avatarDialog.ref.authorId"
              :title="avatarDialog.ref.authorName || avatarDialog.ref.authorId"
              @click="showUserDialog(avatarDialog.ref.authorId)"
            >
              {{ avatarDialog.ref.authorName || avatarDialog.ref.authorId }}
            </button>
          </div>
          <AvatarDialogBadges />
        </div>
        <AvatarDialogActions @command="$emit('command', $event)" />
      </div>
    </div>

    <div class="rounded-xl bg-(--profile-card) p-3 mt-2.5">
      <div class="text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-2 pb-2 border-b border-border">
        {{ t("dialog.avatar.info.header") }}
      </div>
      <div class="flex flex-col gap-1.5">
        <TooltipWrapper side="right" :content="formatDateFilter(avatarDialog.ref.created_at, 'long')" :disabled="!avatarDialog.ref.created_at">
          <div class="flex justify-between items-start gap-2 text-xs">
            <span class="text-muted-foreground shrink-0">{{ t("dialog.avatar.info.created_at") }}</span>
            <span class="text-right text-muted-foreground">{{ timeAgo(avatarDialog.ref.created_at) }}</span>
          </div>
        </TooltipWrapper>
        <TooltipWrapper side="right" :content="formatDateFilter(avatarDialog.ref.updated_at, 'long')" :disabled="!avatarDialog.ref.updated_at">
          <div class="flex justify-between items-start gap-2 text-xs">
            <span class="text-muted-foreground shrink-0">{{ t("dialog.avatar.info.last_updated") }}</span>
            <span class="text-right text-muted-foreground">{{ timeAgo(avatarDialog.ref.updated_at) }}</span>
          </div>
        </TooltipWrapper>
        <TooltipWrapper
          v-if="avatarDialog.ref.major_updated_at && avatarDialog.ref.major_updated_at !== avatarDialog.ref.updated_at"
          side="right"
          :content="formatDateFilter(avatarDialog.ref.major_updated_at, 'long')"
        >
          <div class="flex justify-between items-start gap-2 text-xs">
            <span class="text-muted-foreground shrink-0">{{ t("dialog.avatar.info.major_updated") }}</span>
            <span class="text-right text-muted-foreground">{{ timeAgo(avatarDialog.ref.major_updated_at) }}</span>
          </div>
        </TooltipWrapper>
        <TooltipWrapper side="right" :content="avatarTags" :disabled="!avatarTags">
          <div class="flex items-start justify-between gap-2 text-xs">
            <span class="text-muted-foreground shrink-0">{{ t("dialog.avatar.info.tags") }}</span>
            <span class="max-w-30 truncate text-right text-muted-foreground">
              {{ avatarTags || "\u2014" }}
            </span>
          </div>
        </TooltipWrapper>
        <div class="flex justify-between items-start gap-2 text-xs">
          <span class="text-muted-foreground shrink-0">{{ t("dialog.avatar.info.version") }}</span>
          <span class="text-right text-muted-foreground">{{ avatarDialog.ref.version || "\u2014" }}</span>
        </div>
        <TooltipWrapper side="right" :content="avatarDialogPlatform" :disabled="!avatarDialogPlatform">
          <div class="flex items-start justify-between gap-2 text-xs">
            <span class="text-muted-foreground shrink-0">{{ t("dialog.avatar.info.platform") }}</span>
            <span class="block max-w-25 truncate whitespace-nowrap text-right text-muted-foreground">
              {{ avatarDialogPlatform || "\u2014" }}
            </span>
          </div>
        </TooltipWrapper>
        <div class="flex justify-between items-center gap-2 text-xs">
          <span class="text-muted-foreground">{{ t("dialog.avatar.info.id") }}</span>
          <Button
            class="-mr-1.5 h-5 gap-1 px-1.5 text-xs font-normal text-muted-foreground has-[>svg]:px-1.5"
            size="sm"
            variant="ghost"
            @click="copyAvatarId(avatarDialog.id)"
          >
            <Copy class="size-3" />
            {{ t("dialog.avatar.info.copy_id") }}
          </Button>
        </div>
      </div>
    </div>

    <div class="rounded-xl bg-(--profile-card) p-3 mt-2.5">
      <div class="flex items-center mb-2 pb-2 border-b border-muted-foreground/20">
        <span class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          {{ t("dialog.user.info.vrcx_info") }}
          <TooltipWrapper side="right" :content="t('dialog.user.info.vrcx_info_tooltip')">
            <Info class="h-3 w-3 shrink-0" />
          </TooltipWrapper>
        </span>
      </div>
      <div class="flex justify-between items-start gap-2 text-xs">
        <span class="text-muted-foreground shrink-0">{{ t("dialog.avatar.info.time_spent") }}</span>
        <span class="text-right text-muted-foreground">
          {{ avatarDialog.timeSpent ? timeToText(avatarDialog.timeSpent) : "\u2014" }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Copy, Info } from "lucide-vue-next";
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";
import Button from "@/components/ui/button/Button.vue";
import AvatarDialogBadges from "./AvatarDialogBadges.vue";
import AvatarDialogActions from "./AvatarDialogActions.vue";
import { useAuthStore } from "../../../stores/auth";
import { useAvatarStore } from "../../../stores/avatar";
import DialogImagePreview from "../DialogImagePreview.vue";
import { compareUnityVersion } from "../../../shared/utils/avatar";
import { copyToClipboard } from "../../../shared/utils/app-actions";
import { formatDateFilter } from "../../../coordinators/date-coordinator";
import { timeAgo, timeToText } from "../../../shared/utils/base/format";
import { showUserDialog } from "../../../coordinators/user-coordinator";

defineEmits<{ command: [command: string] }>();

const { avatarDialog } = storeToRefs(useAvatarStore());
const authStore = useAuthStore();
const { t } = useI18n();

const avatarTags = computed(() => {
  return avatarDialog.value.ref.tags
    ?.filter((tag) => tag.startsWith("author_tag_"))
    .map((tag) => tag.replace("author_tag_", ""))
    .join(", ");
});

const avatarDialogPlatform = computed(() => {
  const { ref } = avatarDialog.value;
  const platforms: string[] = [];
  if (ref.unityPackages) {
    for (const unityPackage of ref.unityPackages) {
      if (unityPackage.variant && unityPackage.variant !== "standard" && unityPackage.variant !== "security") {
        continue;
      }
      if (!compareUnityVersion(unityPackage.unitySortNumber, authStore.cachedConfig.sdkUnityVersion)) {
        continue;
      }
      let platform = "PC";
      if (unityPackage.platform === "standalonewindows") {
        platform = "PC";
      } else if (unityPackage.platform === "android") {
        platform = "Android";
      } else if (unityPackage.platform) {
        platform = unityPackage.platform;
      }
      const platformWithVersion = `${platform}/${unityPackage.unityVersion}`;
      if (platforms.includes(platformWithVersion)) {
        continue;
      }
      platforms.unshift(platformWithVersion);
    }
  }
  return platforms.join("\n");
});

function copyAvatarId(id: string) {
  copyToClipboard(id);
}
</script>
