<template>
  <button
    v-if="src && !failed"
    type="button"
    class="absolute inset-0 size-full cursor-zoom-in overflow-hidden rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    :aria-label="`${t('common.actions.open')} ${alt}`"
    @click="showFullscreenImageDialog(imageUrl || src)"
  >
    <img :key="src" :src="src" :alt="alt" class="size-full object-cover" loading="lazy" @error="failed = true" />
  </button>
  <div v-else class="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-muted">
    <Image class="size-8 text-muted-foreground" />
  </div>
</template>

<script setup lang="ts">
import { Image } from "lucide-vue-next";
import { ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useGalleryStore } from "@/stores/gallery";

const props = defineProps<{
  src: string | null | undefined;
  imageUrl?: string | null | undefined;
  alt: string;
}>();
const { t } = useI18n();
const { showFullscreenImageDialog } = useGalleryStore();
const failed = ref(false);

watch(
  () => props.src,
  () => {
    failed.value = false;
  }
);
</script>
