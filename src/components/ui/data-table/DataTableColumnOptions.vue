<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import ContextMenuCheckboxItem from "../context-menu/ContextMenuCheckboxItem.vue";
import ContextMenuItem from "../context-menu/ContextMenuItem.vue";
import ContextMenuSeparator from "../context-menu/ContextMenuSeparator.vue";
import DropdownMenuCheckboxItem from "../dropdown-menu/DropdownMenuCheckboxItem.vue";
import DropdownMenuItem from "../dropdown-menu/DropdownMenuItem.vue";
import DropdownMenuSeparator from "../dropdown-menu/DropdownMenuSeparator.vue";
import { resolveHeaderLabel, type ColumnLike } from "./data-table-helpers";

type ColumnOption = ColumnLike & {
  getIsVisible: () => boolean;
  getCanHide: () => boolean;
  toggleVisibility: (isVisible: boolean) => void;
};

const props = defineProps<{
  context?: boolean;
  columns: readonly ColumnOption[];
  locked: boolean | null;
  reset: (() => void) | null;
}>();
const emit = defineEmits<{ lock: [isLocked: boolean] }>();
const { t } = useI18n();
const checkbox = computed(() => (props.context ? ContextMenuCheckboxItem : DropdownMenuCheckboxItem));
const separator = computed(() => (props.context ? ContextMenuSeparator : DropdownMenuSeparator));
const visibleCount = computed(() => props.columns.filter((column) => column.getIsVisible()).length);
function canToggle(column: ColumnOption) {
  return column.getCanHide() && (!column.getIsVisible() || visibleCount.value > 1);
}
</script>

<template>
  <component
    :is="checkbox"
    v-for="column in columns"
    :key="column.id"
    class="cursor-pointer"
    :model-value="column.getIsVisible()"
    :disabled="!canToggle(column)"
    @select.prevent
    @update:model-value="canToggle(column) && column.toggleVisibility(!!$event)"
  >
    {{ resolveHeaderLabel(column) }}
  </component>
  <template v-if="locked != null">
    <component :is="separator" v-if="columns.length" />
    <component :is="checkbox" class="cursor-pointer" :model-value="locked" @select.prevent @update:model-value="emit('lock', !!$event)">
      {{ t("table.header_menu.lock_column_order") }}
    </component>
  </template>
  <template v-if="reset">
    <component :is="separator" v-if="columns.length || locked != null" />
    <component :is="context ? ContextMenuItem : DropdownMenuItem" inset class="cursor-pointer" @select="reset">
      {{ t("table.header_menu.reset_all") }}
    </component>
  </template>
</template>
