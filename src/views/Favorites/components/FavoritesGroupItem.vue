<template>
  <div class="group-item flex min-w-0 items-center pr-1" :class="[visibility && `group-item-${visibility}`, active && 'bg-accent text-accent-foreground']">
    <button
      type="button"
      class="min-w-0 flex-1 cursor-pointer rounded-md p-2 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      :aria-current="active || undefined"
      :aria-label="name"
      :aria-describedby="detailsId"
      :title="name"
      @click="emit('select')"
    >
      <span class="block truncate font-medium">{{ name }}</span>
      <span :id="detailsId" class="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
        <span v-if="visibility" class="truncate">{{ t(`view.favorite.visibility.${visibility}`) }}</span>
        <span class="shrink-0 tabular-nums"
          >{{ count }}<template v-if="capacity != null">/{{ capacity }}</template></span
        >
      </span>
    </button>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { useId } from "vue";
import { useI18n } from "vue-i18n";

defineProps<{
  name: string;
  active: boolean;
  count: number;
  capacity?: number | undefined;
  visibility?: string | undefined;
}>();
const emit = defineEmits<{ select: [] }>();
const { t } = useI18n();
const detailsId = useId();
</script>
