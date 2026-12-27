import { type Reply, type Request } from "./connections.ts";
import { exploreHistory } from "./detail.ts";
import { ConnectionHistory } from "./history.ts";

const history = new ConnectionHistory();
let explore: ReturnType<typeof exploreHistory> | null = null;

function handle(message: Request): Reply {
  if (message.type === "friends") {
    history.readFriends(message.json);
    return { type: "next", cursor: 0 };
  }
  if (message.type === "visits") {
    const cursor = history.readVisits(message.json, message.cursor);
    if (cursor) return { type: "next", cursor };
    history.complete();
    explore = exploreHistory(history);
    return { type: "ready" };
  }
  if (!explore) throw new Error("Missing connection history");
  return { type: "result", result: explore(message.query), seq: message.seq };
}

self.addEventListener("message", (event: MessageEvent<Request>) => {
  try {
    self.postMessage(handle(event.data));
  } catch (error) {
    self.postMessage({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
});
