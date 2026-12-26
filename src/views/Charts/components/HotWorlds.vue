<template>
  <div id="chart" class="x-container @container">
    <div ref="hotWorldsRef" class="pt-4">
      <BackToTop :target="hotWorldsRef" :right="30" :bottom="30" :teleport="false" />
      <div class="options-container mt-0 mb-3 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="shrink-0">{{ t("view.charts.hot_worlds.header") }}</span>
          <HoverCard>
            <HoverCardTrigger as-child>
              <button
                type="button"
                class="inline-grid size-6 cursor-help place-items-center rounded-sm text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                :aria-label="t('view.charts.hot_worlds.tips.description')"
              >
                <Info class="size-4" aria-hidden="true" />
              </button>
            </HoverCardTrigger>
            <HoverCardContent side="bottom" align="start" class="w-75">
              <div class="text-xs">
                {{ t("view.charts.hot_worlds.tips.description") }}
              </div>
            </HoverCardContent>
          </HoverCard>
        </div>

        <div class="flex items-center gap-2">
          <ToggleGroup variant="outline" type="single" :model-value="String(selectedDays)" @update:model-value="handleDaysChange">
            <ToggleGroupItem value="7">
              {{ t("view.charts.hot_worlds.period.days_7") }}
            </ToggleGroupItem>
            <ToggleGroupItem value="30">
              {{ t("view.charts.hot_worlds.period.days_30") }}
            </ToggleGroupItem>
            <ToggleGroupItem value="90">
              {{ t("view.charts.hot_worlds.period.days_90") }}
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <div v-if="isLoading" class="mt-[100px] flex items-center justify-center">
        <RefreshCcw class="size-6 animate-spin text-muted-foreground" />
      </div>

      <DataTableEmpty v-else-if="loadFailed" :retry="loadData" />
      <div v-else-if="hotWorlds.length === 0" class="mt-[100px] flex items-center justify-center">
        <DataTableEmpty type="nodata" />
      </div>

      <template v-else>
        <div class="mx-auto mt-3 flex max-w-[1100px] flex-wrap items-center gap-3">
          <div class="flex items-center gap-2 rounded-lg border px-3 py-2">
            <MapPin class="size-3.5 text-muted-foreground" />
            <span class="text-sm font-medium">{{ totalVisits.toLocaleString() }}</span>
            <span class="text-xs text-muted-foreground">{{ t("view.charts.hot_worlds.stats.total_visits") }}</span>
          </div>
          <div v-if="risingCount > 0" class="flex items-center gap-2 rounded-lg border px-3 py-2">
            <TrendingUp class="size-3.5 text-green-500/50" />
            <span class="text-sm font-medium">{{ risingCount }}</span>
            <span class="text-xs text-muted-foreground">{{ t("view.charts.hot_worlds.stats.rising") }}</span>
          </div>
          <div v-if="coolingCount > 0" class="flex items-center gap-2 rounded-lg border px-3 py-2">
            <TrendingDown class="size-3.5 text-blue-400/50" />
            <span class="text-sm font-medium">{{ coolingCount }}</span>
            <span class="text-xs text-muted-foreground">{{ t("view.charts.hot_worlds.stats.cooling") }}</span>
          </div>
          <span class="ml-auto text-xs text-muted-foreground">{{ t("view.charts.hot_worlds.sorted_by") }}</span>
        </div>

        <div class="mx-auto mt-3 grid max-w-[1100px] grid-cols-1 gap-x-6 @2xl:grid-cols-2">
          <div v-for="(column, colIdx) in columns" :key="colIdx" class="min-w-0 flex-1">
            <div
              v-for="world in column"
              :key="world.worldId ?? world._rank"
              class="group/visit relative isolate flex w-full items-center gap-3 rounded-lg px-3 py-2 transition-colors"
              :class="{ 'bg-primary/[0.04]': world._rank === 1, 'hover:bg-accent': world.worldId }"
            >
              <span class="mt-0.5 w-6 shrink-0 text-right font-mono text-sm font-bold" :class="world._rank === 1 ? 'text-primary' : 'text-muted-foreground'">
                #{{ world._rank }}
              </span>

              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <button
                    v-if="world.worldId"
                    type="button"
                    class="x-text-link relative z-10 text-sm"
                    :title="world.worldName ?? world.worldId"
                    aria-haspopup="dialog"
                    @click="showWorldDialog(world.worldId)"
                  >
                    {{ world.worldName || world.worldId }}
                  </button>
                  <span v-else class="truncate font-medium">{{ world.worldName }}</span>
                  <template v-if="world.trend === 'rising'">
                    <TrendingUp class="size-3 shrink-0 text-green-500/50" />
                  </template>
                  <template v-else-if="world.trend === 'cooling'">
                    <TrendingDown class="size-3 shrink-0 text-blue-400/50" />
                  </template>
                </div>

                <button
                  type="button"
                  class="flex min-h-6 w-full items-center gap-1 rounded-md text-left text-xs text-muted-foreground outline-none after:absolute after:inset-0 after:rounded-lg enabled:cursor-pointer enabled:hover:text-foreground focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
                  :aria-label="`${t('view.charts.hot_worlds.sheet.friends_who_visited')} ${world.worldName || world.worldId}`"
                  :title="t('view.charts.hot_worlds.sheet.friends_who_visited')"
                  :disabled="!world.worldId"
                  aria-haspopup="dialog"
                  @click="openDetail(world)"
                >
                  <span class="min-w-0 truncate">
                    {{ t("view.charts.hot_worlds.stats_line.friends", { count: world.uniqueFriends }) }}
                    ({{ t("view.charts.hot_worlds.stats_line.visits", { count: world.visitCount }) }})
                  </span>
                  <ChevronRight v-if="world.worldId" class="ml-auto size-4 shrink-0 group-hover/visit:text-foreground" aria-hidden="true" />
                </button>

                <div class="mt-1.5 h-2 w-full overflow-hidden rounded-full" :class="isDarkMode ? 'bg-white/[0.08]' : 'bg-black/[0.06]'">
                  <div
                    class="h-full rounded-full transition-all duration-500 w-[var(--bar-width)]"
                    :class="isDarkMode ? 'bg-white/[0.45]' : 'bg-black/[0.25]'"
                    :style="{ '--bar-width': getBarWidth(world.uniqueFriends) }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>

  <Sheet :open="!!selectedWorld" @update:open="handleSheetClose">
    <SheetContent side="right" class="w-[340px] sm:max-w-[340px]">
      <SheetHeader class="px-5">
        <SheetTitle class="text-left">
          <button
            v-if="selectedWorld?.worldId"
            type="button"
            class="x-link min-h-6 max-w-full rounded-sm text-left text-base font-semibold wrap-anywhere"
            aria-haspopup="dialog"
            @click="showWorldDialog(selectedWorld.worldId)"
          >
            {{ selectedWorld.worldName || selectedWorld.worldId }}
          </button>
        </SheetTitle>
      </SheetHeader>

      <div v-if="selectedWorld" class="flex flex-col gap-4 overflow-y-auto px-5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium">
            <Users class="size-3" />
            {{ t("view.charts.hot_worlds.stats_line.friends", { count: selectedWorld.uniqueFriends }) }}
          </span>
          <span class="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
            <MapPin class="size-3" />
            {{ t("view.charts.hot_worlds.stats_line.visits", { count: selectedWorld.visitCount }) }}
          </span>
          <span
            v-if="selectedWorld.trend === 'rising'"
            class="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2.5 py-1 text-xs text-green-500/70"
          >
            <TrendingUp class="size-3" />
            {{ t("view.charts.hot_worlds.trend.rising") }}
          </span>
          <span
            v-else-if="selectedWorld.trend === 'cooling'"
            class="inline-flex items-center gap-1 rounded-full bg-blue-400/10 px-2.5 py-1 text-xs text-blue-400/70"
          >
            <TrendingDown class="size-3" />
            {{ t("view.charts.hot_worlds.trend.cooling") }}
          </span>
        </div>

        <Separator />

        <div>
          <div class="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground/70">
            {{ t("view.charts.hot_worlds.sheet.friends_who_visited") }}
          </div>
          <div v-if="isLoadingDetail" class="flex items-center justify-center py-8">
            <RefreshCcw class="size-4 animate-spin text-muted-foreground" />
          </div>
          <DataTableEmpty v-else-if="detailFailed" :retry="retryDetail" />
          <div v-else-if="friendDetail.length === 0" class="py-6 text-center text-xs text-muted-foreground">
            {{ t("view.charts.hot_worlds.no_friend_data") }}
          </div>
          <div v-else class="space-y-0.5">
            <button
              v-for="friend in friendDetail"
              :key="friend.userId ?? friend.displayName ?? ''"
              type="button"
              class="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors enabled:hover:bg-accent enabled:cursor-pointer focus-visible:ring-2 focus-visible:ring-ring"
              :disabled="!userLookupLabel(friend.userId, friend.displayName)"
              aria-haspopup="dialog"
              @click="openFriend(friend)"
            >
              <span class="min-w-0 flex-1 truncate">{{ friend.displayName || friend.userId }}</span>
              <span class="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground"> {{ friend.visitCount }}× </span>
              <ChevronRight v-if="userLookupLabel(friend.userId, friend.displayName)" class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </SheetContent>
  </Sheet>
