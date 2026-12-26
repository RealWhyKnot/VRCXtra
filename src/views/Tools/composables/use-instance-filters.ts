import { computed, ref, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import { capacity, players } from "@/shared/filters/counts";
import { regionGroup } from "@/shared/filters/locations";
import { matchesChoice, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import type { DiscoveredInstance, DiscoverFilters } from "@/shared/utils/instance-discovery";
import { regionName } from "@/shared/utils/region";
import type { InstanceBrowserSource } from "./use-instance-browser";

export function useInstanceFilters(
  source: Ref<InstanceBrowserSource>,
  matches: Ref<DiscoveredInstance[]>,
  hasFriends: (instance: DiscoveredInstance) => boolean
) {
  const { t } = useI18n();
  const activeFilters = ref<FilterValues>({});
  const activeGroups = computed<FilterGroup[]>(() => [
    {
      key: "room",
      label: t("filters.presence"),
      single: true,
      options: [
        { value: "open", label: t("filters.space") },
        { value: "full", label: t("view.tools.instance_browser.full") },
      ],
    },
    { key: "friends", label: t("side_panel.friends"), options: [{ value: "yes", label: t("view.tools.people_patterns.with_friends") }] },
    regionGroup(t),
    players.group(t("dialog.world.info.players")),
    capacity.group(t("dialog.world.info.capacity")),
  ]);

  const isActiveFiltered = computed(() => source.value === "active" && Object.keys(activeFilters.value).length > 0);
  const visibleInstances = computed(() => {
    if (!isActiveFiltered.value) return matches.value;
    const selected = activeFilters.value;
    return matches.value.filter((row) => {
      if (!players.matches(selected, row.userCount) || !capacity.matches(selected, row.capacity)) return false;
      if (!matchesChoice(selected, "region", row.region === "usw" ? "us" : row.region)) return false;
      if (selected["friends"]?.length && !row.friendCount && !hasFriends(row)) return false;
      const room = row.isFull || row.queueSize > 0 ? "full" : row.capacity > row.userCount ? "open" : undefined;
      return matchesChoice(selected, "room", room);
    });
  });
  return { activeFilters, activeGroups, isActiveFiltered, visibleInstances };
}

export function useDiscoverSummary(filters: Ref<DiscoverFilters>, categoryName: (id: string) => string, vibeName: (id: string) => string) {
  const { t } = useI18n();
  return computed(() => {
    const value = filters.value;
    const chips: { key: string; value: string; label: string; remove: () => void }[] = [];
    function add(key: string, label: string, remove: () => void, choice = key) {
      chips.push({ key, value: choice, label, remove });
    }
    if (value.region)
      add("region", regionName(value.region, t), () => {
        value.region = "";
      });
    if (value.platform)
      add("platform", t("view.tools.instance_browser.platform_" + value.platform), () => {
        value.platform = "";
      });
    if (value.categoryId)
      add("categoryId", categoryName(value.categoryId) || value.categoryId, () => {
        value.categoryId = "";
      });
    if (value.minOccupants)
      add("minOccupants", `${t("dialog.world.info.players")} · ${value.minOccupants}+`, () => {
        value.minOccupants = 0;
      });
    for (const id of value.vibeIds)
      add(
        "vibeIds",
        vibeName(id) || id,
        () => {
          value.vibeIds = value.vibeIds.filter((vibe) => vibe !== id);
        },
        id
      );
    if (value.isGroupHosted)
      add("isGroupHosted", t("view.tools.instance_browser.group_hosted"), () => {
        value.isGroupHosted = false;
      });
    if (value.isTrendingOnly)
      add("isTrendingOnly", t("view.tools.instance_browser.trending_only"), () => {
        value.isTrendingOnly = false;
      });
    return chips;
  });
}
