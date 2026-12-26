import { ArrowRight, Download, ZoomIn } from "lucide-vue-next";

import UserLookupLink from "@/components/UserLookupLink.vue";
import Location from "@/components/Location.vue";
import TooltipWrapper from "@/components/ui/tooltip/TooltipWrapper.vue";
import { photonEventLabel } from "@/shared/constants/photon";
import { i18n } from "@/plugins/i18n";
import { formatDateFilter } from "@/coordinators/date-coordinator";
import { statusClass, userStatusKey } from "@/shared/utils/user";
import type { PhotonEventEntry } from "@/stores/photon-types";
import type { useVrcxVueTable } from "@/lib/table/use-vrcx-vue-table";

type PhotonEventTableOptions = Parameters<typeof useVrcxVueTable<PhotonEventEntry>>[0];
type PhotonEventColumn = Extract<PhotonEventTableOptions["columns"], unknown[]>[number];

type PhotonEventColumnsOptions = {
  isPrevious: boolean;
  resolveUser: (row: PhotonEventEntry) => Pick<PhotonEventEntry, "userId" | "displayName">;
  onShowAvatar: (avatarId: string) => void;
  onShowGroup: (groupId: string) => void;
  onShowImage: (imageUrl: string) => void;
};

type DetailCellProps = Omit<PhotonEventColumnsOptions, "resolveUser"> & { row: PhotonEventEntry };

const { t } = i18n.global;

const avatarStatusLabel = (status: string | undefined) => {
  if (status === "public") return t("dialog.avatar.labels.public");
  if (status === "private") return t("dialog.avatar.labels.private");
  return "";
};

const avatarStatusClass = (status: string | undefined) => {
  if (status === "public") return "avatar-info-public";
  if (status === "private") return "avatar-info-own";
  return null;
};

function detailLink(id: string | undefined, name: string | undefined, open: (id: string) => void) {
  if (!id?.trim()) return name ? <span>{name}</span> : null;
  const label = name?.trim() ? name : id;
  return (
    <button type="button" class="x-text-link" title={label} aria-haspopup="dialog" onClick={() => open(id)}>
      {label}
    </button>
  );
}

