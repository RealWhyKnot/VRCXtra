<template>
  <div class="flex min-w-0 flex-wrap items-center gap-2">
    <div v-if="$slots['leading']" class="flex flex-none items-center gap-2">
      <slot name="leading"></slot>
    </div>
    <slot name="filters"></slot>
    <slot name="search">
      <InputGroupField
        v-if="searchPlaceholder !== undefined"
        v-model="search"
        size="sm"
        class="min-w-32 flex-1"
        :aria-label="searchPlaceholder"
        :placeholder="searchPlaceholder"
        clearable
        @keyup.enter="emit('commitSearch')"
        @change="emit('commitSearch')"
      />
    </slot>
    <div v-if="$slots['actions']" class="flex max-w-full flex-wrap items-center gap-1">
      <slot name="actions"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import InputGroupField from "../input-group/InputGroupField.vue";

defineProps<{
  searchPlaceholder?: string;
}>();

const search = defineModel<string>("search", { default: "" });

const emit = defineEmits<{ commitSearch: [] }>();
</script>