</template>

<script setup lang="ts">
defineOptions({ name: "ChartsHotWorlds" });

import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { ChevronRight, Info, MapPin, RefreshCcw, TrendingDown, TrendingUp, Users } from "lucide-vue-next";
import { storeToRefs } from "pinia";
import { useI18n } from "vue-i18n";

import BackToTop from "@/components/BackToTop.vue";

import DataTableEmpty from "@/components/ui/data-table/DataTableEmpty.vue";
import HoverCard from "@/components/ui/hover-card/HoverCard.vue";
import HoverCardContent from "@/components/ui/hover-card/HoverCardContent.vue";
import HoverCardTrigger from "@/components/ui/hover-card/HoverCardTrigger.vue";
import Separator from "@/components/ui/separator/Separator.vue";
import Sheet from "@/components/ui/sheet/Sheet.vue";
import SheetContent from "@/components/ui/sheet/SheetContent.vue";
import SheetHeader from "@/components/ui/sheet/SheetHeader.vue";
import SheetTitle from "@/components/ui/sheet/SheetTitle.vue";
import ToggleGroup from "@/components/ui/toggle-group/ToggleGroup.vue";
import ToggleGroupItem from "@/components/ui/toggle-group/ToggleGroupItem.vue";

import { lookupUser } from "@/coordinators/user-coordinator";
import { userLookupLabel } from "@/shared/utils/user-lookup";
import { logFailure } from "@/stores/log-failure";
import { showWorldDialog } from "@/coordinators/world-coordinator";
import { database } from "@/services/database";
import type { HotWorld, HotWorldFriend } from "@/services/database/feed";
import { useAppearanceSettingsStore } from "@/stores/settings/appearance";

