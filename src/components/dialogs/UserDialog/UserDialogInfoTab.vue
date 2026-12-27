<template>
  <template v-if="isFriendOnline(userDialog.friend) || currentUser.id === userDialog.id">
    <div class="flex flex-col gap-2.5 mb-2.5">
      <div class="rounded-xl bg-(--profile-card) p-3">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-semibold text-[var(--theme-subtext,inherit)]" :style="{ '--theme-subtext': userDialog.theme.subtextColor }">
            {{ t("dialog.user.info.current_instance") }}
          </span>
          <span v-if="isRealInstance(userDialog.$location.tag)">
            <InstanceActionBar
              class="mb-1"
              :show-buttons="true"
              :button-style="{ color: userDialog.theme.iconColor }"
              :show-instance-info="false"
              :location="userDialog.$location.tag ?? ''"
              :shortname="userDialog.$location.shortName ?? ''"
              :currentlocation="lastLocation.location"
              :instance="userDialog.instance.ref"
              :friendcount="userDialog.instance.friendCount"
              :refresh-tooltip="t('dialog.user.info.refresh_instance_info')"
              :on-refresh="() => refreshInstancePlayerCount(userDialog.$location.tag ?? '')"
            />
          </span>
        </div>
        <div v-if="userDialog.$location.isOffline">
          <span class="text-sm text-muted-foreground">{{ t("location.offline") }}</span>
        </div>
        <div v-if="userDialog.$location.isPrivate">
          <span class="text-sm text-muted-foreground">{{ t("location.private") }}</span>
        </div>
        <div class="flex flex-col">
          <div v-if="isRealInstance(userDialog.$location.tag)" class="flex items-start gap-1.5 justify-between">
            <div class="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
              <button
                type="button"
                class="x-text-link self-start text-base"
                :title="userDialog.instance?.ref?.world?.name || userDialog.$location.worldId"
                @click="showWorldDialog(userDialog.$location.tag ?? '')"
              >
                {{ userDialog.instance?.ref?.world?.name || userDialog.$location.worldId }}
              </button>
              <div class="flex min-w-0 flex-wrap items-start gap-1.5">
                <LocationWorld
                  class="text-sm inline-flex min-w-0 w-fit max-w-full border-muted-foreground/30"
                  :locationobject="userDialog.$location"
                  :currentuserid="currentUser.id"
                />
                <InstanceActionBar
                  class="text-sm inline-flex max-w-full shrink-0 border-muted-foreground/30"
                  :show-buttons="false"
                  :show-instance-info="true"
                  :location="userDialog.$location.tag ?? ''"
                  :shortname="userDialog.$location.shortName ?? ''"
                  :currentlocation="lastLocation.location"
                  :instance="userDialog.instance.ref"
                  :friendcount="userDialog.instance.friendCount"
                  :refresh-tooltip="t('dialog.user.info.refresh_instance_info')"
                  :on-refresh="() => refreshInstancePlayerCount(userDialog.$location.tag ?? '')"
                />
              </div>
            </div>
            <ImagePreviewButton
              v-if="!userDialog.loading && userDialog.instance?.ref?.world?.thumbnailImageUrl"
              :label="userDialog.instance.ref.world.name || userDialog.$location.worldId || t('table.notification.photo')"
              small
              class="h-15 w-20 rounded-lg"
              @click="showFullscreenImageDialog(userDialog.instance.ref.world.imageUrl || userDialog.instance.ref.world.thumbnailImageUrl)"
            >
              <img
                :src="userDialog.instance.ref.world.thumbnailImageUrl"
                :alt="userDialog.instance.ref.world.name || userDialog.$location.worldId"
                class="size-full object-cover"
                loading="lazy"
              />
            </ImagePreviewButton>
          </div>
          <InstancePeople
            v-if="isRealInstance(userDialog.$location.tag)"
            class="mt-1.5 mb-1"
            :location="userDialog.$location.tag ?? ''"
            :instance="userDialog.instance.ref"
          />
          <div class="flex flex-wrap items-start flex-1 max-h-[150px] overflow-auto">
            <button
              v-if="userDialog.$location.userId"
              type="button"
              class="flex w-42 max-w-full cursor-pointer items-center rounded-md p-1.5 text-left text-sm hover:bg-muted"
              @click="showUserDialog(userDialog.$location.userId)"
            >
              <template v-if="userDialog.$location.user">
                <div class="relative inline-block flex-none size-9 mr-2.5" :class="userStatusClass(userDialog.$location.user)">
                  <Avatar class="size-9">
                    <AvatarImage :src="userImage(userDialog.$location.user, true)" class="object-cover" />
                    <AvatarFallback>
                      <User class="size-4 text-muted-foreground" />
                    </AvatarFallback>
                  </Avatar>
                  <IconFrame :icon-frame="userDialog.$location.user.iconFrame ?? ''" />
                </div>
                <div class="flex-1 overflow-hidden">
                  <span
                    class="block truncate font-medium leading-[18px] x-user-colour"
                    :style="{ '--user-colour': userDialog.$location.user.$userColour }"
                    v-text="userDialog.$location.user.displayName || userDialog.$location.userId"
                  ></span>
                  <span class="block truncate text-xs">{{ t("dialog.user.info.instance_creator") }}</span>
                </div>
              </template>
              <span v-else v-text="userDialog.$location.userId"></span>
            </button>
            <button
              v-for="user in instanceGuests"
              :key="user.id"
              type="button"
              class="flex w-42 max-w-full cursor-pointer items-center rounded-md p-1.5 text-left text-sm hover:bg-muted"
              @click="showUserDialog(user.id)"
            >
              <div class="relative inline-block flex-none size-9 mr-2.5" :class="userStatusClass(user)">
                <Avatar class="size-9">
                  <AvatarImage :src="userImage(user, true)" class="object-cover" />
                  <AvatarFallback>
                    <User class="size-4 text-muted-foreground" />
                  </AvatarFallback>
                </Avatar>
                <IconFrame :icon-frame="user.iconFrame ?? ''" />
              </div>
              <div class="flex-1 overflow-hidden">
                <span
                  class="block truncate font-medium leading-[18px] x-user-colour"
                  :style="{ '--user-colour': user.$userColour }"
                  v-text="user.displayName || user.id"
                ></span>
                <span v-if="user.location === 'traveling'" class="block truncate text-xs">
                  <Spinner class="inline-block mr-1" />
                  <Timer :epoch="user.$travelingToTime" />
                </span>
                <span v-else class="block truncate text-xs">
                  <Timer :epoch="user.$location_at" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  </template>

  <div class="@container">
    <div class="grid grid-cols-1 items-start gap-2" :class="{ '@[512px]:grid-cols-[minmax(0,1fr)_230px]': showBio || personalNotes.length }">
      <div v-if="showBio || personalNotes.length" class="flex min-w-0 flex-col gap-2">
        <div v-if="showBio" class="rounded-xl bg-(--profile-card) p-3">
          <div class="mb-1 flex items-center justify-between">
            <span class="text-xs font-semibold text-[var(--theme-subtext,inherit)]" :style="{ '--theme-subtext': userDialog.theme.subtextColor }">
              {{ t("dialog.user.info.bio") }}
            </span>
            <div class="flex items-center gap-1">
              <Button
                v-if="translationApi && userDialog.publicProfileRef?.bio"
                class="size-6"
                size="icon-sm"
                variant="ghost"
                :aria-label="t('dialog.user.actions.translate_bio')"
                @click="translateBio"
              >
                <Spinner v-if="translateLoading" class="size-3" />
                <Languages v-else class="h-3 w-3 text-[var(--theme-icon,inherit)]" :style="{ '--theme-icon': userDialog.theme.iconColor }" />
              </Button>
              <Button
                v-if="userDialog.id === currentUser.id"
                class="size-6"
                size="icon-sm"
                variant="ghost"
                :aria-label="t('dialog.user.actions.edit_profile')"
                @click="showEditProfileDialog()"
              >
                <Pencil class="h-3 w-3 text-[var(--theme-icon,inherit)]" :style="{ '--theme-icon': userDialog.theme.iconColor }" />
              </Button>
            </div>
          </div>
          <p v-if="userDialog.publicProfileRef?.bio" class="max-h-52 overflow-y-auto text-sm whitespace-pre-wrap wrap-anywhere">
            {{ bioCache.translated || replaceBioSymbols(userDialog.publicProfileRef.bio) }}
          </p>
          <div v-if="userDialog.publicProfileRef?.bioLinks && userDialog.publicProfileRef?.bioLinks.length" class="flex flex-wrap items-center gap-1.5 mt-2">
            <ProfileLink v-for="(link, index) in userDialog.publicProfileRef.bioLinks" :key="index" :url="link" />
          </div>
        </div>

        <div v-if="personalNotes.length" class="divide-y divide-muted-foreground/20 rounded-xl bg-(--profile-card) px-3">
          <button
            v-for="field in personalNotes"
            :key="field.key"
            type="button"
            class="group block w-full cursor-pointer py-2 text-left"
            :aria-label="`${t('dialog.user.actions.edit_note_memo')} (${field.label})`"
            @click="showEditNoteAndMemoDialog"
          >
            <span
              class="flex min-h-6 items-center justify-between text-xs font-semibold text-[var(--theme-subtext,inherit)]"
              :style="{ '--theme-subtext': userDialog.theme.subtextColor }"
            >
              {{ field.label }}
              <Pencil class="size-3.5 group-hover:text-foreground" />
            </span>
            <span v-if="field.text" class="block max-h-52 overflow-y-auto pb-1 text-sm whitespace-pre-wrap wrap-anywhere">{{ field.text }}</span>
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-2.5">
        <div class="rounded-xl bg-(--profile-card) p-3">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-semibold text-[var(--theme-subtext,inherit)]" :style="{ '--theme-subtext': userDialog.theme.subtextColor }">
              {{ t("dialog.user.info.vrcx_info") }}
              <span class="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <TooltipWrapper side="right" :content="t('dialog.user.info.vrcx_info_tooltip')">
                  <Info class="h-3 w-3 shrink-0 text-[var(--theme-icon,inherit)]" :style="{ '--theme-icon': userDialog.theme.iconColor }" />
                </TooltipWrapper>
              </span>
            </span>
          </div>
          <div class="flex flex-col gap-1.5">
            <TooltipWrapper v-if="onlineTimestamp" side="right" :content="formatDateFilter(onlineTimestamp, 'long')">
              <div class="flex justify-between items-start gap-2 text-xs">
                <span class="text-muted-foreground shrink-0">
                  {{ userDialog.ref.state === "online" && userDialog.ref.$online_for ? t("dialog.user.info.online_for") : t("dialog.user.info.offline_for") }}
                </span>
                <span class="text-right text-muted-foreground">{{ timeAgo(onlineTimestamp) }}</span>
              </div>
            </TooltipWrapper>

            <template v-if="currentUser.id !== userDialog.id">
              <TooltipWrapper v-if="userDialog.lastSeen" side="right" :content="formatDateFilter(userDialog.lastSeen, 'long')">
                <div class="flex justify-between items-start gap-2 text-xs">
                  <span class="text-muted-foreground shrink-0">{{ t("dialog.user.info.last_seen") }}</span>
                  <span class="text-right text-muted-foreground">{{ timeAgo(userDialog.lastSeen) }}</span>
                </div>
              </TooltipWrapper>
              <TooltipWrapper v-if="userDialog.dateFriended" side="right" :disabled="userDialog.dateFriendedInfo.length === 0">
                <template #content>
                  <template v-if="userDialog.dateFriendedInfo.length === 1">
                    {{ formatDateFilter(userDialog.dateFriended, "long") }}
                  </template>
                  <template v-else>
                    <template v-for="friendedInfo in userDialog.dateFriendedInfo" :key="friendedInfo.type ?? ''">
                      <span>{{ friendedInfo.type }}: {{ formatDateFilter(friendedInfo.created_at, "long") }}</span
                      ><br />
                    </template>
                  </template>
                </template>
                <div class="flex justify-between items-start gap-2 text-xs">
                  <span class="text-muted-foreground shrink-0">
                    {{ userDialog.unFriended ? t("dialog.user.info.unfriended") : t("dialog.user.info.friended") }}
                  </span>
                  <span class="text-right text-muted-foreground">{{ timeAgo(userDialog.dateFriended) }}</span>
                </div>
              </TooltipWrapper>
              <ConnectionLink v-if="userDialog.firstMet || userDialog.joinCount > 0 || userDialog.timeSpent > 0" :target="userDialog.id" />
              <UserDialogHistoryRows :first-met="userDialog.firstMet" :sightings="userDialog.sightings" :trust-history="userDialog.trustHistory" />
              <TooltipWrapper v-if="userDialog.timeSpent > 0" side="right" :content="timeToText(userDialog.timeSpent, true)">
                <div class="flex justify-between items-start gap-2 text-xs">
                  <span class="text-muted-foreground shrink-0">{{ t("dialog.user.info.time_together") }}</span>
                  <span class="text-right text-muted-foreground">{{ timeAgo(Date.now() - userDialog.timeSpent) }}</span>
                </div>
              </TooltipWrapper>
            </template>
            <TooltipWrapper side="right" :content="t('dialog.user.info.open_previous_instance')">
              <button
                type="button"
                class="flex min-h-6 w-full cursor-pointer items-center justify-between gap-2 rounded-sm text-left text-xs text-muted-foreground hover:text-foreground"
                @click="showPreviousInstancesListDialog(userDialog.ref)"
              >
                <span>{{ currentUser.id === userDialog.id ? t("dialog.user.info.play_time") : t("dialog.user.info.join_count") }}</span>
                <span class="inline-flex items-center gap-1 text-right tabular-nums"
                  >{{ currentUser.id === userDialog.id ? timeToText(userDialog.timeSpent) : userDialog.joinCount
                  }}<ChevronRight class="size-3.5" aria-hidden="true"
                /></span>
              </button>
            </TooltipWrapper>
          </div>
        </div>

        <div class="rounded-xl bg-(--profile-card) p-3">
          <div class="text-xs font-semibold mb-2 text-[var(--theme-subtext,inherit)]" :style="{ '--theme-subtext': userDialog.theme.subtextColor }">
            {{ t("dialog.user.info.header") }}
          </div>
          <div class="flex flex-col gap-1.5">
            <TooltipWrapper v-if="userDialog.ref.last_activity || userDialog.ref.last_login" side="right">
              <template #content>
                <div v-if="userDialog.ref.last_login">{{ t("dialog.user.info.last_login") }} {{ formatDateFilter(userDialog.ref.last_login, "long") }}</div>
                <div v-if="userDialog.ref.last_activity">
                  {{ t("dialog.user.info.last_activity") }} {{ formatDateFilter(userDialog.ref.last_activity, "long") }}
                </div>
              </template>
              <div class="flex justify-between items-start gap-2 text-xs">
                <span class="text-muted-foreground shrink-0">{{
                  userDialog.ref.last_activity ? t("dialog.user.info.last_activity") : t("dialog.user.info.last_login")
                }}</span>
                <span class="text-right text-muted-foreground">
                  {{ timeAgo(userDialog.ref.last_activity || userDialog.ref.last_login) }}
                </span>
              </div>
            </TooltipWrapper>

            <TooltipWrapper v-if="userDialog.ref.date_joined" side="right" :content="formatDateFilter(userDialog.ref.date_joined, 'date')">
              <div class="flex justify-between items-start gap-2 text-xs">
                <span class="text-muted-foreground shrink-0">{{ t("dialog.user.info.date_joined") }}</span>
                <span class="text-right text-muted-foreground" v-text="timeAgo(userDialog.ref.date_joined)"></span>
              </div>
            </TooltipWrapper>

            <template v-if="currentUser.id === userDialog.id">
              <TooltipWrapper side="right">
                <template #content>
                  <span>{{ t("view.profile.profile.refresh") }}</span>
                </template>
                <button
                  type="button"
                  class="flex min-h-6 w-full cursor-pointer items-center justify-between gap-2 rounded-sm text-left text-xs text-muted-foreground hover:text-foreground"
                  @click="getVRChatCredits()"
                >
                  <span>{{ t("view.profile.profile.vrchat_credits") }}</span>
                  <span class="text-right tabular-nums">{{ currentUserCredits ?? t("view.profile.profile.refresh") }}</span>
                </button>
              </TooltipWrapper>
            </template>

            <div v-if="currentUser.id !== userDialog.id" class="flex justify-between items-center text-xs">
              <span class="text-muted-foreground">{{ t("dialog.user.info.avatar_cloning") }}</span>
              <span class="text-muted-foreground">{{
                userDialog.ref.allowAvatarCopying ? t("dialog.user.info.avatar_cloning_allow") : t("dialog.user.info.avatar_cloning_deny")
              }}</span>
            </div>

            <div class="flex justify-between items-center gap-2 text-xs">
              <span class="text-muted-foreground">{{ t("dialog.user.info.id") }}</span>
              <Button
                class="-mr-1.5 h-6 gap-1 px-1.5 text-xs font-normal text-muted-foreground has-[>svg]:px-1.5"
                size="sm"
                variant="ghost"
                @click="copyToClipboard(userDialog.id, t('message.user.id_copied'))"
              >
                <Copy class="size-3" />
                {{ t("dialog.user.info.copy_id") }}
              </Button>
            </div>
          </div>
        </div>

        <div v-if="userDialog.ref.id === currentUser.id && currentUser.homeLocation" class="rounded-xl bg-(--profile-card) p-3">
          <div class="text-xs font-semibold mb-2 text-[var(--theme-subtext,inherit)]" :style="{ '--theme-subtext': userDialog.theme.subtextColor }">
            {{ t("dialog.user.info.home_location") }}
          </div>
          <div class="flex items-center justify-between gap-2 text-xs">
            <button type="button" class="x-text-link" @click="showWorldDialog(currentUser.homeLocation)">
              {{ userDialog.$homeLocationName || currentUser.homeLocation }}
            </button>
            <Button class="rounded-full size-6 flex-none" size="icon-sm" variant="ghost" :aria-label="t('dialog.user.actions.reset_home')" @click="resetHome()">
              <Trash2 class="h-3 w-3 text-[var(--theme-icon,inherit)]" :style="{ '--theme-icon': userDialog.theme.iconColor }" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
  <EditNoteAndMemoDialog v-model:visible="isEditNoteAndMemoDialogVisible" />
