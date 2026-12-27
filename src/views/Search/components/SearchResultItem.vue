<script setup lang="ts">
import { ref } from "vue";
import ItemHeader from "@/components/ui/item/ItemHeader.vue";
import { ChevronRight, Image as ImageIcon } from "lucide-vue-next";
import Item from "@/components/ui/item/Item.vue";

defineProps<{ targetId?: string | null | undefined; card?: boolean; image?: string | null | undefined }>();
const emit = defineEmits<{ open: [id: string] }>();
const failedImage = ref<string>();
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
    <ItemHeader v-if="card" class="aspect-[16/10] w-full overflow-hidden rounded-sm bg-muted">
      <img v-if="image && failedImage !== image" :key="image" :src="image" alt="" loading="lazy" class="size-full object-cover" @error="failedImage = image" />
      <ImageIcon v-else class="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
    </ItemHeader>
    <slot />
    <ChevronRight
      v-if="targetId"
      aria-hidden="true"
      class="size-4 shrink-0 text-muted-foreground group-hover/item:text-foreground group-focus-visible/item:text-foreground"
    />
  </Item>
</template>
