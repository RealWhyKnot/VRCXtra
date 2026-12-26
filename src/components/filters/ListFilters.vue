<script setup lang="ts">
import { computed, onDeactivated, ref, useId } from "vue";
import { useI18n } from "vue-i18n";
import { ChevronDown, ListFilter } from "lucide-vue-next";
import { activeChoices, toggleChoice, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import Collapsible from "@/components/ui/collapsible/Collapsible.vue";
import CollapsibleTrigger from "@/components/ui/collapsible/CollapsibleTrigger.vue";
import CollapsibleContent from "@/components/ui/collapsible/CollapsibleContent.vue";
import Button from "@/components/ui/button/Button.vue";
import Popover from "@/components/ui/popover/Popover.vue";
import PopoverContent from "@/components/ui/popover/PopoverContent.vue";
import PopoverTrigger from "@/components/ui/popover/PopoverTrigger.vue";
import FilterSummary from "./FilterSummary.vue";
import FilterChoices from "./FilterChoices.vue";

const props = defineProps<{
  groups: FilterGroup[];
  count?: number | undefined;
  align?: "start" | "end";
  compact?: boolean;
  busy?: boolean;
  scope?: string | undefined;
}>();
const selection = defineModel<FilterValues>({ required: true });
const { t, n } = useI18n();
const open = ref(false);
const triggerId = useId();
const active = computed(() => activeChoices(props.groups, selection.value));
const sections = computed(() => props.groups.filter((group) => !group.summaryOnly && group.options.length));
const title = computed(() => t("view.tools.instance_browser.filters"));
const clearLabel = computed(() => t("view.tools.instance_browser.clear_filters"));

function toggle(group: FilterGroup, value: string) {
  selection.value = toggleChoice(selection.value, group, value);
}

function remove(index?: number) {
  const item = index === undefined ? undefined : active.value[index];
  if (item) toggle(item.group, item.value);
  else selection.value = {};
}

onDeactivated(() => {
  open.value = false;
});
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Button
        :id="triggerId"
        type="button"
        size="sm"
        variant="outline"
        :aria-label="title"
        :title="compact ? title : undefined"
        :class="{ 'size-8 p-0 has-[>svg]:px-0': compact, 'border-foreground/40 bg-muted text-foreground': active.length }"
      >
        <ListFilter />
        <span v-if="!compact">{{ title }}</span>
        <span v-if="active.length && !compact" class="text-xs tabular-nums">{{ active.length }}</span>
      </Button>
    </PopoverTrigger>
    <PopoverContent :align="align ?? 'start'" :aria-label="title" :collision-padding="8" class="flex w-92 flex-col overflow-hidden p-0">
      <div class="min-h-0 overflow-y-auto overscroll-contain p-3">
        <p v-if="scope" class="mb-3 text-sm font-medium text-muted-foreground">{{ scope }}</p>
        <template v-for="(group, index) in sections" :key="group.key">
          <FilterChoices
            v-if="index < 3 || sections.length <= 4"
            :class="{ 'mt-3': index }"
            :group="group"
            :selected="selection[group.key] ?? []"
            @toggle="toggle(group, $event)"
          />
          <Collapsible v-else :default-open="!!selection[group.key]?.length" :class="{ 'mt-3 border-t pt-1.5': index === 3 }">
            <CollapsibleTrigger as-child>
              <Button variant="ghost" size="sm" class="group h-8 w-full justify-start gap-2 px-0 text-sm hover:bg-muted has-[>svg]:px-0">
                <span class="min-w-0 truncate">{{ group.label }}</span>
                <span v-if="selection[group.key]?.length" class="text-xs text-muted-foreground">{{ selection[group.key]?.length }}</span>
                <ChevronDown class="ml-auto size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <FilterChoices class="pb-2 pt-1" :group="group" hide-title :selected="selection[group.key] ?? []" @toggle="toggle(group, $event)" />
            </CollapsibleContent>
          </Collapsible>
        </template>
        <slot />
      </div>
      <div class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3 py-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          class="-ml-1.5 h-auto min-h-8 max-w-full px-1.5 text-[13px] whitespace-normal"
          :disabled="!active.length"
          @click="remove()"
        >
          <span>{{ clearLabel }}</span>
        </Button>
        <Button type="button" size="sm" class="ml-auto h-auto min-h-8 max-w-full px-2 text-[13px] whitespace-normal" @click="open = false">
          <span>{{ t("filters.results") }}</span>
          <span
            v-if="count !== undefined"
            role="status"
            :aria-label="t('filters.results')"
            :data-count="busy ? undefined : count"
            class="rounded-sm bg-primary-foreground/15 px-1.5 text-xs tabular-nums"
            >{{ busy ? "…" : n(count) }}</span
          >
        </Button>
      </div>
    </PopoverContent>
  </Popover>
  <FilterSummary :trigger-id="triggerId" :active="active" @remove="remove" @clear="remove()" />
</template>
