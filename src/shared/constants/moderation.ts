import type { ComposerTranslation } from "vue-i18n";

const moderationTypes = ["block", "unblock", "mute", "unmute", "interactOn", "interactOff", "muteChat", "unmuteChat"];

const moderationFilterTypes = [...moderationTypes, "hideAvatar", "showAvatar"];

export function moderationTypeLabel(t: ComposerTranslation, type: string) {
  if (type === "hideAvatar") return t("dialog.user.actions.moderation_hide_avatar");
  if (type === "showAvatar") return t("dialog.user.actions.moderation_show_avatar");
  return moderationTypes.includes(type) ? t("view.moderation.filters." + type) : type;
}

export { moderationTypes, moderationFilterTypes };
