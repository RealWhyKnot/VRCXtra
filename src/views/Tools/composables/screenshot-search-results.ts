import { formatDateFilter } from "@/coordinators/date-coordinator";
import { parseJsonRecord, readScreenshotMetadata, screenshotDate, type ScreenshotMetadata, type ScreenshotSearchRow } from "./screenshot-metadata-parse";

export async function loadScreenshot(path: string, needsNeighbors: boolean) {
  const meta = parseJsonRecord(await window.AppApi.GetScreenshotMetadata(path));
  if (!meta || typeof meta["sourceFile"] !== "string" || !meta["sourceFile"]) return null;
  const extra = parseJsonRecord(await window.AppApi.GetExtraScreenshotData(path, needsNeighbors));
  if (!extra) return null;
  const data = readScreenshotMetadata({ ...meta, ...extra });
  data.dateTime = screenshotDate(data);
  return data.filePath ? data : null;
}

function searchRow(filePath: string, data: ScreenshotMetadata, query: string, searchType: number): ScreenshotSearchRow {
  const players = data.players ?? [];
  let match = "";
  if (searchType === 0) {
    const text = query.toLowerCase();
    match = players
      .filter((p) => p.displayName?.toLowerCase().includes(text))
      .map((p) => p.displayName)
      .join(", ");
  } else if (searchType === 1) {
    match = players.find((p) => p.id === query)?.displayName ?? "";
  }
  return {
    filePath,
    dateTime: data.dateTime ?? 0,
    dateFormatted: data.dateTime === undefined ? "\u2014" : formatDateFilter(new Date(data.dateTime).toISOString(), "short"),
    world: data.world?.name ?? "",
    players: players.length,
    resolution: data.fileResolution ?? "",
    match,
    author: data.author?.displayName ?? "",
  };
}

export async function loadSearchResultsMetadata(filePaths: string[], query: string, searchType: number, isCurrent: () => boolean) {
  const rows: ScreenshotSearchRow[] = [];
  const batch = 8;
  for (let i = 0; i < filePaths.length && isCurrent(); i += batch) {
    const results = await Promise.allSettled(
      filePaths.slice(i, i + batch).map(async (filePath) => {
        const data = await loadScreenshot(filePath, false);
        return data && searchRow(filePath, data, query, searchType);
      })
    );
    for (const result of results) {
      if (result.status === "fulfilled" && result.value) rows.push(result.value);
    }
  }
  return rows;
}
