<template>
  <ImagePreviewButton
    v-if="src && !failed"
    class="absolute inset-0 size-full overflow-hidden rounded-[inherit] focus-visible:-outline-offset-2"
    :label="alt"
    @click="showFullscreenImageDialog(imageUrl || src)"
  >
    <img :key="src" :src="src" :alt="alt" class="size-full object-cover" loading="lazy" @error="failed = true" />
  </ImagePreviewButton>
  <div v-else class="absolute inset-0 flex items-center justify-center rounded-[inherit] bg-muted">
    <Image class="size-8 text-muted-foreground" />
  </div>
</template>

<script setup lang="ts">
import { Image } from "lucide-vue-next";
import { ref, watch } from "vue";
import ImagePreviewButton from "../ImagePreviewButton.vue";
import { useGalleryStore } from "@/stores/gallery";

const props = defineProps<{
  src: string | null | undefined;
  imageUrl?: string | null | undefined;
  alt: string;
}>();
const { showFullscreenImageDialog } = useGalleryStore();
const failed = ref(false);

watch(
  () => props.src,
  () => {
    failed.value = false;
  }
);
</script>