</template>

<script setup lang="ts">
import ImagePreviewButton from "@/components/ImagePreviewButton.vue";
import Timer from "@/components/Timer.vue";
import { ChevronRight, Copy, Info, Languages, Pencil, Trash2, User } from "lucide-vue-next";
import Avatar from "@/components/ui/avatar/Avatar.vue";
import AvatarFallback from "@/components/ui/avatar/AvatarFallback.vue";
import AvatarImage from "@/components/ui/avatar/AvatarImage.vue";
import IconFrame from "@/components/IconFrame.vue";
import { computed, ref, watch } from "vue";
import Button from "@/components/ui/button/Button.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { storeToRefs } from "pinia";
import { toast } from "vue-sonner";
import { useI18n } from "vue-i18n";
import { logError } from "../../../stores/notification/errors";

import { copyToClipboard } from "../../../shared/utils/app-actions";
import { formatDateFilter } from "../../../coordinators/date-coordinator";
import ConnectionLink from "@/components/ConnectionLink.vue";
import UserDialogHistoryRows from "./UserDialogHistoryRows.vue";
import ProfileLink from "@/components/ProfileLink.vue";
import { isFriendOnline } from "../../../shared/utils/friend";
import { isRealInstance } from "../../../shared/utils/instance";
import { replaceBioSymbols } from "../../../shared/utils/base/string";
import { timeToText, timeAgo } from "../../../shared/utils/base/format";
import { userOnlineForTimestamp } from "../../../shared/utils/user";
import { useUserDisplay } from "../../../composables/use-user-display";
import { refreshInstancePlayerCount } from "../../../coordinators/instance-coordinator";
import { useAdvancedSettingsStore } from "../../../stores/settings/advanced";
import { useAppearanceSettingsStore } from "../../../stores/settings/appearance";
import { useInstanceStore } from "../../../stores/instance";
import { useLocationStore } from "../../../stores/location";
import { useModalStore } from "../../../stores/modal";
import { useUserStore } from "../../../stores/user";
import { useGalleryStore } from "../../../stores/gallery";
import { showWorldDialog } from "../../../coordinators/world-coordinator";
import { queryRequest } from "../../../api/query-request";
import { userRequest } from "../../../api/user";

