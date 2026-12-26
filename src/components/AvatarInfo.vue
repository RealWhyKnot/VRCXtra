<template>
  <component
    :is="imageurl ? 'button' : 'span'"
    :type="imageurl ? 'button' : undefined"
    class="flex min-w-0 max-w-full items-center gap-1 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
    :class="{ 'min-h-6 cursor-pointer hover:underline': imageurl }"
    :title="avatarName || undefined"
    @click="confirm"
  >
    <span v-if="avatarName" class="truncate">{{ avatarName }}</span>
    <span v-else class="truncate text-muted-foreground">{{ t("dialog.user.info.unknown_avatar") }}</span>
    <Lock v-if="ownerId && ownerId === userid" class="size-4 shrink-0" />
    <TooltipWrapper v-if="avatarTags" class="min-w-0 flex-1">
      <template #content>
        <span class="block max-w-80 truncate">{{ avatarTags }}</span>
      </template>
      <span class="block truncate text-xs text-muted-foreground">{{ avatarTags }}</span>
    </TooltipWrapper>
  </component>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from "vue";
import { Lock } from "lucide-vue-next";
import { useI18n } from "vue-i18n";

import TooltipWrapper from "./ui/tooltip/TooltipWrapper.vue";
import { getAvatarName, showAvatarAuthorDialog } from "../coordinators/avatar-coordinator";
import { logFailure } from "../stores/log-failure";

const { t } = useI18n();

const props = withDefaults(
  defineProps<{
    imageurl?: string | undefined;
    userid?: string | undefined;
    hintownerid?: string | undefined;
    hintavatarname?: string | Record<string, unknown> | undefined;
    avatartags?: string[] | undefined;
  }>(),
  {
    imageurl: undefined,
    userid: undefined,
    hintownerid: undefined,
    hintavatarname: undefined,
    avatartags: undefined,
  }
);

const avatarName = ref("");
const ownerId = ref("");
const avatarTags = computed(() => props.avatartags?.map((tag) => tag.replace("content_", "")).join(", ") ?? "");

watchEffect((onCleanup) => {
  avatarName.value = typeof props.hintavatarname === "string" ? props.hintavatarname : "";
  ownerId.value = props.hintownerid ?? "";
  if (!props.imageurl || props.hintownerid) return;

  let isStale = false;
  onCleanup(() => {
    isStale = true;
  });
  void getAvatarName(props.imageurl)
    .then((info) => {
      if (isStale) return;
      if (info.avatarName) avatarName.value = info.avatarName;
      ownerId.value = info.ownerId;
    })
    .catch(logFailure("Failed to fetch avatar name:"));
});

const confirm = () => {
  if (!props.imageurl) return;
  void showAvatarAuthorDialog(props.userid, ownerId.value, props.imageurl).catch(logFailure("Failed to show avatar author:"));
};
</script>
