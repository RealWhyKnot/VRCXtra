<template>
  <section class="flex min-h-0 min-w-0 flex-col gap-2" :aria-label="t('view.connections.title')">
    <div :class="['grid shrink-0 gap-2', category !== 'links' && '@[28rem]/connections:grid-cols-2 @[42rem]/connections:grid-cols-1']">
      <Select v-if="category !== 'links'" :model-value="result.mode" @update:model-value="pick">
        <SelectTrigger
          size="sm"
          class="h-auto! min-h-8 w-full min-w-0 py-1! text-left whitespace-normal!"
          :aria-label="label(result.mode)"
          data-testid="connections-mode"
        >
          <SelectValue class="min-w-0 wrap-anywhere whitespace-normal" :title="label(result.mode)" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="mode in modes" :key="mode" :value="mode">{{ label(mode) }}</SelectItem>
        </SelectContent>
      </Select>
      <InputGroupField
        size="sm"
        clearable
        :model-value="explorer.search"
        :placeholder="placeholder"
        :aria-label="t('nav_tooltip.search') + ' · ' + label(result.mode)"
        :maxlength="100"
        @update:model-value="emit('browse', { search: $event })"
      >
        <template #leading><Search class="size-4" /></template>
      </InputGroupField>
    </div>
    <p v-if="hint" class="text-xs text-muted-foreground">{{ hint }}</p>
    <div ref="list" class="min-h-0 flex-1 overflow-y-auto" data-catalog data-testid="connections-catalog" @keydown="navigateRows">
      <button
        v-for="row in result.catalog.items"
        :key="row.entity.id + row.partner?.id"
        type="button"
        class="group/row flex min-h-14 w-full cursor-pointer items-center gap-2 rounded-md border border-transparent px-2 py-1.5 text-left text-sm hover:bg-accent focus-visible:outline-offset-[-2px] aria-current:border-(--chart-2)/65 aria-current:bg-accent"
        :aria-current="selected(row) || undefined"
        :data-anchor="row.entity.id + (row.partner?.id ?? '')"
        @click="emit('choose', subjectFor(row.entity.id, row.partner?.id))"
      >
        <span v-if="!row.partner" class="flex shrink-0">
          <ConnectionMark :entity="row.entity" />
        </span>
        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span v-if="row.partner" class="flex min-w-0 flex-col font-medium" :title="name(row)">
            <span class="truncate">{{ row.entity.name }}</span>
            <span class="truncate"><span class="text-muted-foreground">+ </span>{{ row.partner.name }}</span>
          </span>
          <span v-else class="truncate font-medium" :title="row.entity.name">{{ row.entity.name }}</span>
          <span class="text-xs text-muted-foreground tabular-nums">{{ stat(row, result.mode) }}</span>
        </span>
        <ChevronRight class="size-4 shrink-0 text-muted-foreground group-hover/row:text-foreground" aria-hidden="true" />
      </button>
      <div v-if="!result.catalog.count" class="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
        {{ t("common.no_matching_records") }}
        <Button v-if="result.mode !== 'everyone'" size="sm" variant="outline" @click="emit('browse', { mode: 'everyone' })">{{ label("everyone") }}</Button>
      </div>
    </div>
    <ConnectionPager :page="result.catalog" @change="emit('browse', { page: $event })" />
  </section>
</template>

<script setup lang="ts">
import { ChevronRight, Search } from "lucide-vue-next";
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "@/components/ui/button/Button.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";
import Select from "@/components/ui/select/Select.vue";
import SelectContent from "@/components/ui/select/SelectContent.vue";
import SelectItem from "@/components/ui/select/SelectItem.vue";
import SelectTrigger from "@/components/ui/select/SelectTrigger.vue";
import SelectValue from "@/components/ui/select/SelectValue.vue";
import { useConnectionLabels } from "./connection-labels";
import { categories, categoryFor, subjectFor, type Explorer, type CatalogItem, type Snapshot, type Subject } from "./connections";
import { navigateRows } from "./connection-navigation";
import ConnectionMark from "./ConnectionMark.vue";
import ConnectionPager from "./ConnectionPager.vue";

const props = defineProps<{ explorer: Explorer; result: Snapshot }>();
const emit = defineEmits<{ browse: [change: Partial<Explorer>]; choose: [subject: Subject] }>();
const { t } = useI18n();
const { label, name, stat } = useConnectionLabels();
const list = ref<HTMLElement>();
const category = computed(() => categoryFor(props.result.mode));
const modes = computed(() => categories[category.value]);
const placeholder = computed(() => {
  if (category.value === "groups") return t("view.tools.my_groups.search_placeholder");
  return t(category.value === "worlds" ? "view.connections.search_worlds" : "view.connections.search_people");
});
const hint = computed(() => {
  if (category.value === "links") return t("view.connections.separate");
  if (category.value === "trios") return t("view.connections.trios_hint");
  if (props.result.mode === "together") return t("view.connections.together_hint");
  return props.result.mode === "familiar" ? t("view.connections.familiar_hint") : "";
});

function pick(value: unknown) {
  const mode = modes.value.find((entry) => entry === value);
  if (mode && mode !== props.result.mode) emit("browse", { mode });
}

function selected(row: CatalogItem) {
  const subject = props.result.detail?.subject ?? props.result.comparison?.subject;
  if (!subject) return false;
  if (category.value === "groups") return row.entity.id === subject.group;
  if (category.value === "worlds") return row.entity.id === subject.world;
  return row.entity.id === subject.person && (!row.partner || row.partner.id === subject.partner);
}

watch(
  () => props.explorer,
  () => list.value?.scrollTo(0, 0)
);
</script>
