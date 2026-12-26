<script setup lang="ts">
import { ArrowUpRight } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import { openExternalLink } from "../shared/utils/app-actions";

defineProps<{ url: string; label?: string | null | undefined }>();
const { t } = useI18n();
</script>

<template>
  <button
    type="button"
    class="x-link inline-flex min-h-6 min-w-0 max-w-full items-center gap-1 rounded-sm text-left align-middle"
    :title="url"
    :aria-label="`${t('common.actions.open_link')} ${label || url}`"
    @click.stop="openExternalLink(url)"
  >
    <span class="truncate">{{ label || url }}</span>
    <ArrowUpRight aria-hidden="true" class="size-3.5 shrink-0" />
  </button>
</template>
