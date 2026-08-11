import { useCallback, useMemo, useRef, useState, useEffect } from "react";
import JSZip from "jszip";
import {
  UploadCloud,
  ImageIcon,
  Settings2,
  ChevronDown,
  RotateCcw,
  Download,
  X,
  ArrowRight,
  Aperture,
} from "lucide-react";
import {
  compressImage,
  formatBytes,
  IS_MOBILE,
  MAX_CONCURRENCY,
  type CompressedResult,
  type OutputFormat,
} from "@/lib/compress";
import { cn } from "@/lib/utils";

import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";

interface Item {
  id: string;
  file: File;
  previewUrl: string;
  result?: CompressedResult;
  error?: string;
}

const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic"];

async function generateSafeThumbnail(file: File): Promise<string> {
  try {
    const bmp = await createImageBitmap(file, {
      resizeWidth: 200,
      resizeQuality: "low",
    });
    const canvas = document.createElement("canvas");
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(bmp, 0, 0);
    bmp.close();

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(URL.createObjectURL(blob));
          else resolve(URL.createObjectURL(file));
        },
        "image/jpeg",
        0.6,
      );
    });
  } catch (e) {
    return URL.createObjectURL(file);
  }
}

export function CompressorTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [quality, setQuality] = useState(75);
  const [maxSize, setMaxSize] = useState("");
  const [sizeUnit, setSizeUnit] = useState<"kB" | "MB">("kB");
  const [format, setFormat] = useState<OutputFormat>("auto");
  const [maxWidth, setMaxWidth] = useState("");
  const [maxHeight, setMaxHeight] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  // Processing State
  const [busy, setBusy] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);

  // ZIP Download State
  const [zipping, setZipping] = useState(false);
  const [zipModalOpen, setZipModalOpen] = useState(false);
  const [zipName, setZipName] = useState("");

  // Compare Modal State (before / after, synchronized zoom + pan)
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareItem, setCompareItem] = useState<Item | null>(null);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [compareScale, setCompareScale] = useState(1);
  const [compareOffset, setCompareOffset] = useState({ x: 0, y: 0 });
  const comparePointer = useRef<{ down: boolean; x: number; y: number } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedQuality = localStorage.getItem("compressQuality");
    if (savedQuality) setQuality(Number(savedQuality));
  }, []);

  useEffect(() => {
    localStorage.setItem("compressQuality", quality.toString());
  }, [quality]);

  const beforeBytes = useMemo(() => items.reduce((s, i) => s + i.file.size, 0), [items]);
  const afterBytes = useMemo(
    () => items.reduce((s, i) => s + (i.result?.blob.size ?? 0), 0),
    [items],
  );
  const hasResults = items.some((i) => i.result);
  const allDone = items.length > 0 && !busy && items.every((i) => i.result || i.error);
  const savedPct =
    allDone && beforeBytes > 0
      ? Math.max(0, Math.round(((beforeBytes - afterBytes) / beforeBytes) * 100))
      : 0;

  const addFiles = useCallback(async (files: FileList | File[]) => {
    const accepted = Array.from(files).filter((f) => ACCEPT.includes(f.type));
    if (!accepted.length) return;

    const processAndAdd = async (file: File) => {
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      const previewUrl = await generateSafeThumbnail(file);

      setItems((prev) => {
        if (prev.some((i) => i.id === key)) {
          URL.revokeObjectURL(previewUrl);
          return prev;
        }
        return [...prev, { id: key, file, previewUrl }];
      });
    };

    if (IS_MOBILE) {
      for (const file of accepted) {
        await processAndAdd(file);
      }
    } else {
      const chunks = [];
      for (let i = 0; i < accepted.length; i += MAX_CONCURRENCY) {
        chunks.push(accepted.slice(i, i + MAX_CONCURRENCY));
      }
      for (const chunk of chunks) {
        await Promise.all(chunk.map(processAndAdd));
      }
    }
  }, []);

  const reset = () => {
    items.forEach((i) => {
      try { URL.revokeObjectURL(i.previewUrl); } catch {}
      if (i.result) {
        try { URL.revokeObjectURL(i.result.url); } catch {}
      }
    });
    // cleanup compare modal resources if open
    if (beforeUrl) {
      try { URL.revokeObjectURL(beforeUrl); } catch {}
      setBeforeUrl(null);
    }
    setCompareOpen(false);
    setCompareItem(null);

    setItems([]);
    setBatchProgress(0);
    setCompletedCount(0);
  };

  const removeItem = (id: string) => {
    const target = items.find((i) => i.id === id);
    if (target) {
      try { URL.revokeObjectURL(target.previewUrl); } catch {}
      if (target.result) {
        try { URL.revokeObjectURL(target.result.url); } catch {}
      }
    }

    // If the item being removed is currently being compared, close modal and cleanup
    if (compareItem?.id === id) {
      setCompareOpen(false);
      try {
        if (beforeUrl) URL.revokeObjectURL(beforeUrl);
      } catch {}
      setBeforeUrl(null);
      setCompareItem(null);
    }

    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const runCompression = async () => {
    if (!items.length || busy) return;
    setBusy(true);
    setBatchProgress(0);
    setCompletedCount(0);

    const limitNum = Number(maxSize);
    const maxSizeBytes =
      maxSize && limitNum > 0 ? limitNum * (sizeUnit === "MB" ? 1024 * 1024 : 1024) : null;
    const opts = {
      quality,
      maxSizeBytes,
      format,
      maxWidth: maxWidth ? Number(maxWidth) : null,
      maxHeight: maxHeight ? Number(maxHeight) : null,
    };

    let currentIndex = 0;
    let localCompleted = 0;

    const processNext = async (): Promise<void> => {
      if (currentIndex >= items.length) return;

      const itemIndex = currentIndex++;
      const item = items[itemIndex];

      try {
        const result = await compressImage(item.file, opts);
        setItems((prev) =>
          prev.map((p) => {
            if (p.id !== item.id) return p;
            if (p.result) URL.revokeObjectURL(p.result.url);
            return { ...p, result, error: undefined };
          }),
        );
      } catch (err) {
        setItems((prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...p, error: err instanceof Error ? err.message : "Failed" } : p,
          ),
        );
      }

      localCompleted++;
      setCompletedCount(localCompleted);
      setBatchProgress(Math.round((localCompleted / items.length) * 100));

      await processNext();
    };

    const lanes = [];
    for (let i = 0; i < MAX_CONCURRENCY; i++) {
      lanes.push(processNext());
    }

    await Promise.all(lanes);

    await new Promise((r) => setTimeout(r, 250));
    setBusy(false);
  };

  const openZipModal = () => {
    const uniqueId = Math.random().toString(36).substring(2, 8);
    setZipName(`compressed-batch-${uniqueId}`);
    setZipModalOpen(true);
  };

  const executeZipDownload = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const done = items.filter((i) => i.result);
    if (!done.length || zipping) return;

    setZipModalOpen(false);
    setZipping(true);

    try {
      const zip = new JSZip();
      const used = new Set<string>();
      for (const item of done) {
        let name = item.result!.name;
        let n = 1;
        while (used.has(name)) {
          name = item.result!.name.replace(/(\.[^.]+)$/, `-${n++}$1`);
        }
        used.add(name);
        zip.file(name, item.result!.blob);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);

      let finalName = zipName.trim() || "compressed-images";
      if (!finalName.toLowerCase().endsWith(".zip")) {
        finalName += ".zip";
      }

      const a = document.createElement("a");
      a.href = url;
      a.download = finalName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } finally {
      setZipping(false);
    }
  };

  const downloadOne = (item: Item) => {
    if (!item.result) return;
    const a = document.createElement("a");
    a.href = item.result.url;
    a.download = item.result.name;
    a.click();
  };

  // ---------------------------------------------------------------------------
  // Compare Handlers (Synchronized Pan & Clamped Zoom)
  // ---------------------------------------------------------------------------
  const resetCompareView = useCallback(() => {
    setCompareScale(1);
    setCompareOffset({ x: 0, y: 0 });
  }, []);

  const onCompareWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.15 : 0.85;
    // Hard clamp zoom so 1.0 (Full Image view) is the minimum limit
    const newScale = Math.min(Math.max(compareScale * delta, 1), 8);
    
    if (newScale === compareScale) return;

    if (newScale === 1) {
      resetCompareView();
      return;
    }

    const factor = newScale / compareScale;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const dx = mx - cx;
    const dy = my - cy;

    setCompareOffset((prev) => ({
      x: prev.x - (dx - prev.x) * (factor - 1),
      y: prev.y - (dy - prev.y) * (factor - 1),
    }));
    setCompareScale(newScale);
  };

  const onComparePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (compareScale <= 1) return; // Disallow dragging if image is at 1x
    comparePointer.current = { down: true, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onComparePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!comparePointer.current || !comparePointer.current.down || compareScale <= 1) return;
    const prev = comparePointer.current;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    comparePointer.current = { down: true, x: e.clientX, y: e.clientY };

    setCompareOffset((o) => ({ x: o.x + dx, y: o.y + dy }));
  };

  const onComparePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (comparePointer.current) comparePointer.current.down = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const sharedPaneProps = {
    onWheel: onCompareWheel,
    onPointerDown: onComparePointerDown,
    onPointerMove: onComparePointerMove,
    onPointerUp: onComparePointerUp,
    onPointerCancel: onComparePointerUp,
    className: cn(
      "relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-foreground/5 select-none",
      compareScale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-default"
    ),
  };

  const sharedImageStyles: React.CSSProperties = {
    transform: compareScale === 1 ? "none" : `translate(${compareOffset.x}px, ${compareOffset.y}px) scale(${compareScale})`,
    transition: comparePointer.current?.down ? "none" : "transform 0.05s ease-out",
    willChange: "transform",
    maxWidth: "100%",
    maxHeight: "100%",
    objectFit: "contain",
    pointerEvents: "none",
    userSelect: "none",
  };

  return (
    <>
      <div className="rounded-3xl border border-border bg-card p-3 shadow-card sm:p-5 lg:p-7">
        <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className={cn(
              "group flex min-h-52 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-secondary/40 p-8 text-center transition-all duration-200 hover:border-primary/60 hover:bg-accent/40 sm:min-h-60",
              dragging && "border-primary bg-accent/60 ring-2 ring-primary/25",
            )}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-background text-primary shadow-card transition-transform duration-200 group-hover:-translate-y-0.5">
              <UploadCloud className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <p className="font-display text-base font-semibold">
              Drop images here, or{" "}
              <span className="text-primary underline underline-offset-4">browse</span>
            </p>
            <p className="text-xs text-muted-foreground">
              JPEG · PNG · WebP · AVIF — as many as you like
            </p>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif,image/heic"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {/* Preview */}
          <div className="rounded-2xl border border-border bg-secondary/25 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <ImageIcon className="h-4 w-4 text-primary" />
              Preview
              {items.length > 0 && (
                <span className="ml-auto text-xs font-medium text-muted-foreground">
                  {items.length} image{items.length > 1 ? "s" : ""}
                </span>
              )}
            </div>
            {items.length === 0 ? (
              <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 text-sm text-muted-foreground sm:h-44">
                <ImageIcon className="h-6 w-6" />
                No images selected
              </div>
            ) : (
              <div className="grid max-h-44 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-5 lg:grid-cols-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-secondary"
                  >
                    <img
                      src={item.result?.url ?? item.previewUrl}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${item.file.name}`}
                      onClick={() => removeItem(item.id)}
                      className="absolute right-1 top-1 rounded-full bg-foreground/70 p-1 text-background backdrop-blur transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Settings */}
        <div className="mt-5 grid gap-4 rounded-2xl border border-border bg-secondary/25 p-4 md:grid-cols-3 md:gap-5">
          <div>
            <label
              htmlFor="quality"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
            >
              Quality (%)
            </label>
            <div className="mt-2 flex items-center gap-3">
              <input
                id="quality"
                type="range"
                min={1}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, var(--primary) 0%, var(--primary) ${quality}%, var(--secondary) ${quality}%, var(--secondary) 100%)`,
                }}
                className="quality-range h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-primary"
              />
              <input
                type="number"
                min={1}
                max={100}
                aria-label="Quality value"
                value={quality}
                onChange={(e) =>
                  setQuality(Math.min(100, Math.max(1, Number(e.target.value) || 1)))
                }
                className="w-16 rounded-lg border border-input bg-background px-2 py-2 text-center text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="maxsize"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
            >
              Maximum Size
            </label>
            <div className="mt-2 flex">
              <input
                id="maxsize"
                type="number"
                min={0}
                placeholder="No limit"
                value={maxSize}
                onChange={(e) => setMaxSize(e.target.value)}
                className="w-full rounded-l-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <select
                aria-label="Size unit"
                value={sizeUnit}
                onChange={(e) => setSizeUnit(e.target.value as "kB" | "MB")}
                className="rounded-r-lg border border-l-0 border-input bg-secondary px-2 text-sm"
              >
                <option value="kB">kB</option>
                <option value="MB">MB</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="format"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
            >
              Output Format
            </label>
            <select
              id="format"
              value={format}
              onChange={(e) => setFormat(e.target.value as OutputFormat)}
              className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="auto">Auto</option>
              <option value="original">Original</option>
              <option value="image/jpeg">JPEG (Fastest)</option>
              <option value="image/png">PNG (Lossless / Transparent)</option>
              <option value="image/webp">WebP</option>
              <option value="image/avif">AVIF (Best Quality)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <Settings2 className="h-4 w-4 text-primary" />
          Advanced Settings
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", advancedOpen && "rotate-180")}
          />
        </button>

        {advancedOpen && (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="mw" className="text-sm font-semibold">
                Max Width (px)
              </label>
              <input
                id="mw"
                type="number"
                min={1}
                placeholder="Original"
                value={maxWidth}
                onChange={(e) => setMaxWidth(e.target.value)}
                className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="mh" className="text-sm font-semibold">
                Max Height (px)
              </label>
              <input
                id="mh"
                type="number"
                min={1}
                placeholder="Original"
                value={maxHeight}
                onChange={(e) => setMaxHeight(e.target.value)}
                className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        <div className="my-5 h-px bg-border" />

        {/* Totals & Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-secondary/50 px-4 py-3 text-sm">
            <span>
              <span className="text-muted-foreground">Before: </span>
              <span className="font-semibold">{formatBytes(beforeBytes)}</span>
            </span>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <span>
              <span className="text-muted-foreground">After: </span>
              <span className="font-semibold text-success">
                {allDone ? formatBytes(afterBytes) : "Pending"}
              </span>
            </span>
            {allDone && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                −{savedPct}%
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:ml-auto sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-input px-4 py-3 text-sm font-medium transition-colors hover:bg-secondary sm:py-2.5"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
            <button
              type="button"
              onClick={runCompression}
              disabled={!items.length || busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-primary-foreground shadow-card transition-opacity hover:opacity-90 disabled:opacity-50 sm:py-2.5"
            >
              Compress Images
            </button>
            {hasResults && (
              <button
                type="button"
                onClick={openZipModal}
                disabled={zipping}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/60 px-5 py-3 text-sm font-semibold text-primary transition-colors hover:bg-accent disabled:opacity-60 sm:py-2.5"
              >
                <Download className="h-4 w-4" />
                {zipping ? "Preparing ZIP..." : "Download ZIP"}
              </button>
            )}
          </div>
        </div>

        {/* Breakdown */}
        {items.length > 0 && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-border">
            <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_auto] gap-3 bg-secondary/60 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:grid">
              <span>File</span>
              <span>Before</span>
              <span>After</span>
              <span>Saved</span>
              <span />
            </div>
            <ul className="divide-y divide-border">
              {items.map((item) => {
                const after = item.result?.blob.size;
                const saved =
                  after != null && item.file.size > 0
                    ? Math.max(0, Math.round(((item.file.size - after) / item.file.size) * 100))
                    : null;
                return (
                  <li
                    key={item.id}
                    className="grid grid-cols-2 items-center gap-2 px-4 py-3 text-sm sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:gap-3"
                  >
                    <span className="col-span-2 truncate font-medium sm:col-span-1">
                      {item.file.name}
                    </span>
                    <span className="text-muted-foreground">{formatBytes(item.file.size)}</span>
                    <span className="font-semibold">
                      {after != null ? formatBytes(after) : "—"}
                    </span>
                    <span
                      className={
                        saved != null ? "font-semibold text-success" : "text-muted-foreground"
                      }
                    >
                      {item.error ? item.error : saved != null ? `−${saved}%` : "Pending"}
                    </span>
                    <div className="flex items-center gap-2 justify-self-end">
                      {!IS_MOBILE && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!item.result) return;
                            try {
                              const url = URL.createObjectURL(item.file);
                              if (beforeUrl) {
                                try { URL.revokeObjectURL(beforeUrl); } catch {}
                              }
                              setBeforeUrl(url);
                            } catch (e) {
                              setBeforeUrl(item.previewUrl);
                            }
                            setCompareItem(item);
                            resetCompareView();
                            setCompareOpen(true);
                          }}
                          disabled={!item.result}
                          aria-label={`Compare ${item.file.name}`}
                          className="rounded-lg border border-input px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary disabled:opacity-40"
                        >
                          Compare
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => downloadOne(item)}
                        disabled={!item.result}
                        aria-label={`Download ${item.file.name}`}
                        className="rounded-lg border border-input p-2 text-muted-foreground hover:bg-secondary disabled:opacity-40"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Compare Modal: Locked 1x Minimum Zoom & Drag-Pan Controls */}
      <Dialog 
        open={compareOpen} 
        onOpenChange={(v) => {
          if (!v) {
            if (beforeUrl) {
              try { URL.revokeObjectURL(beforeUrl); } catch {}
              setBeforeUrl(null);
            }
            setCompareItem(null);
          }
          setCompareOpen(v);
        }}
      >
        <DialogContent className="flex h-[95vh] w-[98vw] max-w-7xl flex-col rounded-3xl border border-border bg-card/95 p-4 sm:p-6">
          {/* Header Controls */}
          <div className="flex shrink-0 items-center justify-between gap-4">
            <DialogTitle className="truncate text-lg font-bold">Compare — {compareItem?.file.name}</DialogTitle>
            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden text-sm text-muted-foreground sm:inline-block">Zoom</span>
              <input
                type="range"
                min={1}
                max={6}
                step={0.1}
                value={compareScale}
                onChange={(e) => {
                  const s = Number(e.target.value);
                  setCompareScale(s);
                  if (s === 1) resetCompareView();
                }}
                className="hidden h-1 w-32 sm:inline-block md:w-40"
              />
              <button
                type="button"
                onClick={resetCompareView}
                className="rounded-lg border border-input px-3 py-1.5 text-sm font-medium hover:bg-secondary"
              >
                Reset Zoom
              </button>
            </div>
          </div>

          {/* Side-by-side Viewport */}
          <div className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
            
            {/* Left Pane (Before) */}
            <div {...sharedPaneProps}>
              <div className="absolute left-3 top-3 z-10 rounded-md bg-background/80 px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur">
                Original
              </div>
              <img
                src={beforeUrl ?? compareItem?.previewUrl}
                alt={`Original ${compareItem?.file.name}`}
                draggable={false}
                style={sharedImageStyles}
              />
            </div>

            {/* Right Pane (After) */}
            <div {...sharedPaneProps}>
              <div className="absolute left-3 top-3 z-10 rounded-md bg-background/80 px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur">
                Optimized
              </div>
              <img
                src={compareItem?.result?.url}
                alt={`Optimized ${compareItem?.file.name}`}
                draggable={false}
                style={sharedImageStyles}
              />
            </div>
          </div>

          {/* Footer Stats */}
          <div className="mt-4 flex shrink-0 items-center justify-between text-sm text-muted-foreground">
            <div>
              <span className="font-medium">Original File: </span>
              {compareItem ? formatBytes(compareItem.file.size) : "—"}
            </div>
            <div className="text-right">
              <span className="font-medium text-success">Optimized Size: </span>
              {compareItem?.result ? formatBytes(compareItem.result.blob.size) : "—"}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* The Animated Processing Modal */}
      <Dialog open={busy}>
        <DialogContent
          className="w-[90vw] max-w-sm rounded-3xl border border-primary/20 bg-card/95 p-8 shadow-2xl backdrop-blur-xl sm:max-w-md sm:p-10 [&>button]:hidden"
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogTitle className="sr-only">Compressing Images</DialogTitle>
          <DialogDescription className="sr-only">
            Please wait while your images are being processed.
          </DialogDescription>

          <div className="flex w-full flex-col items-center justify-center space-y-10">
            {/* Top: Overall Batch Progress */}
            <div className="w-full space-y-3">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <span>
                  File {Math.min(completedCount + 1, items.length)} of {items.length}
                </span>
                <span>{batchProgress}%</span>
              </div>
              <Progress value={batchProgress} className="h-2 w-full bg-secondary/40" />
            </div>

            {/* Middle: Centered Lens Animation */}
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <div className="absolute inset-0 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite] rounded-full border border-primary/20" />
              <div className="absolute inset-2 animate-[spin_6s_linear_infinite] rounded-full border-2 border-dashed border-primary/40" />
              <div className="absolute inset-6 animate-[spin_4s_linear_infinite_reverse] rounded-full border-2 border-b-transparent border-l-transparent border-primary/70" />
              <div
                className="absolute inset-10 animate-pulse rounded-full bg-brand-gradient shadow-[0_0_40px_rgba(var(--primary),0.6)]"
                style={{ animationDuration: "2s" }}
              />
              <Aperture className="relative z-10 h-8 w-8 animate-[spin_10s_linear_infinite] text-primary-foreground" />
            </div>

            {/* Bottom: Clean Status Text */}
            <div className="w-full text-center">
              <p className="animate-pulse text-sm font-bold uppercase tracking-[0.2em] text-primary">
                Working...
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Custom ZIP Name Modal */}
      <Dialog open={zipModalOpen} onOpenChange={setZipModalOpen}>
        <DialogContent className="w-[90vw] max-w-sm rounded-3xl border border-border bg-card/95 p-6 backdrop-blur-xl sm:p-8">
          <DialogTitle className="text-xl font-bold">Name your ZIP</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Choose a custom name for this batch of optimized images.
          </DialogDescription>

          <form onSubmit={executeZipDownload} className="mt-6 flex flex-col gap-5">
            <input
              type="text"
              value={zipName}
              onChange={(e) => setZipName(e.target.value)}
              autoFocus
              className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="e.g., website-assets"
            />

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setZipModalOpen(false)}
                className="w-full rounded-xl border border-input px-5 py-2.5 text-sm font-medium transition-colors hover:bg-secondary sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={zipping}
                className="w-full rounded-xl bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-card transition-opacity hover:opacity-90 disabled:opacity-50 sm:w-auto"
              >
                Download
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}