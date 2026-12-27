import { cellNumber, cellText } from "../../services/database/cells.ts";
import type { Entity, Totals } from "./connections.ts";

export const minute = 60_000;
export const day = minute * 1440;
type Span = { start: number; end: number; name?: string };
export type Stay = { name: string; spans: Span[] };
export type Visit = {
  id: number;
  world: Entity;
  group: string;
  host: Entity | null;
  stays: Map<string, Stay>;
};
export type Meeting = { visit: Visit; spans: Span[]; start: number; end: number; duration: number };
export type RecordSet = { entity: Entity; meetings: Meeting[]; terms: string };
export type Friend = { name: string; added: number; mutuals: Set<string>; recorded: number };

function rows(json: string): unknown[][] {
  const data: unknown = JSON.parse(json);
  if (!Array.isArray(data) || !data.every(Array.isArray)) throw new Error("Invalid connection data");
  return data;
}

function validId(id: string, prefix: string) {
  return id.startsWith(prefix) && id.length > prefix.length && id !== prefix + "00000000-0000-0000-0000-000000000000" && /^[a-zA-Z0-9_-]+$/.test(id);
}

function textOr(value: unknown, fallback: string) {
  const text = cellText(value)?.trim();
  if (!text?.length) return fallback;
  return text;
}

function merge(spans: Span[]): Span[] {
  spans.sort((a, b) => a.start - b.start);
  const merged: Span[] = [];
  for (const span of spans) {
    const last = merged.at(-1);
    if (last && last.end >= span.start) last.end = Math.max(last.end, span.end);
    else merged.push({ ...span });
  }
  return merged.filter((span) => span.end - span.start >= minute);
}

export function intersect(a: Span[], b: Span[]): Span[] {
  const result: Span[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const x = a[i];
    const y = b[j];
    if (!x || !y) break;
    const start = Math.max(x.start, y.start);
    const end = Math.min(x.end, y.end);
    if (end - start >= minute) result.push({ start, end });
    if (x.end <= y.end) i++;
    if (x.end >= y.end) j++;
  }
  return result;
}

export function meeting(visit: Visit, spans: Span[]): Meeting {
  const first = spans[0];
  const last = spans.at(-1);
  if (!first || !last) throw new Error("Missing shared time");
  const duration = spans.reduce((sum, span) => sum + span.end - span.start, 0);
  return { visit, spans, start: first.start, end: last.end, duration };
}

export function calendarDay(time: number): number {
  return new Date(time).setHours(0, 0, 0, 0);
}

export function summarize(meetings: Meeting[]) {
  const worlds = new Set<string>();
  const days = new Set<number>();
  let gap = 0;
  let duration = 0;
  let lastEnd = 0;
  let reunion: Meeting | null = null;
  for (const entry of meetings) {
    worlds.add(entry.visit.world.id);
    days.add(calendarDay(entry.start));
    duration += entry.duration;
    const elapsed = Math.floor((entry.start - lastEnd) / day);
    if (lastEnd && elapsed > gap) {
      gap = elapsed;
      reunion = entry;
    }
    lastEnd = Math.max(lastEnd, entry.end);
  }
  const totals: Totals = { duration, days: days.size, worlds: worlds.size, visits: meetings.length };
  return { totals, gap, reunion };
}

export function byDate(a: Meeting, b: Meeting) {
  return a.start - b.start || a.visit.id - b.visit.id;
}

function addAlias(record: RecordSet, name: string | undefined) {
  if (name && !record.terms.includes("\n" + name + "\n")) record.terms += "\n" + name + "\n";
}

function addMeeting(index: Map<string, RecordSet>, entity: Entity, entry: Meeting, alias: string) {
  let record = index.get(entity.id);
  if (!record) {
    record = { entity, meetings: [], terms: entity.id };
    index.set(entity.id, record);
  }
  addAlias(record, alias);
  record.meetings.push(entry);
  return record;
}

export class ConnectionHistory {
  readonly people = new Map<string, RecordSet>();
  readonly worlds = new Map<string, RecordSet>();
  readonly groups = new Map<string, RecordSet>();
  readonly friends = new Map<string, Friend>();
  readonly firsts = new Map<string, Set<string>>();
  private readonly visits = new Map<number, Visit>();

  readFriends(json: string) {
    for (const row of rows(json)) {
      const id = cellText(row[0]) ?? "";
      if (!validId(id, "usr_")) continue;
      const name = cellText(row[1])?.trim() ?? "";
      const added = Date.parse(cellText(row[2]) ?? "") || 0;
      const mutuals = new Set(cellText(row[3])?.split(",") ?? []);
      const recorded = Date.parse(cellText(row[4]) ?? "") || 0;
      this.friends.set(id, { name, added, mutuals, recorded });
    }
  }

