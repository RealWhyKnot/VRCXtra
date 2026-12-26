import type { ComposerTranslation } from "vue-i18n";
import { accessTypeLocaleKeyMap } from "../constants/access-type";
import { DISCOVER_REGIONS } from "../utils/instance-discovery";
import { parseLocation, resolveRegion, translateAccessType } from "../utils/location-parser";
import { regionName } from "../utils/region";
import { matchesChoice, type FilterGroup, type FilterValues } from "./selection";

export function accessGroup(t: ComposerTranslation): FilterGroup {
  return {
    key: "access",
    label: t("dialog.new_instance.access_type"),
    options: [
      ...["public", "friends+", "friends", "groupPublic", "groupPlus", "group", "invite+", "invite"].map((value) => ({
        value,
        label: translateAccessType(value, t, accessTypeLocaleKeyMap),
      })),
      { value: "private", label: t("view.favorite.private") },
    ],
  };
}

export function regionGroup(t: ComposerTranslation): FilterGroup {
  return { key: "region", label: t("dialog.new_instance.region"), options: DISCOVER_REGIONS.map((value) => ({ value, label: regionName(value, t) })) };
}

export function matchesLocation(location: string | undefined | null, filters: FilterValues) {
  if (!filters["access"]?.length && !filters["region"]?.length) return true;
  const parsed = parseLocation(location);
  const access = parsed.isPrivate ? "private" : parsed.accessTypeName;
  const region = resolveRegion(parsed);
  return matchesChoice(filters, "access", access) && matchesChoice(filters, "region", region === "usw" ? "us" : region);
}
