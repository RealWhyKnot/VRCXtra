<template>
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <SearchAlert v-if="retry || props.type === 'nomatch'" class="text-lg" />
        <Inbox v-else class="text-lg" />
      </EmptyMedia>
      <EmptyDescription role="status">
        {{ emptyText }}
      </EmptyDescription>
    </EmptyHeader>
    <Button v-if="retry" type="button" variant="outline" size="sm" :disabled="loading" @click="retry()">{{ t("common.actions.retry") }}</Button>
  </Empty>
</template>

<script setup lang="ts">
import { Inbox, SearchAlert } from "lucide-vue-next";
import { computed } from "vue";
import { useI18n } from "vue-i18n";

import Button from "../button/Button.vue";
import Empty from "../empty/Empty.vue";
import EmptyDescription from "../empty/EmptyDescription.vue";
import EmptyHeader from "../empty/EmptyHeader.vue";
import EmptyMedia from "../empty/EmptyMedia.vue";

const props = withDefaults(
  defineProps<{
    type?: string;
    retry?: (() => void) | undefined;
    loading?: boolean;
  }>(),
  {
    retry: undefined,
    type: "nodata",
  }
);

const { t } = useI18n();

const emptyText = computed(() => {
  if (props.retry) return t("filters.load_failed");
  return props.type === "nomatch" ? t("common.no_matching_records") : t("common.no_data");
});
</script>
