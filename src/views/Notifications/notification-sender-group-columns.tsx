import { notificationParties } from "@/shared/utils/notification-parties";
import { showGroupDialog } from "../../coordinators/group-dialog-coordinator";
import { showUserDialog } from "../../coordinators/user-coordinator";
import type { VrcxColumn } from "../FriendList/vrcx-column";
import { t } from "./notification-column-helpers";
import type { NotificationRow } from "./notification-column-types";

function notificationNameCell(label: string | undefined, open?: () => void) {
  if (!label?.trim()) return null;
  return open ? (
    <button type="button" class="x-text-link table-user-text" title={label} aria-haspopup="dialog" onClick={open}>
      {label}
    </button>
  ) : (
    <span class="table-user-text block w-full min-w-0 truncate" title={label}>
      {label}
    </span>
  );
}

export const createSenderColumn = (): VrcxColumn<NotificationRow> => ({
  id: "senderUsername",
  accessorFn: (row) => notificationParties(row).userName,
  meta: {
    class: "overflow-hidden",
    label: () => t("table.notification.user"),
  },
  size: 150,
  header: () => t("table.notification.user"),
  cell: ({ row }) => {
    const { userName, userId } = notificationParties(row.original);
    return notificationNameCell(userName, userId ? () => showUserDialog(userId) : undefined);
  },
});

export const createGroupColumn = (): VrcxColumn<NotificationRow> => ({
  id: "groupName",
  accessorFn: (row) => notificationParties(row).groupName,
  meta: {
    class: "overflow-hidden",
    label: () => t("table.notification.group"),
  },
  size: 150,
  header: () => t("table.notification.group"),
  cell: ({ row }) => {
    const { groupName, groupId } = notificationParties(row.original);
    return notificationNameCell(groupName, groupId ? () => showGroupDialog(groupId) : undefined);
  },
});
