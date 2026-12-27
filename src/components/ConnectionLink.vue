<template>
  <button
    type="button"
    class="flex min-h-6 w-full cursor-pointer items-center justify-between gap-2 rounded-sm text-left text-xs hover:bg-accent"
    :title="t('view.connections.explore')"
    @click="open"
  >
    <span class="inline-flex min-w-0 items-center gap-1.5">
      <Waypoints class="size-3.5 shrink-0" aria-hidden="true" />
      {{ t(target.startsWith("usr_") ? "view.connections.person_link" : "view.connections.world_link") }}
    </span>
    <ChevronRight class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { ChevronRight, Waypoints } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { useUiStore } from "@/stores/ui";
import { logError } from "@/stores/vrcx-messages";

const props = defineProps<{ target: string }>();
const { t } = useI18n();
const router = useRouter();

function open() {
  useUiStore().closeMainDialog();
  void router.push({ name: "connections", query: { target: props.target } }).catch(logError);
}
</script>
