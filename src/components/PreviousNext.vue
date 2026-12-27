<script setup lang="ts">
import { ArrowLeft, ArrowRight } from "lucide-vue-next";
import { useTemplateRef } from "vue";
import { useEventListener } from "@vueuse/core";
import { useI18n } from "vue-i18n";
import Button from "@/components/ui/button/Button.vue";
import ButtonGroup from "@/components/ui/button-group/ButtonGroup.vue";
import Kbd from "@/components/ui/kbd/Kbd.vue";

const props = defineProps<{ prevDisabled: boolean; nextDisabled: boolean; fullscreen?: boolean }>();
const emit = defineEmits<{ prev: []; next: [] }>();
const { t } = useI18n();
const controls = useTemplateRef<HTMLDivElement>("controls");
const modifier = navigator.platform.toUpperCase().includes("MAC") ? "⌥" : "Alt";

useEventListener("keydown", (event) => {
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const el = controls.value;
  if (!el?.getClientRects().length || (!props.fullscreen && el.closest('[aria-hidden="true"], [inert]'))) return;
  event.preventDefault();
  if (event.repeat) return;
  if (event.key === "ArrowLeft" && !props.prevDisabled) emit("prev");
  if (event.key === "ArrowRight" && !props.nextDisabled) emit("next");
});
</script>

<template>
  <div ref="controls" class="@container/steps flex w-full shrink-0 items-center justify-center py-2">
    <ButtonGroup class="max-w-full">
      <Button
        variant="outline"
        size="sm"
        class="min-w-0 shrink"
        :disabled="prevDisabled"
        aria-keyshortcuts="Alt+ArrowLeft"
        :title="t('table.pagination.previous')"
        @click="emit('prev')"
      >
        <ArrowLeft aria-hidden="true" />
        <span class="truncate">{{ t("table.pagination.previous") }}</span>
        <span aria-hidden="true" class="ml-1 hidden gap-1 @[25rem]/steps:inline-flex"
          ><Kbd>{{ modifier }}</Kbd
          ><Kbd>←</Kbd></span
        >
      </Button>
      <Button
        variant="outline"
        size="sm"
        class="min-w-0 shrink"
        :disabled="nextDisabled"
        aria-keyshortcuts="Alt+ArrowRight"
        :title="t('table.pagination.next')"
        @click="emit('next')"
      >
        <span class="truncate">{{ t("table.pagination.next") }}</span>
        <span aria-hidden="true" class="mr-1 hidden gap-1 @[25rem]/steps:inline-flex"
          ><Kbd>{{ modifier }}</Kbd
          ><Kbd>→</Kbd></span
        >
        <ArrowRight aria-hidden="true" />
      </Button>
    </ButtonGroup>
  </div>
</template>
