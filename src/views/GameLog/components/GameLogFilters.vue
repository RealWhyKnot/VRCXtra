<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { storeToRefs } from "pinia";
import ListFilters from "@/components/filters/ListFilters.vue";
import InputGroupField from "@/components/ui/input-group/InputGroupField.vue";
import { useGameLogStore } from "@/stores/gameLog";
import type { EntityFilterKind } from "@/stores/gameLog/entity-filters";
import type { FilterGroup, FilterValues } from "@/shared/filters/selection";

const props = defineProps<{ groups: FilterGroup[]; count?: number | undefined; busy: boolean }>();
const selected = defineModel<FilterValues>({ required: true });
const emit = defineEmits<{ input: [value: string]; commit: [] }>();
const { t } = useI18n();
const store = useGameLogStore();
const { entityCreatorDisplay, entityParticipantDisplay } = storeToRefs(store);

const names = computed(() => [
  { key: "creator" as const, label: t("filters.host"), value: entityCreatorDisplay.value },
  { key: "participant" as const, label: t("filters.participant"), value: entityParticipantDisplay.value },
]);
const sections = computed<FilterGroup[]>(() => [
  ...props.groups,
  ...names.value.map(({ key, label, value }) => ({ key, label, prefix: true, summaryOnly: true, options: [{ value: "set", label: value }] })),
]);
const filters = computed<FilterValues>({
  get: () => {
    const current = { ...selected.value };
    for (const { key, value } of names.value) if (value.trim()) current[key] = ["set"];
    return current;
  },
  set: ({ creator, participant, ...rest }) => {
    if (!creator?.length && entityCreatorDisplay.value) store.setEntityFilterInput("creator", "");
    if (!participant?.length && entityParticipantDisplay.value) store.setEntityFilterInput("participant", "");
    selected.value = rest;
  },
});
function update(kind: EntityFilterKind, value: unknown) {
  const text = typeof value === "string" ? value : "";
  store.setEntityFilterInput(kind, text);
  emit("input", text);
}
</script>

<template>
  <ListFilters v-model="filters" :groups="sections" :count="count" :busy="busy">
    <div class="mt-3 grid grid-cols-2 gap-2">
      <label v-for="field in names" :key="field.key" class="flex min-w-0 flex-col gap-1 text-sm font-medium">
        {{ field.label }}
        <InputGroupField
          :model-value="field.value"
          :maxlength="100"
          size="sm"
          clearable
          :aria-label="field.label"
          :placeholder="t('view.game_log.' + field.key + '_placeholder')"
          @update:model-value="update(field.key, $event)"
          @keyup.enter="emit('commit')"
        />
      </label>
    </div>
  </ListFilters>
</template>
