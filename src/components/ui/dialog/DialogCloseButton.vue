<script setup lang="ts">
import { X } from "lucide-vue-next";
import DialogClose from "./DialogClose.vue";
</script>

<template>
  <DialogClose
    class="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
  >
    <X class="size-4" />
    <span class="sr-only">Close</span>
  </DialogClose>
</template>
