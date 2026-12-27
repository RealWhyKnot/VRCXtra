import { computed, onScopeDispose, reactive, ref, shallowRef } from "vue";
import { useI18n } from "vue-i18n";
import { logFailure } from "@/stores/log-failure";
import { isString, type ScreenshotDialogState, type ScreenshotSearchRow, type ScreenshotSortKey } from "./screenshot-metadata-parse";
import { loadScreenshot, loadSearchResultsMetadata } from "./screenshot-search-results";

export function useScreenshotNavigation(state: ScreenshotDialogState) {
  const { t } = useI18n();
  const searchViewMode = ref<"detail" | "table">("detail");
  const searchResultsData = shallowRef<ScreenshotSearchRow[]>([]);
  const searchSort = reactive<{ key: ScreenshotSortKey; asc: boolean }>({ key: "dateTime", asc: false });
  const failedCount = ref(0);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let revision = 0;

  const sortedSearchResults = computed(() => {
    const { key, asc } = searchSort;
    return [...searchResultsData.value].sort((a, b) => {
      let left = a[key];
      let right = b[key];
      if (typeof left === "string") left = left.toLowerCase();
      if (typeof right === "string") right = right.toLowerCase();
      if (left === right) return 0;
      return (left < right ? -1 : 1) * (asc ? 1 : -1);
    });
  });
  const selectedSearchFilePath = computed(() => state.metadata.sourceFile ?? null);
  const searchIndex = computed(() => sortedSearchResults.value.findIndex((row) => row.filePath === selectedSearchFilePath.value));

  function toggleSearchSort(key: ScreenshotSortKey) {
    searchSort.asc = searchSort.key === key ? !searchSort.asc : key !== "dateTime";
    searchSort.key = key;
  }

  function cancel() {
    clearTimeout(timer);
    state.loading = false;
    return ++revision;
  }
  onScopeDispose(cancel);

  function clearResults() {
    searchViewMode.value = "detail";
    searchResultsData.value = [];
    failedCount.value = 0;
  }

  async function display(path: string, ticket: number) {
    const data = await loadScreenshot(path, !searchResultsData.value.length);
    if (ticket !== revision) return;
    state.metadata = data ?? { sourceFile: path, error: t("dialog.screenshot_metadata.invalid_file") };
  }

  async function openFile(path: string | Promise<string> | undefined, isStandalone = false) {
    if (!path) return;
    const ticket = cancel();
    state.loading = true;
    let file: string | undefined;
    try {
      file = await path;
      if (ticket !== revision) return;
      if (!file) {
        if (!state.metadata.filePath && !searchResultsData.value.length) state.metadata = {};
        return;
      }
      if (isStandalone) {
        clearResults();
        state.search = "";
      }
      searchViewMode.value = "detail";
      await display(file, ticket);
    } catch {
      if (ticket === revision) state.metadata = { sourceFile: file, error: t("filters.load_failed") };
    } finally {
      if (ticket === revision) state.loading = false;
    }
  }

  async function search(query: string, ticket: number) {
    const kind = state.searchTypes.indexOf(state.searchType);
    try {
      const json = await window.AppApi.FindScreenshotsBySearch(query, kind);
      if (ticket !== revision) return;
      const parsed: unknown = JSON.parse(json);
      if (!Array.isArray(parsed)) throw new Error("Expected a list of screenshot paths");
      const paths = [...new Set(parsed.filter(isString).filter((path) => path.trim()))];
      const results = await loadSearchResultsMetadata(paths, query, kind, () => ticket === revision);
      if (ticket !== revision) return;
      if (!results.length) {
        state.metadata = { error: paths.length ? t("filters.load_failed") : t("dialog.screenshot_metadata.no_results") };
        return;
      }
      failedCount.value = paths.length - results.length;
      searchResultsData.value = results;
      searchViewMode.value = "table";
    } catch {
      if (ticket === revision) state.metadata = { error: t("filters.load_failed") };
    } finally {
      if (ticket === revision) state.loading = false;
    }
  }

  function updateSearch(value: string | number) {
    const wasSearching = state.search.trim().length >= 3;
    state.search = String(value);
    const query = state.search.trim();
    if (query.length < 3 && !wasSearching) return;
    const ticket = cancel();
    clearResults();
    if (query.length < 3) {
      if (state.metadata.filePath) void openFile(state.metadata.filePath).catch(logFailure("Failed to reopen screenshot:"));
      else state.metadata = {};
      return;
    }
    state.loading = true;
    timer = setTimeout(() => void search(query, ticket).catch(logFailure("Failed to search screenshots:")), 500);
  }

  function adjacent(step: number) {
    const rows = sortedSearchResults.value;
    if (!rows.length) return step < 0 ? state.metadata.previousFilePath : state.metadata.nextFilePath;
    if (rows.length < 2 || searchIndex.value < 0) return;
    return rows[(searchIndex.value + step + rows.length) % rows.length]?.filePath;
  }
  const previous = computed(() => adjacent(-1));
  const next = computed(() => adjacent(1));

  return {
    searchViewMode,
    searchResultsData,
    searchSort,
    sortedSearchResults,
    selectedSearchFilePath,
    searchIndex,
    failedCount,
    toggleSearchSort,
    previous,
    next,
    openFile,
    updateSearch,
  };
}
