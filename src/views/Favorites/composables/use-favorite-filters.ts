import { computed, ref, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import { matchesChoice, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import { useDateWindow, type DateWindow } from "@/shared/filters/dates";
import type { FavoriteGroupSlot, FavoriteObjectCtx, LocalFavoriteGroups } from "@/stores/favorite-types";

type FavoriteEntry = { id: string; name?: string | undefined };
type FavoriteOptions<T extends FavoriteEntry, L> = {
  search: Ref<string>;
  remote: Ref<FavoriteObjectCtx[]>;
  groups: Ref<FavoriteGroupSlot[]>;
  local: Ref<LocalFavoriteGroups<L>>;
  remoteEntry: (favorite: FavoriteObjectCtx) => T | undefined;
  localEntry: (favorite: L) => T | undefined;
  sections: () => FilterGroup[];
  matches: (item: T, query: string, selected: FilterValues, range: DateWindow | undefined) => boolean;
  sortByDate: Ref<boolean>;
  compare?: (a: T, b: T) => number;
};

export function useFavoriteFilters<T extends FavoriteEntry, L>(options: FavoriteOptions<T, L>) {
  const { t } = useI18n();
  const filters = ref<FilterValues>({});
  const range = useDateWindow(filters);
  const query = computed(() => options.search.value.trim().toLowerCase());
  const hasFilters = computed(() => Object.keys(filters.value).length > 0);
  const isSearchActive = computed(() => hasFilters.value || query.value.length >= 3);
  const hasSearchInput = computed(() => hasFilters.value || !!query.value);

  const filterGroups = computed<FilterGroup[]>(() => {
    const groups = options.groups.value.filter((group) => group.count > 0).map((group) => ({ value: group.key, label: group.displayName || group.name }));
    const local = t("view.search.avatar.local");
    for (const name of Object.keys(options.local.value).sort()) {
      if (options.local.value[name]?.length) groups.push({ value: "local:" + name, label: local + " · " + name });
    }
    return [
      {
        key: "source",
        label: t("filters.source"),
        single: true,
        options: [
          { value: "remote", label: "VRChat" },
          { value: "local", label: local },
        ],
      },
      ...options.sections(),
      { key: "group", label: t("side_panel.groups"), options: groups },
    ];
  });

  const entries = computed(() => {
    const all: { entry: T; group: string; source: string }[] = [];
    for (const favorite of options.remote.value) {
      const entry = options.remoteEntry(favorite);
      if (entry?.id) all.push({ entry, group: favorite.groupKey, source: "remote" });
    }
    for (const [group, items] of Object.entries(options.local.value)) {
      for (const item of items ?? []) {
        const entry = options.localEntry(item);
        if (entry?.id) all.push({ entry, group: "local:" + group, source: "local" });
      }
    }
    return all;
  });

  const results = computed(() => {
    const selected = filters.value;
    const search = isSearchActive.value ? query.value : "";
    const unique = new Map<string, T>();
    for (const { entry, group, source } of entries.value) {
      if (unique.has(entry.id) || !matchesChoice(selected, "source", source) || !matchesChoice(selected, "group", group)) continue;
      if (options.matches(entry, search, selected, range.value)) unique.set(entry.id, entry);
    }
    const matches = Array.from(unique.values());
    const isByDate = options.sortByDate.value;
    if (options.compare || !isByDate)
      matches.sort((a, b) => {
        const order = options.compare?.(a, b) ?? 0;
        if (order !== 0 || isByDate) return order;
        return (a.name ?? "").localeCompare(b.name ?? "");
      });
    return matches;
  });

  function resetSearch() {
    filters.value = {};
    options.search.value = "";
  }

  return { filters, filterGroups, results, isSearchActive, hasSearchInput, resetSearch };
}
