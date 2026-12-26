import { ref } from "vue";
import { createLatestRequestGuard } from "../../../shared/utils/async-sequence";

export function useSearchRequest() {
  const loading = ref(false);
  const guard = createLatestRequestGuard();
  const hasNext = ref(false);
  function run(task: (isCurrent: () => boolean) => Promise<void>) {
    return guard.runLatest((isLoading) => {
      loading.value = isLoading;
    }, task);
  }
  function runPage(size: number, task: (isCurrent: () => boolean) => Promise<number>) {
    return run(async (isCurrent) => {
      const received = await task(isCurrent);
      if (isCurrent()) hasNext.value = received >= size;
    });
  }
  function clear() {
    hasNext.value = false;
    guard.invalidate();
    loading.value = false;
  }
  return { loading, run, runPage, hasNext, clear };
}
