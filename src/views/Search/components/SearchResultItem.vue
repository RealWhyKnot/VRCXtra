<script setup lang="ts">
import { ChevronRight } from "lucide-vue-next";
import Item from "@/components/ui/item/Item.vue";

defineProps<{ targetId?: string | null | undefined; card?: boolean }>();
const emit = defineEmits<{ open: [id: string] }>();
</script>

<template>
  <Item
    :as="targetId ? 'button' : 'div'"
    :type="targetId ? 'button' : undefined"
    :aria-haspopup="targetId ? 'dialog' : undefined"
    :variant="card ? 'outline' : 'default'"
    size="sm"
    class="w-full min-w-0 gap-2 overflow-hidden p-2 text-left"
    :class="{ 'cursor-pointer hover:bg-muted': targetId, 'x-hover-list': targetId && !card }"
    @click="targetId && emit('open', targetId)"
  >
    <slot />
    <ChevronRight
      v-if="targetId"
      aria-hidden="true"
      class="size-4 shrink-0 text-muted-foreground group-hover/item:text-foreground group-focus-visible/item:text-foreground"
    />
  </Item>
</template>
