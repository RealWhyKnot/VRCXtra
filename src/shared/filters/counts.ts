import type { ComposerTranslation } from "vue-i18n";
import { commaNumber } from "../utils/base/string";
import { matchesChoice, type FilterGroup, type FilterValues } from "./selection";

export function countFilter(key: string, starts: readonly number[]) {
  const toValue = (start: number) => String(start);
  function group(label: string, format: (n: number) => string = (n) => n.toLocaleString()): FilterGroup {
    return {
      key,
      label,
      prefix: true,
      options: starts.map((start, index) => {
        const next = starts[index + 1];
        return {
          value: toValue(start),
          label: next === undefined ? format(start) + "+" : next === start + 1 ? format(start) : format(start) + "\u2013" + format(next - 1),
        };
      }),
    };
  }

  function matches(selected: FilterValues, count: number | null | undefined) {
    if (!selected[key]?.length) return true;
    if (count == null || !Number.isFinite(count)) return false;
    const first = starts.findLast((value) => count >= value);
    return first !== undefined && matchesChoice(selected, key, toValue(first));
  }
  return { group, matches };
}

export const members = countFilter("members", [0, 100, 1000, 10000]);
export const capacity = countFilter("capacity", [1, 10, 20, 40, 80]);
export const players = countFilter("players", [0, 1, 10, 50]);
export const price = countFilter("price", [0, 1, 1000, 3000, 5000]);

export function priceGroup(t: ComposerTranslation) {
  return price.group(t("filters.price"), (value) => (value === 0 ? t("view.tools.marketplace.free") : commaNumber(value) + "V"));
}
