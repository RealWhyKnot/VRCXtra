<template>
  <div class="rounded-xl bg-(--profile-card) overflow-hidden flex flex-col relative">
    <ProfileEffect :profile-effect="userDialog.ref.profileEffect ?? ''" class="z-1" />
    <div class="relative h-12 sm:h-auto sm:aspect-17/6" :class="{ 'sm:max-h-12': !userDialog.ref.bannerUrl && !userDialog.ref.nameplateEffect }">
      <div
        v-if="userDialog.loading || profileImageError || userDialog.ref.bannerType === 'color' || !userDialog.ref.bannerUrl"
        class="absolute inset-0 bg-[var(--banner-colour)]"
        :style="{
          '--banner-colour': userDialog.ref.bannerColor ? `#${userDialog.ref.bannerColor}` : 'var(--muted)',
        }"
      ></div>
      <ImagePreviewButton
        v-else
        :label="t('dialog.edit_profile.banner')"
        class="absolute inset-0 focus-visible:-outline-offset-2"
        @click="showFullscreenImageDialog(userDialog.ref.bannerUrl)"
      >
        <img
          class="block size-full object-cover"
          :src="userDialog.ref.bannerUrl"
          :alt="t('dialog.edit_profile.banner')"
          loading="lazy"
          @error="profileImageError = true"
        />
      </ImagePreviewButton>
      <div class="absolute bottom-0 pt-7 sm:pt-10 right-2.5 z-30 translate-y-1/2 flex gap-1 sm:gap-1.5">
        <TooltipWrapper v-if="userDialog.isBlock" :content="t('dialog.user.actions.moderation_block')" side="top">
          <XCircle class="h-6 w-6 text-red-400" />
        </TooltipWrapper>
        <TooltipWrapper v-if="userDialog.isMute" :content="t('dialog.user.actions.moderation_mute')" side="top">
          <VolumeX class="h-6 w-6 text-red-400" />
        </TooltipWrapper>
        <TooltipWrapper v-if="userDialog.isMuteChat" :content="t('dialog.user.actions.moderation_disable_chatbox')" side="top">
          <MessageCircle class="h-6 w-6 text-red-400" />
        </TooltipWrapper>
        <TooltipWrapper v-if="userDialog.isHideAvatar" :content="t('dialog.user.actions.moderation_hide_avatar')" side="top">
          <User class="h-6 w-6 text-red-400" />
        </TooltipWrapper>
        <TooltipWrapper v-if="userDialog.isInteractOff" :content="t('dialog.user.actions.moderation_disable_avatar_interaction')" side="top">
          <Hand class="h-6 w-6 text-red-400" />
        </TooltipWrapper>
      </div>
      <div class="absolute bottom-0 left-3 z-20 size-14 sm:size-20 translate-y-1/2">
        <div class="w-full h-full overflow-hidden rounded-full avatar-shadow">
          <User
            v-if="userDialog.loading || userIconError || !userDialog.publicProfileRef?.iconUrl"
            class="size-full! bg-muted p-3 text-muted-foreground sm:p-5"
          />
          <ImagePreviewButton
            v-else
            :label="t('dialog.edit_profile.icon')"
            class="block size-full rounded-full focus-visible:-outline-offset-2"
            @click.stop="showFullscreenImageDialog(userDialog.publicProfileRef?.iconUrl ?? '')"
          >
            <img
              class="size-full object-cover"
              :src="userDialog.publicProfileRef.iconUrl"
              :alt="t('dialog.edit_profile.icon')"
              loading="lazy"
              @error="userIconError = true"
            />
          </ImagePreviewButton>
        </div>
        <IconFrame :icon-frame="userDialog.ref.iconFrame ?? ''" class="z-2" />
        <TooltipWrapper v-if="userDialog.publicProfileRef?.iconUrl && !avatarImageUrl" :content="t('dialog.user.info.icon_hides_avatar')">
          <Info class="absolute right-0 bottom-0 size-4 rounded-full bg-background text-muted-foreground" />
        </TooltipWrapper>
      </div>
    </div>

    <NameplateEffect :nameplate-effect="userDialog.ref.nameplateEffect ?? ''" class="max-sm:top-12! max-sm:h-7!" />

    <div class="relative isolate flex flex-col gap-2 px-3 pb-3 pt-9 sm:pt-12 z-40 pointer-events-none *:pointer-events-auto">
      <div class="flex gap-1.5 items-center">
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-x-1 leading-snug">
            <template v-if="userDialog.previousDisplayNames.length > 0">
              <TooltipWrapper side="bottom">
                <template #content>
                  <span>{{ t("dialog.user.previous_display_names") }}</span>
                  <div v-for="data in userDialog.previousDisplayNames" :key="data.displayName ?? undefined" placement="top">
                    <span>{{ data.displayName }}</span>
                    <span v-if="data.updated_at"> &horbar; {{ formatDateFilter(data.updated_at, "long") }}</span>
                  </div>
                </template>
                <ChevronDown class="inline-block" />
              </TooltipWrapper>
            </template>
            <CopyLabel
              class="font-bold"
              :label="userDialog.ref.displayName || userDialog.id"
              @click="copyUserDisplayName(userDialog.ref.displayName || userDialog.id)"
            />
            <TooltipWrapper v-if="userDialog.publicProfileRef?.isEconomyCreator" side="top" :content="t('dialog.user.info.economy_creator')">
              <BadgeCheck class="h-3.5 w-3.5 text-(--brand-blue)" />
            </TooltipWrapper>
            <span v-if="userDialog.ref.pronouns" class="basis-full h-0"></span>
            <TooltipWrapper v-if="userDialog.ref.pronouns" side="top" :content="t('dialog.user.pronouns')">
              <span class="x-grey font-mono text-xs wrap-anywhere" v-text="replaceBioSymbols(userDialog.ref.pronouns)"></span>
            </TooltipWrapper>
          </div>
          <CopyLabel
            v-if="isOwnProfile && currentUser.username"
            class="x-grey font-mono text-xs"
            :label="currentUser.username"
            @click="copyToClipboard(currentUser.username)"
          />
        </div>
        <UserActionDropdown class="flex-none mt-0.5" :user-dialog-command="userDialogCommand" />
      </div>

      <component
        :is="isOwnProfile ? 'button' : 'div'"
        v-if="userDialog.ref.status || userDialog.ref.statusDescription"
        :type="isOwnProfile ? 'button' : undefined"
        class="flex items-center gap-1.5 text-left text-xs text-muted-foreground"
        :class="{ 'min-h-6 cursor-pointer rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring': isOwnProfile }"
        @click="isOwnProfile && showEditProfileDialog()"
      >
        <span v-if="isOwnProfile" class="sr-only">{{ t("dialog.user.actions.edit_status") }}</span>
        <TooltipWrapper v-if="userDialog.ref.status" side="top">
          <template #content>
            <span>{{ getUserStateText(userDialog.ref) }}</span>
          </template>
          <i class="x-user-status mt-0.5 flex-none" :class="userStatusClass(userDialog.ref)"></i>
        </TooltipWrapper>
        <span class="min-w-0 wrap-anywhere">{{ userDialog.ref.statusDescription || getUserStateText(userDialog.ref) }}</span>
        <Pencil v-if="isOwnProfile" aria-hidden="true" class="size-3.5 shrink-0" />
      </component>

      <div v-show="!userDialog.loading" class="flex flex-wrap gap-1 text-xs">
        <TooltipWrapper side="top" :content="t('dialog.user.tags.trust_level')">
          <Badge variant="outline" class="name h-5 px-1.5 text-xs leading-none" :class="userDialog.ref.$trustClass">
            <Shield class="h-2.5 w-2.5" />
            <span class="text-[color:color-mix(in_oklab,currentColor_80%,var(--foreground))]">{{ userDialog.ref.$trustLevel }}</span>
          </Badge>
        </TooltipWrapper>
        <AccountStandingPopover
          v-if="userDialog.id === currentUser.id"
          :active="userDialog.visible && userDialog.id === currentUser.id"
          :fallback-standing="currentUser.accountStanding"
        />
        <TooltipWrapper v-if="userDialog.ref.ageVerified && userDialog.ref.ageVerificationStatus" side="top" :content="t('dialog.user.tags.age_verified')">
          <Badge variant="outline" class="h-5 px-1.5 text-xs leading-none text-(--brand-blue) border-(--brand-blue)!">
            <template v-if="userDialog.ref.ageVerificationStatus === '18+'"> <IdCard class="h-2.5 w-2.5" /> 18+ </template>
            <template v-else>
              <IdCard class="h-2.5 w-2.5" />
            </template>
          </Badge>
        </TooltipWrapper>
        <TooltipWrapper v-if="userDialog.isFriend && userDialog.friend" side="top" :content="t('dialog.user.tags.friend_number')">
          <Badge variant="outline" class="h-5 px-1.5 text-xs leading-none text-amber-400 border-amber-400!">
            <UserPlus class="h-2.5 w-2.5" />
            {{ userDialog.ref.$friendNumber ? userDialog.ref.$friendNumber : "" }}
          </Badge>
        </TooltipWrapper>
        <TooltipWrapper v-if="userDialog.mutualFriendCount" side="top" :content="t('dialog.user.tags.mutual_friends')">
          <Badge variant="outline" class="h-5 px-1.5 text-xs leading-none border-zinc-500/50! dark:border-zinc-400!">
            <Users class="h-2.5 w-2.5" />
            {{ userDialog.mutualFriendCount }}
          </Badge>
        </TooltipWrapper>
        <TooltipWrapper v-if="userDialog.mutualGroupCount" side="top" :content="t('dialog.user.tags.mutual_groups')">
          <Badge variant="outline" class="h-5 px-1.5 text-xs leading-none border-zinc-500/50! dark:border-zinc-400!">
            <Network class="h-2.5 w-2.5" />
            {{ userDialog.mutualGroupCount }}
          </Badge>
        </TooltipWrapper>
        <TooltipWrapper v-if="userDialog.ref.discordId" side="top" :content="t('dialog.user.tags.open_in_discord')">
          <Badge
            variant="outline"
            class="h-5 px-1.5 text-xs leading-none text-(--brand-discord) border-(--brand-discord)! cursor-pointer"
            @click="openDiscordProfile(userDialog.ref.discordId)"
          >
            <i class="ri-discord-line inline-flex mt-0.5 h-3 w-3 items-center justify-center text-xs leading-none before:block before:leading-none"></i>
            {{ t("dialog.user.tags.discord") }}
          </Badge>
        </TooltipWrapper>
        <Badge v-if="userDialog.ref.$isTroll" variant="outline" class="x-tag-troll h-5 px-1.5 text-xs leading-none">
          {{ t("view.settings.appearance.user_colors.trust_levels.nuisance") }}
        </Badge>
        <Badge v-if="userDialog.ref.$isProbableTroll" variant="outline" class="x-tag-troll h-5 px-1.5 text-xs leading-none">
          {{ t("view.favorite.avatars.almost_nuisance") }}
        </Badge>
        <Badge v-if="userDialog.ref.$isModerator" variant="outline" class="x-tag-vip h-5 px-1.5 text-xs leading-none">
          {{ t("dialog.user.tags.vrchat_team") }}
        </Badge>
        <TooltipWrapper v-if="userDialog.ref.$platform === 'standalonewindows'" side="top" content="PC">
          <Badge variant="outline" class="h-5 px-1.5 text-xs text-platform-pc border-platform-pc!">
            <Monitor class="h-3 w-3 text-platform-pc" />
            <span class="text-[color:color-mix(in_oklab,currentColor_80%,var(--foreground))]">PC</span>
          </Badge>
        </TooltipWrapper>
        <TooltipWrapper v-else-if="userDialog.ref.$platform === 'android'" side="top" content="Android">
          <Badge variant="outline" class="h-5 px-1.5 text-xs text-platform-quest border-platform-quest!">
            <Smartphone class="h-3 w-3 text-platform-quest" />
            Android
          </Badge>
        </TooltipWrapper>
        <TooltipWrapper v-else-if="userDialog.ref.$platform === 'ios'" side="top" content="iOS">
          <Badge variant="outline" class="h-5 px-1.5 text-xs text-platform-ios border-platform-ios">
            <Apple class="h-3 w-3 text-platform-ios" />
            iOS
          </Badge>
        </TooltipWrapper>
        <Badge v-else-if="userDialog.ref.$platform" variant="outline" class="h-5 px-1.5 text-xs leading-none text-muted-foreground">
          {{ userDialog.ref.$platform }}
        </Badge>
        <Badge
          v-if="userDialog.ref.$customTag"
          variant="outline"
          class="name h-5 px-1.5 text-xs leading-none text-[var(--custom-tag-colour,var(--foreground))] [border-color:var(--custom-tag-colour,var(--border))]"
          :style="{
            '--custom-tag-colour': userDialog.ref.$customTagColour,
          }"
          >{{ userDialog.ref.$customTag }}</Badge
        >
      </div>

      <div v-if="userDialog.ref.$languages && userDialog.ref.$languages.length" class="flex flex-wrap gap-1">
        <Badge
          v-for="item in userDialog.ref.$languages"
          :key="item.key"
          variant="outline"
          class="h-5 px-1.5 inline-flex items-center gap-1 text-xs leading-none border-muted-foreground/30"
        >
          <span class="flags inline-block shrink-0 self-center" :class="languageClass(item.key)"></span>
          <span class="inline-flex items-center leading-none">{{ item.value }} ({{ item.key }})</span>
        </Badge>
      </div>

      <div v-if="userDialog.publicProfileRef?.badges && userDialog.publicProfileRef?.badges.length" class="flex flex-wrap gap-1.5">
        <TooltipWrapper v-for="badge in userDialog.publicProfileRef?.badges" :key="badge.badgeId" side="top">
          <template #content>
            <span>{{ badge.badgeName }}</span>
            <span v-if="badge.hidden">&nbsp;(Hidden)</span>
          </template>
          <div class="inline-block">
            <Popover>
              <PopoverTrigger as-child>
                <button
                  type="button"
                  :aria-label="badge.badgeName"
                  class="cursor-pointer rounded-sm ring-1 ring-border hover:ring-ring focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <img
                    class="hover:grayscale-0 size-7.5 rounded-sm object-cover"
                    alt=""
                    :src="badge.badgeImageUrl"
                    :class="{ grayscale: badge.hidden }"
                    loading="lazy"
                  />
                </button>
              </PopoverTrigger>
              <PopoverContent side="right" class="w-75 max-w-[calc(100vw-1rem)]">
                <ImagePreviewButton
                  v-if="badge.badgeImageUrl"
                  :label="badge.badgeName"
                  class="max-w-full"
                  @click="showFullscreenImageDialog(badge.badgeImageUrl)"
                >
                  <img :src="badge.badgeImageUrl" class="max-h-full max-w-full" alt="" loading="lazy" />
                </ImagePreviewButton>
                <br />
                <div class="block min-w-0 wrap-anywhere">
                  <span>{{ badge.badgeName }}</span>
                  <br />
                  <span class="x-grey text-xs">{{ badge.badgeDescription }}</span>
                  <br />
                  <span v-if="badge.assignedAt" class="x-grey font-mono text-xs">
                    {{ t("dialog.user.badges.assigned") }}:
                    {{ formatDateFilter(badge.assignedAt, "long") }}
                  </span>
                  <template v-if="userDialog.id === currentUser.id">
                    <br />
                    <label class="inline-flex items-center gap-2 mt-1.5">
                      <Checkbox :model-value="badge.hidden === true" @update:model-value="setBadgeHidden(badge, $event)" />
                      <span>{{ t("dialog.user.badges.hidden") }}</span>
                    </label>
                    <br />
                    <label class="inline-flex items-center gap-2">
                      <Checkbox :model-value="badge.showcased === true" @update:model-value="setBadgeShowcased(badge, $event)" />
                      <span>{{ t("dialog.user.badges.showcased") }}</span>
                    </label>
                  </template>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </TooltipWrapper>
      </div>

      <div
        v-if="currentUser.id === userDialog.id && userDialog.visible && currentUser.id"
        class="border-t border-muted-foreground/20 flex flex-col gap-1.5 pt-1.5"
        data-testid="user-subscription-section"
      >
        <UserSubscriptionStatus :user-id="currentUser.id" :is-supporter="currentUser.$isVRCPlus" />
      </div>

      <div v-if="currentUser.id === userDialog.id" class="border-t border-muted-foreground/20 flex flex-col pt-1.5">
        <button
          v-for="option in profilePreferences"
          :key="option.label"
          type="button"
          class="flex min-h-6 justify-between items-center gap-2 rounded-sm text-left text-xs text-muted-foreground cursor-pointer transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          :aria-pressed="option.enabled ?? false"
          @click="option.toggle()"
        >
          <span class="wrap-anywhere">{{ option.label }}</span>
          <span aria-hidden="true">{{ option.enabled ? t("dialog.user.info.avatar_cloning_allow") : t("dialog.user.info.avatar_cloning_deny") }}</span>
        </button>
      </div>
    </div>
  </div>

  <div v-if="avatarImageUrl" class="mt-2 rounded-xl bg-(--profile-card) p-3">
    <h3 class="mb-1 text-xs font-semibold text-[var(--theme-subtext,inherit)]" :style="{ '--theme-subtext': userDialog.theme.subtextColor }">
      {{ t("dialog.user.info.avatar_info") }}
    </h3>
    <div class="flex items-center justify-between gap-2 text-sm">
      <AvatarInfo :imageurl="avatarImageUrl" :userid="userDialog.id" :avatartags="userDialog.ref.currentAvatarTags" />
      <ImagePreviewButton :label="t('dialog.user.info.avatar_info')" small class="h-12 w-16" @click="showFullscreenImageDialog(avatarImageUrl)">
        <img class="size-full rounded-md object-cover" :src="avatarImageUrl" :alt="t('dialog.user.info.avatar_info')" loading="lazy" />
      </ImagePreviewButton>
    </div>
  </div>

  <div v-if="userDialog.representedGroup.isRepresenting && userDialog.representedGroup.groupId" class="mt-2 rounded-xl bg-(--profile-card) p-3">
    <h3 class="mb-1 text-xs font-semibold text-[var(--theme-subtext,inherit)]" :style="{ '--theme-subtext': userDialog.theme.subtextColor }">
      {{ t("dialog.user.info.represented_group") }}
    </h3>
    <div class="flex items-center gap-2">
      <button type="button" class="min-w-0 flex-1 cursor-pointer text-left" @click="showGroupDialog(userDialog.representedGroup.groupId)">
        <span class="x-link block truncate text-sm font-medium">
          <span v-if="userDialog.representedGroup.ownerId === userDialog.id" class="mr-1">👑</span>
          {{ userDialog.representedGroup.name }}
        </span>
        <span class="text-xs text-muted-foreground">{{ userDialog.representedGroup.memberCount }}</span>
      </button>
      <ImagePreviewButton
        v-if="userDialog.representedGroup.iconUrl"
        :label="userDialog.representedGroup.name"
        small
        class="rounded-lg"
        @click="showFullscreenImageDialog(userDialog.representedGroup.iconUrl)"
      >
        <Avatar class="size-10! rounded-lg!">
          <AvatarImage
            :src="userDialog.representedGroup.$thumbnailUrl"
            @load="userDialog.isRepresentedGroupLoading = false"
            @error="userDialog.isRepresentedGroupLoading = false"
          />
          <AvatarFallback class="rounded-lg!"><Image class="size-4 text-muted-foreground" /></AvatarFallback>
        </Avatar>
      </ImagePreviewButton>
    </div>
    <ImagePreviewButton
      v-if="userDialog.representedGroup.bannerUrl"
      :label="userDialog.representedGroup.name"
      class="mt-2 block w-full"
      @click="showFullscreenImageDialog(userDialog.representedGroup.bannerUrl)"
    >
      <img class="h-20 w-full rounded-lg object-cover" :src="userDialog.representedGroup.bannerUrl" :alt="userDialog.representedGroup.name" loading="lazy" />
    </ImagePreviewButton>
  </div>
