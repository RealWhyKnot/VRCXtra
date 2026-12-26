<template>
  <SidebarEntry v-if="friend.ref" :name="displayName" :color="friend.ref.$userColour" @open="showUserDialog(friend.id)">
    <template #image>
      <div class="relative size-9 shrink-0" :class="friendStatusClass">
        <Avatar class="size-full rounded-full">
          <AvatarImage :src="userImage(friend.ref, true)" class="object-cover" />
          <AvatarFallback><User class="size-5 text-muted-foreground" /></AvatarFallback>
        </Avatar>
        <IconFrame :enabled="sidebarCosmetics" :icon-frame="friend.ref.iconFrame ?? ''" />
      </div>
    </template>
    <template v-if="hasRecentInviteAction" #prefix>
      <TooltipWrapper :content="t('side_panel.recently_invited')" side="top">
        <Clock class="relative size-3.5 shrink-0 text-muted-foreground" />
      </TooltipWrapper>
    </template>
    <span v-if="isFriendActiveOrOffline" :title="friend.ref.statusDescription" class="truncate">{{ friend.ref.statusDescription }}</span>
    <span v-else-if="friend.pendingOffline" class="truncate">{{ t("side_panel.pending_offline") }}</span>
    <template v-else-if="isGroupByInstance">
      <Spinner v-if="isFriendTraveling" class="mr-1" />
      <Timer class="text-xs" :class="isFriendTraveling ? 'inline-block [overflow:unset]' : undefined" :epoch="epoch" />
    </template>
    <Location v-else class="min-w-0 max-w-full" :location="locationProp" :traveling="travelingProp" has-full-text-tooltip />
  </SidebarEntry>
  <div v-else class="flex h-12 min-w-0 items-center gap-1 px-2 text-[13px]">
    <template v-if="!isRefreshFriendsLoading">
      <button type="button" class="x-text-link min-w-0" @click="showUserDialog(friend.id)">{{ friend.name || friend.id }}</button>
      <TooltipWrapper :content="t('common.actions.delete')" side="left">
        <Button size="icon-xs" variant="ghost" :aria-label="t('common.actions.delete')" @click.stop="confirmDeleteFriend(friend.id)">
          <Trash2 class="size-4" />
        </Button>
      </TooltipWrapper>
    </template>
  </div>
</template>

<script setup lang="ts">
import SidebarEntry from "./SidebarEntry.vue";
import Avatar from "@/components/ui/avatar/Avatar.vue";
import AvatarFallback from "@/components/ui/avatar/AvatarFallback.vue";
import AvatarImage from "@/components/ui/avatar/AvatarImage.vue";
import { Clock, Trash2, User } from "lucide-vue-next";
import Button from "@/components/ui/button/Button.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import TooltipWrapper from "@/components/ui/tooltip/TooltipWrapper.vue";
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import Location from "@/components/Location.vue";
import Timer from "@/components/Timer.vue";
import IconFrame from "@/components/IconFrame.vue";

import { useAppearanceSettingsStore } from "../../../stores/settings/appearance";
import { useFriendStore } from "../../../stores/friend";
import type { FriendContext } from "../../../stores/friend-types";
import { isActionRecent } from "../../../composables/use-recent-actions";
import { useUserDisplay } from "../../../composables/use-user-display";

import "@/styles/status-icon.css";
import { showUserDialog } from "../../../coordinators/user-coordinator";
import { confirmDeleteFriend } from "../../../coordinators/friend-relationship-coordinator";

const props = defineProps<{
  friend: FriendContext;
  isGroupByInstance?: boolean | undefined;
  isFavorite?: boolean | undefined;
}>();

const { hideNicknames, sidebarCosmetics } = storeToRefs(useAppearanceSettingsStore());
const { isRefreshFriendsLoading } = storeToRefs(useFriendStore());
const { userImage, userStatusClass } = useUserDisplay();

const { t } = useI18n();

const displayName = computed(() => {
  const friend = props.friend;
  const name = [friend.ref?.displayName, friend.name].find((value) => value?.trim()) ?? friend.id;
  if (!hideNicknames.value && friend.$nickName) return `${name} (${friend.$nickName})`;
  return props.isGroupByInstance && props.isFavorite ? `${name} ⭐` : name;
});

const isFriendTraveling = computed(() => props.friend.ref?.location === "traveling");
const isFriendActiveOrOffline = computed(() => props.friend.state === "active" || props.friend.state === "offline");

const INVITE_ACTIONS = ["Invite", "Invite Photo", "Invite Message", "Request Invite", "Request Invite Photo", "Request Invite Message"];

const hasRecentInviteAction = computed(() => INVITE_ACTIONS.some((action) => isActionRecent(props.friend.id, action)));

const friendStatusClass = computed(() => {
  return userStatusClass(props.friend.ref, props.friend.pendingOffline);
});

const epoch = computed(() => (isFriendTraveling.value ? props.friend.ref?.$travelingToTime : props.friend.ref?.$location_at) ?? 0);

const locationProp = computed(() => props.friend.ref?.location ?? "");
const travelingProp = computed(() => props.friend.ref?.travelingToLocation ?? "");
</script>
