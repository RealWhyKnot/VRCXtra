<template>
  <HoverCard :open="hoverOpen" :open-delay="700" :close-delay="100" @update:open="handleHoverOpen">
    <HoverCardTrigger as="div">
      <ContextMenu @update:open="handleContextMenuOpen">
        <ContextMenuTrigger as="div">
          <Card
            class="avatar-card @container x-hover-card flex flex-col gap-0 p-0 cursor-pointer overflow-hidden rounded-lg relative hover:bg-accent hover:shadow-sm"
            :class="isActive ? 'x-highlight-ring' : 'border border-border/50'"
          >
            <div class="w-full aspect-5/2 overflow-hidden bg-muted relative">
              <img
                v-if="avatar.thumbnailImageUrl && !imageLoadError"
                :src="avatar.thumbnailImageUrl"
                :alt="avatar.name"
                loading="lazy"
                decoding="async"
                fetchpriority="low"
                class="w-full h-full object-cover block"
                @error="imageLoadError = true"
              />
              <div v-else class="w-full h-full grid place-items-center">
                <ImageIcon class="size-6 text-muted-foreground" />
              </div>

              <div v-if="platformInfo.isQuest || platformInfo.isIos" class="absolute top-1 right-1 flex -space-x-1">
                <span v-if="platformInfo.isPC" class="size-2.5 rounded-full border opacity-70 bg-platform-pc" />
                <span v-if="platformInfo.isQuest" class="size-2.5 rounded-full border opacity-70 bg-platform-quest" />
                <span v-if="platformInfo.isIos" class="size-2.5 rounded-full border opacity-70 bg-platform-ios" />
              </div>
            </div>
            <div
              class="min-h-0 flex flex-col gap-0.5 p-[var(--card-padding)]"
              :style="{ '--card-padding': `${Math.round(6 * cardScale)}px ${Math.round(8 * cardScale)}px` }"
            >
              <div class="flex min-w-0 items-center gap-1 @max-[100px]:flex-col">
                <button
                  type="button"
                  class="avatar-card-wrapper flex min-h-[2.75em] min-w-0 flex-1 cursor-pointer items-center self-stretch text-left font-medium leading-snug outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring [font-size:var(--card-name-size)]"
                  :style="{ '--card-name-size': `${Math.max(12, Math.round(18 * cardScale))}px` }"
                  :aria-label="avatar.name || avatar.id"
                  aria-haspopup="dialog"
                  :title="t('common.actions.view_details')"
                  @click="emit('click')"
                >
                  <span class="x-link line-clamp-2 wrap-anywhere">{{ avatar.name || avatar.id }}</span>
                </button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  class="relative h-6 max-w-[48%] gap-1 px-1.5 text-xs has-[>svg]:px-1.5 disabled:pointer-events-auto! disabled:cursor-default disabled:border-transparent disabled:bg-transparent disabled:text-muted-foreground @max-[100px]:w-full @max-[100px]:max-w-full"
                  :disabled="isActive"
                  :title="wearLabel"
                  :aria-label="`${wearLabel} ${avatar.name || avatar.id}`"
                  :aria-haspopup="isActive ? undefined : 'dialog'"
                  @click="emit('context-action', 'wear', avatar)"
                >
                  <Check v-if="isActive" class="size-3.5 shrink-0" aria-hidden="true" />
                  <Shirt v-else class="hidden size-3.5 shrink-0 @[180px]:block" aria-hidden="true" />
                  <span class="truncate">{{ wearLabel }}</span>
                </Button>
              </div>
              <div
                v-if="avatar.$tags?.length"
                class="flex gap-0.5 overflow-hidden flex-nowrap max-h-[var(--tag-row-max-height)]"
                :style="{ '--tag-row-max-height': `${Math.max(14, Math.round(22 * cardScale))}px` }"
              >
                <Badge
                  v-for="tagEntry in avatar.$tags"
                  :key="tagEntry.tag"
                  variant="outline"
                  class="shrink-0 px-1 py-0 rounded-sm leading-tight text-(length:--tag-size) border-(--tag-border) text-(--tag-text)"
                  :style="{
                    '--tag-size': `${Math.max(10, Math.round(14 * cardScale))}px`,
                    '--tag-border': getAvatarTagColor(tagEntry.tag).bg,
                    '--tag-text': getAvatarTagColor(tagEntry.tag).text,
                  }"
                >
                  {{ tagEntry.tag }}
                </Badge>
              </div>
            </div>
          </Card>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem @click="emit('context-action', 'details', avatar)">
            <Eye class="size-4" />
            {{ t("dialog.avatar.actions.view_details") }}
          </ContextMenuItem>
          <ContextMenuItem :disabled="isActive" @click="emit('context-action', 'wear', avatar)">
            <Check class="size-4" />
            {{ t("view.favorite.select_avatar_tooltip") }}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem @click="emit('context-action', 'manageTags', avatar)">
            <Tag class="size-4" />
            {{ t("dialog.avatar.actions.manage_tags") }}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem @click="emit('context-action', avatar.releaseStatus === 'public' ? 'makePrivate' : 'makePublic', avatar)">
            <User class="size-4" />
            {{ avatar.releaseStatus === "public" ? t("dialog.avatar.actions.make_private") : t("dialog.avatar.actions.make_public") }}
          </ContextMenuItem>
          <ContextMenuItem @click="emit('context-action', 'rename', avatar)">
            <Pencil class="size-4" />
            {{ t("dialog.avatar.actions.rename") }}
          </ContextMenuItem>
          <ContextMenuItem @click="emit('context-action', 'changeDescription', avatar)">
            <Pencil class="size-4" />
            {{ t("dialog.avatar.actions.change_description") }}
          </ContextMenuItem>
          <ContextMenuItem @click="emit('context-action', 'changeTags', avatar)">
            <Pencil class="size-4" />
            {{ t("dialog.avatar.actions.change_content_tags") }}
          </ContextMenuItem>
          <ContextMenuItem @click="emit('context-action', 'changeStyles', avatar)">
            <Pencil class="size-4" />
            {{ t("dialog.avatar.actions.change_styles_author_tags") }}
          </ContextMenuItem>
          <ContextMenuItem @click="emit('context-action', 'changeImage', avatar)">
            <ImageIcon class="size-4" />
            {{ t("dialog.avatar.actions.change_image") }}
          </ContextMenuItem>
          <ContextMenuItem @click="emit('context-action', 'createImpostor', avatar)">
            <RefreshCw class="size-4" />
            {{ t("dialog.avatar.actions.create_impostor") }}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </HoverCardTrigger>
    <HoverCardContent class="w-80 p-3 text-sm" side="right" :side-offset="8" align="start">
      <div class="flex flex-col gap-2">
        <div class="flex items-start gap-1">
          <div class="font-medium text-base truncate flex-1 min-w-0">{{ avatar.name }}</div>
          <Button
            size="icon-sm"
            variant="ghost"
            class="shrink-0 size-6 rounded-full"
            :aria-label="t('common.actions.view_details')"
            aria-haspopup="dialog"
            @click="emit('context-action', 'details', avatar)"
          >
            <Eye class="size-3" />
          </Button>
        </div>

        <div v-if="avatar.$tags?.length" class="flex flex-wrap gap-1">
          <Badge
            v-for="tagEntry in avatar.$tags"
            :key="tagEntry.tag"
            variant="outline"
            class="text-xs px-1.5 py-0 border-(--tag-border) text-(--tag-text)"
            :style="{
              '--tag-border': getAvatarTagColor(tagEntry.tag).bg,
              '--tag-text': getAvatarTagColor(tagEntry.tag).text,
            }"
          >
            {{ tagEntry.tag }}
          </Badge>
        </div>

        <Separator />

        <div class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <span class="text-muted-foreground">{{ t("dialog.avatar.info.visibility") }}</span>
          <span>
            <Badge variant="outline" class="text-xs px-1.5 py-0">
              {{ avatar.releaseStatus === "public" ? t("dialog.avatar.tags.public") : t("dialog.avatar.tags.private") }}
            </Badge>
          </span>

          <span class="text-muted-foreground">{{ t("dialog.avatar.info.platform") }}</span>
          <div class="flex items-center gap-1">
            <Badge v-if="platformInfo.isPC" class="text-platform-pc border-platform-pc!" variant="outline">
              <Monitor class="h-3 w-3" />
            </Badge>
            <Badge v-if="platformInfo.isQuest" class="text-platform-quest border-platform-quest!" variant="outline">
              <Smartphone class="h-3 w-3" />
            </Badge>
            <Badge v-if="platformInfo.isIos" class="text-platform-ios border-platform-ios" variant="outline">
              <Apple class="h-3 w-3" />
            </Badge>
          </div>

          <template v-if="pcPerf">
            <span class="text-muted-foreground">{{ t("dialog.avatar.info.pc_performance") }}</span>
            <span>{{ pcPerf }}</span>
          </template>

          <template v-if="androidPerf">
            <span class="text-muted-foreground">{{ t("dialog.avatar.info.android_performance") }}</span>
            <span>{{ androidPerf }}</span>
          </template>

          <template v-if="iosPerf">
            <span class="text-muted-foreground">{{ t("dialog.avatar.info.ios_performance") }}</span>
            <span>{{ iosPerf }}</span>
          </template>

          <span class="text-muted-foreground">{{ t("dialog.avatar.info.version") }}</span>
          <span>{{ avatar.version ?? "-" }}</span>

          <template v-if="avatar.$timeSpent">
            <span class="text-muted-foreground">{{ t("dialog.avatar.info.time_spent") }}</span>
            <span>{{ timeToText(avatar.$timeSpent) }}</span>
          </template>

          <span class="text-muted-foreground">{{ t("dialog.avatar.info.last_updated") }}</span>
          <span>{{ formatDateFilter(avatar.updated_at, "long") }}</span>

          <span class="text-muted-foreground">{{ t("dialog.avatar.info.created_at") }}</span>
          <span>{{ formatDateFilter(avatar.created_at, "long") }}</span>
        </div>
      </div>
    </HoverCardContent>
  </HoverCard>
