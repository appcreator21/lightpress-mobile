import { type CompressOptions, type OutputFormat } from "./compress.worker";

export { type CompressOptions, type OutputFormat };

export interface CompressedResult {
  blob: Blob;
  url: string;
  name: string;
  type: string;
  width: number;
  height: number;
}

function extFor(type: string) {
  if (type === "image/jpeg") return "jpg";
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  if (type === "image/avif") return "avif";
  return "img";
}

export function renameWithType(name: string, type: string) {
  const base = name.replace(/\.[^.]+$/, "");
  return `${base}.${extFor(type)}`;
}

// Environment Detection
export const IS_MOBILE = /iPhone|iPad|iPod|Android/i.test(navigator?.userAgent || "");

// Uncap Desktop Concurrency: Expose all logical CPU cores, fallback to 8 if unreadable
export const MAX_CONCURRENCY = IS_MOBILE ? 1 : Math.max(1, navigator?.hardwareConcurrency || 8);

const pool: Worker[] = [];
let nextWorkerIndex = 0;

function getWorker(): { worker: Worker; isEphemeral: boolean } {
  // Mobile: Ephemeral workers to flush RAM instantly
  if (IS_MOBILE) {
    return {
      worker: new Worker(new URL("./compress.worker.ts", import.meta.url), { type: "module" }),
      isEphemeral: true,
    };
  }

  // Desktop: Fill the persistent pool up to the max CPU cores
  if (pool.length < MAX_CONCURRENCY) {
    const w = new Worker(new URL("./compress.worker.ts", import.meta.url), { type: "module" });
    pool.push(w);
    return { worker: w, isEphemeral: false };
  }
  
  // Round-robin distribution
  const w = pool[nextWorkerIndex];
  nextWorkerIndex = (nextWorkerIndex + 1) % pool.length;
  return { worker: w, isEphemeral: false };
}

export function compressImage(
  file: File,
  opts: CompressOptions,
): Promise<CompressedResult> {
  return new Promise((resolve, reject) => {
    const id = Math.random().toString(36).substring(2, 9);
    
    const { worker, isEphemeral } = getWorker();

    const handleMessage = (e: MessageEvent) => {
      if (e.data.id !== id) return; 
      worker.removeEventListener("message", handleMessage);

      if (isEphemeral) {
        worker.terminate();
      }

      if (!e.data.success) {
        return reject(new Error(e.data.error));
      }

      // Remove the format strictness. If it's bigger, and we didn't force a resize, keep the original.
      const dimLimits = [opts.maxWidth, opts.maxHeight].filter(
        (v): v is number => typeof v === "number" && v > 0,
      );
      const canKeepOriginal = !dimLimits.length && (!opts.maxSizeBytes || file.size <= opts.maxSizeBytes);

      let outBlob = e.data.blob;
      let outType = e.data.type;
      
      if (outBlob.size >= file.size && canKeepOriginal) {
        outBlob = file;
        outType = file.type;
      }

      resolve({
        blob: outBlob,
        url: URL.createObjectURL(outBlob),
        name: renameWithType(file.name, outType),
        type: outType,
        width: e.data.width,
        height: e.data.height,
      });
    };

    worker.addEventListener("message", handleMessage);
    worker.postMessage({ file, opts, id });
  });
}

export function formatBytes(bytes: number) {
  if (!bytes) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}