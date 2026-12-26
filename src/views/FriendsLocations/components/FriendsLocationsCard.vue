<template>
  <UserContextMenu :user-id="friend.id" :state="friend.state" :location="friend.ref?.location ?? ''">
    <Card
      class="friend-card x-hover-card relative cursor-pointer rounded-lg hover:bg-muted focus-within:border-ring"
      :style="cardStyle"
      @click="showUserDialog(friend.id)"
    >
      <ProfileEffect :enabled="showCosmetics" :profile-effect="friend.ref?.profileEffect ?? ''" class="object-cover rounded-lg" />
      <div class="relative flex min-w-0 items-center gap-2">
        <div class="friend-card-avatar relative shrink-0" :class="userStatusClass(friend.ref, friend.pendingOffline)">
          <Avatar class="size-full rounded-full">
            <AvatarImage :src="userImage(friend.ref, true)" class="object-cover" />
            <AvatarFallback>
              <User class="text-muted-foreground" :size="Math.max(16, 20 * cardScale)" />
            </AvatarFallback>
          </Avatar>
          <IconFrame :enabled="showCosmetics" :icon-frame="friend.ref?.iconFrame ?? ''" />
        </div>
        <div class="min-w-0">
          <button type="button" class="friend-card-name x-text-link block" aria-haspopup="dialog" :title="friend.name">
            {{ friend.name }}
          </button>
          <div v-if="friend.ref?.statusDescription" class="truncate text-xs text-muted-foreground" :title="friend.ref.statusDescription">
            {{ friend.ref.statusDescription }}
          </div>
        </div>
      </div>
      <div v-if="displayInstanceInfo" class="relative min-w-0 text-xs text-muted-foreground" @click.stop>
        <Location :location="friend.ref?.location ?? ''" :traveling="friend.ref?.travelingToLocation ?? ''" has-full-text-tooltip enable-context-menu />
      </div>
    </Card>
  </UserContextMenu>
</template>

<script setup lang="ts">
import Avatar from "@/components/ui/avatar/Avatar.vue";
import AvatarFallback from "@/components/ui/avatar/AvatarFallback.vue";
import AvatarImage from "@/components/ui/avatar/AvatarImage.vue";
import IconFrame from "@/components/IconFrame.vue";
import ProfileEffect from "@/components/ProfileEffect.vue";
import Card from "@/components/ui/card/Card.vue";
import { User } from "lucide-vue-next";
import { computed } from "vue";

import { useUserDisplay } from "../../../composables/use-user-display";
import type { FriendContext } from "../../../stores/friend-types";

import Location from "../../../components/Location.vue";
import UserContextMenu from "../../../components/UserContextMenu.vue";
import { showUserDialog } from "../../../coordinators/user-coordinator";

const { userImage, userStatusClass } = useUserDisplay();

const props = withDefaults(
  defineProps<{
    friend: FriendContext;
    cardScale?: number;
    displayInstanceInfo?: boolean;
    showCosmetics?: boolean;
    cardSpacing?: number;
  }>(),
  {
    cardScale: 1,
    displayInstanceInfo: true,
    showCosmetics: true,
    cardSpacing: 1,
  }
);

const cardStyle = computed(() => ({
  "--card-scale": props.cardScale,
  "--card-spacing": props.cardSpacing,
}));
</script>

<style scoped>
.friend-card {
  min-width: 0;
  padding: calc(10px * var(--card-scale, 1));
  gap: calc(8px * var(--card-scale, 1) * var(--card-spacing, 1));
}

.friend-card-avatar {
  width: max(24px, 36px * var(--card-scale, 1));
  aspect-ratio: 1;
}

.friend-card-name {
  font-size: max(0.8125rem, 0.875rem * var(--card-scale, 1));
}
</style>
