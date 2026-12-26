import ImagePreviewButton from "@/components/ImagePreviewButton.vue";
import AvatarInfo from "../../components/AvatarInfo.vue";
import Location from "../../components/Location.vue";
import Badge from "../../components/ui/badge/Badge.vue";
import Button from "../../components/ui/button/Button.vue";
import Tooltip from "../../components/ui/tooltip/Tooltip.vue";
import TooltipContent from "../../components/ui/tooltip/TooltipContent.vue";
import TooltipTrigger from "../../components/ui/tooltip/TooltipTrigger.vue";
import { ArrowDown, ArrowRight, ArrowUpRight, ArrowUpDown, ChevronDown, ChevronRight, Info } from "lucide-vue-next";
import { formatDateFilter } from "../../coordinators/date-coordinator";
import { getFaviconUrl } from "../../shared/utils/url-utils";
import { openExternalLink } from "../../shared/utils/app-actions";
import { replaceBioSymbols } from "../../shared/utils/base/string";
import { statusClass, userStatusKey } from "../../shared/utils/user";
import { timeToText } from "../../shared/utils/base/format";
import { i18n } from "../../plugins/i18n";
import { useGalleryStore } from "../../stores/gallery";
import { useFriendStore } from "../../stores/friend";
import { showUserDialog } from "../../coordinators/user-coordinator";
import UserContextMenu from "../../components/UserContextMenu.vue";
import type { FeedRow } from "../../services/database/feed";
import type { useVrcxVueTable } from "../../lib/table/use-vrcx-vue-table";

type FeedFriendStore = ReturnType<typeof useFriendStore>;
type FeedTableOptions = Parameters<typeof useVrcxVueTable<FeedRow>>[0];
type FeedColumn = Extract<FeedTableOptions["columns"], unknown[]>[number];
type BioLink = { link: string; className: string };
type FeedBioRow = Extract<FeedRow, { type: "Bio" }>;

const { t } = i18n.global;
let friendStore: FeedFriendStore | undefined;

const getFriendStore = (): FeedFriendStore => {
  friendStore ??= useFriendStore();
  return friendStore;
};

function statusText(status: string | null, description: string | null) {
  return description?.trim() ? description : t(userStatusKey(status));
}

function statusIcon(status: string | null) {
  const label = t(userStatusKey(status));
  return <i role="img" class={["x-user-status", "shrink-0", statusClass(status ?? undefined)]} aria-label={label} title={label} />;
}

