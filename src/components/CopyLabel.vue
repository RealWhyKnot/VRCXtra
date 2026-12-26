<template>
  <button
    type="button"
    :title="action"
    :aria-label="action"
    class="group/copy inline-flex min-h-6 min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
  >
    <span class="min-w-0 wrap-anywhere"><slot />{{ label }}</span>
    <Copy aria-hidden="true" class="size-3.5 shrink-0 text-muted-foreground group-hover/copy:text-foreground group-focus-visible/copy:text-foreground" />
  </button>
</template>

<script setup lang="ts">
import { Copy } from "lucide-vue-next";
import { computed } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps<{ label: string }>();
const { t } = useI18n();
const action = computed(() => `${t("common.actions.copy")} ${props.label}`);
</script>
