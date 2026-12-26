import type { ComposerTranslation } from "vue-i18n";
import type { FilterGroup } from "./selection";

export function favoritesGroup(t: ComposerTranslation): FilterGroup {
  return {
    key: "favorites",
    label: t("nav_tooltip.favorites"),
    summaryOnly: true,
    options: [{ value: "only", label: t("filters.favorite") }],
  };
}

export function typeGroup(t: ComposerTranslation, keys: readonly string[], prefix: string): FilterGroup {
  return {
    key: "type",
    label: t("table.feed.type"),
    options: keys.map((value) => ({ value, label: t(prefix + "." + value) })),
  };
}
