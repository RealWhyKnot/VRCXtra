<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { Check } from "lucide-vue-next";
import type { FilterGroup } from "@/shared/filters/selection";
import Button from "@/components/ui/button/Button.vue";
import InputGroupSearch from "@/components/ui/input-group/InputGroupSearch.vue";

const props = defineProps<{ group: FilterGroup; selected: readonly string[]; hideTitle?: boolean }>();
const emit = defineEmits<{ toggle: [value: string] }>();
const { t } = useI18n();
const search = ref("");
const searchable = computed(() => props.group.options.length > 12);
const limit = ref(24);
const list = useTemplateRef<HTMLDivElement>("list");
watch(search, () => {
  limit.value = 24;
  if (list.value) list.value.scrollTop = 0;
});
const choices = computed(() => {
  const term = searchable.value ? search.value.toLocaleLowerCase().trim() : "";
  return term ? props.group.options.filter((item) => item.label.toLocaleLowerCase().includes(term)) : props.group.options;
});
</script>

<template>
  <fieldset class="min-w-0" :data-filter-group="group.key">
    <legend :class="hideTitle ? 'sr-only' : 'mb-1.5 max-w-full text-sm font-medium'">{{ group.label }}</legend>
    <InputGroupSearch
      v-if="searchable"
      v-model="search"
      size="sm"
      class="mb-1.5"
      :placeholder="t('view.search.search_placeholder')"
      :aria-label="group.label"
    />
    <div
      ref="list"
      class="gap-1.5"
      :class="[group.key === 'date' ? 'grid grid-cols-2' : 'flex flex-wrap', { 'max-h-36 overflow-y-auto overscroll-contain p-1 -m-1': searchable }]"
    >
      <Button
        v-for="choice in choices.slice(0, limit)"
        :key="choice.value"
        type="button"
        size="sm"
        :variant="selected.includes(choice.value) ? 'default' : 'secondary'"
        class="h-auto min-h-7 max-w-full rounded-lg px-4 py-1 text-left text-[13px] font-normal whitespace-normal shadow-none"
        :aria-pressed="selected.includes(choice.value)"
        :data-value="choice.value"
        @click="emit('toggle', choice.value)"
      >
        <span class="relative flex min-w-0 items-center gap-1.5" :class="{ 'translate-x-2': selected.includes(choice.value) }">
          <Check v-if="selected.includes(choice.value)" class="absolute right-full mr-1 size-3" />
          <i v-if="choice.status" aria-hidden="true" class="x-user-status" :class="choice.status" />
          <span class="min-w-0 wrap-anywhere">{{ choice.label }}</span>
        </span>
      </Button>
      <Button v-if="choices.length > limit" type="button" size="sm" variant="ghost" class="h-7 text-xs" @click="limit += 48">{{
        t("common.load_more")
      }}</Button>
      <span v-if="!choices.length" class="text-sm text-muted-foreground">{{ t("common.no_matching_records") }}</span>
    </div>
  </fieldset>
</template>
