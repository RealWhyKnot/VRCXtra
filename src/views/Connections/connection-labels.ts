import { useI18n } from "vue-i18n";
import { timeToText } from "@/shared/utils/base/format";
import type { CatalogItem, Mode } from "./connections";

export function useConnectionLabels() {
  const { t } = useI18n();
  function label(mode: Mode) {
    if (mode === "groupFirsts") return t("view.connections.firsts");
    if (mode === "hosts") return t("view.connections.frequent");
    return t(mode === "friends" ? "view.tools.people_patterns.friends" : "view.connections." + mode);
  }

  function name(row: CatalogItem) {
    return row.partner ? row.entity.name + " + " + row.partner.name : row.entity.name;
  }

  function stat(row: CatalogItem, mode: Mode) {
    if ("counts" in row) return t("view.connections.same_people", row.counts.people);
    switch (mode) {
      case "links":
        return "";
      case "before":
        return t("view.connections.earlier", row.before);
      case "together":
        return t("view.connections.encounters", row.firsts);
      case "reunions":
        return t("view.connections.gap", row.gap);
      case "groupFirsts":
      case "firsts":
        return t("view.connections.first_friends", row.firsts);
      case "hosts":
      case "frequent":
        return t("view.connections.visits", row.visits);
      case "time":
        return timeToText(row.duration);
      case "places":
        return t("view.connections.world_count", row.worlds);
      case "days":
        return t("view.connections.day_count", row.days) + " · " + t("view.connections.world_count", row.worlds);
      case "everyone":
      case "familiar":
      case "friends":
        return t("view.connections.day_count", row.days) + " · " + timeToText(row.duration);
    }
  }

  return { label, name, stat };
}
