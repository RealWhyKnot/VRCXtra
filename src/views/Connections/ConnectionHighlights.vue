<template>
  <section class="flex min-h-0 min-w-0 flex-col gap-2" :aria-label="t('view.connections.highlights')">
    <div class="min-h-0 flex-1 overflow-y-auto" data-catalog data-testid="connections-highlights" @keydown="navigateRows">
      <button
        v-for="{ mode, row } in result.highlights"
        :key="mode"
        type="button"
        :data-anchor="mode"
        :aria-current="result.mode === mode || undefined"
        class="group/row flex min-h-16 w-full cursor-pointer items-center gap-2 rounded-md border border-transparent px-2 py-2 text-left text-sm hover:bg-accent aria-current:border-(--chart-2)/65 aria-current:bg-accent"
        @click="emit('choose', subjectFor(row.entity.id, row.partner?.id), mode)"
      >
        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="flex items-center gap-1.5 text-xs text-muted-foreground">
            <component :is="icons[mode] ?? UsersRound" aria-hidden="true" class="size-3.5 shrink-0" />
            {{ label(mode) }}
          </span>
          <span class="line-clamp-2 font-semibold wrap-anywhere" :title="name(row)">{{ name(row) }}</span>
          <span class="text-xs tabular-nums">{{ stat(row, mode) }}</span>
        </span>
        <ChevronRight class="size-4 shrink-0 text-muted-foreground group-hover/row:text-foreground" aria-hidden="true" />
      </button>
    </div>
    <Button
      v-if="result.catalog.count > 1"
      variant="outline"
      size="sm"
      class="h-auto! min-h-8 w-full min-w-0 py-1!"
      @click="emit('browse', { mode: result.mode, search: '' })"
    >
      <span class="flex min-w-0 flex-col gap-0.5">
        <span class="truncate text-xs text-muted-foreground" :title="label(result.mode)">{{ label(result.mode) }}</span>
        <span class="whitespace-normal">{{ t("view.connections.see_all", { count: result.catalog.count }) }}</span>
      </span>
      <ChevronRight />
    </Button>
  </section>
</template>

<script setup lang="ts">
import { CalendarDays, ChevronRight, Earth, History, Landmark, Orbit, UserPlus, UserRound, UsersRound } from "lucide-vue-next";
import { useI18n } from "vue-i18n";
import Button from "@/components/ui/button/Button.vue";
import { useConnectionLabels } from "./connection-labels";
import { navigateRows } from "./connection-navigation";
import { subjectFor, type Explorer, type Mode, type Snapshot, type Subject } from "./connections";

defineProps<{ result: Snapshot }>();
const emit = defineEmits<{ browse: [change: Partial<Explorer>]; choose: [subject: Subject, mode: Mode] }>();
const { t } = useI18n();
const { label, name, stat } = useConnectionLabels();
const icons: Partial<Record<Mode, typeof UsersRound>> = {
  before: History,
  together: UserPlus,
  links: Orbit,
  firsts: Earth,
  groupFirsts: Landmark,
  familiar: UserRound,
  reunions: CalendarDays,
  frequent: Earth,
};
</script>
