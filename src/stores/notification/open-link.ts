import { toast } from "vue-sonner";
import { notificationTarget } from "../../shared/utils/notification-target";
import { showGroupDialog } from "../../coordinators/group-dialog-coordinator";
import { showUserDialog } from "../../coordinators/user-coordinator";

export function openNotificationLink(link: string | null | undefined) {
  if (!link) return;
  const target = notificationTarget(link);
  if (!target) {
    toast.error(`Unsupported notification link type: "${link}"`);
    return;
  }
  if (target.kind === "user") showUserDialog(target.id);
  else showGroupDialog(target.id);
}