import InstanceActionBar from "../../InstanceActionBar.vue";
import InstancePeople from "../../InstancePeople.vue";
import { showUserDialog } from "../../../coordinators/user-coordinator";

import EditNoteAndMemoDialog from "./EditNoteAndMemoDialog.vue";

const { t } = useI18n();

const modalStore = useModalStore();
const instanceStore = useInstanceStore();

const { hideUserNotes, hideUserMemos } = storeToRefs(useAppearanceSettingsStore());
const { bioLanguage, translationApi, translationApiType } = storeToRefs(useAdvancedSettingsStore());
const { translateText } = useAdvancedSettingsStore();
const { userDialog, currentUser, currentUserCredits } = storeToRefs(useUserStore());
const { showEditProfileDialog } = useUserStore();
const { fullscreenImageDialog } = storeToRefs(useGalleryStore());

const { lastLocation } = storeToRefs(useLocationStore());
const { userImage, userStatusClass } = useUserDisplay();

const bioCache = ref<{ userId: string | null; translated: string | null }>({
  userId: null,
  translated: null,
});

const isEditNoteAndMemoDialogVisible = ref(false);
const onlineTimestamp = computed(() => userOnlineForTimestamp(userDialog.value));
const instanceGuests = computed(() => userDialog.value.users.filter((user) => user.id !== userDialog.value.$location.userId));
const showBio = computed(() => {
  const profile = userDialog.value.publicProfileRef;
  return currentUser.value.id === userDialog.value.id || Boolean(profile?.bio) || Boolean(profile?.bioLinks?.length);
});
const personalNotes = computed(() => {
  const fields = [];
  if (!hideUserNotes.value) fields.push({ key: "note", label: t("dialog.user.info.note"), text: userDialog.value.note });
  if (!hideUserMemos.value) fields.push({ key: "memo", label: t("dialog.user.info.memo"), text: userDialog.value.memo });
  return fields;
});
const translateLoading = ref(false);

