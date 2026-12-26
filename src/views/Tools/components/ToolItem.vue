<script setup lang="ts">
import { ArrowUpRight, ChevronRight } from "lucide-vue-next";
import { useId } from "vue";
import Item from "@/components/ui/item/Item.vue";

defineProps<{
  icon: string;
  title: string;
  description: string;
  external: boolean;
}>();

const emit = defineEmits<{ open: [event: MouseEvent] }>();
const descriptionId = useId();
</script>

<template>
  <Item
    variant="outline"
    class="relative flex-nowrap gap-1 p-0 has-[.tool-open:hover]:border-ring has-[.tool-open:hover]:bg-accent/50 has-focus-visible:border-ring"
  >
    <button
      type="button"
      class="tool-open group flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md p-3 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
      :aria-label="title"
      :aria-describedby="description ? descriptionId : undefined"
      @click="emit('open', $event)"
    >
      <i aria-hidden="true" :class="icon" class="shrink-0 text-xl" />
      <span class="min-w-0 flex-1 wrap-anywhere">
        <span class="block font-medium">{{ title }}</span>
        <span v-if="description" :id="descriptionId" class="mt-0.5 block text-xs text-muted-foreground">{{ description }}</span>
      </span>
      <component
        :is="external ? ArrowUpRight : ChevronRight"
        aria-hidden="true"
        class="size-4 shrink-0 text-muted-foreground group-hover:text-foreground group-focus-visible:text-foreground"
      />
    </button>
    <slot name="actions" />
  </Item>
</template>
