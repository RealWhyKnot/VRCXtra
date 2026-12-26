<script setup lang="ts">
import type { ClassValue } from "clsx";
import { ZoomIn } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import { cn } from "@/lib/utils";

const props = defineProps<{ label: string; class?: ClassValue; small?: boolean }>();
const { t } = useI18n();
</script>

<template>
  <button
    type="button"
    :aria-label="`${t('dialog.image_crop.zoom_in')} · ${label}`"
    :class="cn('group/preview relative shrink-0 cursor-zoom-in rounded-md focus-visible:outline-2 focus-visible:outline-ring', props.class)"
  >
    <slot />
    <span
      aria-hidden="true"
      class="pointer-events-none absolute grid place-items-center rounded-full bg-background/85 text-foreground shadow-xs transition-colors group-hover/preview:bg-background group-focus-visible/preview:bg-background"
      :class="small ? '-right-0.5 -bottom-0.5 size-4' : 'right-1.5 bottom-1.5 size-6'"
    >
      <ZoomIn :class="small ? 'size-3' : 'size-4'" />
    </span>
  </button>
</template>
