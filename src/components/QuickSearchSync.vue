<script setup lang="ts">
import { nextTick, watch } from "vue";
import { injectListboxRootContext } from "reka-ui";
import { useCommand } from "@/components/ui/command";

import { useQuickSearchStore } from "../stores/quick-search";

const { filterState, allItems, allGroups } = useCommand();
const { highlightedElement, highlightFirstItem } = injectListboxRootContext();
const quickSearchStore = useQuickSearchStore();

if (quickSearchStore.historyResults.length > 0) {
  const stop = watch(highlightedElement, (el) => {
    if (!el) return;
    stop();
    if (filterState.search.length < 2) highlightedElement.value = null;
  });
}

function overrideFilter() {
  for (const id of allItems.value.keys()) {
    filterState.filtered.items.set(id, 1);
  }
  filterState.filtered.count = allItems.value.size;
  for (const groupId of allGroups.value.keys()) {
    filterState.filtered.groups.add(groupId);
  }
}

async function syncVisibleResults() {
  if (!filterState.search) return;

  await nextTick();
  overrideFilter();
}

watch(
  () => filterState.search,
  async (value) => {
    quickSearchStore.setQuery(value);

    await syncVisibleResults();
  }
);

watch(
  () => [...allItems.value.keys()],
  async () => {
    await syncVisibleResults();
    if (filterState.search.length >= 2 && allItems.value.size && !highlightedElement.value?.isConnected) {
      highlightFirstItem();
    }
  }
);
</script>

<template>
  <span v-if="false" />
</template>
