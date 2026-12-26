import type { ComposerTranslation } from "vue-i18n";
import { statusClass, userStatusKey } from "../utils/user";
import { matchesChoice, type FilterGroup, type FilterValues } from "./selection";

type Person = {
  status?: string | null | undefined;
  $trustLevel?: string | undefined;
  $platform?: string | undefined;
  $languages?: readonly { key: string }[] | undefined;
  note?: string | null | undefined;
  $memo?: string | null | undefined;
};

export function matchesPerson(person: Person | undefined, selection: FilterValues): boolean {
  if (selection["status"]?.length && !matchesChoice(selection, "status", person?.status)) return false;
  if (selection["platform"]?.length && !matchesChoice(selection, "platform", person?.$platform)) return false;
  if (selection["rank"]?.length && !matchesChoice(selection, "rank", person?.$trustLevel)) return false;
  const languages = selection["language"];
  if (languages?.length && !person?.$languages?.some(({ key }) => languages.includes(key))) return false;
  if (selection["notes"]?.length) {
    const hasNote = !!person?.note?.trim() || !!person?.$memo?.trim();
    if (!person || !matchesChoice(selection, "notes", hasNote ? "some" : "none")) return false;
  }
  return true;
}

export function friendshipGroup(t: ComposerTranslation): FilterGroup {
  return {
    key: "friend",
    label: t("side_panel.friends"),
    single: true,
    options: [
      { value: "yes", label: t("filters.friends_only") },
      { value: "no", label: t("filters.non_friends") },
    ],
  };
}

export function friendStateGroup(t: ComposerTranslation): FilterGroup {
  return {
    key: "state",
    label: t("filters.presence"),
    options: [
      { value: "online", label: t("filters.in_game") },
      { value: "active", label: t("filters.outside_game") },
      { value: "offline", label: t("view.friends_locations.offline") },
    ],
  };
}

export function platformGroup(t: ComposerTranslation): FilterGroup {
  return {
    key: "platform",
    label: t("table.playerList.platform"),
    options: [
      { value: "standalonewindows", label: "PC" },
      { value: "android", label: "Android" },
      { value: "ios", label: "iOS" },
    ],
  };
}

export function notesGroup(t: ComposerTranslation): FilterGroup {
  return {
    key: "notes",
    label: t("filters.notes"),
    single: true,
    options: [
      { value: "some", label: t("filters.with_note") },
      { value: "none", label: t("filters.without_note") },
    ],
  };
}

export function rankGroup(t: ComposerTranslation): FilterGroup {
  return {
    key: "rank",
    label: t("table.friendList.rank"),
    options: ["Visitor", "New User", "User", "Known User", "Trusted User"].map((value) => ({
      value,
      label: t(`view.settings.appearance.user_colors.trust_levels.${value.toLowerCase().replace(" ", "_")}`),
    })),
  };
}

export function statusGroup(t: ComposerTranslation): FilterGroup {
  return {
    key: "status",
    label: t("table.friendList.status"),
    prefix: true,
    options: ["join me", "active", "ask me", "busy"].map((value) => ({ value, status: statusClass(value), label: t(userStatusKey(value)) })),
  };
}

export function languageGroup(t: ComposerTranslation, people: Iterable<PersonWithLanguages | undefined>): FilterGroup {
  const languages = new Map<string, string>();
  for (const person of people) {
    for (const { key, value } of person?.$languages ?? []) languages.set(key, value);
  }
  return {
    key: "language",
    label: t("table.friendList.language"),
    options: Array.from(languages, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)),
  };
}

type PersonWithLanguages = { $languages?: readonly { key: string; value: string }[] | undefined };
