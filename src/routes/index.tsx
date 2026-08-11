import { createFileRoute } from "@tanstack/react-router";
import { Lock, CheckCircle2, Clock, ShieldCheck, Plus } from "lucide-react";
import { CompressorTool } from "@/components/CompressorTool";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lightpress — Bulk Image Compression, Free & Private" },
      {
        name: "description",
        content:
          "Compress multiple JPEG, PNG, WebP, and AVIF images at once, 100% in your browser. Studio-grade quality, no upload, no account, download as a ZIP.",
      },
      { property: "og:title", content: "Lightpress — Free Batch Image Compression" },
      {
        property: "og:description",
        content:
          "Batch compress images locally in your browser with WASM-powered encoders. Files never leave your device. Free forever.",
      },
    ],
  }),
  component: Index,
});

const benefits = [
  { icon: "🔒", title: "Privacy First", text: "All compression happens natively in your browser. Your images are never uploaded to any remote server." },
  { icon: "⚡", title: "WASM Powered", text: "Uses WebAssembly to run industry-standard C++ encoders directly on your device for unmatched compression." },
  { icon: "🎨", title: "Perfect Colors", text: "Automatically extracts and preserves EXIF data and Display P3 color profiles so photos never look washed out." },
  { icon: "🏎️", title: "Zero Lag", text: "Heavy lifting is offloaded to Web Workers, keeping your browser fast and responsive even when crunching 100+ photos." },
  { icon: "✨", title: "Next-Gen Formats", text: "Future-proof your web assets with next-generation AVIF encoding for the highest possible quality-to-size ratio." },
  { icon: "📐", title: "Studio Resampling", text: "Uses Lanczos3 mathematical filters for downscaling, preventing the jagged edges caused by standard browser resizing." },
];

const steps = [
  { title: "Upload your images", text: "Drag and drop multiple files onto the upload area. We support JPEG, PNG, WebP, AVIF, and even massive HEIC files directly from your iPhone." },
  { title: "Customize compression settings", text: "Adjust the quality slider to control compression strength, or set a hard maximum file size. AVIF is selected by default for maximum efficiency." },
  { title: "Compress and download", text: "Click Compress Images to start. Because it runs on Web Workers in the background, you can watch the before-and-after results roll in instantly without your screen freezing." },
  { title: "Check the results", text: "Compare your originals with the compressed versions. Thanks to our advanced encoders, you'll see file sizes drop by 50-80% with virtually zero loss in visual quality." },
];

const useCases = [
  { title: "Website optimization", text: "Serve next-gen AVIFs for lightning-fast page loads, perfect Lighthouse scores, and better SEO.", tag: "Web" },
  { title: "Email attachments", text: "Bypass strict 25MB email attachment limits without sacrificing photo quality.", tag: "Email" },
  { title: "Mobile development", text: "Shrink massive app assets to reduce download times on the App Store or Google Play.", tag: "Mobile" },
  { title: "E-commerce product photos", text: "Keep store catalogs crisp and colorful while reducing massive bandwidth hosting costs.", tag: "E-commerce" },
  { title: "Photography portfolios", text: "Preserve the exact Display P3 color gamut of your camera while making galleries load instantly.", tag: "Photos" },
  { title: "Saving storage space", text: "Free up gigabytes of space on your drive or cloud storage with high-efficiency batch processing.", tag: "Storage" },
];

const faqs = [
  ["What image formats are supported?", "Lightpress accepts JPEG, PNG, WebP, AVIF, and HEIC files. You can output to original formats, or convert everything to modern web standards like AVIF or WebP for massive space savings."],
  ["How is this different from standard browser compressors?", "Most local image tools just draw your photo onto an HTML canvas and export it. That method destroys color profiles, causes jagged edges on resizes, and balloons file sizes on iOS devices. We use WebAssembly to port professional-grade encoders (like MozJPEG and libavif) directly into your browser, delivering studio-quality results."],
  ["Will compressed photos lose their vibrant colors?", "No. Unlike basic compression tools that strip metadata, Lightpress automatically extracts your original EXIF data (including Display P3 wide color gamuts used by modern iPhones and cameras) and securely re-injects it into the compressed file. Your colors stay perfectly accurate."],
  ["What makes AVIF better than JPEG or WebP?", "AVIF is a next-generation image format developed by the Alliance for Open Media. It offers significantly better compression than WebP and JPEG at identical visual quality. If you want the absolute smallest file sizes for your website without things looking blurry, use AVIF."],
  ["Is there a limit on how many images I can compress?", "No. Since all the computation happens on your own device's CPU via Web Workers, there are no server costs, and therefore no limits. You can process hundreds of images in a single session for free."],
  ["Does the resizing feature reduce quality?", "When you set a max width or height, Lightpress uses a highly advanced Lanczos3 resampling algorithm. Standard tools drop pixels abruptly, causing jagged edges (aliasing). Lanczos3 smoothly blends the pixels, resulting in incredibly sharp downscaled images."],
  ["Can I set a maximum file size for compressed images?", "Yes. Enter a target in kB or MB under Maximum Size. Lightpress will intelligently run a binary search under the hood, testing different compression algorithms in milliseconds until it hits the exact maximum size you requested."],
  ["Is Lightpress safe to use for sensitive documents?", "100% yes. Your network connection is only used to load the website itself. The actual image processing runs entirely inside your device's memory. Your files never leave your computer, making it completely secure for private or sensitive photos."],
];

