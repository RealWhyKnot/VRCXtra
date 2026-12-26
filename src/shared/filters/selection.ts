export type FilterValues = Record<string, string[]>;
export type FilterOption = { value: string; label: string; status?: Record<string, boolean> | null };
export type FilterGroup = {
  key: string;
  label: string;
  options: FilterOption[];
  single?: boolean;
  summaryOnly?: boolean;
  prefix?: boolean;
};

export function namedGroup(key: string, label: string, values: Iterable<string | null | undefined>): FilterGroup {
  const names = new Set<string>();
  for (const value of values) if (value?.trim()) names.add(value);
  return {
    key,
    label,
    prefix: true,
    options: Array.from(names)
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value, label: value })),
  };
}

export function toggleChoice(current: FilterValues, group: FilterGroup, value: string): FilterValues {
  const selected = current[group.key] ?? [];
  const next = selected.includes(value) ? selected.filter((item) => item !== value) : group.single ? [value] : [...selected, value];
  if (next.length) return { ...current, [group.key]: next };
  return Object.fromEntries(Object.entries(current).filter(([key]) => key !== group.key));
}

export function hasSelection(selection: FilterValues): boolean {
  return Object.values(selection).some((values) => values.length > 0);
}

export function matchesChoice(selection: FilterValues, key: string, value: string | undefined | null): boolean {
  const selected = selection[key];
  return !selected?.length || (value != null && selected.includes(value));
}

export function activeChoices(groups: FilterGroup[], selection: FilterValues) {
  return groups.flatMap((group) => {
    const selected = selection[group.key];
    if (!selected?.length) return [];
    const labels = new Map(group.options.map(({ value, label }) => [value, label]));
    return selected.map((value, index) => {
      const label = labels.get(value) ?? value;
      return { group, key: group.key, value, alternative: index > 0, label: group.prefix ? `${group.label} · ${label}` : label };
    });
  });
}
