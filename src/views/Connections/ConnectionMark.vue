<template>
  <span
    aria-hidden="true"
    class="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-(--mark)/20 text-xs font-semibold text-foreground"
    :style="{ '--mark': color }"
  >
    <Earth v-if="entity.id.startsWith('wrld_')" class="size-4" />
    <Landmark v-else-if="entity.id.startsWith('grp_')" class="size-4" />
    <template v-else>{{ initial }}</template>
  </span>
</template>

<script setup lang="ts">
import { Earth, Landmark } from "lucide-vue-next";
import { computed } from "vue";
import type { Entity } from "./connections";

const props = defineProps<{ entity: Entity }>();
const initial = computed(() => Array.from(props.entity.name)[0]?.toUpperCase());
const color = computed(() => {
  const index = Array.from(props.entity.id).reduce((n, char) => (n * 31 + char.charCodeAt(0)) % 5, 0);
  return `var(--chart-${index + 1})`;
});
</script>
