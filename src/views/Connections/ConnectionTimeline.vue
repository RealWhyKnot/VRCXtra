<template>
  <div v-if="buckets.length > 1" ref="plot" class="min-w-0" data-testid="connections-timeline">
    <div
      class="flex h-14 min-w-0 items-end border-b border-border"
      :aria-label="t('view.connections.visit_label')"
      role="group"
      data-horizontal
      @keydown="navigateRows"
    >
      <template v-for="bar in bars" :key="bar.from">
        <TooltipWrapper v-if="bar.visits" :content="description(bar)" :delay-duration="50">
          <button
            type="button"
            class="group/bar flex h-full min-w-0 flex-1 cursor-pointer items-end justify-center rounded-t-sm px-px hover:bg-accent focus-visible:outline-offset-[-2px]"
            :aria-label="description(bar)"
            :aria-pressed="selected(bar)"
            @click="emit('filter', selected(bar) ? null : { from: bar.from, until: bar.until })"
          >
            <span
              aria-hidden="true"
              class="flex h-(--bar) min-h-1.5 w-full max-w-12 flex-col justify-end overflow-hidden rounded-t-sm bg-(--chart-2) group-hover/bar:ring-1 group-hover/bar:ring-foreground group-aria-pressed/bar:ring-2 group-aria-pressed/bar:ring-foreground"
              :style="{ '--bar': (bar.visits / maximum) * 100 + '%', '--early': (bar.before / bar.visits) * 100 + '%' }"
            >
              <span v-if="hasSplit" class="h-(--early) w-full bg-(--chart-1)" />
            </span>
          </button>
        </TooltipWrapper>
        <span v-else class="flex min-w-0 flex-1 justify-center px-px" aria-hidden="true"><span class="h-0.5 w-full max-w-12 bg-muted-foreground/40" /></span>
      </template>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-x-2 pt-1 text-xs text-muted-foreground">
      <span>{{ month(buckets[0]?.from) }}</span>
      <div v-if="hasSplit" class="order-last flex w-full flex-wrap justify-center gap-x-3 @[24rem]/summary:order-none @[24rem]/summary:w-auto">
        <button
          v-for="key in periods"
          :key="key"
          type="button"
          class="x-link inline-flex min-h-6 items-center gap-1 rounded-sm aria-pressed:text-foreground"
          :aria-pressed="period === key"
          :title="t('view.connections.' + key)"
          @click="emit('filter', period === key ? null : key)"
        >
          <span class="size-2 rounded-sm" :class="key === 'before' ? 'bg-(--chart-1)' : 'bg-(--chart-2)'" aria-hidden="true" />
          {{ t("view.connections." + key + "_label") }} {{ key === "before" ? before : total - before }}
        </button>
      </div>
      <span v-else>{{ t("view.connections.visit_label") }}</span>
      <span>{{ month(last) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useElementSize } from "@vueuse/core";
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import TooltipWrapper from "@/components/ui/tooltip/TooltipWrapper.vue";
import { timeToText } from "@/shared/utils/base/format";
import { navigateRows } from "./connection-navigation";
import type { Bucket, WindowFilter } from "./connections";

const props = defineProps<{ buckets: Bucket[]; last: number; period: WindowFilter }>();
const emit = defineEmits<{ filter: [period: WindowFilter] }>();
const { locale, t } = useI18n();
const periods = ["before", "since"] as const;
const before = computed(() => props.buckets.reduce((n, bar) => n + bar.before, 0));
const total = computed(() => props.buckets.reduce((n, bar) => n + bar.visits, 0));
const hasSplit = computed(() => before.value > 0 && before.value < total.value);
const plot = ref<HTMLElement>();
const { width } = useElementSize(plot);
const formatter = computed(() => new Intl.DateTimeFormat(locale.value, { month: "short", year: "numeric" }));
const bars = computed(() => {
  const size = Math.ceil(props.buckets.length / Math.max(2, Math.floor(width.value / 24)));
  const result: Bucket[] = [];
  props.buckets.forEach((bar, index) => {
    const last = result.at(-1);
    if (!last || index % size === 0) result.push({ ...bar });
    else {
      last.until = bar.until;
      last.visits += bar.visits;
      last.before += bar.before;
      last.duration += bar.duration;
    }
  });
  return result;
});
const maximum = computed(() => Math.max(...bars.value.map((bar) => bar.visits), 1));

function selected(bar: Bucket) {
  const filter = props.period;
  return Boolean(filter && typeof filter === "object" && filter.from === bar.from && filter.until === bar.until);
}

function month(date?: number) {
  return date ? formatter.value.format(date) : "";
}

function description(bar: Bucket) {
  const from = month(bar.from);
  const to = month(Math.min(props.last, bar.until - 1));
  const dates = from === to ? from : from + " \u2013 " + to;
  return [dates, t("view.connections.visits", bar.visits), timeToText(bar.duration)].join(" · ");
}
</script>
