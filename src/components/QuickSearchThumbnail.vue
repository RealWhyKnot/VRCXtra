<script setup lang="ts">
import { Globe, Image, Users } from "lucide-vue-next";
import Avatar from "@/components/ui/avatar/Avatar.vue";
import AvatarFallback from "@/components/ui/avatar/AvatarFallback.vue";
import AvatarImage from "@/components/ui/avatar/AvatarImage.vue";

defineProps<{ src: string | undefined; type: string }>();
</script>

<template>
  <Avatar class="size-6" :class="{ rounded: type !== 'friend' }" aria-hidden="true">
    <AvatarImage v-if="src" :src="src" alt="" class="object-cover" loading="lazy" />
    <AvatarFallback class="rounded-none">
      <Globe v-if="type === 'world'" />
      <Image v-else-if="type === 'avatar'" />
      <Users v-else />
    </AvatarFallback>
  </Avatar>
</template>
