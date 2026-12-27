import type { Dataset, Row } from "./fixtures.ts";

type Handler = (...args: unknown[]) => unknown;

const LIMIT_MAX = 1000;

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function count(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function texts(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function rows(list: Row[]): string {
  return JSON.stringify(list);
}

function contains(value: unknown, search: string): boolean {
  return typeof value === "string" && value.toLowerCase().includes(search.toLowerCase());
}

function friendLogMatches(row: Row, types: string[], search: string, shouldHideUnfriends: boolean): boolean {
  const type = text(row[2]);
  if (types.length > 0 && !types.some((wanted) => wanted.toLowerCase() === type.toLowerCase())) {
    return false;
  }
  if (shouldHideUnfriends && type === "Unfriend") {
    return false;
  }
  return search === "" || contains(row[4], search);
}

function friendLogOrder(isAscending: boolean) {
  return (left: Row, right: Row): number => {
    const byDate = text(left[1]).localeCompare(text(right[1]));
    if (byDate !== 0) {
      return isAscending ? byDate : -byDate;
    }
    return count(right[0], 0) - count(left[0], 0);
  };
}

function typeFilter(filters: string[], typeIndex: number) {
  return (row: Row): boolean => filters.length === 0 || filters.includes(text(row[typeIndex]));
}

const CONNECTION_VISIT_COUNT = 20;
const CONNECTION_PAGE_SIZE = 12;
const CONNECTION_BASE_MS = Date.parse("2026-10-01T18:00:00.000Z");

function connectionFriends(data: Dataset, isIncludingMutuals: boolean): Row[] {
  const firstAdded = new Map<string, string>();
  const firstRemoved = new Map<string, string>();
  for (const row of data.friendLog) {
    const kind = text(row[2]);
    const userId = text(row[3]);
    const createdAt = text(row[1]);
    if (!userId || !createdAt) continue;
    if (kind === "Friend" && !firstAdded.has(userId)) {
      firstAdded.set(userId, createdAt);
    } else if (kind === "Unfriend" && !firstRemoved.has(userId)) {
      firstRemoved.set(userId, createdAt);
    }
  }
  const mutuals = new Map<string, string[]>();
  if (isIncludingMutuals) {
    for (const link of data.mutualLinks) {
      const friendId = text(link[0]);
      const mutualId = text(link[1]);
      if (!friendId || !mutualId) continue;
      const list = mutuals.get(friendId) ?? [];
      if (list.length < 16) list.push(mutualId);
      mutuals.set(friendId, list);
    }
  }
  const recorded = new Date(CONNECTION_BASE_MS).toISOString();
  return data.friendLogCurrent.map((entry) => {
    const userId = text(entry[0]);
    const displayName = text(entry[1]);
    const added = firstAdded.get(userId) ?? null;
    const removed = firstRemoved.get(userId) ?? null;
    const keptAdded = added !== null && (removed === null || added < removed) ? added : null;
    const ids = mutuals.get(userId);
    return [userId, displayName, keptAdded, ids && ids.length > 0 ? ids.join(",") : null, ids && ids.length > 0 ? recorded : null];
  });
}

function connectionVisits(data: Dataset, beforeId: number): Row[] {
  if (data.worlds.length === 0 || data.friends.length === 0) return [];
  const upper = beforeId > 0 ? Math.min(beforeId - 1, CONNECTION_VISIT_COUNT) : CONNECTION_VISIT_COUNT;
  if (upper < 1) return [];
  const lower = Math.max(1, upper - CONNECTION_PAGE_SIZE + 1);
  const result: Row[] = [[lower, null, null, null, null]];
  const friendPool = data.friends.slice(0, Math.min(12, data.friends.length));
  for (let id = upper; id >= lower; id -= 1) {
    const world = data.worlds[id % data.worlds.length];
    if (!world) continue;
    const group = data.groups.length > 0 && id % 2 === 0 ? data.groups[id % data.groups.length] : null;
    result.push([id, world.id, world.name, group?.name ?? "", group?.id ?? null]);
  }
  for (let id = upper; id >= lower; id -= 1) {
    const start = CONNECTION_BASE_MS + id * 86_400_000;
    for (let offset = 0; offset < Math.min(4, friendPool.length); offset += 1) {
      const friend = friendPool[(id + offset) % friendPool.length];
      if (!friend) continue;
      result.push([id, friend.id, friend.displayName, start + offset * 300_000, start + 3_600_000]);
    }
  }
  return result;
}

function createDatabaseHandlers(data: Dataset): Map<string, Handler> {
  const filteredFriendLog = (types: unknown, search: unknown, shouldHideUnfriends: unknown, isAscending: unknown): Row[] =>
    data.friendLog.filter((row) => friendLogMatches(row, texts(types), text(search), shouldHideUnfriends === true)).sort(friendLogOrder(isAscending === true));
  let nextRowId = 1000000;
  const handlers: [string, Handler][] = [
    ["GetConfigValue", (key) => (data.config.has(text(key)) ? rows([[data.config.get(text(key)) ?? ""]]) : rows([]))],
    [
      "SetConfigValue",
      (key, value) => {
        data.config.set(text(key), text(value));
      },
    ],
    [
      "RemoveConfigValue",
      (key) => {
        data.config.delete(text(key));
      },
    ],
    ["GetFriendLogCurrent", () => rows(data.friendLogCurrent)],
    ["GetFriendLogHistory", () => rows(data.friendLog)],
    [
      "GetFriendLogHistoryPage",
      (limit, beforeId) => {
        const ordered = [...data.friendLog].reverse();
        const start = typeof beforeId === "number" ? ordered.filter((row) => count(row[0], 0) < beforeId) : ordered;
        return rows(start.slice(0, Math.min(count(limit, 100), LIMIT_MAX)));
      },
    ],
    [
      "GetFilteredFriendLogHistoryPage",
      (limit, beforeId, beforeDate, types, search, shouldHideUnfriends, isAscending) => {
        const ordered = filteredFriendLog(types, search, shouldHideUnfriends, isAscending);
        const cursorDate = text(beforeDate);
        const afterCursor =
          typeof beforeId === "number"
            ? ordered.filter((row) => {
                const byDate = text(row[1]).localeCompare(cursorDate);
                const isPastDate = isAscending === true ? byDate > 0 : byDate < 0;
                return isPastDate || (byDate === 0 && count(row[0], 0) < beforeId);
              })
            : ordered;
        return rows(afterCursor.slice(0, Math.min(count(limit, 100), LIMIT_MAX)));
      },
    ],
    [
      "GetFilteredFriendLogHistoryPageAtOffset",
      (limit, offset, types, search, shouldHideUnfriends, isAscending) => {
        const ordered = filteredFriendLog(types, search, shouldHideUnfriends, isAscending);
        const start = count(offset, 0);
        return rows(ordered.slice(start, start + Math.min(count(limit, 100), LIMIT_MAX)));
      },
    ],
    ["GetFilteredFriendLogHistoryCount", (types, search, shouldHideUnfriends) => rows([[filteredFriendLog(types, search, shouldHideUnfriends, false).length]])],
    [
      "GetFriendLogHistoryForUserId",
      (userId, types) => rows(data.friendLog.filter((row) => row[3] === userId && (texts(types).length === 0 || texts(types).includes(text(row[2]))))),
    ],
    [
      "AddFriendLogHistory",
      (createdAt, type, userId, displayName, previousDisplayName, trustLevel, previousTrustLevel, friendNumber) => {
        nextRowId += 1;
        data.friendLog.push([
          nextRowId,
          text(createdAt),
          text(type),
          text(userId),
          text(displayName),
          text(previousDisplayName) || null,
          text(trustLevel) || null,
          text(previousTrustLevel) || null,
          typeof friendNumber === "number" ? friendNumber : null,
        ]);
      },
    ],
    ["GetMaxFriendLogNumber", () => rows([[data.friendLogCurrent.length]])],
    ["GetFriendLogHistoryTableSize", () => rows([[data.friendLog.length]])],
    ["LookupFeed", (filters, _vipList, limit) => rows(data.feed.filter(typeFilter(texts(filters), 4)).slice(0, count(limit, 500)))],
    [
      "SearchFeed",
      (search, filters, _vipList, limit) =>
        rows(
          data.feed
            .filter(typeFilter(texts(filters), 4))
            .filter((row) => contains(row[3], text(search)))
            .slice(0, count(limit, 500))
        ),
    ],
    ["LookupGameLog", (filters, _vipList, limit) => rows(data.gameLog.filter(typeFilter(texts(filters), 2)).slice(0, count(limit, 500)))],
    [
      "SearchGameLog",
      (search, filters, _vipList, _userId, limit) =>
        rows(
          data.gameLog
            .filter(typeFilter(texts(filters), 2))
            .filter((row) => contains(row[3], text(search)) || contains(row[8], text(search)))
            .slice(0, count(limit, 500))
        ),
    ],
    ["GetNotifications", (limit) => rows(data.notifications.slice(0, count(limit, 500)))],
    [
      "LookupNotifications",
      (search, filters, _vipList, limit) =>
        rows(
          data.notifications
            .filter(typeFilter(texts(filters), 2))
            .filter((row) => text(search) === "" || contains(row[4], text(search)))
            .slice(0, count(limit, 500))
        ),
    ],
    ["GetNotificationsV2", (limit) => rows(data.notificationsV2.slice(0, count(limit, 500)))],
    ["GetMutualGraphFriends", () => rows(data.friends.map((friend) => [friend.id]))],
    ["GetMutualGraphLinks", () => rows(data.mutualLinks)],
    [
      "GetMutualCounts",
      () => {
        const counts = new Map<string, number>();
        for (const link of data.mutualLinks) {
          const id = text(link[1]);
          counts.set(id, (counts.get(id) ?? 0) + 1);
        }
        return rows([...counts.entries()]);
      },
    ],
    ["GetGpsTableSize", () => rows([[data.feed.filter((row) => row[4] === "GPS").length]])],
    ["GetOnlineOfflineTableSize", () => rows([[data.feed.filter((row) => row[4] === "Online" || row[4] === "Offline").length]])],
    ["GetJoinLeaveTableSize", () => rows([[data.gameLog.filter((row) => row[2] === "OnPlayerJoined" || row[2] === "OnPlayerLeft").length]])],
    ["GetNotificationTableSize", () => rows([[data.notifications.length]])],
    ["GetConnectionFriends", (_selfId, includeMutuals) => rows(connectionFriends(data, includeMutuals === true))],
    ["GetConnectionVisits", (_selfId, beforeId) => rows(connectionVisits(data, count(beforeId, 0)))],
  ];
  return new Map(handlers);
}

function nextInsertId(): () => number {
  let next = 5000000;
  return () => {
    next += 1;
    return next;
  };
}

export { createDatabaseHandlers, nextInsertId };
export type { Handler };
