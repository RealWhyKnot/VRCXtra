type NotificationTarget = { kind: "user" | "group"; id: string };

export function notificationTarget(link: unknown): NotificationTarget | null {
  if (typeof link !== "string") return null;
  const value = link.trim();
  const user = /^user:(usr_[\w-]+)$/.exec(value);
  if (user?.[1]) return { kind: "user", id: user[1] };
  const group = /^group:(grp_[\w-]+)$/.exec(value) ?? /^event:(grp_[\w-]+),[^,\s]+(?:,.*)?$/.exec(value);
  return group?.[1] ? { kind: "group", id: group[1] } : null;
}
