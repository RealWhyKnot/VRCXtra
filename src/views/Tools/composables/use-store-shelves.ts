import { computed, ref } from "vue";
import { storeToRefs } from "pinia";
import { toast } from "vue-sonner";
import { useI18n } from "vue-i18n";
import type { ProductListing, StoreShelf } from "vrchat";

import { price as priceBand, priceGroup } from "@/shared/filters/counts";
import { matchesChoice, namedGroup, type FilterGroup, type FilterValues } from "@/shared/filters/selection";
import { useModalStore } from "../../../stores/modal";
import { useUserStore } from "../../../stores/user";
import { logError } from "../../../stores/vrcx-messages";
import { commaNumber, replaceBioSymbols } from "../../../shared/utils/base/string";
import { marketplaceRequest } from "../../../api/marketplace";
import { VRCHAT_STORE_IDS } from "../../../shared/constants/marketplace";
import type { Json } from "../../../types/vrcx";

export type StoreListing = Json<ProductListing>;

export type StoreShelfEntry = Json<StoreShelf> & {
  bannerImageId: string;
  logoImageId: string;
  listings: StoreListing[];
};

function firstTruthy(...values: (string | null | undefined)[]): string {
  for (const value of values) {
    if (value) {
      return value;
    }
  }
  return "";
}

export function useStoreShelves() {
  const { t } = useI18n();
  const searchText = ref("");
  const userStore = useUserStore();
  const { currentUserCredits, isLocalUserVrcPlusSupporter, ownedListingIds, ownedProductIds } = storeToRefs(userStore);
  const modalStore = useModalStore();

  const storeShelves = ref<StoreShelfEntry[]>([]);
  const isStoreShelvesLoading = ref(false);
  const purchasingListingId = ref("");

  const filters = ref<FilterValues>({});
  const filterGroups = computed<FilterGroup[]>(() => {
    const groups: FilterGroup[] = [
      priceGroup(t),
      {
        key: "owned",
        label: t("filters.scope"),
        single: true,
        options: [
          { value: "yes", label: t("view.tools.marketplace.owned") },
          { value: "no", label: t("filters.not_owned") },
        ],
      },
      namedGroup(
        "shelf",
        t("filters.shelf"),
        storeShelves.value.map((shelf) => shelf.shelfTitle)
      ),
    ];
    if (currentUserCredits.value !== null || filters.value["budget"]?.length) {
      groups.splice(1, 0, {
        key: "budget",
        label: t("view.tools.marketplace.credits", { credits: currentUserCredits.value == null ? "…" : commaNumber(currentUserCredits.value) }),
        options: [{ value: "yes", label: t("filters.budget") }],
      });
    }
    return groups;
  });

  const filteredStoreShelves = computed(() => {
    const query = searchText.value.trim().toLowerCase();
    const selected = filters.value;
    if (!query && !Object.keys(selected).length) return storeShelves.value;
    return storeShelves.value
      .filter((shelf) => matchesChoice(selected, "shelf", shelf.shelfTitle))
      .map((shelf) => ({
        ...shelf,
        listings: shelf.listings.filter((listing) => {
          if (query && !listing.displayName.toLowerCase().includes(query) && !listing.subtitle?.toLowerCase().includes(query)) return false;
          if (selected["owned"]?.length && !matchesChoice(selected, "owned", isListingOwned(listing) ? "yes" : "no")) return false;
          const cost = getListingPrice(listing);
          return priceBand.matches(selected, cost) && (!selected["budget"]?.length || (currentUserCredits.value !== null && cost <= currentUserCredits.value));
        }),
      }))
      .filter((shelf) => shelf.listings.length > 0);
  });
  const listingCount = computed(() => filteredStoreShelves.value.reduce((sum, shelf) => sum + shelf.listings.length, 0));

  function isListingOwned(listing: StoreListing): boolean {
    if (ownedListingIds.value.has(listing.id)) {
      return true;
    }
    const productIds = listing.productIds;
    return productIds.length > 0 && productIds.every((id) => ownedProductIds.value.has(id));
  }

  function getListingPrice(listing: StoreListing): number {
    if (isLocalUserVrcPlusSupporter.value && listing.vrcPlusDiscountPrice != null) {
      return listing.vrcPlusDiscountPrice;
    }
    return listing.priceTokens;
  }

  function canPurchaseListing(listing: StoreListing): boolean {
    return !purchasingListingId.value && currentUserCredits.value !== null && currentUserCredits.value >= getListingPrice(listing);
  }

  async function refreshCredits() {
    try {
      const args = await marketplaceRequest.getVRChatCredits();
      userStore.setCurrentUserCredits(args.json.balance);
    } catch (err) {
      console.error(err);
    }
  }

  async function getStoreShelves() {
    isStoreShelvesLoading.value = true;
    try {
      const [results] = await Promise.all([
        Promise.all(
          VRCHAT_STORE_IDS.map((storeId) =>
            marketplaceRequest.getStoreShelves({
              storeId,
              fetch: "public",
              hydrateListings: true,
            })
          )
        ),
        userStore.getAllProductPurchases(),
      ]);
      storeShelves.value = results
        .flatMap((args) => args.json)
        .map((shelf) => ({
          ...shelf,
          bannerImageId: firstTruthy(shelf.shelfClientBannerImageId, shelf.shelfBackgroundImageId, ""),
          logoImageId: shelf.shelfClientBannerImageId ? "" : firstTruthy(shelf.shelfMobileLogoImageId, shelf.shelfMobileHeroBannerImageId, ""),
          listings: (shelf.listings ?? [])
            .filter((listing) => listing.active)
            .map((listing) => ({
              ...listing,
              displayName: replaceBioSymbols(listing.displayName),
              description: replaceBioSymbols(listing.description),
            })),
        }));
    } catch (err) {
      console.error(err);
    } finally {
      isStoreShelvesLoading.value = false;
    }
  }

  async function purchaseListing(listing: StoreListing) {
    const price = getListingPrice(listing);
    const { ok } = await modalStore.confirm({
      title: t("confirm.title"),
      description: t("dialog.avatar.info.purchase_confirm", {
        name: listing.displayName,
        price: commaNumber(price),
      }),
    });
    if (!ok) {
      return;
    }
    purchasingListingId.value = listing.id;
    try {
      await marketplaceRequest.purchaseListing({
        listingId: listing.id,
        totalPrice: price,
        quantity: 1,
      });
      toast.success(t("dialog.avatar.info.purchase_success"));
      await refreshCredits();
    } catch (err) {
      console.error("Failed to purchase listing", err);
    } finally {
      purchasingListingId.value = "";
      void userStore.getAllProductPurchases().catch(logError);
    }
  }

  return {
    searchText,
    filters,
    filterGroups,
    listingCount,
    filteredStoreShelves,
    isStoreShelvesLoading,
    purchasingListingId,
    getStoreShelves,
    isListingOwned,
    getListingPrice,
    canPurchaseListing,
    purchaseListing,
  };
}
