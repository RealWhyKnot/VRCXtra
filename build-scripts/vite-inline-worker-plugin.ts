import type { Plugin } from "vite";

const INLINE_WORKER_BLOB_TARGET = "objURL = blob && (self.URL || self.webkitURL).createObjectURL(blob);";
const INLINE_WORKER_BLOB_REPLACEMENT =
  'objURL = (typeof self === "undefined" || self.location?.protocol !== "file:") && blob && (self.URL || self.webkitURL).createObjectURL(blob);';

export function inlineWorkerFileProtocolFallback(): Plugin {
  return {
    name: "inline-worker-file-protocol-fallback",
    apply: "build",
    enforce: "post",
    transform(code, id) {
      if (!/[?&]worker\b/.test(id) || !/[?&]inline\b/.test(id)) return null;
      if (!code.includes(INLINE_WORKER_BLOB_TARGET)) {
        throw new Error(`Expected Vite inline worker blob wrapper in ${id}`);
      }
      return {
        code: code.replace(INLINE_WORKER_BLOB_TARGET, INLINE_WORKER_BLOB_REPLACEMENT),
        map: null,
      };
    },
  };
}
