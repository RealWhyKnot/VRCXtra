import { ref } from "vue";
import { useSearchRequest } from "./use-search-request";
import { storeToRefs } from "pinia";
import type { Avatar } from "vrchat";

import { useSearchStore } from "../../../stores/search";
import { replaceBioSymbols } from "../../../shared/utils/base/string";
import { marketplaceRequest } from "../../../api/marketplace";
import type { Json, MarketplaceAvatarSearchParams } from "../../../types/vrcx";

type MarketplaceSearchPage = { results?: Json<Avatar>[]; hasNext?: boolean };

function createDefaultSearchMarketplaceParams(): MarketplaceAvatarSearchParams {
  return {
    n: 50,
    offset: 0,
    releaseStatus: "public",
    order: "ascending",
    marketplace: "all",
    metadata: true,
    search: "",
  };
}

export function useSearchMarketplace() {
  const { searchText } = storeToRefs(useSearchStore());

  const searchMarketplaceParams = ref<MarketplaceAvatarSearchParams>(createDefaultSearchMarketplaceParams());
  const searchMarketplaceResults = ref<Json<Avatar>[]>([]);
  const searchMarketplaceHasNext = ref(false);
  const { loading: isSearchMarketplaceLoading, run, clear } = useSearchRequest();

  async function searchMarketplace() {
    searchMarketplaceParams.value = {
      ...createDefaultSearchMarketplaceParams(),
      search: replaceBioSymbols(searchText.value) || undefined,
    };
    await moreSearchMarketplace();
  }

  async function moreSearchMarketplace(go?: number) {
    const params = { ...searchMarketplaceParams.value };
    if (go) params.offset = Math.max(0, params.offset + params.n * go);
    await run(async (isCurrent) => {
      const args = await marketplaceRequest.searchAvatars(params);
      if (!isCurrent()) return;
      searchMarketplaceParams.value = params;
      const page: MarketplaceSearchPage = args.json;
      const map = new Map<string, Json<Avatar>>();
      for (const row of page.results ?? []) {
        map.set(row.id, { ...row, name: replaceBioSymbols(row.name), authorName: replaceBioSymbols(row.authorName) });
      }
      searchMarketplaceResults.value = Array.from(map.values());
      searchMarketplaceHasNext.value = Boolean(page.hasNext);
    });
  }

  function clearMarketplaceSearch() {
    clear();
    searchMarketplaceParams.value = createDefaultSearchMarketplaceParams();
    searchMarketplaceResults.value = [];
    searchMarketplaceHasNext.value = false;
  }

  return {
    searchMarketplaceParams,
    searchMarketplaceResults,
    searchMarketplaceHasNext,
    isSearchMarketplaceLoading,
    searchMarketplace,
    moreSearchMarketplace,
    clearMarketplaceSearch,
  };
}