</template>

<script setup lang="ts">
import { Apple, Check, Eye, Image as ImageIcon, Monitor, Pencil, RefreshCw, Shirt, Smartphone, Tag, User } from "lucide-vue-next";
import ContextMenu from "@/components/ui/context-menu/ContextMenu.vue";
import ContextMenuContent from "@/components/ui/context-menu/ContextMenuContent.vue";
import ContextMenuItem from "@/components/ui/context-menu/ContextMenuItem.vue";
import ContextMenuSeparator from "@/components/ui/context-menu/ContextMenuSeparator.vue";
import ContextMenuTrigger from "@/components/ui/context-menu/ContextMenuTrigger.vue";
import { formatDateFilter } from "@/coordinators/date-coordinator";
import { getAvailablePlatforms } from "@/shared/utils/platform-utils";
import { getPlatformInfo } from "@/shared/utils/avatar";
import { timeToText } from "@/shared/utils/base/format";
import HoverCard from "@/components/ui/hover-card/HoverCard.vue";
import HoverCardContent from "@/components/ui/hover-card/HoverCardContent.vue";
import HoverCardTrigger from "@/components/ui/hover-card/HoverCardTrigger.vue";
import { computed, ref } from "vue";
import Badge from "@/components/ui/badge/Badge.vue";
import Button from "@/components/ui/button/Button.vue";
import Card from "@/components/ui/card/Card.vue";
import Separator from "@/components/ui/separator/Separator.vue";
import { getAvatarTagColor, type AvatarContextAction, type MyAvatar } from "../types";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const hoverOpen = ref(false);
const contextMenuOpen = ref(false);
const imageLoadError = ref(false);

