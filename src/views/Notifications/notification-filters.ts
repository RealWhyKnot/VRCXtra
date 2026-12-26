import type { ComposerTranslation } from "vue-i18n";
import { matchesChoice, namedGroup, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import { dateGroup } from "@/shared/filters/dates";
import { typeGroup } from "@/shared/filters/activity";
import { notificationFilterTypes } from "@/shared/constants/notification-filters";
import type { NotificationRow } from "./notification-column-types";
import { firstNonEmpty, textOf } from "./notification-column-helpers";

export function notificationImage(row: NotificationRow) {
  const url = firstNonEmpty(textOf(row.details, "imageUrl"), row.imageUrl);
  return row.type === "boop" && url?.startsWith("default_") ? undefined : url;
}

function sender(row: NotificationRow) {
  return firstNonEmpty(row.senderUsername, row.groupName, textOf(row.details, "groupName"), row.displayName);
}

function hasMessage(row: NotificationRow) {
  const message = textOf(row, "message");
  return (
    !!(message?.trim() && message !== `This is a generated invite to ${textOf(row.details, "worldName")}`) ||
    ["inviteMessage", "requestMessage", "responseMessage"].some((key) => textOf(row.details, key)?.trim())
  );
}

export function notificationGroups(t: ComposerTranslation, rows: NotificationRow[]): FilterGroup[] {
  return [
    dateGroup(t),
    {
      key: "attachment",
      label: t("filters.includes"),
      options: [
        { value: "image", label: t("filters.with_image") },
        { value: "message", label: t("filters.with_message") },
        { value: "link", label: t("filters.with_link") },
      ],
    },
    typeGroup(t, notificationFilterTypes, "view.notification.filters"),
    namedGroup("sender", t("dialog.purchase_history.from"), rows.map(sender)),
    {
      key: "outcome",
      label: t("view.notification.filters.friendRequest"),
      prefix: true,
      options: ["accepted", "declined", "autoDeclined"].map((value) => ({ value, label: t("view.notification.friend_request_outcome." + value) })),
    },
  ];
}

export function matchesNotification(row: NotificationRow, selected: FilterValues) {
  if (!matchesChoice(selected, "outcome", row.$friendRequestOutcome)) return false;
  if (selected["sender"]?.length && !matchesChoice(selected, "sender", sender(row))) return false;
  const includes = selected["attachment"];
  if (!includes?.length) return true;
  return (
    (includes.includes("image") && !!notificationImage(row)) ||
    (includes.includes("link") && !!row.link?.trim()) ||
    (includes.includes("message") && hasMessage(row))
  );
}
