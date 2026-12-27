export type ScreenshotPlayer = {
  id?: string | undefined;
  displayName?: string | undefined;
};

export type ScreenshotMetadata = {
  sourceFile?: string | undefined;
  filePath?: string | undefined;
  fileName?: string | undefined;
  previousFilePath?: string | undefined;
  nextFilePath?: string | undefined;
  fileResolution?: string | undefined;
  fileSize?: string | undefined;
  fileSizeBytes?: string | undefined;
  creationDate?: string | undefined;
  timestamp?: string | undefined;
  application?: string | undefined;
  dateTime?: number | undefined;
  note?: string | undefined;
  error?: string | undefined;
  world?: { name?: string | undefined; instanceId?: string | undefined } | undefined;
  author?: ScreenshotPlayer | undefined;
  players?: ScreenshotPlayer[] | undefined;
};

export type ScreenshotDialogState = {
  loading: boolean;
  search: string;
  searchType: string;
  searchTypes: string[];
  metadata: ScreenshotMetadata;
  isUploading: boolean;
};

export type ScreenshotSearchRow = {
  filePath: string;
  dateTime: number;
  dateFormatted: string;
  world: string;
  players: number;
  resolution: string;
  match: string;
  author: string;
};

export type ScreenshotSortKey = "dateTime" | "world" | "match" | "author" | "players";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isString(value: unknown): value is string {
  return typeof value === "string";
}

function readString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === "string" ? value : undefined;
}

function readNumber(record: Record<string, unknown>, key: string): number | undefined {
  const value = record[key];
  return typeof value === "number" ? value : undefined;
}

function readPlayer(value: unknown): ScreenshotPlayer {
  if (!isRecord(value)) {
    return {};
  }
  return { id: readString(value, "id"), displayName: readString(value, "displayName") };
}

export function readScreenshotMetadata(record: Record<string, unknown>): ScreenshotMetadata {
  const world = record["world"];
  const author = record["author"];
  const players = record["players"];
  return {
    sourceFile: readString(record, "sourceFile"),
    filePath: readString(record, "filePath"),
    fileName: readString(record, "fileName"),
    previousFilePath: readString(record, "previousFilePath"),
    nextFilePath: readString(record, "nextFilePath"),
    fileResolution: readString(record, "fileResolution"),
    fileSize: readString(record, "fileSize"),
    fileSizeBytes: typeof record["fileSizeBytes"] === "number" ? String(record["fileSizeBytes"]) : readString(record, "fileSizeBytes"),
    creationDate: readString(record, "creationDate"),
    timestamp: readString(record, "timestamp"),
    application: readString(record, "application"),
    dateTime: readNumber(record, "dateTime"),
    note: readString(record, "note"),
    error: readString(record, "error"),
    world: isRecord(world) ? { name: readString(world, "name"), instanceId: readString(world, "instanceId") } : undefined,
    author: isRecord(author) ? readPlayer(author) : undefined,
    players: Array.isArray(players) ? players.map(readPlayer).filter((player) => Boolean(player.id?.trim()) || Boolean(player.displayName?.trim())) : undefined,
  };
}

export function parseJsonRecord(json: string): Record<string, unknown> | null {
  const parsed: unknown = JSON.parse(json);
  return isRecord(parsed) ? parsed : null;
}

function filenameDate(metadata: ScreenshotMetadata) {
  const regex = metadata.fileName?.match(
    /VRChat_((\d{3,})x(\d{3,})_(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})\.(\d{1,})|(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})\.(\d{3})_(\d{3,})x(\d{3,}))/
  );
  if (regex) {
    if (regex[2] !== undefined && regex[4]?.length === 4) {
      const date = regex.slice(4, 7).join("-");
      const time = regex.slice(7, 10).join(":");
      return Date.parse(`${date} ${time}`);
    } else if (regex[11]?.length === 4) {
      const date = regex.slice(11, 14).join("-");
      const time = regex.slice(14, 17).join(":");
      return Date.parse(`${date} ${time}`);
    }
  }
  return NaN;
}

export function screenshotDate(metadata: ScreenshotMetadata) {
  const timestamp = Date.parse(metadata.timestamp ?? "");
  if (Number.isFinite(timestamp)) return timestamp;
  const fromFile = filenameDate(metadata);
  if (Number.isFinite(fromFile)) return fromFile;
  const created = Date.parse(metadata.creationDate ?? "");
  return Number.isFinite(created) ? created : undefined;
}
