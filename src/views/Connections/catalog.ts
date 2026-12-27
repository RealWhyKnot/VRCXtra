import { type CatalogItem, type Entity, type Explorer, type Highlight, type Item, type LinkedPair, type Mode, type Page } from "./connections.ts";
import { byDate, day, intersect, meeting, summarize, type ConnectionHistory, type Meeting } from "./history.ts";

export function pageOf<T>(items: T[], index: number, size: number): Page<T> {
  const pages = Math.ceil(items.length / size);
  const page = Math.max(0, Math.min(index, pages - 1));
  return { items: items.slice(page * size, (page + 1) * size), page, pages, count: items.length };
}

export function rank(a: Item, b: Item) {
  return b.days - a.days || b.duration - a.duration || b.visits - a.visits || a.entity.name.localeCompare(b.entity.name);
}

export function makeItem(history: ConnectionHistory, entity: Entity, meetings: Meeting[], partner: Entity | null = null): Item {
  const { totals, gap } = summarize(meetings);
  const added = history.friends.get(entity.id)?.added ?? 0;
  const first = meetings[0]?.start ?? 0;
  return {
    ...totals,
    entity,
    partner,
    gap,
    before: Math.max(0, Math.floor((added - first) / day)),
    firstAt: first,
    firsts: history.firsts.get(entity.id)?.size ?? 0,
    mutual: Boolean(partner && history.mutual(entity.id, partner.id)),
  };
}

function trios(history: ConnectionHistory) {
  const pairs = new Map<string, { entity: Entity; partner: Entity; meetings: Meeting[] }>();
  for (const [id] of history.friends) {
    const record = history.people.get(id);
    if (!record) continue;
    for (const entry of record.meetings) {
      for (const [other, stay] of entry.visit.stays) {
        if (other <= id || !history.friends.has(other)) continue;
        const spans = intersect(entry.spans, stay.spans);
        if (!spans.length) continue;
        const key = id + ":" + other;
        let pair = pairs.get(key);
        if (!pair) {
          const partner = history.people.get(other)?.entity;
          if (!partner) continue;
          pair = { entity: record.entity, partner, meetings: [] };
          pairs.set(key, pair);
        }
        pair.meetings.push(meeting(entry.visit, spans));
      }
    }
  }
  return Array.from(pairs.values(), ({ entity, partner, meetings }) => makeItem(history, entity, meetings.sort(byDate), partner));
}

export function matches(history: ConnectionHistory, row: CatalogItem, text: string): boolean {
  if (!text || history.find(row.entity.id)?.terms.includes(text)) return true;
  return Boolean(row.partner && history.find(row.partner.id)?.terms.includes(text));
}

export function catalogFor(history: ConnectionHistory, links: LinkedPair[]) {
  const people = Array.from(history.people.values(), (record) => makeItem(history, record.entity, record.meetings));
  const worlds = Array.from(history.worlds.values(), (record) => makeItem(history, record.entity, record.meetings));
  const groups = Array.from(history.groups.values(), (record) => makeItem(history, record.entity, record.meetings));
  const available = {
    hasLinks: links.length > 0,
    hasGroups: groups.length > 0,
    groupFirsts: groups.some((item) => item.firsts > 0),
    worldFirsts: worlds.some((item) => item.firsts > 0),
  };
  const friends = people.filter((item) => item.entity.friend);
  const before = friends.filter((item) => item.before > 0);
  const hasHighlights = people.length > 1 && (before.length > 0 || friends.length > 1 || people.some((item) => item.days >= 3));
  const defaultMode: Mode = before.length ? "before" : friends.length ? "friends" : "everyone";
  const lists = new Map<Mode, CatalogItem[]>();
  let pairs: Item[] | null = null;

  function sorted(mode: Mode): CatalogItem[] {
    switch (mode) {
      case "links":
        return links;
      case "before":
        return before.sort((a, b) => b.before - a.before || rank(a, b));
      case "friends":
        return friends.sort(rank);
      case "reunions":
        return people.filter((item) => item.gap >= 30).sort((a, b) => b.gap - a.gap || rank(a, b));
      case "familiar":
        return people.filter((item) => !item.entity.friend && item.days >= 3).sort(rank);
      case "everyone":
        return people.sort(rank);
      case "together":
      case "groupFirsts":
      case "firsts": {
        const records = mode === "together" ? friends : mode === "firsts" ? worlds : groups;
        return records.filter((item) => item.firsts).sort((a, b) => b.firsts - a.firsts || rank(a, b));
      }
      case "hosts":
      case "frequent":
        return (mode === "frequent" ? worlds : groups).sort((a, b) => b.visits - a.visits || rank(a, b));
      case "days":
      case "places":
      case "time": {
        pairs ??= trios(history);
        const items = pairs.slice();
        if (mode === "time") return items.sort((a, b) => b.duration - a.duration || rank(a, b));
        if (mode === "places") return items.sort((a, b) => b.worlds - a.worlds || rank(a, b));
        return items.sort(rank);
      }
    }
  }

  function list(mode: Mode) {
    const items = lists.get(mode) ?? sorted(mode);
    lists.set(mode, items);
    return items;
  }

  let featured: Highlight[] | null = null;
  function highlightsFor() {
    if (featured) return featured;
    const choices: Mode[] = ["before", "together", "links", "days", "firsts", "groupFirsts", "familiar", "reunions", "friends"];
    if (!available.worldFirsts) choices.push("frequent");
    featured = [];
    for (const mode of choices) {
      const row = list(mode)[0];
      if (row) featured.push({ mode, row });
    }
    return featured;
  }

  let previous: { mode: Mode; text: string; filtered: CatalogItem[] } | null = null;
  return (explorer: Explorer) => {
    const highlights = explorer.highlights && hasHighlights ? highlightsFor() : [];
    const mode = explorer.mode || (highlights[0]?.mode ?? defaultMode);
    const text = explorer.search.trim().toLowerCase();
    if (previous?.mode !== mode || previous.text !== text) {
      const items = list(mode);
      const filtered = text ? items.filter((item) => matches(history, item, text)) : items;
      previous = { mode, text, filtered };
    }
    return { ...available, mode, highlights, hasHighlights, catalog: pageOf(previous.filtered, explorer.page, 24) };
  };
}
