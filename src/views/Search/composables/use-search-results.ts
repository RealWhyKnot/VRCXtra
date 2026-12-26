import { computed, ref, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import { storeToRefs } from "pinia";
import type { Avatar } from "vrchat";
import type { Json } from "@/types/vrcx";
import { useSearchStore } from "@/stores/search";
import { useFriendStore } from "@/stores/friend";
import { useGroupStore } from "@/stores/group";
import { logFailure } from "@/stores/log-failure";
import { commaNumber } from "@/shared/utils/base/string";
import { capacity, members, players, price, priceGroup } from "@/shared/filters/counts";
import { matchesChoice, namedGroup, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import { friendshipGroup, platformGroup, rankGroup, notesGroup, statusGroup, languageGroup, matchesPerson } from "@/shared/filters/people";
import { dateGroup, useDateWindow } from "@/shared/filters/dates";
import { matchesContent, visibilityGroup } from "@/shared/filters/content";
import { useSearchAvatar } from "./use-search-avatar";
import { useSearchGroup } from "./use-search-group";
import { useSearchWorld } from "./use-search-world";
import { useSearchUser } from "./use-search-user";
import { useSearchMarketplace } from "./use-search-marketplace";

function listingPrice(avatar: Json<Avatar>) {
  const prices = (avatar.publishedListings ?? []).map((listing) => listing.priceTokens).filter((value): value is number => typeof value === "number");
  return prices.length ? { low: Math.min(...prices), high: Math.max(...prices) } : { low: avatar.lowestPrice, high: avatar.highestPrice };
}

const credits = (value: number) => commaNumber(value) + "V";

export function formatMarketplacePrice(avatar: Json<Avatar>) {
  const { low, high } = listingPrice(avatar);
  if (low == null) return "";
  return high == null || low === high ? credits(low) : credits(low) + " \u2013 " + credits(high);
}

function runSearchTask(task: Promise<unknown> | undefined) {
  task?.catch(logFailure("Search request failed:"));
}

type PageState = {
  size: number;
  offset: number;
  busy: boolean;
  more: boolean;
  load: (direction: 1 | -1) => undefined | Promise<void>;
};

export function useSearchResults(tab: Ref<string>) {
  const { t } = useI18n();
  const saved = ref<Record<string, FilterValues>>({});
  const selection = (key: string) => computed(() => saved.value[key] ?? {});
  const userFilters = selection("user");
  const worldFilters = selection("world");
  const groupFilters = selection("group");
  const marketFilters = selection("marketplace");
  const avatarFilters = selection("avatar");
  const filters = computed<FilterValues>({
    get: () => saved.value[tab.value] ?? {},
    set: (next) => {
      saved.value[tab.value] = next;
    },
  });
  const { searchUserResults: users } = storeToRefs(useSearchStore());
  const friends = useFriendStore();
  const groups = useGroupStore();
  const user = useSearchUser();
  const world = useSearchWorld();
  const avatar = useSearchAvatar(avatarFilters);
  const group = useSearchGroup();
  const market = useSearchMarketplace();
  const worldDates = useDateWindow(worldFilters);
  const marketplaceDates = useDateWindow(marketFilters);

  function authors(entries: readonly { authorName?: string | null | undefined }[]) {
    return namedGroup(
      "author",
      t("table.import.author"),
      entries.map((row) => row.authorName)
    );
  }

  const filterGroups = computed<FilterGroup[]>(() => {
    const updated = dateGroup(t, t("filters.updated"));
    switch (tab.value) {
      case "world":
        return [
          platformGroup(t),
          players.group(t("dialog.world.info.players")),
          capacity.group(t("dialog.world.info.capacity")),
          updated,
          authors(world.searchWorldResults.value),
        ];
      case "group":
        return [
          members.group(t("view.tools.my_groups.members")),
          {
            key: "joined",
            label: t("side_panel.groups"),
            single: true,
            options: [
              { value: "yes", label: t("filters.joined") },
              { value: "no", label: t("filters.not_joined") },
            ],
          },
        ];
      case "marketplace":
        return [priceGroup(t), platformGroup(t), updated, authors(market.searchMarketplaceResults.value)];
      case "avatar":
        return [visibilityGroup(t), updated, authors(avatar.searchAvatarResults.value)];
      default:
        return [friendshipGroup(t), rankGroup(t), platformGroup(t), statusGroup(t), languageGroup(t, users.value), notesGroup(t)];
    }
  });

  const searchUserResults = computed(() =>
    users.value.filter((row) => {
      const selected = userFilters.value;
      return matchesPerson(row, selected) && matchesChoice(selected, "friend", friends.friends.has(row.id) ? "yes" : "no");
    })
  );
  const searchWorldResults = computed(() =>
    world.searchWorldResults.value.filter((row) => {
      const selected = worldFilters.value;
      return (
        matchesContent(row, selected, worldDates.value) &&
        players.matches(selected, row.occupants) &&
        capacity.matches(selected, row.capacity) &&
        matchesChoice(selected, "author", row.authorName)
      );
    })
  );
  const searchGroupResults = computed(() =>
    group.searchGroupResults.value.filter((row) => {
      const selected = groupFilters.value;
      return members.matches(selected, row.memberCount) && matchesChoice(selected, "joined", row.id && groups.currentUserGroups.has(row.id) ? "yes" : "no");
    })
  );
  const searchMarketplaceResults = computed(() =>
    market.searchMarketplaceResults.value.filter((row) => {
      const selected = marketFilters.value;
      return (
        matchesContent(row, selected, marketplaceDates.value) &&
        matchesChoice(selected, "author", row.authorName) &&
        (!selected["price"]?.length || price.matches(selected, listingPrice(row).low))
      );
    })
  );

  const resultCount = computed(() => {
    switch (tab.value) {
      case "user":
        return searchUserResults.value.length;
      case "world":
        return searchWorldResults.value.length;
      case "group":
        return searchGroupResults.value.length;
      case "avatar":
        return avatar.matchedAvatars.value.length;
      default:
        return searchMarketplaceResults.value.length;
    }
  });
  const page = computed<PageState>(() => {
    switch (tab.value) {
      case "user":
        return {
          size: users.value.length,
          offset: user.searchUserParams.value.offset,
          busy: user.isSearchUserLoading.value,
          more: user.hasNext.value,
          load: user.handleMoreSearchUser,
        };
      case "world":
        return {
          size: world.searchWorldResults.value.length,
          offset: world.searchWorldParams.value.offset ?? 0,
          busy: world.isSearchWorldLoading.value,
          more: world.hasNext.value,
          load: world.moreSearchWorld,
        };
      case "avatar":
        return {
          size: avatar.searchAvatarPage.value.length,
          offset: avatar.searchAvatarPageNum.value,
          busy: avatar.isSearchAvatarLoading.value,
          more: (avatar.searchAvatarPageNum.value + 1) * 10 < avatar.matchedAvatars.value.length,
          load: avatar.moreSearchAvatar,
        };
      case "marketplace":
        return {
          size: market.searchMarketplaceResults.value.length,
          offset: market.searchMarketplaceParams.value.offset,
          busy: market.isSearchMarketplaceLoading.value,
          more: market.searchMarketplaceHasNext.value,
          load: market.moreSearchMarketplace,
        };
      default:
        return {
          size: group.searchGroupResults.value.length,
          offset: group.searchGroupParams.value.offset ?? 0,
          busy: group.isSearchGroupLoading.value,
          more: group.hasNext.value,
          load: group.moreSearchGroup,
        };
    }
  });

  const paginationConfig = computed(() => {
    const state = page.value;
    return {
      show: !state.busy && (state.size > 0 || state.offset > 0),
      prevDisabled: state.busy || !state.offset,
      nextDisabled: state.busy || !state.more,
      onPrev: () => runSearchTask(state.load(-1)),
      onNext: () => runSearchTask(state.load(1)),
    };
  });

  function clearResults() {
    saved.value = {};
    user.clearUserSearch();
    world.clearWorldSearch();
    avatar.clearAvatarSearch();
    group.clearGroupSearch();
    market.clearMarketplaceSearch();
  }
  return {
    filters,
    filterGroups,
    resultCount,
    paginationConfig,
    clearResults,
    runSearchTask,
    busy: computed(() => page.value.busy),
    searchUserResults,
    searchWorldResults,
    searchGroupResults,
    searchMarketplaceResults,
    searchUserSortByLastLoggedIn: user.searchUserSortByLastLoggedIn,
    isSearchUserLoading: user.isSearchUserLoading,
    searchUser: user.searchUser,
    searchWorldLabs: world.searchWorldLabs,
    searchWorldCategoryIndex: world.searchWorldCategoryIndex,
    isSearchWorldLoading: world.isSearchWorldLoading,
    searchWorld: world.searchWorld,
    handleSearchWorldCategorySelect: world.handleSearchWorldCategorySelect,
    searchAvatarPage: avatar.searchAvatarPage,
    isSearchAvatarLoading: avatar.isSearchAvatarLoading,
    searchAvatar: avatar.searchAvatar,
    isSearchGroupLoading: group.isSearchGroupLoading,
    searchGroup: group.searchGroup,
    isSearchMarketplaceLoading: market.isSearchMarketplaceLoading,
    searchMarketplace: market.searchMarketplace,
    hasMarketplaceResults: computed(() => market.searchMarketplaceResults.value.length > 0),
  };
}
