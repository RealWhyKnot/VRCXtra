<template>
  <TooltipWrapper v-if="url" :content="url">
    <button
      type="button"
      class="group/link relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
      :aria-label="`${t('common.actions.open')} ${url}`"
      @click.stop="openExternalLink(url)"
    >
      <img :src="getFaviconUrl(url)" alt="" class="size-4" loading="lazy" />
      <ArrowUpRight aria-hidden="true" class="absolute -top-0.5 -right-0.5 size-3 rounded-sm bg-background group-hover/link:text-primary" />
    </button>
  </TooltipWrapper>
</template>

<script setup lang="ts">
import { ArrowUpRight } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import TooltipWrapper from "./ui/tooltip/TooltipWrapper.vue";
import { openExternalLink } from "../shared/utils/app-actions";
import { getFaviconUrl } from "../shared/utils/url-utils";

defineProps<{ url: string }>();
const { t } = useI18n();
</script>
