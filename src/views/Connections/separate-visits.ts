import { pageOf } from "./catalog.ts";
import type { CompareTab, Comparison, ComparisonMember, ComparisonRow, LinkedPair, Selection, Subject } from "./connections.ts";
import { intersect, type ConnectionHistory, type RecordSet } from "./history.ts";

type Context = Record<CompareTab, Map<string, number>>;
const categories = ["people", "worlds", "groups"] as const;

function increment(map: Map<string, number>, id: string) {
  map.set(id, (map.get(id) ?? 0) + 1);
}

function countShared(a: Map<string, number>, b: Map<string, number>): number {
  if (a.size > b.size) return countShared(b, a);
  let matched = 0;
  for (const id of a.keys()) if (b.has(id)) matched++;
  return matched;
}

function contextFor(history: ConnectionHistory, record: RecordSet): Context {
  const people = new Map<string, number>();
  const worlds = new Map<string, number>();
  const groups = new Map<string, number>();
  for (const entry of record.meetings) {
    increment(worlds, entry.visit.world.id);
    if (entry.visit.host) increment(groups, entry.visit.host.id);
    for (const [id, stay] of entry.visit.stays) {
      if (id === record.entity.id || !history.friends.has(id)) continue;
      if (intersect(entry.spans, stay.spans).length) increment(people, id);
    }
  }
  return { people, worlds, groups };
}

function member(record: RecordSet): ComparisonMember {
  const first = record.meetings[0];
  if (!first) throw new Error("Missing first visit");
  return { entity: record.entity, visits: record.meetings.length, first: first.start, world: first.visit.world };
}

export function separateVisits(history: ConnectionHistory) {
  const contexts = new Map<string, Context>();
  const items: LinkedPair[] = [];
  const dates = new Map<string, number>();

  function context(record: RecordSet): Context {
    const id = record.entity.id;
    let cached = contexts.get(id);
    if (!cached) {
      cached = contextFor(history, record);
      contexts.set(id, cached);
    }
    return cached;
  }

  for (const [id, friend] of history.friends) {
    const record = history.people.get(id);
    if (!record) continue;
    for (const partner of friend.mutuals) {
      const other = history.people.get(partner);
      if (partner === id || !other?.entity.friend || context(record).people.has(partner)) continue;
      const [left, right] = id < partner ? [record, other] : [other, record];
      const key = left.entity.id + ":" + right.entity.id;
      const previous = dates.get(key);
      dates.set(key, Math.max(previous ?? 0, friend.recorded));
      if (previous !== undefined) continue;
      const a = context(left);
      const b = context(right);
      const counts = { people: countShared(a.people, b.people), worlds: countShared(a.worlds, b.worlds), groups: countShared(a.groups, b.groups) };
      items.push({ entity: left.entity, partner: right.entity, counts });
    }
  }
  items.sort((a, b) => b.counts.people - a.counts.people || b.counts.worlds - a.counts.worlds || b.counts.groups - a.counts.groups);

  function compare(subject: Subject, selection: Selection): Comparison | null {
    const { person, partner, world, group } = subject;
    const recorded = dates.get(person + ":" + partner);
    if (recorded === undefined || world || group) return null;
    const first = history.people.get(person);
    const second = history.people.get(partner);
    if (!first || !second) return null;
    const a = context(first);
    const b = context(second);
    const tabs = categories.map((id) => ({ id, count: countShared(a[id], b[id]) })).filter((tab) => tab.count);
    const tab = tabs.find((entry) => entry.id === selection.tab)?.id ?? tabs[0]?.id ?? "people";
    const search = selection.search.trim().toLowerCase();
    const rows: ComparisonRow[] = [];
    for (const [id, left] of a[tab]) {
      const right = b[tab].get(id);
      const entry = history.find(id);
      if (!right || !entry || (search && !entry.terms.includes(search))) continue;
      rows.push({ entity: entry.entity, visits: [left, right] });
    }
    rows.sort((x, y) => Math.min(...y.visits) - Math.min(...x.visits) || x.entity.name.localeCompare(y.entity.name));
    return { subject, members: [member(first), member(second)], recorded, tabs, tab, rows: pageOf(rows, selection.page, 20) };
  }
  return { items, compare };
}
