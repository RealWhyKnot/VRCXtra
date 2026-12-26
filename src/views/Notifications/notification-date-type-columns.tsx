import { parseLocation } from "@/shared/utils/location-parser";
import { notificationTarget } from "@/shared/utils/notification-target";
import { ArrowUpDown } from "lucide-vue-next";
import Badge from "../../components/ui/badge/Badge.vue";
import Button from "../../components/ui/button/Button.vue";
import Tooltip from "../../components/ui/tooltip/Tooltip.vue";
import TooltipContent from "../../components/ui/tooltip/TooltipContent.vue";
import TooltipTrigger from "../../components/ui/tooltip/TooltipTrigger.vue";
import Location from "../../components/Location.vue";
import { formatDateFilter } from "../../coordinators/date-coordinator";
import { showWorldDialog } from "../../coordinators/world-coordinator";
import type { VrcxColumn } from "../FriendList/vrcx-column";
import { t, te } from "./notification-column-helpers";
import type { NotificationColumnDeps, NotificationRow } from "./notification-column-types";

export const createDateColumn = ({ getNotificationCreatedAt, getNotificationCreatedAtTs }: NotificationColumnDeps): VrcxColumn<NotificationRow> => ({
  accessorFn: (row: NotificationRow) => getNotificationCreatedAtTs(row),
  id: "created_at",
  size: 120,
  meta: { label: () => t("table.notification.date") },
  header: ({ column }) => (
    <Button variant="ghost" class="pl-0!" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
      {t("table.notification.date")}
      <ArrowUpDown class="ml-1 h-4 w-4" />
    </Button>
  ),
  sortFn: (rowA, rowB, columnId) => {
    const a = rowA.getValue<number | undefined>(columnId) ?? 0;
    const b = rowB.getValue<number | undefined>(columnId) ?? 0;
    if (a !== b) {
      return a - b;
    }

    const aId = typeof rowA.original.id === "string" ? rowA.original.id : "";
    const bId = typeof rowB.original.id === "string" ? rowB.original.id : "";
    return aId.localeCompare(bId);
  },
  cell: ({ row }) => {
    const createdAt = getNotificationCreatedAt(row.original);
    const shortText = formatDateFilter(createdAt, "short");
    const longText = formatDateFilter(createdAt, "long");

    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span>{shortText}</span>
        </TooltipTrigger>
        <TooltipContent side="right">
          <span>{longText}</span>
        </TooltipContent>
      </Tooltip>
    );
  },
});

export const createTypeColumn = ({ openNotificationLink }: NotificationColumnDeps): VrcxColumn<NotificationRow> => ({
  accessorKey: "type",
  size: 180,
  header: () => t("table.notification.type"),
  meta: { label: () => t("table.notification.type") },
  cell: ({ row }) => {
    const original = row.original;
    const typeKey = `view.notification.filters.${original.type}`;
    const label = te(typeKey) ? t(typeKey) : original.type;

    const location = original.location;
    const isWorld = original.type === "group.queueReady" || original.type === "instance.closed";
    const canOpenWorld = isWorld && location && parseLocation(location).worldId;
    const open = canOpenWorld
      ? () => showWorldDialog(location)
      : original.type !== "invite" && notificationTarget(original.link)
        ? () => openNotificationLink(original.link)
        : null;
    if (!open)
      return (
        <Badge variant="outline" class="text-muted-foreground">
          {label}
        </Badge>
      );

    const badge = (
      <Badge asChild variant="outline" class="x-link min-h-6 max-w-full hover:bg-accent">
        <button type="button" aria-haspopup="dialog" onClick={open}>
          <span class="truncate">{label}</span>
        </button>
      </Badge>
    );
    if (!canOpenWorld && !original.linkText) return badge;
    return (
      <Tooltip>
        <TooltipTrigger asChild>{badge}</TooltipTrigger>
        <TooltipContent side="top">
          {canOpenWorld ? (
            <Location location={location} hint={original.worldName ?? ""} grouphint={original.groupName ?? ""} link={false} />
          ) : (
            <span>{original.linkText}</span>
          )}
        </TooltipContent>
      </Tooltip>
    );
  },
});
