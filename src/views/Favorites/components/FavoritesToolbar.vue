<template>
  <div class="contents">
    <div class="min-w-28 max-w-full flex-[1_1_9rem]">
      <Select :model-value="sortValue" @update:model-value="emitSortValue">
        <SelectTrigger size="sm" class="w-full">
          <span class="flex min-w-0 items-center gap-2">
            <ArrowUpDown class="h-4 w-4" />
            <SelectValue :placeholder="t('view.settings.appearance.appearance.sort_favorite_by_name')" />
          </span>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="name" :text-value="t('view.settings.appearance.appearance.sort_favorite_by_name')">
              {{ t("view.settings.appearance.appearance.sort_favorite_by_name") }}
            </SelectItem>
            <SelectItem value="date" :text-value="t('view.settings.appearance.appearance.sort_favorite_by_date')">
              {{ t("view.settings.appearance.appearance.sort_favorite_by_date") }}
            </SelectItem>
            <SelectItem v-for="option in extraSortOptions" :key="option.value" :value="option.value" :text-value="option.label">
              {{ option.label }}
            </SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
    <ListFilters v-model="filters" :groups="filterGroups" :count="resultCount" />
    <div class="flex min-w-0 flex-[4_1_17rem] items-center gap-2">
      <InputGroupSearch
        :model-value="searchQuery"
        class="min-w-0 flex-1"
        size="sm"
        :aria-label="searchPlaceholder"
        :placeholder="searchPlaceholder"
        @update:model-value="emitSearchQuery"
      >
        <template v-if="searchModeVisible" #trailing>
          <ToggleGroup type="single" :model-value="searchMode" variant="outline" size="xs" class="mr-0.5" @update:model-value="emitSearchMode">
            <ToggleGroupItem value="name" class="h-6! px-1.5! text-xs">
              {{ t("view.favorite.worlds.search_mode_name") }}
            </ToggleGroupItem>
            <ToggleGroupItem value="tag" class="h-6! px-1.5! text-xs">
              {{ t("view.favorite.worlds.search_mode_tag") }}
            </ToggleGroupItem>
          </ToggleGroup>
        </template>
      </InputGroupSearch>
      <DropdownMenu :open="toolbarMenuOpen" @update:open="$emit('update:toolbarMenuOpen', $event)">
        <DropdownMenuTrigger as-child>
          <Button size="icon-sm" variant="ghost" :aria-label="t('nav_tooltip.manage')" :title="t('nav_tooltip.manage')"><Ellipsis /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="p-2">
          <li class="list-none px-4 pt-3 pb-2 min-w-[220px] cursor-default" @click.stop>
            <div class="flex items-center justify-between text-[13px] font-semibold mb-2">
              <span>{{ t("view.friends_locations.scale") }}</span>
              <span class="text-xs">{{ cardScalePercent }}%</span>
            </div>
            <Slider
              :model-value="cardScaleValue"
              class="px-1 pb-1"
              :min="cardScaleSlider.min"
              :max="cardScaleSlider.max"
              :step="cardScaleSlider.step"
              @update:model-value="emitCardScaleValue"
            />
          </li>
          <li class="list-none px-4 pt-3 pb-2 min-w-[220px] cursor-default" @click.stop>
            <div class="flex items-center justify-between text-[13px] font-semibold mb-2">
              <span>{{ t("view.friends_locations.spacing") }}</span>
              <span class="text-xs"> {{ cardSpacingPercent }}% </span>
            </div>
            <Slider
              :model-value="cardSpacingValue"
              class="px-1 pb-1"
              :min="cardSpacingSlider.min"
              :max="cardSpacingSlider.max"
              :step="cardSpacingSlider.step"
              @update:model-value="emitCardSpacingValue"
            />
          </li>
          <DropdownMenuSeparator />
          <DropdownMenuItem @select="isHistoryOpen = true">{{ t("dialog.retained_history.favorites") }}</DropdownMenuItem>
          <DropdownMenuItem @click="$emit('import')">
            {{ t("view.favorite.import") }}
          </DropdownMenuItem>
          <DropdownMenuItem @click="$emit('export')">
            {{ t("view.favorite.export") }}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <FavoriteHistoryDialog v-if="isHistoryOpen" @close="isHistoryOpen = false" />
  </div>