const { t } = useI18n();
const { isDarkMode } = storeToRefs(useAppearanceSettingsStore());

const hotWorldsRef = ref<HTMLDivElement | null>(null);
const isLoading = ref(true);
const isLoadingDetail = ref(false);
const selectedDays = ref(30);
const hotWorlds = ref<HotWorld[]>([]);
const friendDetail = ref<HotWorldFriend[]>([]);

const loadFailed = ref(false);
const detailFailed = ref(false);
const selectedWorld = ref<HotWorld | null>(null);

const containerResizeObserver = new ResizeObserver(() => {
  setContainerHeight();
});

const displayed = computed(() => hotWorlds.value.slice(0, 20));

const columns = computed(() => {
  const items = displayed.value.map((w, i) => ({ ...w, _rank: i + 1 }));
  const mid = Math.ceil(items.length / 2);
  return [items.slice(0, mid), items.slice(mid)];
});

const maxFriends = computed(() => {
  const topFriends = displayed.value[0]?.uniqueFriends ?? 0;
  return topFriends > 0 ? topFriends : 1;
});

const risingCount = computed(() => {
  return displayed.value.filter((w) => w.trend === "rising").length;
});

const coolingCount = computed(() => {
  return displayed.value.filter((w) => w.trend === "cooling").length;
});

const totalVisits = computed(() => {
  return displayed.value.reduce((sum, w) => sum + (w.visitCount ?? 0), 0);
});

function getBarWidth(uniqueFriends: number | null) {
  return `${Math.max(4, ((uniqueFriends ?? 0) / maxFriends.value) * 100)}%`;
}

function setContainerHeight() {
  if (hotWorldsRef.value) {
    const availableHeight = window.innerHeight - 110;
    hotWorldsRef.value.style.height = `${availableHeight}px`;
    hotWorldsRef.value.style.overflowY = "auto";
  }
}

function handleDaysChange(value: unknown) {
  if (typeof value !== "string" || value === "") return;
  selectedDays.value = Number(value);
  handleSheetClose(false);
  return loadData();
}

let loadGeneration = 0;
let detailGeneration = 0;

async function loadData() {
  const generation = ++loadGeneration;
  isLoading.value = true;
  loadFailed.value = false;
  try {
    const rows = await database.getHotWorlds(selectedDays.value);
    if (generation === loadGeneration) hotWorlds.value = rows;
  } catch (error) {
    if (generation !== loadGeneration) return;
    console.error("Error loading hot worlds:", error);
    hotWorlds.value = [];
    loadFailed.value = true;
  } finally {
    if (generation === loadGeneration) isLoading.value = false;
  }
}

async function openDetail(world: HotWorld) {
  if (!world.worldId || (isLoadingDetail.value && selectedWorld.value?.worldId === world.worldId)) return;
  const generation = ++detailGeneration;
  selectedWorld.value = world;
  isLoadingDetail.value = true;
  detailFailed.value = false;
  friendDetail.value = [];
  try {
    const rows = await database.getHotWorldFriendDetail(world.worldId, selectedDays.value);
    if (generation === detailGeneration) friendDetail.value = rows;
  } catch (error) {
    if (generation !== detailGeneration) return;
    console.error("Error loading friend detail:", error);
    detailFailed.value = true;
  } finally {
    if (generation === detailGeneration) isLoadingDetail.value = false;
  }
}

function retryDetail() {
  return selectedWorld.value ? openDetail(selectedWorld.value) : undefined;
}

function handleSheetClose(isOpen: boolean) {
  if (isOpen) return;
  detailGeneration++;
  selectedWorld.value = null;
  isLoadingDetail.value = false;
  friendDetail.value = [];
}

function openFriend(friend: HotWorldFriend) {
  void lookupUser({ userId: friend.userId ?? undefined, displayName: friend.displayName ?? undefined }).catch(logFailure("Failed to look up user:"));
}

onMounted(() => {
  if (hotWorldsRef.value) {
    containerResizeObserver.observe(hotWorldsRef.value);
  }
  setContainerHeight();
  return loadData();
});

onBeforeUnmount(() => {
  loadGeneration++;
  detailGeneration++;
  if (hotWorldsRef.value) {
    containerResizeObserver.unobserve(hotWorldsRef.value);
  }
});
</script>
