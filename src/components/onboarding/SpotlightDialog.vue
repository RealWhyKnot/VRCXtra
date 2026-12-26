<template>
  <Dialog :open="isOpen" @update:open="handleOpenChange">
    <DialogContent class="max-h-[calc(100dvh-2rem)] gap-5 p-5 sm:max-w-lg sm:p-6" :show-close-button="false">
      <div class="flex items-center gap-3">
        <img :src="vrcxLogo" alt="" class="size-10 shrink-0" />
        <DialogTitle class="pr-0 text-xl leading-tight tracking-tight">{{ t("onboarding.welcome.title") }}</DialogTitle>
      </div>
      <ul class="flex flex-col gap-4">
        <li v-for="feature in features" :key="feature.key" class="flex items-start gap-3">
          <component :is="feature.icon" class="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div class="min-w-0 text-sm">
            <h3 class="mb-0.5 font-semibold">{{ t(`onboarding.welcome.features.${feature.key}.title`) }}</h3>
            <p class="text-muted-foreground">{{ t(`onboarding.welcome.features.${feature.key}.description`) }}</p>
          </div>
        </li>
      </ul>
      <Button class="sm:justify-self-end" @click="handleOpenChange(false)">
        {{ t("onboarding.welcome.cta") }}
      </Button>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useTimeoutFn } from "@vueuse/core";
import { LayoutDashboard, MousePointerClick, Search, UserSearch } from "lucide-vue-next";
import { useI18n } from "vue-i18n";

import Dialog from "@/components/ui/dialog/Dialog.vue";
import DialogContent from "@/components/ui/dialog/DialogContent.vue";
import DialogTitle from "@/components/ui/dialog/DialogTitle.vue";
import Button from "@/components/ui/button/Button.vue";
import { configRepository } from "../../services/config";
import { logFailure } from "../../stores/log-failure";
import vrcxLogo from "../../../images/VRCX.png";

const { t } = useI18n();
const isOpen = ref(false);
const features = [
  { key: "quick_search", icon: Search },
  { key: "user_profiles", icon: UserSearch },
  { key: "right_click", icon: MousePointerClick },
  { key: "dashboard", icon: LayoutDashboard },
];

useTimeoutFn(() => {
  void configRepository
    .getBool("VRCX_onboarding_welcome_seen", false)
    .then((hasSeenWelcome) => {
      isOpen.value = !hasSeenWelcome;
    })
    .catch(logFailure("Failed to read welcome preference:"));
}, 800);

function handleOpenChange(shouldOpen: boolean) {
  if (shouldOpen || !isOpen.value) return;
  isOpen.value = false;
  void configRepository.setBool("VRCX_onboarding_welcome_seen", true).catch(logFailure("Failed to save welcome preference:"));
}
</script>