</template>

<script setup lang="ts">
import ListFilters from "@/components/filters/ListFilters.vue";
import type { FilterGroup, FilterValues } from "@/shared/filters/selection";
import { onDeactivated, ref } from "vue";
import FavoriteHistoryDialog from "../dialogs/FavoriteHistoryDialog.vue";
import Select from "@/components/ui/select/Select.vue";
import SelectContent from "@/components/ui/select/SelectContent.vue";
import SelectGroup from "@/components/ui/select/SelectGroup.vue";
import SelectItem from "@/components/ui/select/SelectItem.vue";
import SelectTrigger from "@/components/ui/select/SelectTrigger.vue";
import SelectValue from "@/components/ui/select/SelectValue.vue";
import DropdownMenu from "@/components/ui/dropdown-menu/DropdownMenu.vue";
import DropdownMenuContent from "@/components/ui/dropdown-menu/DropdownMenuContent.vue";
import DropdownMenuItem from "@/components/ui/dropdown-menu/DropdownMenuItem.vue";
import DropdownMenuSeparator from "@/components/ui/dropdown-menu/DropdownMenuSeparator.vue";
import DropdownMenuTrigger from "@/components/ui/dropdown-menu/DropdownMenuTrigger.vue";
import ToggleGroup from "@/components/ui/toggle-group/ToggleGroup.vue";
import ToggleGroupItem from "@/components/ui/toggle-group/ToggleGroupItem.vue";
import { ArrowUpDown, Ellipsis } from "lucide-vue-next";
import Button from "@/components/ui/button/Button.vue";
import InputGroupSearch from "@/components/ui/input-group/InputGroupSearch.vue";
import Slider from "@/components/ui/slider/Slider.vue";
import { useI18n } from "vue-i18n";

const isHistoryOpen = ref(false);
onDeactivated(() => {
  isHistoryOpen.value = false;
});

type FavoritesToolbarSlider = {
  min: number;
  max: number;
  step: number;
};

type FavoritesToolbarSortOption = {
  value: string;
  label: string;
};

const filters = defineModel<FilterValues>("filters", { required: true });
type FavoritesToolbarProps = {
  filterGroups: FilterGroup[];
  resultCount: number;
  sortValue?: string;
  extraSortOptions?: FavoritesToolbarSortOption[];
  searchQuery?: string;
  searchPlaceholder?: string;
  searchMode?: string;
  searchModeVisible?: boolean;
  toolbarMenuOpen?: boolean;
  cardScaleValue?: number[];
  cardScalePercent?: number;
  cardScaleSlider?: FavoritesToolbarSlider;
  cardSpacingValue?: number[];
  cardSpacingPercent?: number;
  cardSpacingSlider?: FavoritesToolbarSlider;
};

withDefaults(defineProps<FavoritesToolbarProps>(), {
  sortValue: "name",
  extraSortOptions: () => [],
  searchQuery: "",
  searchPlaceholder: "",
  searchMode: "name",
  searchModeVisible: false,
  toolbarMenuOpen: false,
  cardScaleValue: () => [50],
  cardScalePercent: 100,
  cardScaleSlider: () => ({ min: 0, max: 100, step: 1 }),
  cardSpacingValue: () => [50],
  cardSpacingPercent: 100,
  cardSpacingSlider: () => ({ min: 0, max: 100, step: 1 }),
});

const emit = defineEmits<{
  "update:sortValue": [value: string];
  "update:searchQuery": [value: string];
  "update:searchMode": [value: string];
  "update:toolbarMenuOpen": [value: boolean];
  "update:cardScaleValue": [value: number[]];
  "update:cardSpacingValue": [value: number[]];
  import: [];
  export: [];
}>();

const { t } = useI18n();

function emitSortValue(value: unknown) {
  emit("update:sortValue", String(value));
}

function emitSearchQuery(value: unknown) {
  emit("update:searchQuery", String(value));
}

function emitSearchMode(value: unknown) {
  emit("update:searchMode", String(value));
}

function emitCardScaleValue(value: number[] | undefined) {
  if (value) {
    emit("update:cardScaleValue", value);
  }
}

function emitCardSpacingValue(value: number[] | undefined) {
  if (value) {
    emit("update:cardSpacingValue", value);
  }
}
</script>
