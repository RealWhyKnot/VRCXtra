import type { DateWindow } from "../../shared/filters/dates";
import { toGameLogRow } from "./game-log-union.ts";
import { dbVars } from "./index.ts";

import { sqliteService } from "../sqlite.ts";

type GameLogEntityFilters = {
  creator?: string;
  participant?: string;
  range?: DateWindow;
};

function normalizeEntityFilters(entityFilters?: GameLogEntityFilters): { creator: string; participant: string } {
  return {
    creator: entityFilters?.creator?.trim() ?? "",
    participant: entityFilters?.participant?.trim() ?? "",
  };
}

async function getGameLogByLocation(instanceId: string, filters: string[], vipList: string[] = [], entityFilters?: GameLogEntityFilters) {
  const { creator, participant } = normalizeEntityFilters(entityFilters);
  const rows = await sqliteService.rows(
    creator || participant
      ? DatabaseApi.GetGameLogByLocationFiltered(instanceId, filters, vipList, creator, participant, dbVars.userId, dbVars.searchTableSize)
      : DatabaseApi.GetGameLogByLocation(instanceId, filters, vipList, dbVars.userId, dbVars.searchTableSize)
  );
  return rows.map(toGameLogRow);
}

async function gameLogInRange(search: string, filters: string[], vipList: string[], limit: number, criteria: GameLogEntityFilters, range: DateWindow) {
  const { creator, participant } = normalizeEntityFilters(criteria);
  const rows = await sqliteService.rows(
    DatabaseApi.SearchGameLogInRange(search, filters, vipList, creator, participant, dbVars.userId, limit, range.from, range.to)
  );
  return rows.map(toGameLogRow);
}

async function lookupGameLogDatabase(filters: string[], vipList: string[], maxEntries = dbVars.maxTableSize, entityFilters?: GameLogEntityFilters) {
  if (entityFilters?.range) return gameLogInRange("", filters, vipList, maxEntries, entityFilters, entityFilters.range);
  const { creator, participant } = normalizeEntityFilters(entityFilters);
  const rows = await sqliteService.rows(
    creator || participant
      ? DatabaseApi.LookupGameLogFiltered(filters, vipList, creator, participant, dbVars.userId, maxEntries)
      : DatabaseApi.LookupGameLog(filters, vipList, maxEntries)
  );
  return rows.map(toGameLogRow);
}

async function searchGameLogDatabase(
  search: string,
  filters: string[],
  vipList: string[],
  maxEntries = dbVars.searchTableSize,
  entityFilters?: GameLogEntityFilters
) {
  if (entityFilters?.range) return gameLogInRange(search, filters, vipList, maxEntries, entityFilters, entityFilters.range);
  if (search.startsWith("wrld_") || search.startsWith("grp_")) {
    return getGameLogByLocation(search, filters, vipList, entityFilters);
  }
  const { creator, participant } = normalizeEntityFilters(entityFilters);
  const rows = await sqliteService.rows(
    creator || participant
      ? DatabaseApi.SearchGameLogFiltered(search, filters, vipList, creator, participant, dbVars.userId, maxEntries)
      : DatabaseApi.SearchGameLog(search, filters, vipList, dbVars.userId, maxEntries)
  );
  return rows.map(toGameLogRow);
}

export { getGameLogByLocation, lookupGameLogDatabase, searchGameLogDatabase };
export type { GameLogEntityFilters };
