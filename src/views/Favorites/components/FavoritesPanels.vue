<template>
  <div class="flex h-full min-h-0 flex-col gap-2" @keydown.esc="groupsOpen = false">
    <div class="flex flex-wrap items-center gap-2" @input="groupsOpen = false">
      <Button
        v-if="compact"
        ref="groupButton"
        size="icon-sm"
        variant="outline"
        :aria-label="t('side_panel.groups')"
        :title="t('side_panel.groups')"
        :aria-expanded="groupsOpen"
        :aria-controls="groupsId"
        @click="groupsOpen = !groupsOpen"
      >
        <Folders />
      </Button>
      <slot name="toolbar" />
    </div>
    <ResizablePanelGroup :ref="splitter.splitterGroupRef" direction="horizontal" class="min-h-0 flex-1 favorites-splitter" @layout="handleLayout">
      <ResizablePanel
        v-show="!compact || groupsOpen"
        :ref="splitter.splitterPanelRef"
        :default-size="defaultSize"
        :min-size="minSize"
        :max-size="maxSize"
        :collapsed-size="0"
        collapsible
        :order="1"
        :class="{ 'min-w-full': compact }"
      >
        <div :id="groupsId" ref="groupPanel" class="h-full">
          <slot name="groups" />
        </div>
      </ResizablePanel>
      <ResizableHandle v-show="!compact" :disabled="compact" :aria-label="t('side_panel.groups')" @dragging="setDragging" />
      <ResizablePanel v-show="!compact || !groupsOpen" :order="2" :class="{ 'min-w-full': compact }">
        <div class="flex h-full min-h-0 flex-col" :class="{ 'pl-3': !compact }">
          <slot />
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  </div>
</template>

<script setup lang="ts">
import { Folders } from "lucide-vue-next";
import { ref, useId, watch } from "vue";
import { useI18n } from "vue-i18n";

import Button from "@/components/ui/button/Button.vue";
import ResizableHandle from "@/components/ui/resizable/ResizableHandle.vue";
import ResizablePanel from "@/components/ui/resizable/ResizablePanel.vue";
import ResizablePanelGroup from "@/components/ui/resizable/ResizablePanelGroup.vue";
import { useFavoritesSplitter } from "../composables/use-favorites-splitter";

const props = defineProps<{ configKey: string }>();
const groupsOpen = defineModel<boolean>("groupsOpen", { required: true });
const { t } = useI18n();
const groupsId = useId();
const groupButton = ref<InstanceType<typeof Button>>();
const groupPanel = ref<HTMLElement>();
const splitter = useFavoritesSplitter({ configKey: props.configKey });
const { compact, defaultSize, minSize, maxSize, handleLayout, setDragging } = splitter;

watch(compact, () => {
  groupsOpen.value = false;
});

watch(groupsOpen, (isOpen) => {
  if (isOpen || !compact.value || !groupPanel.value?.contains(document.activeElement)) return;
  const button: unknown = groupButton.value?.$el;
  if (button instanceof HTMLElement) button.focus();
});
</script>
