<script setup lang="ts">
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Users } from "lucide-vue-next";
import { computed, useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import type { ScreenshotSearchRow, ScreenshotSortKey } from "../composables/screenshot-metadata-parse";

const props = defineProps<{
  rows: ScreenshotSearchRow[];
  sort: { key: ScreenshotSortKey; asc: boolean };
  hasMatchColumn: boolean;
  selectedFilePath: string | null;
}>();
const emit = defineEmits<{ sort: [key: ScreenshotSortKey]; select: [index: number] }>();
const { t } = useI18n();
const table = useTemplateRef<HTMLTableElement>("table");
const columns = computed(() =>
  (
    [
      { key: "dateTime", title: t("dialog.screenshot_metadata.col_date") },
      { key: "world", title: t("dialog.screenshot_metadata.col_world") },
      { key: "match", title: t("dialog.screenshot_metadata.col_match") },
      { key: "author", title: t("dialog.screenshot_metadata.col_author") },
      { key: "players", title: t("dialog.screenshot_metadata.col_players") },
    ] as const
  ).filter(({ key }) => key !== "match" || props.hasMatchColumn)
);

function focusSelected() {
  const current = table.value?.querySelector<HTMLButtonElement>('tr[aria-current="true"] button');
  current?.focus({ preventScroll: true });
  current?.scrollIntoView({ block: "nearest", inline: "nearest" });
}
defineExpose({ focusSelected });
</script>

<template>
  <div class="min-h-0 flex-1 overflow-auto scroll-pt-12">
    <table ref="table" class="w-full border-collapse text-sm whitespace-nowrap">
      <thead class="sticky top-0 z-1 bg-background text-muted-foreground">
        <tr>
          <th
            v-for="{ key, title } in columns"
            :key="key"
            scope="col"
            :aria-sort="sort.key === key ? (sort.asc ? 'ascending' : 'descending') : undefined"
            class="border-b text-left"
          >
            <button
              type="button"
              class="flex min-h-9 w-full cursor-pointer items-center gap-1.5 px-3 text-xs font-medium hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              @click="emit('sort', key)"
            >
              {{ title }}
              <component
                :is="sort.key !== key ? ArrowUpDown : sort.asc ? ArrowUp : ArrowDown"
                class="size-3.5"
                :class="{ 'text-foreground': sort.key === key }"
                aria-hidden="true"
              />
            </button>
          </th>
          <th scope="col" class="border-b px-3 text-left text-xs font-medium">{{ t("dialog.screenshot_metadata.col_resolution") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, idx) in rows"
          :key="row.filePath"
          :aria-current="row.filePath === selectedFilePath || undefined"
          class="group/row cursor-pointer border-b transition-colors hover:bg-accent focus-within:bg-accent aria-current:bg-accent [&>td]:px-3 [&>td]:py-1"
          @click="emit('select', idx)"
        >
          <td>
            <button
              type="button"
              class="x-link flex min-h-7 items-center gap-1"
              :aria-label="[t('common.actions.view_details'), row.dateFormatted, row.world, row.match].filter(Boolean).join(' · ')"
              @click.stop="emit('select', idx)"
            >
              <ChevronRight class="size-4 text-muted-foreground group-hover/row:text-foreground" aria-hidden="true" />
              {{ row.dateFormatted }}
            </button>
          </td>
          <td class="max-w-72 truncate" :title="row.world">{{ row.world || "\u2014" }}</td>
          <td v-if="hasMatchColumn" class="max-w-72 truncate" :title="row.match">{{ row.match || "\u2014" }}</td>
          <td class="max-w-72 truncate text-muted-foreground" :title="row.author">{{ row.author || "\u2014" }}</td>
          <td>
            <span class="inline-flex items-center gap-1">
              <Users class="size-3 text-muted-foreground" aria-hidden="true" />
              {{ row.players }}
            </span>
          </td>
          <td class="text-xs">{{ row.resolution }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
