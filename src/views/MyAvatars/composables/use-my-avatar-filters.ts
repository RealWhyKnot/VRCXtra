import { computed, ref, type Ref } from "vue";
import type { ComposerTranslation } from "vue-i18n";
import { matchesContent, visibilityGroup } from "@/shared/filters/content";
import { dateGroup, useDateWindow } from "@/shared/filters/dates";
import { platformGroup } from "@/shared/filters/people";
import { matchesChoice, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import type { MyAvatar } from "../types";

export function useMyAvatarFilters(t: ComposerTranslation, avatars: Ref<MyAvatar[]>) {
  const searchText = ref("");
  const filters = ref<FilterValues>({});
  const range = useDateWindow(filters);

  const filterGroups = computed<FilterGroup[]>(() => {
    const tags = new Set<string>();
    for (const avatar of avatars.value) {
      for (const { tag } of avatar.$tags ?? []) if (tag) tags.add(tag);
    }
    return [
      platformGroup(t),
      visibilityGroup(t),
      dateGroup(t, t("filters.updated")),
      {
        key: "usage",
        label: t("dialog.avatar.info.time_spent"),
        single: true,
        options: [
          { value: "some", label: t("filters.worn") },
          { value: "none", label: t("filters.no_wear") },
        ],
      },
      {
        key: "tags",
        label: t("dialog.avatar.info.tags"),
        options: tags.size
          ? [
              { value: "", label: t("filters.no_tags") },
              ...Array.from(tags)
                .sort((a, b) => a.localeCompare(b))
                .map((value) => ({ value, label: value })),
            ]
          : [],
      },
    ];
  });

  const filteredAvatars = computed(() => {
    const query = searchText.value.trim().toLowerCase();
    const selected = filters.value;
    if (!query && !Object.keys(selected).length) return avatars.value;
    const tags = selected["tags"];
    return avatars.value.filter((avatar) => {
      if (!matchesContent(avatar, selected, range.value)) return false;
      if (!matchesChoice(selected, "usage", (avatar.$timeSpent ?? 0) > 0 ? "some" : "none")) return false;
      if (tags?.length && !(avatar.$tags?.length ? avatar.$tags.some(({ tag }) => tags.includes(tag)) : tags.includes(""))) return false;
      return !query || avatar.name.toLowerCase().includes(query) || avatar.$tags?.some(({ tag }) => tag.toLowerCase().includes(query));
    });
  });

  return { searchText, filters, filterGroups, filteredAvatars };
}
