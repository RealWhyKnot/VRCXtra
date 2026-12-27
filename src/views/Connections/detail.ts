import { separateVisits } from "./separate-visits.ts";
import { catalogFor, makeItem, matches, pageOf, rank } from "./catalog.ts";
import {
  subjectFor,
  type Bucket,
  type DayRow,
  type Detail,
  type Entity,
  type Item,
  type Query,
  type Selection,
  type Subject,
  type Tab,
  type VisitRow,
} from "./connections.ts";
import { byDate, calendarDay, intersect, meeting, summarize, type ConnectionHistory, type Meeting } from "./history.ts";

function meetingsFor(history: ConnectionHistory, subject: Subject) {
  const record = history.find(subject.person || subject.world || subject.group);
  if (!record) return [];
  const { partner, world } = subject;
  const result: Meeting[] = [];
  for (const entry of record.meetings) {
    if (world && entry.visit.world.id !== world) continue;
    if (subject.group && entry.visit.host?.id !== subject.group) continue;
    if (!partner) {
      result.push(entry);
      continue;
    }
    const other = entry.visit.stays.get(partner);
    if (!other) continue;
    const spans = intersect(entry.spans, other.spans);
    if (spans.length) result.push(meeting(entry.visit, spans));
  }
  return result.sort(byDate);
}

function month(time: number) {
  const date = new Date(time);
  return date.getFullYear() * 12 + date.getMonth();
}

function monthStart(value: number) {
  return new Date(Math.floor(value / 12), value % 12, 1).getTime();
}

function buckets(entries: Meeting[], first: Meeting, last: Meeting, added: number): Bucket[] {
  const from = month(first.start);
  const length = month(last.start) - from + 1;
  const size = [1, 2, 3, 6, 12].find((step) => length <= step * 24) ?? Math.ceil(length / 24);
  const series = Array.from({ length: Math.ceil(length / size) }, (_, index) => ({
    from: monthStart(from + index * size),
    until: monthStart(from + (index + 1) * size),
    visits: 0,
    before: 0,
    duration: 0,
  }));
  for (const entry of entries) {
    const bar = series[Math.floor((month(entry.start) - from) / size)];
    if (!bar) continue;
    bar.visits++;
    if (entry.start < added) bar.before++;
    bar.duration += entry.duration;
  }
  return series;
}

function visitRow(history: ConnectionHistory, subject: Subject, entry: Meeting): VisitRow {
  const { visit, start, duration } = entry;
  const { person, partner } = subject;
  let others = 0;
  let friends = 0;
  for (const [id, stay] of visit.stays) {
    if (id === person || id === partner || !intersect(entry.spans, stay.spans).length) continue;
    others++;
    if (history.friends.has(id)) friends++;
  }
  const name = visit.stays.get(person)?.name;
  const originalName = name && name !== history.people.get(person)?.entity.name ? name : "";
  return { id: visit.id, world: visit.world, group: visit.group, host: visit.host, start, duration, others, friends, originalName };
}

function dayRow([from, meetings]: [number, Meeting[]]): DayRow {
  const date = new Date(from);
  const until = date.setDate(date.getDate() + 1);
  const worlds = new Set<string>();
  const path: string[] = [];
  let duration = 0;
  for (const entry of meetings) {
    duration += entry.duration;
    worlds.add(entry.visit.world.id);
    if (path.length < 4) path.push(entry.visit.world.name);
  }
  return { from, until, path, visits: meetings.length, worlds: worlds.size, duration };
}

function addTo<K>(groups: Map<K, Meeting[]>, id: K, entry: Meeting) {
  const entries = groups.get(id);
  if (entries) entries.push(entry);
  else groups.set(id, [entry]);
}

function groupMeetings(history: ConnectionHistory, subject: Subject, entries: Meeting[]) {
  const days = new Map<number, Meeting[]>();
  const people = new Map<string, Meeting[]>();
  const worlds = new Map<string, Meeting[]>();
  const hosts = new Map<string, Meeting[]>();
  const { person, partner, world } = subject;
  for (const entry of entries) {
    addTo(days, calendarDay(entry.start), entry);
    if (!world) addTo(worlds, entry.visit.world.id, entry);
    if (entry.visit.host && !subject.group) addTo(hosts, entry.visit.host.id, entry);
    for (const [id, stay] of entry.visit.stays) {
      if (id === person || id === partner) continue;
      const spans = intersect(entry.spans, stay.spans);
      if (spans.length) addTo(people, id, meeting(entry.visit, spans));
    }
  }
  const firsts: Item[] = [];
  const companions: Item[] = [];

  const newFriends = partner ? undefined : history.firsts.get(person || world || subject.group);
  for (const [id, meetings] of people) {
    const record = history.people.get(id);
    if (!record) continue;
    const item = makeItem(history, record.entity, meetings);
    item.mutual = !partner && history.mutual(person, id);
    companions.push(item);
    const first = meetings[0];
    if (first && newFriends?.has(id) && record.meetings[0]?.visit.id === first.visit.id) {
      firsts.push({ ...item, firstVisit: { id: first.visit.id, world: first.visit.world.name, duration: first.duration } });
    }
  }
  function places(index: Map<string, Meeting[]>) {
    const result: Item[] = [];
    for (const [id, meetings] of index) {
      const record = history.find(id);
      if (record) result.push(makeItem(history, record.entity, meetings));
    }
    return result.sort(rank);
  }
  return {
    people: companions.sort((a, b) => Number(b.entity.friend) - Number(a.entity.friend) || rank(a, b)),
    worlds: places(worlds),
    groups: places(hosts),
    firsts: firsts.sort((a, b) => b.firstAt - a.firstAt || rank(a, b)),
    days: Array.from(days).reverse(),
    visits: entries.slice().reverse(),
  };
}

