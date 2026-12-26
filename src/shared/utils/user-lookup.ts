type OptionalString = string | null | undefined;

export function isLookupName(name: OptionalString): name is string {
  return !!name?.trim() && !name.trimStart().startsWith("ID:");
}

export function userLookupLabel(userId: OptionalString, displayName: OptionalString) {
  if (isLookupName(displayName)) return displayName;
  return userId?.trim() ? userId : undefined;
}
