<template>
  <div
    data-slot="sidebar-entry"
    class="relative isolate flex h-12 min-w-0 items-center gap-2.5 rounded-lg px-2 text-[13px] transition-colors hover:bg-muted/50"
  >
    <slot name="image" />
    <div class="flex min-w-0 flex-1 flex-col">
      <button
        type="button"
        aria-haspopup="dialog"
        class="group/entry flex h-6 w-full min-w-0 cursor-pointer items-center gap-1 text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
        :aria-label="name"
        :title="name"
        @click="emit('open')"
      >
        <slot name="prefix" />
        <span
          class="min-w-0 truncate font-medium group-hover/entry:underline group-focus-visible/entry:underline underline-offset-3"
          :class="{ 'x-user-colour': color }"
          :style="{ '--user-colour': color }"
          :title="name"
          >{{ name }}</span
        >
        <slot name="suffix" />
        <ChevronRight
          aria-hidden="true"
          class="ml-auto size-3.5 shrink-0 text-muted-foreground group-hover/entry:text-foreground group-focus-visible/entry:text-foreground"
        />
      </button>
      <div class="flex h-6 min-w-0 items-center text-xs text-muted-foreground [&_button]:relative">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronRight } from "lucide-vue-next";

defineProps<{ name: string; color?: string | undefined }>();
const emit = defineEmits<{ open: [] }>();
</script>