  readVisits(json: string, before: number): number {
    const data = rows(json);
    if (!data.length) return 0;
    const cursor = cellNumber(data[0]?.[0]);
    if (!cursor || !Number.isSafeInteger(cursor) || cursor < 1 || (before && cursor >= before) || data[0]?.[1] !== null) {
      throw new Error("Invalid visit cursor");
    }
    for (const row of data.slice(1)) {
      const id = cellNumber(row[0]);
      const key = cellText(row[1]) ?? "";
      if (!id || id < cursor || (before && id >= before)) throw new Error("Invalid visit page");
      if (validId(key, "wrld_")) {
        const world = { id: key, name: textOr(row[2], key), friend: false };
        const group = cellText(row[3])?.trim() ?? "";
        const hostId = cellText(row[4]) ?? "";
        const host = validId(hostId, "grp_") ? { id: hostId, name: group || hostId, friend: false } : null;
        this.visits.set(id, { id, world, group, host, stays: new Map() });
        continue;
      }
      const visit = this.visits.get(id);
      const start = cellNumber(row[3]);
      const end = cellNumber(row[4]);
      if (!visit || !validId(key, "usr_") || !start || !end || start >= end || start < 0 || end > 8.64e15) continue;
      const name = cellText(row[2])?.trim() ?? "";
      const stay = visit.stays.get(key) ?? { name, spans: [] };
      stay.spans.push({ start, end, name });
      visit.stays.set(key, stay);
    }
    return cursor;
  }

  complete() {
    for (const visit of this.visits.values()) {
      const together: Span[] = [];
      for (const [id, stay] of visit.stays) {
        stay.spans = merge(stay.spans);
        if (!stay.spans.length) {
          visit.stays.delete(id);
          continue;
        }
        together.push(...stay.spans);
        stay.name = textOr(stay.spans[0]?.name, stay.name);
        const entity = { id, name: textOr(stay.name, id), friend: this.friends.has(id) };
        const record = addMeeting(this.people, entity, meeting(visit, stay.spans), stay.name);
        for (let i = 1; i < stay.spans.length; i++) addAlias(record, stay.spans[i]?.name);
      }
      if (together.length) {
        const entry = meeting(visit, merge(together));
        addMeeting(this.worlds, visit.world, entry, visit.world.name);
        if (visit.host) addMeeting(this.groups, visit.host, entry, visit.host.name);
      }
    }
    this.visits.clear();
    for (const record of [...this.worlds.values(), ...this.groups.values()]) {
      record.meetings.sort(byDate);
      const last = record.meetings.at(-1)?.visit;
      record.entity = (record.entity.id.startsWith("grp_") ? last?.host : last?.world) ?? record.entity;
      record.terms = record.terms.toLowerCase();
    }
    for (const [id, record] of this.people) {
      record.meetings.sort(byDate);
      const stay = record.meetings.at(-1)?.visit.stays.get(id);
      const latest = textOr(stay?.spans.at(-1)?.name, stay?.name ?? "");
      record.entity.name = textOr(this.friends.get(id)?.name, textOr(latest, record.entity.name));
      record.terms = (record.terms + "\n" + record.entity.name).toLowerCase();
    }
    for (const [id] of this.friends) {
      const first = this.people.get(id)?.meetings[0];
      if (!first) continue;
      this.addFirst(first.visit.world.id, id);
      if (first.visit.host) this.addFirst(first.visit.host.id, id);
      const date = calendarDay(first.start);
      for (const [other, stay] of first.visit.stays) {
        if (id === other || !this.friends.has(other)) continue;
        const earlier = this.people.get(other)?.meetings[0];
        if (earlier && calendarDay(earlier.start) < date && intersect(first.spans, stay.spans).length) this.addFirst(other, id);
      }
    }
  }

  private addFirst(key: string, id: string) {
    const firsts = this.firsts.get(key) ?? new Set<string>();
    firsts.add(id);
    this.firsts.set(key, firsts);
  }

  mutual(a: string, b: string): boolean {
    return this.friends.get(a)?.mutuals.has(b) === true || this.friends.get(b)?.mutuals.has(a) === true;
  }

  find(id: string) {
    return this.people.get(id) ?? this.worlds.get(id) ?? this.groups.get(id);
  }
}
