<script setup lang="ts">
import { nextTick, useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { X } from "lucide-vue-next";
import Button from "@/components/ui/button/Button.vue";

const props = defineProps<{ triggerId: string; active: readonly { key: string; value: string; label: string; alternative?: boolean }[] }>();
const emit = defineEmits<{ remove: [index: number]; clear: [] }>();
const { t } = useI18n();
const summary = useTemplateRef<HTMLDivElement>("summary");

async function remove(index?: number) {
  if (index === undefined) emit("clear");
  else emit("remove", index);
  await nextTick();
  const remaining = summary.value?.querySelectorAll<HTMLButtonElement>("button[data-filter-key]");
  const next = remaining?.[Math.min(index ?? 0, remaining.length - 1)];
  if (next) next.focus();
  else document.getElementById(props.triggerId)?.focus();
}
</script>
<template>
  <div v-if="active.length" ref="summary" data-slot="active-filters" class="order-last flex min-w-0 basis-full items-start gap-2">
    <div class="-my-1 flex max-h-17.5 min-w-0 flex-wrap items-center gap-1.5 overflow-y-auto overscroll-contain py-1">
      <span v-for="(item, index) in active" :key="`${item.key}:${item.value}`" class="inline-flex max-w-full min-w-0 items-center gap-1.5">
        <span v-if="item.alternative" class="text-xs text-muted-foreground">{{ t("filters.or") }}</span>
        <Button
          size="sm"
          variant="secondary"
          class="h-7 min-w-0 max-w-[min(12rem,100%)] shrink gap-1 rounded-full text-xs focus-visible:ring-inset has-[>svg]:px-2.5"
          :data-filter-key="item.key"
          :aria-label="`${t('common.actions.remove')} ${item.label}`"
          :title="item.label"
          @click="remove(index)"
        >
          <span class="truncate">{{ item.label }}</span>
          <X class="size-3.5" />
        </Button>
      </span>
    </div>
    <Button variant="ghost" size="sm" class="h-7 max-w-1/2 px-1.5 text-xs text-muted-foreground" @click="remove()">
      <span class="truncate">{{ t("view.tools.instance_browser.clear_filters") }}</span>
    </Button>
  </div>
</template>