</template>

<script setup lang="ts">
import CopyLabel from "@/components/CopyLabel.vue";
import ImagePreviewButton from "@/components/ImagePreviewButton.vue";
import { logFailure } from "../../../stores/log-failure";
import {
  Apple,
  BadgeCheck,
  ChevronDown,
  IdCard,
  Pencil,
  Image,
  Info,
  Monitor,
  Network,
  Shield,
  Smartphone,
  Hand,
  UserPlus,
  Users,
  XCircle,
  VolumeX,
  MessageCircle,
  User,
} from "lucide-vue-next";
import { computed, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import Avatar from "@/components/ui/avatar/Avatar.vue";
import AvatarFallback from "@/components/ui/avatar/AvatarFallback.vue";
import AvatarImage from "@/components/ui/avatar/AvatarImage.vue";
import { copyToClipboard, openDiscordProfile } from "../../../shared/utils/app-actions";
import { formatDateFilter } from "../../../coordinators/date-coordinator";
import { languageClass } from "../../../shared/utils/user";
import { replaceBioSymbols } from "../../../shared/utils/base/string";
import { useUserDisplay } from "../../../composables/use-user-display";
import Popover from "../../ui/popover/Popover.vue";
import PopoverContent from "../../ui/popover/PopoverContent.vue";
import PopoverTrigger from "../../ui/popover/PopoverTrigger.vue";
import { useGalleryStore } from "../../../stores/gallery";
import UserSubscriptionStatus from "./UserSubscriptionStatus.vue";
import { useUserStore } from "../../../stores/user";
import Badge from "../../ui/badge/Badge.vue";
import Checkbox from "../../ui/checkbox/Checkbox.vue";
import IconFrame from "../../IconFrame.vue";
import NameplateEffect from "../../NameplateEffect.vue";
import ProfileEffect from "../../ProfileEffect.vue";

import AccountStandingPopover from "./AccountStandingPopover.vue";
import UserActionDropdown from "./UserActionDropdown.vue";
import { showGroupDialog } from "@/coordinators/group-dialog-coordinator";
import { getAvatarName } from "@/coordinators/avatar-coordinator";

type UserDialogBadge = {
  badgeId: string;
  hidden?: boolean | null | undefined;
  showcased: boolean;
};

const props = defineProps<{
  getUserStateText: (user: { state?: string; status?: string }) => string;
  copyUserDisplayName: (displayName: string) => void;
  toggleBadgeVisibility: (badge: UserDialogBadge) => Promise<void>;
  toggleBadgeShowcased: (badge: UserDialogBadge) => Promise<void>;
  userDialogCommand: (command: string) => void;
}>();

const { t } = useI18n();

const { userDialog, currentUser, currentUserClientConfig } = storeToRefs(useUserStore());
const {
  toggleSharedConnectionsOptOut,
  toggleDiscordFriendsOptOut,
  toggleAgeVerificationVisibility,
  toggleAvatarCopying,
  toggleAllowBooping,
  toggleReducedProfileAnimations,
} = useUserStore();

const { showFullscreenImageDialog } = useGalleryStore();
const { userStatusClass } = useUserDisplay();
const { showEditProfileDialog } = useUserStore();

const isOwnProfile = computed(() => userDialog.value.ref.id === currentUser.value.id);
const profilePreferences = computed(() => [
  { label: t("dialog.user.info.avatar_cloning"), enabled: currentUser.value.allowAvatarCopying, toggle: toggleAvatarCopying },
  { label: t("dialog.user.info.booping"), enabled: currentUser.value.isBoopingEnabled, toggle: toggleAllowBooping },
  { label: t("dialog.user.info.show_mutual_friends"), enabled: !currentUser.value.hasSharedConnectionsOptOut, toggle: toggleSharedConnectionsOptOut },
  { label: t("dialog.user.info.show_discord_connections"), enabled: !currentUser.value.hasDiscordFriendsOptOut, toggle: toggleDiscordFriendsOptOut },
  ...(currentUser.value.ageVerified
    ? [
        {
          label: t("dialog.user.info.display_age_verification"),
          enabled: currentUser.value.ageVerificationStatus !== "hidden",
          toggle: toggleAgeVerificationVisibility,
        },
      ]
    : []),
  {
    label: t("dialog.user.info.reduced_profile_animations"),
    enabled: currentUserClientConfig.value.accessReduceDecorAnim,
    toggle: toggleReducedProfileAnimations,
  },
]);

const profileImageError = ref(false);
const userIconError = ref(false);
const hasAvatarSet = ref(false);
const avatarImageUrl = computed(() => {
  if (userDialog.value.id === currentUser.value.id) {
    return currentUser.value.currentAvatarImageUrl;
  }

  return hasAvatarSet.value ? userDialog.value.publicProfileRef?.iconUrl : "";
});

watch(
  () => userDialog.value.publicProfileRef?.iconUrl,
  async (iconUrl) => {
    userIconError.value = false;
    hasAvatarSet.value = false;

    if (!iconUrl) return;
    const avatarInfo = await getAvatarName(iconUrl).catch(logFailure("Failed to identify the profile avatar:"));
    if (iconUrl === userDialog.value.publicProfileRef?.iconUrl) {
      hasAvatarSet.value = Boolean(avatarInfo?.ownerId);
    }
  },
  { immediate: true }
);

watch(
  () => userDialog.value.id,
  () => {
    profileImageError.value = false;
    userIconError.value = false;
  }
);

const getUserStateText = props.getUserStateText;
const copyUserDisplayName = props.copyUserDisplayName;
const toggleBadgeVisibility = props.toggleBadgeVisibility;
const toggleBadgeShowcased = props.toggleBadgeShowcased;
const userDialogCommand = props.userDialogCommand;

function setBadgeHidden(badge: UserDialogBadge, value: unknown) {
  badge.hidden = value === true;
  toggleBadgeVisibility(badge).catch((err: unknown) => {
    console.error(err);
  });
}

function setBadgeShowcased(badge: UserDialogBadge, value: unknown) {
  badge.showcased = value === true;
  toggleBadgeShowcased(badge).catch((err: unknown) => {
    console.error(err);
  });
}
</script>

<style scoped>
.avatar-shadow {
  filter: drop-shadow(0 0 1px var(--color-shadow-strong)) drop-shadow(0 0 4px var(--color-shadow-medium)) drop-shadow(0 2px 8px var(--color-shadow-soft));
}
</style>
