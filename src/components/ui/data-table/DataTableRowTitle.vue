<script setup lang="ts">
import { ChevronRight } from "lucide-vue-next";

defineProps<{ label: string }>();
</script>

<template>
  <span data-slot="row-title" class="inline-flex min-h-6 max-w-full items-center gap-1 align-middle font-medium" :title="label">
    <span class="min-w-0 truncate group-hover/row:underline group-focus-visible/row:underline underline-offset-3">{{ label }}</span>
    <ChevronRight aria-hidden="true" class="size-3.5 shrink-0 text-muted-foreground group-hover/row:text-foreground group-focus-visible/row:text-foreground" />
  </span>
</template>
