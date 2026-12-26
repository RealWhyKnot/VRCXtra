import { computed, ref } from "vue";
import type { FilterValues } from "../shared/filters/selection";
import { useDateWindow } from "../shared/filters/dates";
import { toStringList } from "./use-persisted-string-array";

export function useActivityFilters(getTypes: () => unknown, setTypes: (types: string[]) => void) {
  const other = ref<FilterValues>({});
  const types = computed(() => toStringList(getTypes()));
  const range = useDateWindow(other);
  const filters = computed<FilterValues>({
    get: () => ({ ...other.value, type: types.value }),
    set: ({ type, ...rest }) => {
      if (type !== types.value) setTypes(type ?? []);
      other.value = rest;
    },
  });
  return { filters, types, range };
}
