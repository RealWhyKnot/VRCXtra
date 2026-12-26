<template>
  <div v-if="groupDialog.instances.length" class="rounded-xl bg-(--profile-card) p-3 mb-2.5">
    <div class="flex justify-between items-start mb-2 pb-2 border-b border-border">
      <div class="text-xs font-semibold text-muted-foreground">
        {{ t("dialog.world.instances.header") }}
      </div>
    </div>
    <div v-for="room in groupDialog.instances" :key="room.tag" class="flex flex-col gap-2 mb-4">
      <div class="flex flex-wrap gap-2 whitespace-nowrap overflow-hidden text-ellipsis">
        <Location :location="room.tag" exclude-group-name class="text-sm text-muted-foreground rounded-full border py-0.5 px-2" />
        <InstanceActionBar
          class="text-sm"
          :location="room.tag"
          :currentlocation="lastLocation.location"
          :instance="room.ref"
          :friendcount="room.friendCount"
          refresh-tooltip="Refresh player count"
          :on-refresh="() => refreshInstancePlayerCount(room.tag)"
        />
      </div>
      <InstancePeople :location="room.tag" :instance="room.ref" />
      <div v-if="room.users.length" class="flex flex-wrap items-start max-h-[150px] overflow-auto">
        <button
          v-for="user in room.users"
          :key="user.id"
          type="button"
          class="flex w-42 max-w-full cursor-pointer items-center rounded-md p-1.5 text-left text-sm hover:bg-muted"
          @click="showUserDialog(user.id)"
        >
          <div class="relative inline-block flex-none size-9 mr-2.5" :class="userStatusClass(user)">
            <Avatar class="size-9">
              <AvatarImage :src="userImage(user)" class="object-cover" />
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
            />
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

  <div class="flex flex-col gap-2.5">
    <p v-if="isEmpty" class="py-8 text-center text-sm text-muted-foreground">{{ t("common.no_data") }}</p>
    <div v-if="groupDialog.ref.description?.trim()" class="rounded-xl bg-(--profile-card) p-3">
      <div class="mb-1 text-xs font-semibold text-muted-foreground">
        {{ t("dialog.group.info.header") }}
      </div>
      <p class="max-h-52 overflow-y-auto text-sm whitespace-pre-wrap wrap-anywhere">{{ groupDialog.ref.description }}</p>
    </div>

    <div v-if="groupDialog.announcement.id" class="rounded-xl bg-(--profile-card) p-3">
      <div class="mb-1 flex items-center justify-between">
        <span class="text-xs font-semibold text-muted-foreground">
          {{ t("dialog.group.info.announcement") }}
        </span>
        <div v-if="hasGroupPermission(groupDialog.ref, 'group-announcement-manage')" class="flex gap-1">
          <Button
            class="size-6 text-muted-foreground"
            :aria-label="t('dialog.group.posts.edit_tooltip')"
            size="icon-sm"
            variant="ghost"
            @click="showGroupPostEditDialog(groupDialog.id, groupDialog.announcement)"
          >
            <Pencil class="h-3 w-3" />
          </Button>
          <Button
            class="size-6 text-muted-foreground"
            size="icon-sm"
            variant="ghost"
            :aria-label="t('dialog.group.posts.delete_tooltip')"
            @click="confirmDeleteGroupPost(groupDialog.announcement)"
          >
            <Trash2 class="h-3 w-3" />
          </Button>
        </div>
      </div>
      <div>
        <div v-if="groupDialog.announcement.title" class="text-xs font-medium mb-1">
          {{ groupDialog.announcement.title }}
        </div>
        <div v-if="groupDialog.announcement.imageUrl" class="relative mb-2 size-15 overflow-hidden rounded-md">
          <DialogImagePreview :src="groupDialog.announcement.imageUrl" :alt="groupDialog.announcement.title || t('dialog.group.info.announcement')" />
        </div>
        <p class="text-sm whitespace-pre-wrap wrap-anywhere">{{ groupDialog.announcement.text }}</p>
        <div class="mt-2 flex flex-wrap justify-end gap-2 text-xs text-muted-foreground">
          <TooltipWrapper v-if="announcementRoles" side="top">
            <template #content>
              <span>{{ t("dialog.group.posts.visibility") }}</span>
              <br />
              <span>{{ announcementRoles }}</span>
            </template>
            <Eye class="h-3 w-3" />
          </TooltipWrapper>
          <DisplayName :userid="groupDialog.announcement.authorId" />
          <span v-if="groupDialog.announcement.editorId">
            ({{ t("dialog.group.posts.edited_by") }} <DisplayName :userid="groupDialog.announcement.editorId" />)
          </span>
          <TooltipWrapper side="bottom">
            <template #content>
              <span>
                {{ t("dialog.group.posts.created_at") }}
                {{ formatDateFilter(groupDialog.announcement.createdAt, "long") }}
              </span>
              <template v-if="groupDialog.announcement.updatedAt !== groupDialog.announcement.createdAt">
                <br />
                <span>
                  {{ t("dialog.group.posts.edited_at") }}
                  {{ formatDateFilter(groupDialog.announcement.updatedAt, "long") }}
                </span>
              </template>
            </template>
            <Timer :epoch="Date.parse(groupDialog.announcement.updatedAt ?? '')" />
          </TooltipWrapper>
        </div>
      </div>
    </div>

    <GroupNextEvent v-if="groupDialog.visible && groupDialog.id" :group-id="groupDialog.id" @change="nextEventId = $event" />
    <div v-if="remainingUpcomingEvents.length" class="rounded-xl bg-(--profile-card) p-3">
      <div class="mb-1 text-xs font-semibold text-muted-foreground">
        {{ t("dialog.group.info.upcoming_events") }}
      </div>
      <div class="flex flex-wrap gap-4 overflow-y-auto max-h-[360px] py-2.5">
        <GroupCalendarEventCard
          v-for="value in remainingUpcomingEvents"
          :key="value.id"
          :event="value"
          :is-following="value.userInterest?.isFollowing ?? false"
          mode="grid"
          card-class="group-dialog-grid-card"
          @update-following-calendar-data="updateFollowingCalendarData"
        />
      </div>
    </div>

    <div v-if="pastCalenderEvents.length" class="rounded-xl bg-(--profile-card) p-3">
      <div class="mb-1 text-xs font-semibold text-muted-foreground">
        {{ t("dialog.group.info.past_events") }}
      </div>
      <div class="flex flex-wrap gap-4 overflow-y-auto overflow-x-hidden max-h-[230px] py-2.5">
        <GroupCalendarEventCard
          v-for="value in pastCalenderEvents"
          :key="value.id"
          :event="value"
          :is-following="value.userInterest?.isFollowing ?? false"
          mode="grid"
          card-class="group-dialog-grid-card"
          @update-following-calendar-data="updateFollowingCalendarData"
        />
      </div>
    </div>

    <div v-if="groupDialog.ref.rules?.trim()" class="rounded-xl bg-(--profile-card) p-3">
      <div class="mb-1 text-xs font-semibold text-muted-foreground">
        {{ t("dialog.group.info.rules") }}
      </div>
      <p class="max-h-52 overflow-y-auto text-sm whitespace-pre-wrap wrap-anywhere">{{ groupDialog.ref.rules }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import Timer from "@/components/Timer.vue";
import Location from "@/components/Location.vue";
import { Eye, Pencil, Trash2, User } from "lucide-vue-next";
import Avatar from "@/components/ui/avatar/Avatar.vue";
import AvatarFallback from "@/components/ui/avatar/AvatarFallback.vue";
import AvatarImage from "@/components/ui/avatar/AvatarImage.vue";
import IconFrame from "@/components/IconFrame.vue";
import Button from "@/components/ui/button/Button.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { computed, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import { formatDateFilter } from "../../../coordinators/date-coordinator";
import { hasGroupPermission } from "../../../shared/utils/group";
import { useUserDisplay } from "../../../composables/use-user-display";
import { refreshInstancePlayerCount } from "../../../coordinators/instance-coordinator";
import DialogImagePreview from "../DialogImagePreview.vue";
import { useGroupStore } from "../../../stores/group";
import { useLocationStore } from "../../../stores/location";
import { useGroupCalendarEvents } from "./use-group-calendar-events";

import GroupNextEvent from "./GroupNextEvent.vue";
import GroupCalendarEventCard from "../../../views/Tools/components/GroupCalendarEventCard.vue";
import InstanceActionBar from "../../InstanceActionBar.vue";
import InstancePeople from "../../InstancePeople.vue";
import { showUserDialog } from "../../../coordinators/user-coordinator";
import type { GroupPostEntry } from "../../../stores/group-types";

defineProps<{
  showGroupPostEditDialog: (groupId: string, post: GroupPostEntry | null) => void;
  confirmDeleteGroupPost: (post: GroupPostEntry) => void;
}>();

const { t } = useI18n();
const { userImage, userStatusClass } = useUserDisplay();

const { groupDialog } = storeToRefs(useGroupStore());
const { lastLocation } = storeToRefs(useLocationStore());

const { pastCalenderEvents, upcomingCalenderEvents, updateFollowingCalendarData } = useGroupCalendarEvents(groupDialog);

const nextEventId = ref<string | null>(null);

const remainingUpcomingEvents = computed(() => {
  const highlightedId = nextEventId.value;
  if (!highlightedId) {
    return upcomingCalenderEvents.value;
  }
  return upcomingCalenderEvents.value.filter((event) => event.id !== highlightedId);
});

const announcementRoles = computed(() => {
  const { announcement, ref: group } = groupDialog.value;
  if (!announcement.roleIds?.length) return "";
  const names = new Map(group.roles?.map((role) => [role.id, role.name]));
  return announcement.roleIds.map((id) => names.get(id) ?? id).join(", ");
});

const isEmpty = computed(() => {
  const group = groupDialog.value;
  return (
    !group.loading &&
    !group.instances.length &&
    !group.ref.description?.trim() &&
    !group.ref.rules?.trim() &&
    !group.announcement.id &&
    !nextEventId.value &&
    !upcomingCalenderEvents.value.length &&
    !pastCalenderEvents.value.length
  );
});

watch(
  () => (groupDialog.value.visible ? groupDialog.value.id : null),
  () => {
    nextEventId.value = null;
  }
);
</script>