function detailFor(history: ConnectionHistory, subject: Subject) {
  const entries = meetingsFor(history, subject);
  const first = entries[0];
  const last = entries.at(-1);
  if (!first || !last) return null;
  const { person, partner, world } = subject;
  const entities: Entity[] = [];
  for (const id of [person, partner, world, subject.group]) {
    const record = history.find(id);
    if (record) entities.push(record.entity);
  }
  const { totals, gap, reunion } = summarize(entries);
  const added = !partner ? (history.friends.get(person)?.added ?? 0) : 0;
  const head = {
    subject,
    entities,
    mutual: history.mutual(person, partner),
    totals,
    first: visitRow(history, subject, first),
    last: visitRow(history, subject, last),
    reunion: reunion && gap >= 30 ? visitRow(history, subject, reunion) : null,
    gap,
    added,
    before: added ? entries.filter((entry) => entry.start < added).length : 0,
    timeline: buckets(entries, first, last, added),
  };

  let current = "";
  let groups: ReturnType<typeof groupMeetings> | null = null;
  return (selection: Selection, shouldShowFirsts: boolean): Detail => {
    const { period, visit } = selection;
    const key = JSON.stringify([period, visit]);
    if (!groups || current !== key) {
      const basis = period && typeof period === "object" && period.basis;
      const source = basis ? new Map(meetingsFor(history, basis).map((entry) => [entry.visit.id, entry.start])) : null;
      const filtered = entries.filter((entry) => {
        if (visit) return entry.visit.id === visit;
        if (period === "before") return entry.start < added;
        if (period === "since") return entry.start >= added;
        const start = source ? source.get(entry.visit.id) : entry.start;
        return !period || (start !== undefined && start >= period.from && start < period.until);
      });
      groups = groupMeetings(history, subject, filtered);
      current = key;
    }
    const tabs: { id: Tab; count: number }[] = [];
    if (groups.people.length || visit) tabs.push({ id: "people", count: groups.people.length });
    if (groups.firsts.length && !visit) {
      const position = person && !shouldShowFirsts ? tabs.length : 0;
      tabs.splice(position, 0, { id: "firsts", count: groups.firsts.length });
    }
    if (!world && !visit) tabs.push({ id: "worlds", count: groups.worlds.length });
    if (groups.groups.length && !visit) tabs.push({ id: "groups", count: groups.groups.length });
    if (!visit) {
      tabs.push({ id: "visits", count: groups.visits.length });
      tabs.push({ id: "days", count: groups.days.length });
    }
    const tab = tabs.find((item) => item.id === selection.tab)?.id ?? tabs[0]?.id ?? "visits";
    const text = selection.search.trim().toLowerCase();
    const activeVisit = visit && groups.visits[0] ? visitRow(history, subject, groups.visits[0]) : null;
    if (tab === "days") {
      const page = pageOf(groups.days, selection.page, 20);
      return { ...head, tabs, tab, rows: { ...page, items: page.items.map(dayRow) }, visit: null };
    }
    if (tab === "visits") {
      const filtered = groups.visits.filter((item) => !text || (item.visit.world.name + " " + item.visit.group).toLowerCase().includes(text));
      const page = pageOf(filtered, selection.page, 20);
      const items = page.items.map((entry) => visitRow(history, subject, entry));
      return { ...head, tabs, tab, rows: { ...page, items }, visit: activeVisit };
    }
    const items = groups[tab].filter((item) => (tab !== "people" || !selection.friends || item.entity.friend) && matches(history, item, text));
    return { ...head, tabs, tab, rows: pageOf(items, selection.page, 20), visit: activeVisit };
  };
}

export function exploreHistory(history: ConnectionHistory) {
  const links = separateVisits(history);
  const list = catalogFor(history, links.items);
  let key = "";
  let detail: ReturnType<typeof detailFor> = null;
  return ({ explorer, selection }: Query) => {
    const result = list(explorer);
    const row = result.catalog.items[0];
    const subject = selection.subject ?? (row && subjectFor(row.entity.id, row.partner?.id));
    const comparison = subject && result.mode === "links" ? links.compare(subject, selection) : null;
    const next = JSON.stringify(subject ?? null);
    if (key !== next) {
      key = next;
      detail = subject && !comparison ? detailFor(history, subject) : null;
    }
    return { ...result, comparison, detail: detail?.(selection, result.mode === "together") ?? null, empty: history.people.size === 0 };
  };
}
