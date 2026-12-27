export type Category = keyof typeof categories;
export const categories = {
  people: ["before", "together", "friends", "reunions", "familiar", "everyone"],
  trios: ["days", "time", "places"],
  worlds: ["firsts", "frequent"],
  groups: ["groupFirsts", "hosts"],
  links: ["links"],
} as const;
export type Mode = (typeof categories)[Category][number];
export type Tab = "people" | "worlds" | "groups" | "visits" | "days" | "firsts";
export type Subject = { person: string; partner: string; world: string; group: string };
export type WindowFilter = { from: number; until: number; basis?: Subject } | "before" | "since" | null;
export type Explorer = { mode: Mode | ""; search: string; page: number; highlights: boolean };
export type Selection = {
  subject: Subject | null;
  tab: Tab | "";
  period: WindowFilter;
  visit: number;
  search: string;
  friends: boolean;
  page: number;
};
export type Query = { explorer: Explorer; selection: Selection };
export type Entity = { id: string; name: string; friend: boolean };
export type Totals = { visits: number; duration: number; days: number; worlds: number };
export type Item = Totals & {
  entity: Entity;
  partner: Entity | null;
  before: number;
  gap: number;
  firsts: number;
  firstAt: number;
  firstVisit?: { id: number; world: string; duration: number };
  mutual: boolean;
};
export type VisitRow = {
  id: number;
  world: Entity;
  group: string;
  host: Entity | null;
  start: number;
  duration: number;
  others: number;
  friends: number;
  originalName: string;
};
export type DayRow = { from: number; until: number; visits: number; duration: number; worlds: number; path: string[] };
export type Bucket = { from: number; until: number; visits: number; before: number; duration: number };
export type Page<T> = { items: T[]; page: number; pages: number; count: number };
export type Detail = {
  subject: Subject;
  entities: Entity[];
  mutual: boolean;
  totals: Totals;
  first: VisitRow;
  last: VisitRow;
  reunion: VisitRow | null;
  gap: number;
  added: number;
  before: number;
  timeline: Bucket[];
  tabs: { id: Tab; count: number }[];
  tab: Tab;
  rows: Page<Item | VisitRow | DayRow>;
  visit: VisitRow | null;
};
export type CompareTab = "people" | "worlds" | "groups";
export type LinkedPair = { entity: Entity; partner: Entity; counts: Record<CompareTab, number> };
export type CatalogItem = Item | LinkedPair;
export type ComparisonMember = { entity: Entity; visits: number; first: number; world: Entity };
export type ComparisonRow = { entity: Entity; visits: [number, number] };
export type Comparison = {
  subject: Subject;
  members: [ComparisonMember, ComparisonMember];
  recorded: number;
  tab: CompareTab;
  tabs: { id: CompareTab; count: number }[];
  rows: Page<ComparisonRow>;
};
export type Highlight = { mode: Mode; row: CatalogItem };
export type Snapshot = {
  mode: Mode;
  highlights: Highlight[];
  hasHighlights: boolean;
  catalog: Page<CatalogItem>;
  comparison: Comparison | null;
  hasLinks: boolean;
  detail: Detail | null;
  empty: boolean;
  hasGroups: boolean;
  worldFirsts: boolean;
  groupFirsts: boolean;
};
export type Request = { type: "friends"; json: string } | { type: "visits"; json: string; cursor: number } | { type: "query"; query: Query; seq: number };
export type Reply =
  { type: "ready" } | { type: "next"; cursor: number } | { type: "result"; result: Snapshot; seq: number } | { type: "error"; message?: string };

export function subjectFor(id: string, partner = ""): Subject {
  if (id.startsWith("wrld_")) return { world: id, person: "", partner: "", group: "" };
  if (id.startsWith("grp_")) return { world: "", person: "", partner: "", group: id };
  return { person: id, partner, world: "", group: "" };
}

export function initialSelection(subject: Subject | null = null): Selection {
  return { subject, tab: "", period: null, visit: 0, search: "", friends: false, page: 0 };
}

export function categoryFor(mode: Mode): Category {
  if (mode === "links") return "links";
  if (mode === "groupFirsts" || mode === "hosts") return "groups";
  if (mode === "firsts" || mode === "frequent") return "worlds";
  if (mode === "days" || mode === "time" || mode === "places") return "trios";
  return "people";
}
