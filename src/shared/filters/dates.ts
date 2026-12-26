import { computed, shallowRef, watch, type Ref } from "vue";
import type { ComposerTranslation } from "vue-i18n";
import type { FilterGroup, FilterValues } from "./selection";

export type DateWindow = { from: string; to: string };

const periodDays = new Map([
  ["month", 30],
  ["week", 7],
  ["today", 1],
  ["yesterday", 1],
  ["nextWeek", 7],
  ["nextMonth", 30],
]);

export function dateWindow(preset: string | undefined, now = new Date()): DateWindow | undefined {
  const isUpcoming = preset === "nextWeek" || preset === "nextMonth";
  const days = periodDays.get(preset ?? "");
  if (!days) return undefined;
  const endDay = now.getDate() + (isUpcoming ? days - 1 : preset === "yesterday" ? -1 : 0);
  const start = new Date(now.getFullYear(), now.getMonth(), endDay - days + 1);
  const end = new Date(now.getFullYear(), now.getMonth(), endDay, 23, 59, 59, 999);
  return { from: start.toISOString(), to: end.toISOString() };
}

export function withinWindow(value: string | number | null | undefined, range: DateWindow | undefined): boolean {
  if (!range) return true;
  if (value == null || value === "") return false;
  const time = typeof value === "number" ? value : Date.parse(value);
  return time >= Date.parse(range.from) && time <= Date.parse(range.to);
}

export function useDateWindow(selection: Ref<FilterValues>) {
  return usePeriod(computed(() => selection.value["date"]?.[0]));
}

function usePeriod(preset: Ref<string | undefined>) {
  const clock = shallowRef(new Date());
  watch(
    preset,
    (value, _, cleanup) => {
      if (!dateWindow(value)) return;
      let timer: ReturnType<typeof setTimeout>;
      function update() {
        const now = new Date();
        clock.value = now;
        const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        timer = setTimeout(update, next.getTime() - now.getTime());
      }
      update();
      cleanup(() => clearTimeout(timer));
    },
    { immediate: true, flush: "sync" }
  );
  return computed(() => dateWindow(preset.value, clock.value));
}

export function rangeLabel(locale: string, from: string, to: string) {
  const formatter = new Intl.DateTimeFormat(locale.replace("_", "-"));
  if (from && to) return formatter.formatRange(new Date(from), new Date(to));
  return from || to ? formatter.format(new Date(from || to)) : "";
}

export function useCalendarBounds() {
  const choice = shallowRef<string | DateWindow>({ from: "", to: "" });
  const preset = computed(() => (typeof choice.value === "string" ? choice.value : undefined));
  const relative = usePeriod(preset);
  const dates = computed(() => (typeof choice.value === "string" ? relative.value : choice.value));

  function setRange(from: string, to: string) {
    choice.value = { from, to };
  }
  function setPreset(value: string) {
    choice.value = value;
  }
  function bound(key: keyof DateWindow) {
    return computed({
      get: () => dates.value?.[key] ?? "",
      set: (value: string) => {
        const { from = "", to = "" } = dates.value ?? {};
        choice.value = { from, to, [key]: value };
      },
    });
  }

  return { from: bound("from"), to: bound("to"), preset, setPreset, setRange };
}

export function dateGroup(t: ComposerTranslation, label = t("table.feed.date")): FilterGroup {
  return {
    key: "date",
    label,
    single: true,
    prefix: true,
    options: [
      { value: "today", label: t("filters.today") },
      { value: "yesterday", label: t("filters.yesterday") },
      { value: "week", label: t("dialog.user.activity.period_7") },
      { value: "month", label: t("dialog.user.activity.period_30") },
    ],
  };
}
