import { ref } from "vue";
import { useSearchRequest } from "./use-search-request";
import { storeToRefs } from "pinia";
import type { LimitedGroup, SearchGroups } from "vrchat";

import { useSearchStore } from "../../../stores/search";
import { replaceBioSymbols } from "../../../shared/utils/base/string";
import { groupRequest } from "../../../api/group";
import type { Json } from "../../../types/vrcx";

type SearchGroupParams = NonNullable<SearchGroups["query"]>;

function createDefaultSearchGroupParams(): SearchGroupParams {
  return {
    n: 60,
    offset: 0,
    query: "",
  };
}

export function useSearchGroup() {
  const { searchText } = storeToRefs(useSearchStore());

  const searchGroupParams = ref<SearchGroupParams>(createDefaultSearchGroupParams());
  const searchGroupResults = ref<Json<LimitedGroup>[]>([]);
  const { loading: isSearchGroupLoading, runPage, hasNext, clear } = useSearchRequest();

  async function searchGroup() {
    searchGroupParams.value = {
      ...createDefaultSearchGroupParams(),
      query: replaceBioSymbols(searchText.value),
    };
    await moreSearchGroup();
  }

  async function moreSearchGroup(go?: number) {
    const params = { ...searchGroupParams.value };
    if (go) params.offset = Math.max(0, (params.offset ?? 0) + (params.n ?? 0) * go);
    await runPage(params.n ?? 60, async (isCurrent) => {
      const args = await groupRequest.groupSearch(params);
      if (!isCurrent()) return 0;
      searchGroupParams.value = params;
      const map = new Map<string, Json<LimitedGroup>>();
      for (const json of args.json) {
        if (json.id !== undefined) map.set(json.id, json);
      }
      searchGroupResults.value = Array.from(map.values());
      return args.json.length;
    });
  }

  function clearGroupSearch() {
    clear();
    searchGroupParams.value = createDefaultSearchGroupParams();
    searchGroupResults.value = [];
  }

  return {
    searchGroupParams,
    searchGroupResults,
    isSearchGroupLoading,
    hasNext,
    searchGroup,
    moreSearchGroup,
    clearGroupSearch,
  };
}
