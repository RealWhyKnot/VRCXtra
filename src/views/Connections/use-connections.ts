import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, shallowRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { sqliteService } from "@/services/sqlite";
import { watchState } from "@/services/watch-state";
import { useUserStore } from "@/stores/user";
import { logError } from "@/stores/vrcx-messages";
import { useConnectionNavigation, type Position } from "./connection-navigation";
import ConnectionsWorker from "./connections-worker.ts?worker&inline";
import { initialSelection, subjectFor, type Explorer, type Reply, type Request, type Selection, type Snapshot, type Subject } from "./connections";

export function useConnections() {
  const route = useRoute();
  const router = useRouter();
  const userStore = useUserStore();
  const active = ref(false);
  const account = computed(() => (watchState.isLoggedIn ? userStore.currentUser.id : ""));
  const includeMutuals = computed(() => !userStore.currentUser.hasSharedConnectionsOptOut);
  const explorer = shallowRef<Explorer>({ mode: "", search: "", page: 0, highlights: true });
  const selection = shallowRef<Selection>(initialSelection());
  const previous = shallowRef<{ selection: Selection; position: Position }[]>([]);
  const snapshot = shallowRef<Snapshot | null>(null);
  const navigation = useConnectionNavigation(snapshot);
  const failed = ref(false);
  const loading = ref(false);
  const updating = ref(false);
  let worker: Worker | null = null;
  let seq = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isReady = false;

  function reset() {
    navigation.clear();
    explorer.value = { mode: "", search: "", page: 0, highlights: true };
    selection.value = initialSelection();
    previous.value = [];
  }

  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    isReady = false;
    snapshot.value = null;
    loading.value = false;
    updating.value = false;
  }

  function fail(reason?: unknown) {
    if (reason !== undefined) {
      logError(reason);
    }
    stop();
    failed.value = true;
  }

  function deadline() {
    clearTimeout(timer);
    timer = setTimeout(() => fail(new Error("Connections worker timed out")), 30_000);
  }

  function send(message: Request) {
    deadline();
    worker?.postMessage(message);
  }

  function update() {
    if (!isReady) return;
    updating.value = true;
    send({ type: "query", seq: ++seq, query: { explorer: explorer.value, selection: selection.value } });
  }

  async function loadPage(source: Worker, selfId: string, cursor?: number) {
    deadline();
    try {
      const json = await sqliteService.run(
        cursor === undefined ? DatabaseApi.GetConnectionFriends(selfId, includeMutuals.value) : DatabaseApi.GetConnectionVisits(selfId, cursor)
      );
      if (worker !== source || selfId !== account.value) return;
      send(cursor === undefined ? { type: "friends", json } : { type: "visits", json, cursor });
    } catch (error) {
      if (worker === source) fail(error);
    }
  }

  function reload() {
    const id = account.value;
    if (!id || loading.value || !active.value) return;
    stop();
    failed.value = false;
    loading.value = true;
    try {
      const source = new ConnectionsWorker();
      worker = source;
      source.onerror = (event) => {
        if (source === worker) {
          fail(new Error(event.message ? `Connections worker error: ${event.message}` : "Connections worker failed to load"));
        }
      };
      source.onmessageerror = () => {
        if (source === worker) fail(new Error("Connections worker message deserialization failed"));
      };
      source.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (source !== worker || id !== account.value) return;
        if (data.type === "next") {
          void loadPage(source, id, data.cursor).catch(logError);
        } else if (data.type === "ready") {
          isReady = true;
          update();
        } else if (data.type === "error") {
          fail(new Error(data.message ? `Connections worker error: ${data.message}` : "Connections worker failed"));
        } else if (data.seq === seq) {
          clearTimeout(timer);
          snapshot.value = data.result;
          loading.value = false;
          updating.value = false;
        }
      };
      void loadPage(source, id).catch(logError);
    } catch (error) {
      fail(error);
    }
  }

  function browse(change: Partial<Explorer>) {
    navigation.clear();
    previous.value = [];
    selection.value = initialSelection();
    explorer.value = { mode: snapshot.value?.mode ?? "", search: explorer.value.search, page: 0, highlights: false, ...change };
  }

  function choose(subject: Subject, mode?: Explorer["mode"]) {
    if (mode) explorer.value = { mode, page: 0, search: "", highlights: true };
    navigation.enter(true);
    previous.value = [];
    selection.value = initialSelection(subject);
  }

  function setDetail(change: Partial<Selection>, shouldRemember = false) {
    const subject = snapshot.value?.detail?.subject ?? snapshot.value?.comparison?.subject;
    if (!subject || (shouldRemember && updating.value)) return;
    if (shouldRemember) {
      updating.value = true;
      const position = navigation.enter();
      previous.value = [...previous.value.slice(-31), { selection: { ...selection.value, subject }, position }];
    }
    if (change.tab && !change.visit) navigation.showRows();
    selection.value = { ...selection.value, subject, page: 0, ...change };
  }

  function back() {
    if (updating.value) return;
    updating.value = true;
    const last = previous.value.at(-1);
    navigation.restore(last?.position);
    selection.value = last?.selection ?? initialSelection();
    previous.value = previous.value.slice(0, -1);
  }

  function readLink() {
    const target = route.query["target"];
    if (route.name !== "connections" || typeof target !== "string" || !/^(?:usr|wrld|grp)_[\w-]+$/.test(target)) return;
    explorer.value = {
      mode: target.startsWith("wrld_") ? "frequent" : target.startsWith("grp_") ? "hosts" : "everyone",
      search: "",
      page: 0,
      highlights: false,
    };
    choose(subjectFor(target));
    void router.replace({ name: "connections" }).catch(logError);
  }

  watch([explorer, selection], update);
  watch(
    [account, includeMutuals],
    () => {
      stop();
      reset();
      if (active.value) reload();
    },
    { flush: "sync" }
  );
  watch(() => route.query["target"], readLink);
  function enter() {
    if (active.value) return;
    active.value = true;
    readLink();
    reload();
  }
  onMounted(enter);
  onActivated(enter);
  onDeactivated(() => {
    active.value = false;
    stop();
  });
  onBeforeUnmount(stop);

  return { explorer, selection, previous, snapshot, loading, updating, failed, browse, choose, setDetail, back, reload };
}
