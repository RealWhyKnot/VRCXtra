import { computed, ref, watch, type Ref } from "vue";
import { useSearchRequest } from "./use-search-request";
import { useDateWindow } from "../../../shared/filters/dates";
import { matchesChoice, type FilterValues } from "../../../shared/filters/selection";
import { matchesContent } from "../../../shared/filters/content";
import { storeToRefs } from "pinia";

import { useAdvancedSettingsStore } from "../../../stores/settings/advanced";
import { useSearchStore } from "../../../stores/search";
import { lookupAvatars } from "../../../coordinators/avatar-coordinator";

type SearchAvatarItem = Awaited<ReturnType<typeof lookupAvatars>> extends Map<string, infer T> ? T : never;

export function useSearchAvatar(filters: Ref<FilterValues> = ref({})) {
  const { avatarRemoteDatabase } = storeToRefs(useAdvancedSettingsStore());
  const { searchText } = storeToRefs(useSearchStore());

  const searchAvatarPageNum = ref(0);
  const searchAvatarResults = ref<SearchAvatarItem[]>([]);
  const range = useDateWindow(filters);
  const matchedAvatars = computed(() =>
    searchAvatarResults.value.filter(
      (avatar) => matchesContent(avatar, filters.value, range.value) && matchesChoice(filters.value, "author", avatar.authorName)
    )
  );
  const searchAvatarPage = computed(() => {
    const offset = searchAvatarPageNum.value * 10;
    return matchedAvatars.value.slice(offset, offset + 10);
  });
  watch([filters, range], () => {
    searchAvatarPageNum.value = 0;
  });
  const { loading: isSearchAvatarLoading, run, clear } = useSearchRequest();

  async function searchAvatar() {
    const query = searchText.value;
    await run(async (isCurrent) => {
      const avatars = new Map<string, SearchAvatarItem>();
      if (query.length >= 3 && avatarRemoteDatabase.value) {
        const data = await lookupAvatars("search", query);
        if (!isCurrent()) return;
        data.forEach((avatar) => avatars.set(avatar.id, avatar));
      }
      searchAvatarPageNum.value = 0;
      searchAvatarResults.value = Array.from(avatars.values());
    });
  }

  function moreSearchAvatar(n: -1 | 1): undefined {
    const max = Math.max(0, Math.ceil(matchedAvatars.value.length / 10) - 1);
    searchAvatarPageNum.value = Math.min(max, Math.max(0, searchAvatarPageNum.value + n));
  }

  function clearAvatarSearch() {
    clear();
    searchAvatarResults.value = [];
    searchAvatarPageNum.value = 0;
  }

  return {
    searchAvatarPageNum,
    searchAvatarResults,
    matchedAvatars,
    searchAvatarPage,
    isSearchAvatarLoading,
    searchAvatar,
    moreSearchAvatar,
    clearAvatarSearch,
  };
}
