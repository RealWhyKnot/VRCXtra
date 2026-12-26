import { ref } from "vue";
import { useSearchRequest } from "./use-search-request";
import { storeToRefs } from "pinia";
import type { AcceptableValue } from "reka-ui";
import type { DynamicContentRow, SearchWorlds } from "vrchat";
import type { Json } from "../../../types/vrcx";

import { replaceBioSymbols } from "../../../shared/utils/base/string";
import { useAuthStore } from "../../../stores/auth";
import { useSearchStore } from "../../../stores/search";
import { useWorldStore } from "../../../stores/world";
import { worldRequest } from "../../../api/world";
import { logFailure } from "../../../stores/log-failure";
import type { WorldRef } from "../../../shared/utils/world-transforms";

type SearchWorldParams = NonNullable<SearchWorlds["query"]>;
type SearchWorldOrder = NonNullable<SearchWorldParams["order"]>;

type SearchWorldRow = {
  index?: number;
  sortHeading?: string;
  sortOrder?: string;
  sortOwnership?: string;
  tag?: string | null;
};

function createDefaultSearchWorldParams(): SearchWorldParams {
  return {
    n: 60,
    offset: 0,
  };
}

function toSearchWorldOrder(value: string | undefined): SearchWorldOrder {
  return value === "ascending" ? "ascending" : "descending";
}

function toSearchWorldRow(row: Json<DynamicContentRow>): SearchWorldRow {
  return {
    ...("index" in row && typeof row.index === "number" ? { index: row.index } : {}),
    ...("sortHeading" in row ? { sortHeading: row.sortHeading } : {}),
    ...("sortOrder" in row ? { sortOrder: row.sortOrder } : {}),
    ...("sortOwnership" in row ? { sortOwnership: row.sortOwnership } : {}),
    ...("tag" in row ? { tag: row.tag } : {}),
  };
}

export function useSearchWorld() {
  const { cachedWorlds } = useWorldStore();
  const { searchText } = storeToRefs(useSearchStore());
  const { cachedConfig } = storeToRefs(useAuthStore());

  const searchWorldOption = ref("");
  const searchWorldLabs = ref(false);
  const searchWorldParams = ref<SearchWorldParams>(createDefaultSearchWorldParams());
  const searchWorldCategoryIndex = ref<number | null>(null);
  const searchWorldResults = ref<WorldRef[]>([]);
  const { loading: isSearchWorldLoading, runPage, hasNext, clear } = useSearchRequest();

  function searchWorld(row: SearchWorldRow) {
    searchWorldOption.value = "";
    searchWorldCategoryIndex.value = row.index ?? null;
    const params = createDefaultSearchWorldParams();
    switch (row.sortHeading ?? "") {
      case "featured":
        params.sort = "order";
        params.featured = true;
        break;
      case "trending":
        params.sort = "popularity";
        params.featured = false;
        break;
      case "updated":
        params.sort = "updated";
        break;
      case "created":
        params.sort = "created";
        break;
      case "publication":
        params.sort = "publicationDate";
        break;
      case "shuffle":
        params.sort = "shuffle";
        break;
      case "active":
        searchWorldOption.value = "active";
        break;
      case "recent":
        searchWorldOption.value = "recent";
        break;
      case "favorite":
        searchWorldOption.value = "favorites";
        break;
      case "labs":
        params.sort = "labsPublicationDate";
        break;
      case "heat":
        params.sort = "heat";
        params.featured = false;
        break;
      default:
        params.sort = "relevance";
        params.search = replaceBioSymbols(searchText.value);
        break;
    }
    params.order = toSearchWorldOrder(row.sortOrder);
    if (row.sortOwnership === "mine") {
      params.user = "me";
      params.releaseStatus = "all";
    }
    if (row.tag) {
      params.tag = row.tag;
    }
    if (!searchWorldLabs.value) {
      if (params.tag) {
        params.tag += ",system_approved";
      } else {
        params.tag = "system_approved";
      }
    }

    searchWorldParams.value = params;
    moreSearchWorld().catch(logFailure("Searching worlds failed:"));
  }

  function handleSearchWorldCategorySelect(value: AcceptableValue | AcceptableValue[]) {
    if (typeof value !== "number") return;
    searchWorldCategoryIndex.value = value;
    const row = cachedConfig.value.dynamicWorldRows?.find((r, index) => ("index" in r && typeof r.index === "number" ? r.index : index) === value);
    searchWorld(row ? toSearchWorldRow(row) : {});
  }

  function moreSearchWorld(go?: number) {
    const params = { ...searchWorldParams.value };
    if (go) params.offset = Math.max(0, (params.offset ?? 0) + (params.n ?? 0) * go);
    return runPage(params.n ?? 60, async (isCurrent) => {
      const args = await worldRequest.getWorlds(params, searchWorldOption.value);
      if (!isCurrent()) return 0;
      searchWorldParams.value = params;
      const map = new Map<string, WorldRef>();
      for (const json of args.json) {
        const world = cachedWorlds.get(json.id);
        if (world) map.set(world.id, world);
      }
      searchWorldResults.value = Array.from(map.values());
      return args.json.length;
    });
  }

  function clearWorldSearch() {
    clear();
    searchWorldParams.value = createDefaultSearchWorldParams();
    searchWorldResults.value = [];
  }

  return {
    searchWorldOption,
    searchWorldLabs,
    searchWorldParams,
    searchWorldCategoryIndex,
    searchWorldResults,
    isSearchWorldLoading,
    hasNext,
    searchWorld,
    moreSearchWorld,
    handleSearchWorldCategorySelect,
    clearWorldSearch,
  };
}
