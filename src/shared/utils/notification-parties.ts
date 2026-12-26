import type { NotificationEntry } from "../../stores/notification/types";
import { notificationTarget } from "./notification-target";
import { parseNotificationDetails } from "./notification-transforms";

function text(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function id(prefix: "grp_" | "usr_", ...values: unknown[]) {
  for (const value of values) {
    if (typeof value !== "string") continue;
    const key = value.trim();
    if (key.startsWith(prefix) && key.length > prefix.length && /^[\w-]+$/.test(key)) return key;
  }
  return "";
}

export function notificationParties(row: NotificationEntry) {
  const data = parseNotificationDetails(row.data);
  const details = row.details;
  const target = notificationTarget(row.link);
  const groupLink = target?.kind === "group" ? target : undefined;
  const userLink = target?.kind === "user" ? target : undefined;
  const groupSender = id("grp_", row.senderUserId);
  const groupId = id("grp_", groupSender, data["groupId"], details?.["groupId"], groupLink?.id);
  const groupName = text(
    data["groupName"],
    details?.["groupName"],
    row.groupName,
    groupLink && row.linkText,
    (groupSender || row.type === "groupChange") && row.senderUsername,
    groupId && row.type.startsWith("group.") && row.title
  );
  const inviter = row.type === "group.invite" ? text(data["managerUserDisplayName"]) : "";
  const boop = row.type === "boop" ? text(data["boopingUserDisplayName"]) : "";
  const senderName = text(row.senderUsername);
  const sender = groupSender || row.type === "groupChange" || senderName === groupName ? "" : senderName;
  const linkedName = userLink ? text(row.linkText) : "";
  const userName = text(inviter, boop, sender, linkedName);
  const userId = userName
    ? id(
        "usr_",
        inviter && data["managerUserId"],
        boop && data["boopingUserId"],
        sender === userName && row.senderUserId,
        linkedName === userName && userLink?.id
      )
    : "";
  return { groupId, groupName, userId, userName, inviter };
}
