<template>
  <div class="x-container @container">
    <div class="options-container">
      <div class="header-bar mb-3 flex-wrap gap-2">
        <h1 class="header mr-auto">{{ t("view.tools.header") }}</h1>
        <InputGroupSearch
          v-model="search"
          size="sm"
          :maxlength="100"
          :placeholder="t('view.tools.search_placeholder')"
          :aria-label="t('view.tools.search_placeholder')"
          class="w-60 max-w-full"
          @keydown.esc="search = ''"
          @keydown.enter="openMatch"
        />
      </div>
      <p v-if="!visibleCategories.length" role="status" class="py-8 text-center text-sm text-muted-foreground">
        {{ t("side_panel.search_no_results") }}
      </p>
      <section v-for="category in visibleCategories" :key="category.key" class="mb-4">
        <h2>
          <button
            type="button"
            class="mb-1 flex w-full cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 text-sm font-semibold hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            :aria-expanded="!collapsed[category.key]"
            :aria-controls="`${categoryId}-${category.key}`"
            @click="toggleCategory(category.key)"
          >
            <ChevronRight aria-hidden="true" class="size-4 text-muted-foreground transition-transform" :class="{ 'rotate-90': !collapsed[category.key] }" />
            {{ t(category.labelKey) }}
          </button>
        </h2>
        <div v-show="!collapsed[category.key]" :id="`${categoryId}-${category.key}`" class="grid grid-cols-1 gap-2 @xl:grid-cols-2 @5xl:grid-cols-3">
          <ToolItem
            v-for="tool in category.tools"
            :key="tool.key"
            :icon="tool.navIcon"
            :title="t(tool.titleKey)"
            :description="tool.descriptionKey ? t(tool.descriptionKey) : ''"
            :external="tool.action.type === 'app-api'"
            @open="openTool(tool, $event)"
          >
            <template #actions>
              <TooltipWrapper v-if="tool.navEligible" side="top" :content="pinLabel(tool.key)">
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  class="relative mr-2 shrink-0 text-muted-foreground hover:text-foreground aria-pressed:bg-secondary aria-pressed:text-foreground aria-disabled:pointer-events-auto aria-disabled:cursor-wait"
                  :aria-label="`${pinLabel(tool.key)} · ${t(tool.titleKey)}`"
                  :aria-pressed="pinnedToolKeys.has(tool.key)"
                  :aria-disabled="pinBusy || undefined"
                  @click="togglePin(tool.key)"
                >
                  <PinOff v-if="pinnedToolKeys.has(tool.key)" />
                  <Pin v-else />
                </Button>
              </TooltipWrapper>
            </template>
          </ToolItem>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronRight, Pin, PinOff } from "lucide-vue-next";
import { computed, onActivated, onMounted, ref, useId, watch } from "vue";
import { useI18n } from "vue-i18n";

import Button from "@/components/ui/button/Button.vue";
import InputGroupSearch from "@/components/ui/input-group/InputGroupSearch.vue";
import TooltipWrapper from "@/components/ui/tooltip/TooltipWrapper.vue";
import ToolItem from "./components/ToolItem.vue";
import { useToolActions } from "../../composables/use-tool-actions";
import { useToolNavPinning } from "../../composables/use-tool-nav-pinning";
import { getToolsByCategory, toolCategories } from "../../shared/constants/tools";
import { configRepository } from "../../services/config.ts";
import { logError } from "../../stores/vrcx-messages";

defineOptions({ name: "ToolsView" });

type Tool = ReturnType<typeof getToolsByCategory>[number];
const { t } = useI18n();
const { triggerTool } = useToolActions();
const { pinToolToNav, pinnedToolKeys, refreshPinnedState, unpinToolFromNav } = useToolNavPinning();
const toolsCategoryCollapsedConfigKey = "VRCX_toolsCategoryCollapsed";
const categoryId = useId();
const search = ref("");
const query = computed(() => search.value.trim().toLocaleLowerCase());
const categories = toolCategories.map((category) => ({
  ...category,
  tools: getToolsByCategory(category.key),
}));
const visibleCategories = computed(() => {
  if (!query.value) return categories;
  const words = query.value.split(/\s+/);
  return categories
    .map((category) => ({
      ...category,
      tools: category.tools.filter((tool) => {
        const text = [t(category.labelKey), t(tool.titleKey), tool.descriptionKey ? t(tool.descriptionKey) : ""].join(" ").toLocaleLowerCase();
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter((category) => category.tools.length);
});

const categoryCollapsed = ref<Record<string, boolean>>({});
const searchCollapsed = ref<Record<string, boolean>>({});
const collapsed = computed(() => (query.value ? searchCollapsed.value : categoryCollapsed.value));
watch(query, () => {
  searchCollapsed.value = {};
});

function toggleCategory(category: string) {
  collapsed.value[category] = !collapsed.value[category];
  if (!query.value) void configRepository.setString(toolsCategoryCollapsedConfigKey, JSON.stringify(categoryCollapsed.value)).catch(logError);
}

const pinBusy = ref(false);
const pinLabel = (key: string) => t(pinnedToolKeys.value.has(key) ? "nav_menu.custom_nav.unpin_from_nav" : "nav_menu.custom_nav.pin_to_nav");

async function togglePin(key: string) {
  if (pinBusy.value) return;
  pinBusy.value = true;
  try {
    await (pinnedToolKeys.value.has(key) ? unpinToolFromNav(key) : pinToolToNav(key));
  } catch (error) {
    logError(error);
  } finally {
    pinBusy.value = false;
  }
}

let returnFocus: HTMLElement | null = null;
let isOpening = false;

async function openTool(tool: Tool, event: Event) {
  if (isOpening) return;
  isOpening = true;
  if (tool.action.type === "route" && event.currentTarget instanceof HTMLElement) returnFocus = event.currentTarget;
  try {
    await triggerTool(tool);
  } catch (error) {
    returnFocus = null;
    logError(error);
  } finally {
    isOpening = false;
  }
}

async function openMatch(event: KeyboardEvent) {
  if (event.isComposing || event.repeat || !query.value) return;
  const matches = visibleCategories.value.flatMap((category) => (collapsed.value[category.key] ? [] : category.tools));
  const [tool] = matches;
  if (matches.length === 1 && tool?.action.type === "route") await openTool(tool, event);
}

onActivated(() => {
  returnFocus?.focus();
  returnFocus = null;
});

onMounted(async () => {
  void refreshPinnedState().catch(logError);
  try {
    const storedValue = await configRepository.getString(toolsCategoryCollapsedConfigKey, "{}");
    const parsed: unknown = JSON.parse(storedValue);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === "boolean" && categories.some((category) => category.key === key)) categoryCollapsed.value[key] ??= value;
      }
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) logError(error);
  }
});
</script>
