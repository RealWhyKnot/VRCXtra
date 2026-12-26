import type { ComposerTranslation } from "vue-i18n";
import { getAvailablePlatforms } from "../utils/platform-utils";
import { withinWindow, type DateWindow } from "./dates";
import { matchesChoice, type FilterGroup, type FilterValues } from "./selection";

export type ContentDetails = {
  releaseStatus?: string | null | undefined;
  unityPackages?: Parameters<typeof getAvailablePlatforms>[0];
  supportedPlatforms?: Parameters<typeof getAvailablePlatforms>[1];
  updated_at?: string | null | undefined;
};

export function visibilityGroup(t: ComposerTranslation): FilterGroup {
  return {
    key: "visibility",
    label: t("dialog.avatar.info.visibility"),
    single: true,
    options: [
      { value: "public", label: t("view.search.avatar.public") },
      { value: "private", label: t("view.search.avatar.private") },
    ],
  };
}

export function matchesContent(content: ContentDetails | undefined | null, selected: FilterValues, range?: DateWindow): boolean {
  if (!matchesChoice(selected, "visibility", content?.releaseStatus) || !withinWindow(content?.updated_at, range)) return false;
  const platforms = selected["platform"];
  if (!platforms?.length) return true;
  const { isPC, isQuest, isIos } = getAvailablePlatforms(content?.unityPackages, content?.supportedPlatforms);
  return (isPC && platforms.includes("standalonewindows")) || (isQuest && platforms.includes("android")) || (isIos && platforms.includes("ios"));
}