const handleContextMenuOpen = (isOpen: boolean) => {
  contextMenuOpen.value = isOpen;
  if (isOpen) {
    hoverOpen.value = false;
  }
};

const handleHoverOpen = (isOpen: boolean) => {
  if (contextMenuOpen.value) {
    return;
  }
  hoverOpen.value = isOpen;
};

const props = withDefaults(
  defineProps<{
    avatar: MyAvatar;
    currentAvatarId?: string;
    cardScale?: number;
  }>(),
  {
    currentAvatarId: "",
    cardScale: 0.6,
  }
);

const emit = defineEmits<{
  click: [];
  "context-action": [action: AvatarContextAction, avatar: MyAvatar];
}>();

const isActive = computed(() => props.avatar.id === props.currentAvatarId);
const wearLabel = computed(() => t(isActive.value ? "view.my_avatars.wearing" : "view.my_avatars.wear"));

const platformInfo = computed(() => getAvailablePlatforms(props.avatar.unityPackages));

const perfInfo = computed(() => getPlatformInfo(props.avatar.unityPackages));
const pcPerf = computed(() => perfInfo.value.pc.performanceRating ?? "");
const androidPerf = computed(() => perfInfo.value.android.performanceRating ?? "");
const iosPerf = computed(() => perfInfo.value.ios.performanceRating ?? "");
</script>

<style scoped>
.avatar-card img {
  filter: saturate(0.8) contrast(0.8);
  transition: filter 0.2s ease;
}

.avatar-card:hover img {
  filter: saturate(1) contrast(1);
}
</style>
