import { isToolNavKey } from "../shared/constants/tools";
import { navDefinitions } from "../shared/constants/ui";
import { createBaseDefaultNavLayout } from "./nav-menu/nav-layout-defaults";
import type { NavDefinition, NavTranslate } from "./nav-menu/nav-menu-types";

export type SearchPage = {
  key: string;
  title: string;
  section: string;
  icon: string;
  name: string;
  params?: { id: string } | undefined;
};

export function searchPages(t: NavTranslate, dashboards: NavDefinition[]): SearchPage[] {
  const sections = new Map<string, string>();
  for (const entry of createBaseDefaultNavLayout(t)) {
    if (entry.type === "folder" && entry.name) {
      for (const key of entry.items) sections.set(key, entry.name);
    }
  }
  const entries: NavDefinition[] = [
    ...navDefinitions,
    { key: "settings", icon: "ri-settings-3-line", labelKey: "nav_tooltip.settings", tooltip: "nav_tooltip.settings", routeName: "settings" },
    ...dashboards,
  ];
  return entries.flatMap((entry) => {
    if (!entry.routeName || entry.action) return [];
    return [
      {
        key: entry.key,
        title: entry.isDashboard ? entry.labelKey : t(entry.labelKey),
        icon: entry.icon ?? "ri-pages-line",
        section: isToolNavKey(entry.key) ? t("nav_tooltip.tools") : (sections.get(entry.key) ?? ""),
        name: entry.routeName,
        params: entry.routeParams,
      },
    ];
  });
}

const normalize = (value: string) => value.toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();

export function matchPages(pages: SearchPage[], query: string) {
  const target = normalize(query);
  if (!target) return pages;
  const words = target.split(/\s+/);
  return pages
    .flatMap((page) => {
      const title = normalize(page.title);
      const label = `${title} ${normalize(page.section)}`;
      if (!words.every((word) => label.includes(word))) return [];
      const rank = title === target ? 0 : title.startsWith(target) ? 1 : title.includes(target) ? 2 : 3;
      return [{ page, rank }];
    })
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.page);
}