function Index() {
  return (
    <main className="pb-4">
      <div className="relative overflow-hidden border-b border-border bg-grid">
        <div
          className="pointer-events-none absolute inset-x-0 -top-40 h-80 opacity-[0.14] blur-3xl transform-gpu will-change-transform"
          style={{ backgroundImage: "var(--gradient-brand)" }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-20">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground backdrop-blur">
              <ShieldCheck className="h-3.5 w-3.5 text-success" />
              Local-only processing
            </span>
            <h1 className="mt-5 text-[2.6rem] font-bold leading-[1.03] text-balance-tight sm:text-6xl lg:text-7xl">
              Smaller images.
              <br />
              <span className="text-primary">Same picture.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Lightpress uses WebAssembly to compress whole folders of images directly in your browser. Studio-grade quality, perfectly preserved colors, no uploads, and no limits.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                [Lock, "No upload"],
                [CheckCircle2, "Free forever"],
                [Clock, "Instant results"],
              ].map(([Icon, label]) => {
                const I = Icon as typeof Lock;
                return (
                  <span
                    key={label as string}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium"
                  >
                    <I className="h-3.5 w-3.5 text-primary" />
                    {label as string}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <section className="mx-auto -mt-2 max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10">
        <CompressorTool />
      </section>

      <div className="px-4 sm:px-6">

      <section className="mx-auto mt-24 max-w-3xl space-y-4">
        <h2 className="text-3xl font-bold sm:text-4xl">Studio-grade compression, done locally</h2>
        <p className="text-muted-foreground">
          Our tool compresses your images right in your browser — nothing ever uploads to our
          servers. Your privacy matters to us, and this client-side approach keeps your images 100%
          private while utilizing your device's own hardware for incredible speed.
        </p>
        <p className="text-muted-foreground">
          Perfect for web developers, photographers, and anyone who needs next-gen image formats without
          quality loss. By bringing powerful WebAssembly encoders directly to the web, Lightpress ensures
          your colors stay vibrant and your images stay sharp.
        </p>
        <p className="text-muted-foreground">
          Need lightning-fast AVIFs for your website? Want to save storage space? Our tool
          reduces file sizes by up to 80% while retaining Display P3 color gamuts and EXIF data.
        </p>
      </section>

      <section className="mx-auto mt-20 max-w-3xl space-y-4">
        <h2 className="text-3xl font-bold sm:text-4xl">What is Lightpress?</h2>
        <p className="text-muted-foreground">
          Lightpress is a free, incredibly powerful online tool that batch-compresses images
          right in your browser. It supports converting JPEG, PNG, WebP, and HEIC files into modern web 
          standards. You can drastically reduce file sizes for your website, email, or cloud storage.
        </p>
        <p className="text-muted-foreground">
          Unlike older browser-based tools, Lightpress runs industry-standard C++ image encoders 
          via WebAssembly (WASM). It handles resizing through advanced Lanczos3 algorithms to prevent jagged 
          edges, and it offloads the heavy processing to Web Workers so your screen never freezes. 
        </p>
        <p className="text-muted-foreground">
          There are no file count limits, no account requirements, and no watermarks. Drop in your
          images, pick your quality settings, and download the hyper-optimized results.
        </p>
      </section>

      <section className="mx-auto mt-20 max-w-5xl">
        <h2 className="text-center text-3xl font-bold sm:text-4xl">Why compress with Lightpress?</h2>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((b) => (
            <div
              key={b.title}
              className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
            >
              <div className="text-2xl">{b.icon}</div>
              <h3 className="mt-3 text-lg font-semibold">{b.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{b.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-4xl">
        <h2 className="text-center text-3xl font-bold sm:text-4xl">How to compress your images</h2>
        <ol className="mt-8 space-y-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl border border-border bg-card p-5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent font-display text-sm font-bold text-accent-foreground">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-20 max-w-5xl">
        <h2 className="text-center text-3xl font-bold sm:text-4xl">Common use cases</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
          People use Lightpress for all kinds of situations. Here are some of the most
          common ones.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map((u) => (
            <div key={u.title} className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-semibold">{u.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{u.text}</p>
              <span className="mt-3 inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                {u.tag}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-3xl space-y-4">
        <h2 className="text-3xl font-bold sm:text-4xl">How next-gen compression works</h2>
        <p className="text-muted-foreground">
          Image compression works by removing data that your eyes won't realistically notice. When you lower the
          quality setting, encoders run complex mathematical models to group similar colors together and simplify fine
          details. A modern format like AVIF at quality 70 looks completely identical to the original but can easily be 70% smaller.
        </p>
        <p className="text-muted-foreground">
          To achieve this directly in your browser, Lightpress utilizes WebAssembly. Instead of relying on unpredictable native browser encoders, it loads pre-compiled binaries of the world's most powerful image encoders directly into your computer's RAM, giving you flawless, consistent results across any device.
        </p>
      </section>

      <section className="mx-auto mt-20 max-w-3xl">
        <h2 className="text-center text-3xl font-bold sm:text-4xl">Frequently asked questions</h2>
        <div className="mt-8 space-y-2">
          {faqs.map(([q, a]) => (
            <details key={q} className="group rounded-2xl border border-border bg-card p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold marker:hidden">
                {q}
                <Plus className="h-4 w-4 shrink-0 text-primary transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="mt-3 text-sm text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </section>
      </div>
    </main>
  );
}