export const expandedRow = ({ row }: { row: { original: FeedRow } }) => {
  const original = row.original;
  const { showFullscreenImageDialog } = useGalleryStore();
  if (original.type === "GPS") {
    return (
      <div class="pl-5 text-sm">
        {original.previousLocation ? (
          <>
            <Location location={original.previousLocation} class="inline-block" enableContextMenu />
            <Badge variant="secondary" class="ml-1 w-fit">
              {timeToText(original.time ?? 0)}
            </Badge>
            <br />
            <span>
              <ArrowDown />
            </span>
          </>
        ) : null}
        {original.location ? (
          <Location location={original.location} hint={original.worldName ?? ""} grouphint={original.groupName ?? ""} enableContextMenu />
        ) : null}
      </div>
    );
  }

  if (original.type === "Offline") {
    return original.location ? (
      <div class="pl-5 text-sm">
        <Location location={original.location} hint={original.worldName ?? ""} grouphint={original.groupName ?? ""} enableContextMenu />
        <Badge variant="secondary" class="ml-1 w-fit">
          {timeToText(original.time ?? 0)}
        </Badge>
      </div>
    ) : null;
  }

  if (original.type === "Online") {
    return original.location ? (
      <div class="pl-5 text-sm">
        <Location location={original.location} hint={original.worldName ?? ""} grouphint={original.groupName ?? ""} enableContextMenu />
      </div>
    ) : null;
  }

  if (original.type === "Avatar") {
    const previous = avatarImage(original.previousCurrentAvatarThumbnailImageUrl, original.previousCurrentAvatarImageUrl);
    const current = avatarImage(original.currentAvatarThumbnailImageUrl, original.currentAvatarImageUrl);
    const preview = (src: string, fullUrl: string, name = "", ownerId = "") => (
      <div class="w-40 min-w-0">
        <ImagePreviewButton
          class="block w-full overflow-hidden bg-muted"
          label={name || t("view.feed.filters.Avatar")}
          onClick={() => showFullscreenImageDialog(fullUrl || src, "")}
        >
          <img src={src} alt="" class="aspect-4/3 w-full object-cover" loading="lazy" />
        </ImagePreviewButton>
        <AvatarInfo imageurl={src} userid={original.userId ?? ""} hintownerid={ownerId} hintavatarname={name} />
      </div>
    );
    return (
      <div class="flex items-center gap-2 pl-5 text-sm">
        {previous ? preview(previous, original.previousCurrentAvatarImageUrl ?? "") : null}
        {previous && current ? <ArrowRight class="shrink-0" /> : null}
        {current ? preview(current, original.currentAvatarImageUrl ?? "", original.avatarName ?? "", original.ownerId ?? "") : null}
      </div>
    );
  }

  if (original.type === "Status") {
    return (
      <div class="flex items-center gap-2 pl-5 text-sm whitespace-normal wrap-anywhere">
        {statusIcon(original.previousStatus)}
        <span>{statusText(original.previousStatus, original.previousStatusDescription)}</span>
        <ArrowRight class="shrink-0 text-muted-foreground" />
        {statusIcon(original.status)}
        <span>{statusText(original.status, original.statusDescription)}</span>
      </div>
    );
  }

  if (!isBioRow(original)) return null;
  const links = getBioLinksDifference(toLinkList(original.previousBioLinks), toLinkList(original.bioLinks));
  return (
    <div class="pl-5 text-sm whitespace-normal wrap-anywhere">
      <div class="mb-2 flex w-fit max-w-full items-start gap-1.5 rounded-md bg-muted/50 px-2 py-1 text-xs text-muted-foreground">
        <Info class="mt-px size-3.5 shrink-0" />
        <span>{t("view.feed.bio_time_inaccurate")}</span>
      </div>
      <pre
        class="text-[13px] leading-5.5 whitespace-pre-wrap wrap-anywhere font-[inherit]"
        innerHTML={formatDifference(replaceBioSymbols(original.previousBio), replaceBioSymbols(original.bio))}
      ></pre>
      {links.length ? (
        <div class="mt-1 flex flex-col gap-0.5 text-xs">
          {links.map(({ link, className }) => (
            <button type="button" class="x-link flex min-h-6 w-fit max-w-full items-center gap-1 text-left" onClick={() => openExternalLink(link)}>
              <img src={getFaviconUrl(link)} alt="" class="size-4" loading="lazy" />
              <span class={["whitespace-normal wrap-anywhere", className]}>{link}</span>
              <ArrowUpRight aria-hidden="true" class="size-3.5 shrink-0" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

function avatarImage(preferred: string | null | undefined, fallback: string | null | undefined) {
  if (preferred) return preferred;
  return fallback ?? "";
}

function hasDetails(row: FeedRow) {
  switch (row.type) {
    case "Online":
    case "Offline":
      return !!row.location;
    case "GPS":
      return Boolean(row.location) || Boolean(row.previousLocation);
    case "Avatar":
      return (
        Boolean(avatarImage(row.currentAvatarThumbnailImageUrl, row.currentAvatarImageUrl)) ||
        Boolean(avatarImage(row.previousCurrentAvatarThumbnailImageUrl, row.previousCurrentAvatarImageUrl))
      );
    case "Status":
      return [row.status, row.statusDescription, row.previousStatus, row.previousStatusDescription].some(Boolean);
    case "Bio":
      return [row.bio, row.previousBio, row.bioLinks.length, row.previousBioLinks.length].some(Boolean);
  }
}

export const columns: FeedColumn[] = [
  {
    id: "expander",
    header: () => null,
    enableSorting: false,
    size: 32,
    minSize: 32,
    maxSize: 32,
    enableResizing: false,
    meta: {
      class: "px-1! text-center",
      expandedRow,
    },
    cell: ({ row }) => {
      if (!row.getCanExpand() || !hasDetails(row.original)) {
        return null;
      }
      return (
        <button
          type="button"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm align-middle text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"
          aria-label={t("common.actions.view_details")}
          aria-expanded={row.getIsExpanded()}
          title={t("common.actions.view_details")}
          onClick={(event) => {
            event.stopPropagation();
            row.toggleExpanded();
          }}
        >
          {row.getIsExpanded() ? <ChevronDown /> : <ChevronRight />}
        </button>
      );
    },
  },
  {
    accessorKey: "created_at",
    size: 112,
    meta: { label: () => t("table.feed.date") },
    header: ({ column }) => (
      <Button variant="ghost" size="sm" class="px-0!" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
        {t("table.feed.date")}
        <ArrowUpDown class="ml-1 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const createdAt = row.original.created_at;
      const shortText = formatDateFilter(createdAt, "short");
      const longText = formatDateFilter(createdAt, "long");

      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <span class="tabular-nums text-muted-foreground">{shortText}</span>
          </TooltipTrigger>
          <TooltipContent side="right">
            <span>{longText}</span>
          </TooltipContent>
        </Tooltip>
      );
    },
  },
  {
    accessorKey: "type",
    size: 88,
    header: () => t("table.feed.type"),
    meta: { label: () => t("table.feed.type") },
    cell: ({ row }) => <span class="text-muted-foreground">{t(`view.feed.filters.${row.original.type}`)}</span>,
  },
  {
    accessorKey: "displayName",
    size: 152,
    header: () => t("table.feed.user"),
    meta: { label: () => t("table.feed.user") },
    cell: ({ row }) => {
      const original = row.original;
      if (!original.userId) return original.displayName;
      const friend = getFriendStore().friends.get(original.userId);
      const displayName = original.displayName?.trim() ? original.displayName : original.userId;
      return (
        <UserContextMenu userId={original.userId} state={friend?.state ?? ""} location={friend?.ref?.location ?? ""}>
          <button type="button" class="x-text-link" title={displayName} onClick={() => showUserDialog(original.userId)}>
            {displayName}
          </button>
        </UserContextMenu>
      );
    },
  },
  {
    id: "detail",
    header: () => t("table.feed.detail"),
    enableSorting: false,
    minSize: 100,
    meta: {
      stretch: true,
      thClass: "whitespace-normal wrap-anywhere leading-tight",
      label: () => t("table.feed.detail"),
    },
    cell: ({ row }) => renderFeedDetail(row.original),
  },
];

export function renderFeedDetail(original: FeedRow) {
  if (original.type === "GPS" || original.type === "Offline" || original.type === "Online") {
    return original.location ? (
      <div class="w-full min-w-0 truncate">
        <Location
          location={original.location}
          hint={original.worldName ?? ""}
          grouphint={original.groupName ?? ""}
          enableContextMenu
          disableTooltip
          hasFullTextTooltip
        />
      </div>
    ) : null;
  }

  if (original.type === "Status") {
    if (original.statusDescription === original.previousStatusDescription) {
      return (
        <div class="flex items-center gap-2">
          {statusIcon(original.previousStatus)}
          <ArrowRight class="shrink-0 text-muted-foreground" />
          {statusIcon(original.status)}
        </div>
      );
    }

    const description = statusText(original.status, original.statusDescription);
    return (
      <div class="flex min-w-0 items-center gap-2" title={description}>
        {statusIcon(original.status)}
        <span class="truncate">{description}</span>
      </div>
    );
  }

  if (original.type === "Avatar") {
    return (
      <div class="w-full min-w-0 truncate">
        <AvatarInfo
          imageurl={avatarImage(original.currentAvatarImageUrl, original.currentAvatarThumbnailImageUrl)}
          userid={original.userId ?? ""}
          hintownerid={original.ownerId ?? ""}
          hintavatarname={original.avatarName ?? ""}
        />
      </div>
    );
  }

  if (!isBioRow(original)) return null;
  const bio = replaceBioSymbols(original.bio);
  return (
    <span class="block w-full min-w-0 truncate" title={bio}>
      {bio}
    </span>
  );
}

function isBioRow(row: FeedRow): row is FeedBioRow {
  return row.type === "Bio";
}

function toLinkList(value: unknown[]): string[] {
  return value.filter((link): link is string => typeof link === "string");
}

function getBioLinksDifference(previousLinks: string[] = [], links: string[] = []): BioLink[] {
  return [
    ...links.map((link) => ({
      link,
      className: previousLinks.includes(link) ? "" : "x-text-added",
    })),
    ...previousLinks.filter((link) => !links.includes(link)).map((link) => ({ link, className: "x-text-removed" })),
  ];
}

function formatDifference(
  oldString: string,
  newString: string,
  markerAddition = '<span class="x-text-added">{{text}}</span>',
  markerDeletion = '<span class="x-text-removed">{{text}}</span>'
): string {
  const escapeHtml = (s: string) =>
    s
      .replaceAll(/&/g, "&amp;")
      .replaceAll(/</g, "&lt;")
      .replaceAll(/>/g, "&gt;")
      .replaceAll(/"/g, "&quot;")
      .replaceAll(/'/g, "&#039;")
      .replaceAll(/\n/g, "<br>");
  const oldText = escapeHtml(oldString);
  const newText = escapeHtml(newString);

  const oldWords = oldText.split(/\s+/).flatMap((word) => word.split(/(<br>)/));
  const newWords = newText.split(/\s+/).flatMap((word) => word.split(/(<br>)/));

  function findLongestMatch(oldStart: number, oldEnd: number, newStart: number, newEnd: number) {
    let bestOldStart = oldStart;
    let bestNewStart = newStart;
    let bestSize = 0;

    const lookup = new Map<string, number[]>();
    for (let i = oldStart; i < oldEnd; i++) {
      const word = oldWords[i] ?? "";
      if (!lookup.has(word)) lookup.set(word, []);
      lookup.get(word)?.push(i);
    }

    for (let j = newStart; j < newEnd; j++) {
      const word = newWords[j] ?? "";
      if (!lookup.has(word)) continue;

      for (const i of lookup.get(word) ?? []) {
        let size = 0;
        while (i + size < oldEnd && j + size < newEnd && oldWords[i + size] === newWords[j + size]) {
          size++;
        }
        if (size > bestSize) {
          bestOldStart = i;
          bestNewStart = j;
          bestSize = size;
        }
      }
    }

    return {
      oldStart: bestOldStart,
      newStart: bestNewStart,
      size: bestSize,
    };
  }

  function buildDiff(oldStart: number, oldEnd: number, newStart: number, newEnd: number): string[] {
    const result: string[] = [];
    const match = findLongestMatch(oldStart, oldEnd, newStart, newEnd);

    if (match.size > 0) {
      if (oldStart < match.oldStart || newStart < match.newStart) {
        result.push(...buildDiff(oldStart, match.oldStart, newStart, match.newStart));
      }

      result.push(oldWords.slice(match.oldStart, match.oldStart + match.size).join(" "));

      if (match.oldStart + match.size < oldEnd || match.newStart + match.size < newEnd) {
        result.push(...buildDiff(match.oldStart + match.size, oldEnd, match.newStart + match.size, newEnd));
      }
    } else {
      function build(words: string[], start: number, end: number, pattern: string): string[] {
        const r: string[] = [];
        const ts = words
          .slice(start, end)
          .filter((w) => w.length > 0)
          .join(" ")
          .split("<br>");
        for (let i = 0; i < ts.length; i++) {
          if (i > 0) r.push("<br>");
          const text = ts[i] ?? "";
          if (text.length < 1) continue;
          r.push(pattern.replace("{{text}}", text));
        }
        return r;
      }

      if (oldStart < oldEnd) result.push(...build(oldWords, oldStart, oldEnd, markerDeletion));

      if (newStart < newEnd) result.push(...build(newWords, newStart, newEnd, markerAddition));
    }

    return result;
  }

  return buildDiff(0, oldWords.length, 0, newWords.length)
    .join(" ")
    .replace(/<br>[ ]+<br>/g, "<br><br>")
    .replace(/<br> /g, "<br>");
}