function DetailCell({ row: r, isPrevious, onShowAvatar, onShowGroup, onShowImage }: DetailCellProps) {
  if (r.type === "ChangeAvatar" || r.type === "OnPlayerJoined") {
    const avatar = r.avatar;
    const platform = r.type === "OnPlayerJoined" ? r.platform : undefined;
    const description = isPrevious && r.type === "ChangeAvatar" && avatar?.description !== avatar?.name ? avatar?.description : undefined;
    return (
      <span class="inline-flex max-w-full items-center gap-1.5 align-middle">
        {platform ? <span>{platform === "Quest" ? "Android" : platform}</span> : null}
        {detailLink(avatar?.id, avatar?.name, onShowAvatar)}
        {avatar && !r.inCache ? <Download class="size-3.5 shrink-0 text-muted-foreground" /> : null}
        {avatar?.releaseStatus ? <span class={avatarStatusClass(avatar.releaseStatus)}>{avatarStatusLabel(avatar.releaseStatus)}</span> : null}
        {description ? (
          <span class="min-w-0 truncate text-muted-foreground" title={description}>
            {description}
          </span>
        ) : null}
      </span>
    );
  }

  if (r.type === "ChangeStatus") {
    return (
      <>
        {r.status !== r.previousStatus ? (
          <>
            <TooltipWrapper
              side="top"
              v-slots={{
                content: () => <span>{t(userStatusKey(r.previousStatus))}</span>,
              }}
            >
              <i role="img" aria-label={t(userStatusKey(r.previousStatus))} class={["x-user-status", statusClass(r.previousStatus)]}></i>
            </TooltipWrapper>
            <span>
              <ArrowRight />
            </span>
            <TooltipWrapper
              side="top"
              v-slots={{
                content: () => <span>{t(userStatusKey(r.status))}</span>,
              }}
            >
              <i role="img" aria-label={t(userStatusKey(r.status))} class={["x-user-status", statusClass(r.status)]} style="margin-right: 5px"></i>
            </TooltipWrapper>
          </>
        ) : null}
        {r.statusDescription !== r.previousStatusDescription ? <span>{r.statusDescription}</span> : null}
      </>
    );
  }

  if (r.type === "ChangeGroup") {
    const previous = detailLink(r.previousGroupId, r.previousGroupName, onShowGroup);
    const current = detailLink(r.groupId, r.groupName, onShowGroup);
    return (
      <span class="inline-flex max-w-full items-center gap-1.5 align-middle">
        {previous}
        {previous && current ? <ArrowRight class="size-3.5 shrink-0 text-muted-foreground" /> : null}
        {current}
      </span>
    );
  }

  if (r.type === "PortalSpawn") {
    return <Location location={r.location} shortName={r.shortName} hint={r.worldName} grouphint={r.groupName ?? ""} />;
  }

  if (r.type === "ChatBoxMessage") {
    return <span>{r.text}</span>;
  }

  if (r.type === "SpawnEmoji") {
    const imageUrl = r.imageUrl;
    if (!imageUrl) return <span>{r.text}</span>;
    const label = r.fileId ?? r.text ?? t("dialog.image_crop.zoom_in");
    return (
      <TooltipWrapper
        side="right"
        v-slots={{ content: () => <img src={imageUrl} class="max-h-[min(50vh,320px)] max-w-[min(50vw,320px)] object-contain" alt="" loading="lazy" /> }}
      >
        <button
          type="button"
          class="x-link inline-flex min-h-6 max-w-full items-center gap-1 rounded-sm"
          aria-label={`${t("dialog.image_crop.zoom_in")} · ${label}`}
          aria-haspopup="dialog"
          onClick={() => onShowImage(imageUrl)}
        >
          <ZoomIn class="size-3.5 shrink-0" aria-hidden="true" />
          <span class="truncate">{label}</span>
        </button>
      </TooltipWrapper>
    );
  }

  if (r.color === "yellow") {
    return <span style="color: yellow">{r.text}</span>;
  }

  return <span>{r.text}</span>;
}

function createdAtText(value: string | number | undefined): string | undefined {
  if (typeof value !== "number") return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export const createColumns = ({ isPrevious, resolveUser, onShowAvatar, onShowGroup, onShowImage }: PhotonEventColumnsOptions): PhotonEventColumn[] => [
  {
    id: "created_at",
    accessorFn: (row) => Date.parse(createdAtText(row.created_at) ?? "") || 0,
    header: () => t("table.playerList.date"),
    size: 130,
    cell: ({ row }) => (
      <TooltipWrapper
        side="right"
        v-slots={{
          content: () => <span>{formatDateFilter(createdAtText(row.original.created_at), "long")}</span>,
        }}
      >
        <span>{formatDateFilter(createdAtText(row.original.created_at), "short")}</span>
      </TooltipWrapper>
    ),
  },
  {
    id: "user",
    header: () => t("table.playerList.user"),
    size: 160,
    enableSorting: false,
    cell: ({ row }) => {
      const { userId, displayName } = resolveUser(row.original);
      return <UserLookupLink userId={userId} displayName={displayName} />;
    },
  },
  {
    id: "type",
    accessorFn: (row) => photonEventLabel(t, row.type),
    cell: ({ row }) => photonEventLabel(t, row.original.type),
    header: () => t("table.playerList.type"),
    size: 140,
  },
  {
    id: "detail",
    accessorKey: "text",
    header: () => t("table.playerList.detail"),
    enableSorting: false,
    meta: {
      stretch: true,
    },
    cell: ({ row }) => (
      <DetailCell row={row.original} isPrevious={isPrevious} onShowAvatar={onShowAvatar} onShowGroup={onShowGroup} onShowImage={onShowImage} />
    ),
  },
];
