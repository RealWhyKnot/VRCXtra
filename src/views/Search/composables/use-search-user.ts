import { ref } from "vue";
import { storeToRefs } from "pinia";
import type { SearchUsers } from "vrchat";

import { useSearchStore } from "../../../stores/search";
import { useSearchRequest } from "./use-search-request";

type SearchUserParams = NonNullable<SearchUsers["query"]> & { n: number; offset: number };

function createDefaultSearchUserParams(): SearchUserParams {
  return {
    n: 60,
    offset: 0,
    search: "",
    customFields: "displayName",
    sort: "relevance",
  };
}

export function useSearchUser() {
  const { searchText } = storeToRefs(useSearchStore());
  const { moreSearchUser } = useSearchStore();

  const searchUserParams = ref<SearchUserParams>(createDefaultSearchUserParams());
  const searchUserSortByLastLoggedIn = ref(false);
  const { loading: isSearchUserLoading, runPage, hasNext, clear } = useSearchRequest();

  async function searchUser() {
    searchUserParams.value = {
      ...createDefaultSearchUserParams(),
      search: searchText.value,
      sort: searchUserSortByLastLoggedIn.value ? "last_login" : "relevance",
    };
    await handleMoreSearchUser();
  }

  async function handleMoreSearchUser(go: number | null = null) {
    const params = { ...searchUserParams.value };
    await runPage(params.n, async (isCurrent) => {
      const received = await moreSearchUser(go, params, isCurrent);
      if (isCurrent()) searchUserParams.value = params;
      return received;
    });
  }

  function clearUserSearch() {
    clear();
    searchUserParams.value = createDefaultSearchUserParams();
  }

  return {
    searchUserParams,
    searchUserSortByLastLoggedIn,
    isSearchUserLoading,
    hasNext,
    searchUser,
    handleMoreSearchUser,
    clearUserSearch,
  };
}
