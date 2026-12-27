<template>
  <div v-if="page.pages > 1" class="flex min-h-10 shrink-0 items-center justify-between gap-1 border-t border-border pt-1 text-xs tabular-nums">
    <Button variant="ghost" size="icon-sm" :disabled="page.page === 0" :aria-label="t('table.pagination.previous')" @click="emit('change', page.page - 1)">
      <ChevronLeft />
    </Button>
    <span>{{ page.page + 1 }} / {{ page.pages }}</span>
    <Button
      variant="ghost"
      size="icon-sm"
      :disabled="page.page + 1 === page.pages"
      :aria-label="t('table.pagination.next')"
      @click="emit('change', page.page + 1)"
    >
      <ChevronRight />
    </Button>
  </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import Button from "@/components/ui/button/Button.vue";
import type { Page } from "./connections";

defineProps<{ page: Page<unknown> }>();
const emit = defineEmits<{ change: [index: number] }>();
const { t } = useI18n();
</script>