watch(
  () => userDialog.value.loading,
  () => {
    if (userDialog.value.visible) {
      if (userDialog.value.id !== bioCache.value.userId) {
        bioCache.value = {
          userId: null,
          translated: null,
        };
      }
    }
  }
);

function onTabActivated() {
  if (currentUser.value.id === userDialog.value.id && currentUserCredits.value === null) {
    getVRChatCredits();
  }
}

function showEditNoteAndMemoDialog() {
  isEditNoteAndMemoDialogVisible.value = true;
}

async function translateBio() {
  if (translateLoading.value) {
    return;
  }
  const bio = replaceBioSymbols(userDialog.value.publicProfileRef?.bio);
  if (!bio) {
    return;
  }

  const targetLang = bioLanguage.value;

  if (bioCache.value.userId !== userDialog.value.id) {
    bioCache.value.userId = userDialog.value.id;
    bioCache.value.translated = null;
  }

  if (bioCache.value.translated) {
    bioCache.value.translated = null;
    return;
  }

  translateLoading.value = true;
  try {
    const providerLabel = translationApiType.value === "openai" ? "OpenAI" : "Google";
    const translated = await translateText(`${bio}\n\nTranslated by ${providerLabel}`, targetLang);
    if (!translated) {
      throw new Error("No translation returned");
    }

    bioCache.value.translated = translated;
  } catch (err) {
    console.error("Translation failed:", err);
  } finally {
    translateLoading.value = false;
  }
}

function showPreviousInstancesListDialog(userRef: unknown) {
  instanceStore.showPreviousInstancesListDialog("user", userRef).catch(logError);
}

function resetHome() {
  modalStore
    .confirm({
      description: t("confirm.command_question", {
        command: t("dialog.user.actions.reset_home"),
      }),
      title: t("confirm.title"),
    })
    .then(({ ok }) => {
      if (!ok) {
        return;
      }
      return userRequest
        .saveCurrentUser({
          homeLocation: "",
        })
        .then((args) => {
          toast.success(t("message.user.home_reset"));
          return args;
        });
    })
    .catch(logError);
}

function getVRChatCredits() {
  queryRequest
    .fetch("vrchatCredits")
    .then((args) => (currentUserCredits.value = args.json.balance))
    .catch(logError);
}

function showFullscreenImageDialog(imageUrl: string, fileName = "") {
  if (!imageUrl) {
    return;
  }
  const D = fullscreenImageDialog.value;
  D.imageUrl = imageUrl;
  D.fileName = fileName;
  D.visible = true;
}

defineExpose({
  translateBio,
  onTabActivated,
  showEditNoteAndMemoDialog,
  showFullscreenImageDialog,
});
</script>
