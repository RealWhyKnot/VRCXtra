<template>
  <div
    ref="connectionsRoot"
    class="x-container x-container-auto-height x-focus-controls @container/connections gap-2"
    data-testid="connections"
    :aria-busy="loading || updating"
  >
    <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-2">
      <div class="flex min-w-max flex-1 items-center gap-1.5">
        <Waypoints class="size-5 shrink-0" aria-hidden="true" />
        <h1 class="text-base font-semibold">{{ t("view.connections.title") }}</h1>
        <Popover>
          <PopoverTrigger as-child>
            <Button variant="ghost" size="icon-sm" :aria-label="t('common.actions.view_details')"><Info /></Button>
          </PopoverTrigger>
          <PopoverContent class="max-w-64 text-sm">{{ t("view.connections.source") }}</PopoverContent>
        </Popover>
      </div>
      <div
        v-if="snapshot && !snapshot.empty"
        :class="[
          'order-last grid min-w-0 basis-full flex-wrap items-stretch gap-1 rounded-md bg-muted p-0.5 @[28rem]/connections:flex @[44rem]/connections:order-none @[44rem]/connections:max-w-[calc(100%-13rem)] @[44rem]/connections:basis-auto',
          tabs.length === 4 ? 'grid-cols-2' : 'grid-cols-3',
        ]"
      >
        <Button
          v-for="tab in tabs"
          :key="tab.id"
          class="h-auto! min-h-8 min-w-0 flex-auto px-1! @[24rem]/connections:px-2! @[44rem]/connections:flex-none"
          :title="tab.label"
          :variant="category === tab.id ? 'default' : 'ghost'"
          :aria-pressed="category === tab.id"
          :data-category="tab.id"
          size="sm"
          @click="pick(tab.id)"
        >
          <component :is="tab.icon" class="hidden @[54rem]/connections:inline" />
          <span class="text-xs whitespace-normal @[24rem]/connections:text-sm">{{ tab.label }}</span>
        </Button>
      </div>
      <TooltipWrapper :content="t('common.actions.refresh')">
        <Button variant="ghost" size="icon-sm" :aria-label="t('common.actions.refresh')" :disabled="loading" @click="reload">
          <Spinner v-if="loading" /><RefreshCw v-else />
        </Button>
      </TooltipWrapper>
    </div>
    <div v-if="failed" role="alert" class="flex flex-1 flex-col items-center justify-center gap-3 text-sm">
      {{ t("filters.load_failed") }}
      <Button size="sm" variant="outline" @click="reload">{{ t("common.actions.retry") }}</Button>
    </div>
    <div v-else-if="!snapshot || snapshot.empty" role="status" class="flex flex-1 items-center justify-center gap-2 text-center text-sm text-muted-foreground">
      <Spinner v-if="loading" />{{ t(loading ? "view.connections.loading" : "view.connections.empty") }}
    </div>
    <div
      v-else
      class="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 @[42rem]/connections:grid-cols-[clamp(14rem,30%,22rem)_minmax(0,1fr)] @[42rem]/connections:gap-3"
    >
      <div
        :class="[
          'min-h-0 min-w-0 flex-col @[42rem]/connections:flex @[42rem]/connections:border-r @[42rem]/connections:border-border @[42rem]/connections:pr-2',
          selection.subject ? 'hidden' : 'flex',
        ]"
      >
        <ConnectionHighlights v-if="snapshot.highlights.length" :result="snapshot" class="flex-1" @choose="choose" @browse="browse" />
        <ConnectionCatalog v-else :result="snapshot" :explorer="explorer" class="flex-1" @browse="browse" @choose="choose" />
      </div>
      <SmallWorld
        v-if="snapshot.comparison"
        :comparison="snapshot.comparison"
        :is-highlight="category === 'highlights'"
        :selection="selection"
        :class="!selection.subject && 'hidden @[42rem]/connections:block'"
        @view="setDetail"
        @back="back"
      />
      <ConnectionDetail
        v-else-if="snapshot.detail"
        :detail="snapshot.detail"
        :is-highlight="category === 'highlights' && snapshot.mode === 'together'"
        :selection="selection"
        :can-back="previous.length > 0"
        :class="!selection.subject && 'hidden @[42rem]/connections:block'"
        @view="setDetail"
        @back="back"
      />
      <div v-else-if="selection.subject" class="flex flex-col items-center justify-center gap-3 text-sm">
        {{ t("view.connections.missing") }}
        <Button variant="outline" size="sm" @click="back"><ArrowLeft />{{ t("view.connections.back") }}</Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowLeft, Compass, Earth, Info, Landmark, Orbit, RefreshCw, UserRound, UsersRound, Waypoints } from "lucide-vue-next";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import Button from "@/components/ui/button/Button.vue";
import Popover from "@/components/ui/popover/Popover.vue";
import PopoverContent from "@/components/ui/popover/PopoverContent.vue";
import PopoverTrigger from "@/components/ui/popover/PopoverTrigger.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import TooltipWrapper from "@/components/ui/tooltip/TooltipWrapper.vue";
import ConnectionCatalog from "./ConnectionCatalog.vue";
import ConnectionDetail from "./ConnectionDetail.vue";
import ConnectionHighlights from "./ConnectionHighlights.vue";
import SmallWorld from "./SmallWorld.vue";
import { categoryFor, type Category } from "./connections";
import { useConnections } from "./use-connections";

defineOptions({ name: "ConnectionsView" });

const { t } = useI18n();
const { explorer, selection, previous, snapshot, loading, updating, failed, browse, choose, setDetail, back, reload } = useConnections();
const category = computed(() => (snapshot.value?.highlights.length ? "highlights" : categoryFor(snapshot.value?.mode ?? "everyone")));
const tabs = computed(() =>
  (
    [
      { id: "highlights", label: t("view.connections.highlights"), icon: Compass },
      { id: "people", label: t("view.connections.people"), icon: UserRound },
      { id: "links", label: t("view.connections.links"), icon: Orbit },
      { id: "trios", label: t("view.connections.trios"), icon: UsersRound },
      { id: "worlds", label: t("side_panel.search_worlds"), icon: Earth },
      { id: "groups", label: t("side_panel.search_groups"), icon: Landmark },
    ] as const
  ).filter((tab) => {
    if (tab.id === "highlights") return snapshot.value?.hasHighlights === true;
    if (tab.id === "groups") return snapshot.value?.hasGroups === true || category.value === "groups";
    if (tab.id === "links") return snapshot.value?.hasLinks === true || category.value === "links";
    return true;
  })
);

function pick(value: Category | "highlights") {
  if (value === category.value) {
    if (selection.value.subject) browse({ page: explorer.value.page, highlights: value === "highlights" });
    return;
  }
  if (value === "highlights") {
    browse({ mode: "", search: "", highlights: true });
    return;
  }
  const modes = {
    groups: snapshot.value?.groupFirsts ? "groupFirsts" : "hosts",
    worlds: snapshot.value?.worldFirsts ? "firsts" : "frequent",
    trios: "days",
    links: "links",
    people: "",
  } as const;
  browse({ mode: modes[value], search: "" });
}
</script>
