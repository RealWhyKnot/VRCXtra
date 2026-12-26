<template>
  <div class="flex shrink-0 items-center justify-between gap-1 border-b px-2.5">
    <button
      type="button"
      class="flex min-h-7 min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-sm text-left text-xs font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      :title="title"
      @click="navigateToPage"
    >
      <i :class="icon" class="text-sm" aria-hidden="true"></i>
      <span class="truncate">{{ title }}</span>
      <ChevronRight aria-hidden="true" class="size-3.5 shrink-0" />
    </button>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { ChevronRight } from "lucide-vue-next";
import { useRouter } from "vue-router";
import { logFailure } from "@/stores/log-failure";

const props = defineProps<{ title: string; icon: string; routeName: string }>();
const router = useRouter();

function navigateToPage() {
  void router.push({ name: props.routeName }).catch(logFailure("Failed to open widget page"));
}
</script>
