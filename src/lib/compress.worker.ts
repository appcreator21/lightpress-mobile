import resize from "@jsquash/resize";
import encodeJpeg from "@jsquash/jpeg/encode";
import encodePng from "@jsquash/png/encode";
import encodeWebp from "@jsquash/webp/encode";
import encodeAvif from "@jsquash/avif/encode";
import piexif from "piexifjs";

export type OutputFormat = "auto" | "original" | "image/jpeg" | "image/png" | "image/webp" | "image/avif";

export interface CompressOptions {
  quality: number; // 1-100
  maxSizeBytes?: number | null;
  format: OutputFormat;
  maxWidth?: number | null;
  maxHeight?: number | null;
}

// Convert File to a Base64 Data URL (needed for piexifjs to read/write EXIF)
const fileToDataURL = (file: File | Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

self.onmessage = async (e: MessageEvent<{ file: File; opts: CompressOptions; id: string }>) => {
  const { file, opts, id } = e.data;

  try {
    let targetType = opts.format;
    if (opts.format === "auto") {
      targetType = file.type === "image/jpeg" || file.name.match(/\.(jpe?g)$/i)
        ? "image/jpeg"
        : "image/avif";
    }

    if (targetType === "original") {
      targetType = ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)
        ? file.type
        : "image/jpeg";
    }

    // 1. Extract EXIF data (if original is JPEG) to preserve color profiles (Display P3)
    let exifData: string | null = null;
    if (file.type === "image/jpeg") {
      try {
        const dataUrl = await fileToDataURL(file);
        const exifObj = piexif.load(dataUrl);
        // Delete thumbnail to save space
        delete exifObj.thumbnail;
        exifData = piexif.dump(exifObj);
      } catch (err) {
        console.warn("Could not extract EXIF", err);
      }
    }

    // 2. Decode original image using native Offscreen API
    const bmp = await createImageBitmap(file);
    const originalWidth = bmp.width;
    const originalHeight = bmp.height;

    const maxW = opts.maxWidth && opts.maxWidth > 0 ? opts.maxWidth : Infinity;
    const maxH = opts.maxHeight && opts.maxHeight > 0 ? opts.maxHeight : Infinity;
    const scale = Math.min(1, maxW / originalWidth, maxH / originalHeight);
    
    const targetWidth = Math.max(1, Math.round(originalWidth * scale));
    const targetHeight = Math.max(1, Math.round(originalHeight * scale));

    // Draw to an OffscreenCanvas to extract raw pixel data
    const canvas = new OffscreenCanvas(originalWidth, originalHeight);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("OffscreenCanvas not supported in worker");

    // If converting to JPEG, flatten transparency to white
    if (targetType === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, originalWidth, originalHeight);
    }
    
    ctx.drawImage(bmp, 0, 0);
    bmp.close();

    let imageData = ctx.getImageData(0, 0, originalWidth, originalHeight);

    // 3. High-Quality Lanczos3 Resampling (WASM)
    if (scale < 1) {
      imageData = await resize(imageData, {
        width: targetWidth,
        height: targetHeight,
        method: "lanczos3",
        premultiply: true,
      });
    }

    // 4. Helper to encode based on format
    const encodeFormat = async (imgData: ImageData, quality: number) => {
      // Shift the quality scale: UI 75 -> Internal 65
      const internalQuality = Math.max(1, quality - 10);
      const q = Math.min(100, internalQuality);
      
      let buffer: ArrayBuffer;
      
      switch (targetType) {
        case "image/png":
          buffer = await encodePng(imgData);
          break;
        case "image/webp":
          buffer = await encodeWebp(imgData, { quality: q });
          break;
        case "image/avif":
          buffer = await encodeAvif(imgData, { quality: q });
          break;
        case "image/jpeg":
        default:
          buffer = await encodeJpeg(imgData, { quality: q });
          break;
      }
      return new Blob([buffer], { type: targetType });
    };

    // 5. Binary Search for Target File Size
    let outBlob: Blob;
    const lossy = targetType !== "image/png";
    
    if (lossy && opts.maxSizeBytes) {
      let lo = 1;
      let hi = opts.quality;
      let best = await encodeFormat(imageData, opts.quality);
      
      if (best.size > opts.maxSizeBytes) {
        for (let i = 0; i < 7 && hi - lo > 1; i++) {
          const mid = Math.floor((lo + hi) / 2);
          const candidate = await encodeFormat(imageData, mid);
          if (candidate.size > opts.maxSizeBytes) {
            hi = mid;
          } else {
            best = candidate;
            lo = mid;
          }
        }
      }
      outBlob = best;
    } else {
      outBlob = await encodeFormat(imageData, opts.quality);
    }

    // 6. Re-inject EXIF data to preserve Color Gamut
    if (targetType === "image/jpeg" && exifData && exifData !== "0100") {
      try {
        const outDataUrl = await fileToDataURL(outBlob);
        const newJpegWithExif = piexif.insert(exifData, outDataUrl);
        
        // Convert Base64 back to Blob
        const byteString = atob(newJpegWithExif.split(",")[1]);
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
          ia[i] = byteString.charCodeAt(i);
        }
        outBlob = new Blob([ab], { type: "image/jpeg" });
      } catch (err) {
        console.warn("Could not inject EXIF", err);
      }
    }

    // 7. Send back to UI
    self.postMessage({
      id,
      success: true,
      blob: outBlob,
      width: targetWidth,
      height: targetHeight,
      type: targetType,
    });
  } catch (error) {
    self.postMessage({
      id,
      success: false,
      error: error instanceof Error ? error.message : "Compression failed",
    });
  }
};