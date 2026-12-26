import { computed, ref, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import { countFilter } from "@/shared/filters/counts";
import { dateGroup, useDateWindow, withinWindow, type DateWindow } from "@/shared/filters/dates";
import { friendshipGroup } from "@/shared/filters/people";
import { matchesChoice, namedGroup, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import { timeToText } from "@/shared/utils/base/format";
import type { PeopleView } from "@/shared/utils/people-patterns";
import type { PeopleRow } from "../people-patterns-columns";

const encounters = countFilter("places", [3, 5, 10, 25]);
const size = countFilter("people", [2, 3, 5, 10]);
const sightings = countFilter("sightings", [1, 3, 10, 25]);
const worlds = countFilter("worlds", [1, 2, 5, 10]);

function minimum(key: string, label: string, values: number[], format: (value: number) => string): FilterGroup {
  return { key, label, prefix: true, single: true, options: values.map((value) => ({ value: String(value), label: format(value) + "+" })) };
}

export function matchesPattern(row: PeopleRow, selected: FilterValues, dates: DateWindow | undefined) {
  const minimumTime = Number(selected["duration"]?.[0] ?? 0);
  switch (row.kind) {
    case "repeat":
      return withinWindow(row.item.lastSeenAt, dates) && encounters.matches(selected, row.item.placeCount) && row.item.timeTogether >= minimumTime;
    case "gatherings":
      return (
        withinWindow(row.item.startedAt, dates) &&
        size.matches(selected, row.item.peopleCount) &&
        row.item.timeTogether >= minimumTime &&
        matchesChoice(selected, "world", row.item.worldName) &&
        matchesChoice(selected, "group", row.item.groupName)
      );
    case "overlap":
      return (
        row.item.timeTogether >= minimumTime &&
        row.item.myShare >= Number(selected["myShare"]?.[0] ?? 0) &&
        row.item.theirShare >= Number(selected["theirShare"]?.[0] ?? 0)
      );
    case "votekicks":
      return withinWindow(row.item.at, dates) && matchesChoice(selected, "outcome", row.item.outcome) && matchesChoice(selected, "world", row.item.worldName);
    case "hosts":
    case "spotted":
      if (
        !withinWindow(row.item.lastSeen, dates) ||
        !sightings.matches(selected, row.item.sightingCount) ||
        !worlds.matches(selected, row.item.uniqueWorldCount) ||
        !matchesChoice(selected, "world", row.item.lastWorldName)
      )
        return false;
      return row.kind === "hosts"
        ? matchesChoice(selected, "withFriends", row.item.friendSightingCount > 0 ? "yes" : "no")
        : matchesChoice(selected, "friend", row.item.isFriend ? "yes" : "no");
  }
}

export function usePeopleFilters(view: Ref<PeopleView>, rows: Record<PeopleView, Ref<PeopleRow[]>>) {
  const { t } = useI18n();
  const label = (key: string) => t("view.tools.people_patterns." + key);
  const saved = ref<Partial<Record<PeopleView, FilterValues>>>({});
  const filters = computed<FilterValues>({
    get: () => saved.value[view.value] ?? {},
    set: (next) => {
      saved.value[view.value] = next;
    },
  });
  function filtered(key: PeopleView) {
    const selected = computed(() => saved.value[key] ?? {});
    const range = useDateWindow(selected);
    return computed(() => {
      const input = rows[key].value;
      if (!Object.keys(selected.value).length) return input;
      return input.filter((row) => matchesPattern(row, selected.value, range.value));
    });
  }
  const filterGroups = computed<FilterGroup[]>(() => {
    const source = rows[view.value].value;
    const duration = minimum("duration", label("time_together"), [900000, 3600000, 18000000, 72000000], timeToText);
    const lastSeen = dateGroup(t, label("last_seen"));
    const when = dateGroup(t, label("when"));
    switch (view.value) {
      case "repeat":
        return [lastSeen, encounters.group(label("instances")), duration];
      case "gatherings":
        return [
          when,
          size.group(label("friends")),
          duration,
          namedGroup(
            "world",
            label("world"),
            source.map((row) => (row.kind === "gatherings" ? row.item.worldName : null))
          ),
          namedGroup(
            "group",
            t("view.tools.my_groups.group"),
            source.map((row) => (row.kind === "gatherings" ? row.item.groupName : null))
          ),
        ];
      case "overlap":
        return [
          duration,
          minimum("myShare", label("my_share"), [10, 25, 50, 75], (value) => `${value}%`),
          minimum("theirShare", label("their_share"), [10, 25, 50, 75], (value) => `${value}%`),
        ];
      case "votekicks":
        return [
          when,
          { key: "outcome", label: label("result"), options: ["started", "passed", "self"].map((value) => ({ value, label: label("outcome_" + value) })) },
          namedGroup(
            "world",
            label("world"),
            source.map((row) => (row.kind === "votekicks" ? row.item.worldName : null))
          ),
        ];
      case "hosts":
      case "spotted":
        return [
          lastSeen,
          sightings.group(label("sightings")),
          view.value === "hosts"
            ? { key: "withFriends", label: label("friends"), options: [{ value: "yes", label: label("with_friends") }] }
            : friendshipGroup(t),
          worlds.group(label("worlds")),
          namedGroup(
            "world",
            label("last_world"),
            source.map((row) => (row.kind === "hosts" || row.kind === "spotted" ? row.item.lastWorldName : null))
          ),
        ];
    }
  });
  return { filters, filterGroups, filtered };
}
